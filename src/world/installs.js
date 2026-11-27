import config from '../game.config.js'
import { DISC, pointAt } from '../sectors/geometry.js'
import { actOf, makeSectors } from '../sectors/sectors.js'
import { allBeamLegs, legDistance } from '../beam/legs.js'
import { FENCED, fenceAt } from '../levels/gates/fences.js'
import { inGateKeep } from '../levels/gateLayout.js'
import { jumpObstacles } from '../sectors/jump.js'
import { crystalPlan, inLandingView } from './crystals.js'
import { FURNITURE_BLOCKERS } from './furniture.js'
import { groundAt, padCenter, padDist } from './ground.js'
import { elementOf, keepOffLegs, propPlan } from './props.js'
import { makeLight } from './lights.js'
import { rand } from './rand.js'

// (Run 20) THE LIGHT INSTALLATIONS, in plain JavaScript (the Node tests
// check every one; their frame updates make no garbage): 1 or 2 small,
// purely visual light installations near every sector's pad and 3 or 4
// round the Gate, placed once by a seeded plan:
//  • off every pad, outside every sector gate's fence by fenceClear, off
//    every beam leg (the held loop, the branch, the finale beam) and Act
//    1's surge paths by legClear past their size, never in the landing
//    spot's view north, off the Gate's machines and the jar's spot, clear
//    of every machine, lantern, stone, relay and the Gate's furniture (the
//    jumps' obstacles), the crystal clusters and the props; on the sand's
//    real height; no two of a kind within `neighbor` m.
//  • each one's light is its act's (warm, tinted: installs.tints), its
//    dressing its ring's element (kelp in Water, rocks in Earth, a
//    jellyfish float in Air, an ember brazier in Fire; none at the Gate).
// THE FRAME: one instanced draw a kind (Installs.jsx): only those within
// `range` of you, chosen again after a `repack` walk, thinned by the
// quality's share (an instance count); THE SAND'S POOLS: the nearest
// `pools.slots` within pools.range go into fixed uniforms, fading with
// distance and as one is about to lose its slot (stepPools: none pops);
// THEIR LIGHT: one light each in the lanterns' list (lights.js: the
// nearest win the fixed slots).

export const KINDS = Object.keys(config.installs.kinds)
const I = () => config.installs
const TAU = Math.PI * 2

let PLAN = null
export function installPlan() {
  if (PLAN) return PLAN
  const C = I()
  const sectors = makeSectors()
  const clusters = crystalPlan(sectors, allBeamLegs()).clusters
  const props = Object.values(propPlan(clusters).kinds).flatMap((k) => k.list)
  const legs = keepOffLegs()
  const obstacles = [...jumpObstacles(sectors, FURNITURE_BLOCKERS)]
  const fences = FENCED.map((k) => fenceAt(k))
  const r = rand(2020)
  const list = []
  const free = (x, z, size) => {
    const rr = Math.hypot(x, z)
    if (rr > DISC.edge - 4) return false
    if (padDist(x, z) < config.world.sand.padRadius + 1.5 + size) return false
    if (legDistance(legs, x, z) < C.legClear + size) return false
    if (inLandingView(x, z) || inGateKeep(x, z, size + 1)) return false
    for (const f of fences) if (Math.hypot(x - f.center.x, z - f.center.z) < f.radius + C.fenceClear + size) return false
    for (const o of obstacles) if (Math.hypot(x - o.x, z - o.z) < o.r + C.clear + size) return false
    for (const c of clusters) if (Math.hypot(x - c.x, z - c.z) < config.crystals.spread + C.clear + size) return false
    for (const p of props) if (Math.hypot(x - p.x, z - p.z) < p.s * 0.6 + C.clear + size) return false
    for (const q of list) if (Math.hypot(x - q.x, z - q.z) < q.foot + size + 3) return false
    return true
  }
  const pickKind = (x, z, not) => {
    const order = KINDS.map((k, i) => [i, r()]).sort((a, b) => a[1] - b[1]).map((a) => a[0])
    for (const k of order) {
      if (not.includes(k)) continue
      if (list.some((q) => q.k === k && Math.hypot(q.x - x, q.z - z) < C.neighbor)) continue
      return k
    }
    return -1
  }
  const place = (cx, cz, ring, n, d0, d1, tint) => {
    const here = []
    for (let tries = 0; tries < 400 && here.length < n; tries++) {
      const a = r() * TAU
      const d = d0 + (d1 - d0) * r()
      const x = cx + Math.sin(a) * d
      const z = cz - Math.cos(a) * d
      const k = pickKind(x, z, here.map((q) => q.k))
      if (k < 0) continue
      const K = C.kinds[KINDS[k]]
      const s = K.size[0] + (K.size[1] - K.size[0]) * r()
      if (!free(x, z, K.foot * s + 0.3)) continue
      const elem = ring > 0 ? config.elements.rings.indexOf(elementOf(ring)) : -1
      const it = { kind: KINDS[k], k, x, z, y: groundAt(x, z), yaw: r() * TAU, s, lean: (r() - 0.5) * 2 * K.lean, seed: r(), keep: r(), elem, tint, ring, foot: K.foot * s }
      it.light = { x, y: it.y + K.lightY * s, z }
      it.pool = K.pool * s * C.pools.radius
      list.push(it)
      here.push(it)
    }
  }
  for (const s of sectors) {
    if (s.ring === 0) continue
    const c = padCenter(s.ring, s.slice)
    const n = C.perSector[0] + Math.floor(r() * (C.perSector[1] - C.perSector[0] + 1))
    place(c.x, c.z, s.ring, n, C.ring[0], C.ring[1], actOf(s.level) - 1)
  }
  const g = C.gate[0] + Math.floor(r() * (C.gate[1] - C.gate[0] + 1))
  place(0, 0, 0, g, C.gateRing[0], C.gateRing[1], 5)
  PLAN = { list, legs }
  return PLAN
}

// The circles you (and the rabbit, the jester, jumps, flights and the walkthrough) never stand in.
export const installBlockers = () => installPlan().list.map((q) => ({ x: q.x, z: q.z, r: q.foot, soft: 1 })) // (soft: the big jester may juggle near one: it is no machine)

// ── THE FRAME: which installations the GPU gets ─────────────────────────
// One pack a kind: aP (x, y, z, turn), aS (size, lean, seed, element), aT
// (tint, glow, its lamp's height, unused); set st.camX, st.camZ, st.share,
// then stepInstalls(st): it repacks only after a `repack` walk or a share change.
export function createInstalls(plan = installPlan()) {
  const packs = KINDS.map((name) => {
    const items = plan.list.filter((q) => q.kind === name)
    const cap = Math.max(1, items.length)
    return { name, list: items, cap, aP: new Float32Array(cap * 4), aS: new Float32Array(cap * 4), aT: new Float32Array(cap * 4), count: 0, version: 0 }
  })
  const st = { packs, camX: 0.5, camZ: 0.5, share: 1, lastX: 1e9, lastZ: 1e9, lastShare: -1 }
  st.camX = 0
  st.camZ = 0
  return st
}
export function stepInstalls(st) {
  const C = I()
  const dx = st.camX - st.lastX
  const dz = st.camZ - st.lastZ
  if (dx * dx + dz * dz < C.repack * C.repack && st.share === st.lastShare) return 0
  st.lastX = st.camX
  st.lastZ = st.camZ
  st.lastShare = st.share
  const R2 = C.range * C.range
  for (let k = 0; k < st.packs.length; k++) {
    const pk = st.packs[k]
    const list = pk.list
    let n = 0
    for (let i = 0; i < list.length; i++) {
      const q = list[i]
      if (q.keep >= st.share) continue
      const ex = q.x - st.camX
      const ez = q.z - st.camZ
      if (ex * ex + ez * ez > R2) continue
      const j = n * 4
      pk.aP[j] = q.x
      pk.aP[j + 1] = q.y
      pk.aP[j + 2] = q.z
      pk.aP[j + 3] = q.yaw
      pk.aS[j] = q.s
      pk.aS[j + 1] = q.lean
      pk.aS[j + 2] = q.seed
      pk.aS[j + 3] = q.elem
      pk.aT[j] = q.tint
      pk.aT[j + 1] = C.glow
      pk.aT[j + 2] = 0
      pk.aT[j + 3] = 0
      n++
    }
    pk.count = n
    pk.version++
  }
  return 1
}

// ── THE SAND'S LIGHT POOLS (fixed uniform slots) ────────────────────────
export const POOL_SLOTS = config.installs.pools.slots
const hex = (h) => {
  const n = parseInt(h.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}
export const POOL_UNIFORMS = {
  uPool: { value: new Float32Array(POOL_SLOTS * 4) }, // x, z, radius (m), strength (0: none)
  uPoolCol: { value: new Float32Array(POOL_SLOTS * 4) }, // its warm color (r, g, b), unused
}
export function createPools(plan = installPlan()) {
  const list = plan.list
  const col = new Float32Array(list.length * 3)
  list.forEach((q, i) => col.set(hex(config.installs.tints[q.tint]), i * 3))
  const st = { list, col, d2: new Float64Array(list.length), taken: new Uint8Array(list.length), camX: 0.5, camZ: 0.5, count: POOL_SLOTS, keep: 1, now: 0.5 }
  st.camX = 0
  st.camZ = 0
  st.now = 0
  return st
}
// One frame: set st.camX, st.camZ, st.count (the quality's pools), st.keep (1; less in the final shot), then stepPools(st).
export function stepPools(st, u = POOL_UNIFORMS) {
  const P = I().pools
  const list = st.list
  const n = list.length
  for (let i = 0; i < n; i++) {
    const q = list[i]
    const dx = q.x - st.camX
    const dz = q.z - st.camZ
    st.d2[i] = dx * dx + dz * dz
    st.taken[i] = 0
  }
  const pool = u.uPool.value
  const col = u.uPoolCol.value
  const count = Math.min(POOL_SLOTS, st.count)
  // the nearest `count` in range (nearest first), then the next one's distance: a pool fades out as it is about to lose its slot
  const R2 = P.range * P.range
  let used = 0
  for (let s = 0; s < count; s++) {
    let best = -1
    let bd = R2
    for (let i = 0; i < n; i++) {
      if (st.taken[i] === 1 || st.d2[i] >= bd) continue
      bd = st.d2[i]
      best = i
    }
    if (best < 0) break
    st.taken[best] = 1
    used++
  }
  let next = P.range
  {
    let bd = R2
    for (let i = 0; i < n; i++) if (st.taken[i] === 0 && st.d2[i] < bd) bd = st.d2[i]
    next = Math.sqrt(bd)
  }
  let s = 0
  for (let i = 0; i < n && s < POOL_SLOTS; i++) {
    if (st.taken[i] === 0) continue
    const q = list[i]
    const d = Math.sqrt(st.d2[i])
    const far = Math.max(0, Math.min(1, (P.range - d) / (P.range - P.fadeFrom)))
    const rank = Math.max(0, Math.min(1, (next - d) / P.rankFade))
    const j = s * 4
    pool[j] = q.x
    pool[j + 1] = q.z
    pool[j + 2] = q.pool
    pool[j + 3] = P.strength * far * rank * st.keep
    col[j] = st.col[i * 3]
    col[j + 1] = st.col[i * 3 + 1]
    col[j + 2] = st.col[i * 3 + 2]
    s++
  }
  for (; s < POOL_SLOTS; s++) pool[s * 4 + 3] = 0
  return used
}

// ── THEIR LIGHT: one light each (registered once; the nearest lights win the fixed slots) ──
export function installLights(plan = installPlan()) {
  const L = I().light
  return plan.list.map((q) => makeLight({ x: q.light.x, y: q.light.y, z: q.light.z, color: config.installs.tints[q.tint], strength: L.strength, reach: L.reach, phase: q.seed * TAU, on: true }))
}
void pointAt
