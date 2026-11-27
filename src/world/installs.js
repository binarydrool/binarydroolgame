import config from '../game.config.js'
import { DISC, pointAt } from '../sectors/geometry.js'
import { actOf, makeSectors } from '../sectors/sectors.js'
import { allBeamLegs, legDistance } from '../beam/legs.js'
import { nearFenceLine } from '../levels/gates/fences.js'
import { inGateKeep } from '../levels/gateLayout.js'
import { jumpObstacles } from '../sectors/jump.js'
import { crystalPlan, inLandingView } from './crystals.js'
import { inStartView } from '../sectors/start.js'
import { FURNITURE_BLOCKERS } from './furniture.js'
import { groundAt, padCenter, padDist } from './ground.js'
import { elementOf, keepOffLegs, propPlan } from './props.js'
import { makeLight } from './lights.js'
import { rand } from './rand.js'
import { LAMPS, SHAFTS } from './installLamps.js'

// (Run 20) THE LIGHT INSTALLATIONS, in plain JavaScript (the Node tests
// check every one; their frame updates make no garbage), placed once by a
// seeded plan. (Run 21) One by every sector's pad, of one of its act's two
// kinds (installParts.js: built from the act's own machine pieces; no two
// of a kind within `neighbor` m), and 3 pale gold crystal braziers round
// the Gate:
//  • off every pad, off every sector gate's fence line (inside or outside
//    a fenced wedge is fine), off every beam leg (the held loop, the
//    branch, the finale beam) and Act 1's surge paths by legClear past
//    their size, never in the landing spot's view north, off the Gate's
//    machines and the jar's spot, clear of every machine, lantern, stone,
//    relay and the Gate's furniture (the jumps' obstacles), the crystal
//    clusters and the props; on the sand's real height.
//  • each one's light is its act's (warm, tinted: installs.tints), its
//    dressing its ring's element (kelp in Water, rocks in Earth, a
//    jellyfish float in Air, an ember brazier in Fire; none at the Gate).
//  • each breathes slowly: its own seeded breath (breath.seconds, a whole
//    number of breaths per 300 s: the clock's wrap never shows), at most
//    ± breath.amp: its glass, its halos, its light on the machines alike.
// THE FRAME: one instanced draw a kind (Installs.jsx): only those within
// `range` of you, chosen again after a `repack` walk, thinned by the
// quality's share (an instance count). THEIR LIGHT: one light each in the
// lanterns' list (lights.js: the nearest win the 4 fixed slots), no pools.

export const KINDS = Object.keys(config.installs.kinds)
const I = () => config.installs
const TAU = Math.PI * 2
// a seeded breath: radians a second (a whole number of breaths per 300 s), its phase
export function breathOf(seed) {
  const B = I().breath
  const sec = B.seconds[0] + (B.seconds[1] - B.seconds[0]) * ((seed * 7.31) % 1)
  return { rate: (TAU * Math.max(1, Math.round(300 / sec))) / 300, phase: seed * TAU, amp: B.amp }
}
// the main lamp of a kind (the middle of its lamps: its light's place), size 1
const mainLamp = (kind) => {
  const L = LAMPS[kind]
  return L[Math.floor((L.length - 1) / 2)]
}

let PLAN = null
export function installPlan() {
  if (PLAN) return PLAN
  const C = I()
  const sectors = makeSectors()
  const clusters = crystalPlan(sectors, allBeamLegs()).clusters
  const props = Object.values(propPlan(clusters).kinds).flatMap((k) => k.list)
  const legs = keepOffLegs()
  const obstacles = [...jumpObstacles(sectors, FURNITURE_BLOCKERS)]
  const r = rand(2121)
  const list = []
  const free = (x, z, size) => {
    const rr = Math.hypot(x, z)
    if (rr > DISC.edge - 4) return false
    if (padDist(x, z) < config.world.sand.padRadius + 1.5 + size) return false
    if (legDistance(legs, x, z) < C.legClear + size) return false
    if (inLandingView(x, z) || inStartView(x, z) || inGateKeep(x, z, size + 1)) return false // (Run 22: the new start's view too)
    if (nearFenceLine(x, z, C.fenceClear + size)) return false // (Run 21: off every fence's line, inside or out)
    for (const o of obstacles) if (Math.hypot(x - o.x, z - o.z) < o.r + C.clear + size) return false
    for (const c of clusters) if (Math.hypot(x - c.x, z - c.z) < config.crystals.spread + C.clear + size) return false
    for (const p of props) if (Math.hypot(x - p.x, z - p.z) < p.s * 0.6 + C.clear + size) return false
    for (const q of list) if (Math.hypot(x - q.x, z - q.z) < q.foot + size + 3) return false
    return true
  }
  const ofAct = (act) => KINDS.filter((k) => C.kinds[k].act === act)
  const place = (cx, cz, ring, n, d0, d1, tint, kinds, avoidTwins) => {
    const here = []
    for (let tries = 0; tries < 600 && here.length < n; tries++) {
      const a = r() * TAU
      const d = d0 + (d1 - d0) * r()
      const x = cx + Math.sin(a) * d
      const z = cz - Math.cos(a) * d
      // its act's kinds, the one no neighbour has nearby first
      const order = [...kinds].sort((p, q) => list.filter((o) => o.kind === p && Math.hypot(o.x - x, o.z - z) < C.neighbor * 2).length - list.filter((o) => o.kind === q && Math.hypot(o.x - x, o.z - z) < C.neighbor * 2).length || r() - 0.5)
      const kind = order.find((k) => !avoidTwins || !list.some((o) => o.kind === k && Math.hypot(o.x - x, o.z - z) < C.neighbor))
      if (!kind) continue
      const K = C.kinds[kind]
      const s = K.size[0] + (K.size[1] - K.size[0]) * r()
      if (!free(x, z, K.foot * s + 0.3)) continue
      const elem = ring > 0 ? config.elements.rings.indexOf(elementOf(ring)) : -1
      const it = { kind, k: KINDS.indexOf(kind), x, z, y: groundAt(x, z), yaw: r() * TAU, s, lean: (r() - 0.5) * 2 * K.lean, seed: r(), keep: r(), elem, tint, ring, foot: K.foot * s }
      it.breath = breathOf(it.seed)
      // its main lamp in the world (turned, leaned a little: its light's place)
      const [lx, ly, lz] = mainLamp(kind)
      const c = Math.cos(it.yaw)
      const sn = Math.sin(it.yaw)
      it.light = { x: x + (c * lx + sn * lz) * s, y: it.y + ly * s, z: z + (-sn * lx + c * lz) * s }
      list.push(it)
      here.push(it)
    }
  }
  for (const s of sectors) {
    if (s.ring === 0) continue
    const c = padCenter(s.ring, s.slice)
    const act = actOf(s.level)
    place(c.x, c.z, s.ring, C.perSector[0], C.ring[0], C.ring[1], act - 1, ofAct(act), true)
  }
  // the Gate's three braziers, spread round it
  for (let i = 0; i < C.gate[0]; i++) {
    const before = list.length
    for (let tries = 0; tries < 40 && list.length === before; tries++) {
      const a0 = ((i + 0.5) / C.gate[0]) * TAU + (r() - 0.5) * 1.2
      const d = C.gateRing[0] + (C.gateRing[1] - C.gateRing[0]) * r()
      place(Math.sin(a0) * d, -Math.cos(a0) * d, 0, 1, 0, 2, 5, ofAct(0), false)
    }
  }
  PLAN = { list, legs }
  return PLAN
}

// The circles you (and the rabbit, the jester, jumps, flights and the walkthrough) never stand in.
export const installBlockers = () => installPlan().list.map((q) => ({ x: q.x, z: q.z, r: q.foot, soft: 1 })) // (soft: the big jester may juggle near one: it is no machine)

// ── THE FRAME: which installations the GPU gets ─────────────────────────
// One pack a kind: aP (x, y, z, turn), aS (size, lean, seed, element), aT
// (tint, glow, its breath: radians a second, its phase); set st.camX, st.camZ, st.share,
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
      pk.aT[j + 2] = q.breath.rate
      pk.aT[j + 3] = q.breath.phase
      n++
    }
    pk.count = n
    pk.version++
  }
  return 1
}

// ── (Run 21) THEIR HALOS AND SHAFTS, placed once (Installs.jsx: one draw each, static) ──
// a point of an installation's own frame (size 1) into the world, as its vertex shader puts it: sized, leaned, turned, sunk
function worldOf(q, lx, ly, lz) {
  const s = q.s
  let x = lx * s
  let y = ly * s
  let z = lz * s
  const cl = Math.cos(q.lean)
  const sl = Math.sin(q.lean)
  const y2 = y * cl - z * sl
  z = y * sl + z * cl
  y = y2
  const c = Math.cos(q.yaw)
  const sn = Math.sin(q.yaw)
  return { x: q.x + c * x + sn * z, y: q.y + y - I().sink * s, z: q.z - sn * x + c * z }
}
const rgb = (h) => {
  const n = parseInt(h.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}
// every lamp's halo: aP (x, y, z, size), aC (r, g, b, its breath's phase), aRate
export function haloList(plan = installPlan()) {
  const S = I().sprite
  const items = plan.list.flatMap((q) => LAMPS[q.kind].map((l) => ({ q, l })))
  const aP = new Float32Array(items.length * 4)
  const aC = new Float32Array(items.length * 4)
  const aRate = new Float32Array(items.length)
  items.forEach(({ q, l }, i) => {
    const w = worldOf(q, l[0], l[1], l[2])
    aP.set([w.x, w.y, w.z, l[3] * q.s * S.size], i * 4)
    aC.set([...rgb(I().tints[q.tint]), q.breath.phase], i * 4)
    aRate[i] = q.breath.rate
  })
  return { n: items.length, aP, aC, aRate, items }
}
// every soft shaft: aO (origin, length), aD (direction, radius), aC (r, g, b, phase), aB (breath rate, strength)
export function shaftList(plan = installPlan()) {
  const S = I().shaft
  const items = plan.list.filter((q) => SHAFTS[q.kind])
  const n = Math.max(1, items.length)
  const aO = new Float32Array(n * 4)
  const aD = new Float32Array(n * 4)
  const aC = new Float32Array(n * 4)
  const aB = new Float32Array(n * 2)
  items.forEach((q, i) => {
    const H = SHAFTS[q.kind]
    const o = worldOf(q, H.x, H.y, H.z)
    const tip = worldOf(q, H.x + H.dx, H.y + H.dy, H.z + H.dz)
    const d = [tip.x - o.x, tip.y - o.y, tip.z - o.z]
    const len = Math.hypot(...d) || 1
    aO.set([o.x, o.y, o.z, H.length * q.s], i * 4)
    aD.set([d[0] / len, d[1] / len, d[2] / len, H.radius * q.s], i * 4)
    aC.set([...rgb(I().tints[q.tint]), q.breath.phase], i * 4)
    aB.set([q.breath.rate, S.strength], i * 2)
  })
  return { n: items.length, aO, aD, aC, aB, items }
}

// ── THEIR LIGHT: one light each (registered once; the nearest lights win the fixed slots), breathing ──
export function installLights(plan = installPlan()) {
  const L = I().light
  return plan.list.map((q) => makeLight({ x: q.light.x, y: q.light.y, z: q.light.z, color: config.installs.tints[q.tint], strength: L.strength, reach: L.reach, phase: q.breath.phase, on: true, breath: q.breath })) // (Run 21: it breathes with its lamp, never flickers)
}
void pointAt
