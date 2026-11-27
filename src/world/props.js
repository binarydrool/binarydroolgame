import config from '../game.config.js'
import { nearFenceLine } from '../levels/gates/fences.js'
import { DISC, pointAt } from '../sectors/geometry.js'
import { makeSectors } from '../sectors/sectors.js'
import { SPINE_IDS } from '../beam/spine.js'
import { allBeamLegs, legDistance } from '../beam/legs.js'
import { finaleGeometry } from '../levels/finale.js'
import { inLandingView } from './crystals.js'
import { inStartView } from '../sectors/start.js'
import { groundAt, padDist } from './ground.js'
import { rand } from './rand.js'

// (Run 18) THE FOUR ELEMENTS' PROPS, in plain JavaScript (the Node tests
// check every one: on the sand, off every pad, every beam leg, the surges
// and the landing view; its frame update has no garbage).
// One element a ring: Ring 1 (outer) WATER, Ring 2 EARTH, Ring 3 AIR,
// Ring 4 (inner) FIRE (config.elements.rings). The machines keep their
// act's look; the element dresses the land between them. Every prop kind
// is ONE instanced draw with a fixed pool (world/Props.jsx); placed here
// once, seeded (the same every visit), and only those within
// elements.range of you are handed to the GPU (stepProps: a few times a
// walk, never a frame's garbage), thinned by the quality ladder's share
// (an instance count).
//  water  kelp (swaying, taller than the grass), shells, small coral heads
//  earth  boulders and rock outcrops, fossil spirals, old roots half in the sand
//  air    vents in the sand (rising bubble columns), drifting jellyfish
//  fire   hot vents (heat shimmer, sparks), charred rocks
// Their life (current motes, silt, bubbles, shimmer, sparks) is the
// particle pool's (elementEmitters).

const TAU = Math.PI * 2
const E = () => config.elements
export const ELEMENTS = ['water', 'earth', 'air', 'fire']
// the element of ring `ring` (1 outer .. 4 inner; 0 the Gate: none)
export const elementOf = (ring) => (ring >= 1 && ring <= 4 ? config.elements.rings[ring - 1] : null)
// the ring a radius is in (1 outer .. 4 inner; 0 the Gate's area)
export function ringAt(r) {
  if (r < DISC.gateR) return 0
  const k = Math.min(DISC.rings - 1, Math.floor((r - DISC.gateR) / DISC.ringW))
  return DISC.rings - k
}

// Every segment props keep off (meters, on the sand's map): every beam's
// legs (the held loop's, the branch's, the finale beam's level leg) and
// Act 1's surge paths.
export function keepOffLegs() {
  const legs = allBeamLegs().map((l) => ({ ax: l.ax, az: l.az, bx: l.bx, bz: l.bz }))
  const g = finaleGeometry()
  legs.push({ ax: g.from.x, az: g.from.z, bx: g.crown.x, bz: g.crown.z })
  const sectors = makeSectors()
  const c = (id) => sectors.find((s) => s.id === id).center
  for (const [a, b] of [[SPINE_IDS.switchboard, SPINE_IDS.A], [SPINE_IDS.A, SPINE_IDS.B], [SPINE_IDS.A, SPINE_IDS.C], [SPINE_IDS.B, SPINE_IDS.switchboard], [SPINE_IDS.C, SPINE_IDS.switchboard]]) legs.push({ ax: c(a).x, az: c(a).z, bx: c(b).x, bz: c(b).z })
  return legs
}

// Is (x, z) free for a prop of this size (meters)?
export function propFree(x, z, size, legs, clusters) {
  const P = E()
  const r = Math.hypot(x, z)
  if (r < DISC.gateR + 2 || r > DISC.edge - 3) return false
  if (padDist(x, z) < config.world.sand.padRadius + P.padClear + size) return false
  if (legDistance(legs, x, z) < P.clear + size) return false
  if (inLandingView(x, z)) return false
  if (nearFenceLine(x, z, P.fenceClear + size)) return false // (Run 21: off every sector gate's fence line)
  for (const c of clusters) if (Math.hypot(c.x - x, c.z - z) < config.crystals.spread + 0.8 + size) return false
  return true
}

// A random spot in ring `ring`'s band (uniform by area).
function spotIn(ring, r) {
  const k = DISC.rings - ring
  const r0 = DISC.gateR + k * DISC.ringW + 1
  const r1 = r0 + DISC.ringW - 2
  return pointAt(r() * TAU, Math.sqrt(r0 * r0 + (r1 * r1 - r0 * r0) * r()))
}

// THE PLAN: every prop of every kind ({ kind: { list: [{ x, y, z, yaw, s, tilt, h, seed, keep }] } }), once.
let plan = null
export function propPlan(clusters = []) {
  if (plan) return plan
  const P = E()
  const legs = keepOffLegs()
  const r = rand(1818)
  const kinds = {}
  for (const [name, K] of Object.entries(P.props)) {
    const ring = P.rings.indexOf(K.element) + 1
    const list = []
    const lerp = (a, b, t) => a + (b - a) * t
    const clump = K.clump ?? 1
    for (let tries = 0; tries < K.count * 30 && list.length < K.count; tries++) {
      const c = spotIn(ring, r)
      const n = clump > 1 ? 1 + Math.floor(r() * clump) : 1
      for (let j = 0; j < n && list.length < K.count; j++) {
        const a = r() * TAU
        const d = j === 0 ? 0 : Math.sqrt(r()) * (K.clumpSpread ?? 1)
        const x = c.x + Math.cos(a) * d
        const z = c.z + Math.sin(a) * d
        const s = lerp(K.size[0], K.size[1], r() * r())
        if (!propFree(x, z, s * (K.footShare ?? 0.6), legs, clusters)) continue
        if (K.spacing && list.some((q) => Math.hypot(q.x - x, q.z - z) < (q.s + s) * K.spacing)) continue
        const h = K.height ? lerp(K.height[0], K.height[1], r()) : s
        list.push({ x, z, y: groundAt(x, z), yaw: r() * TAU, s, tilt: (r() - 0.5) * 2 * (K.tilt ?? 0), h, seed: r(), keep: r() })
      }
    }
    // (Run 22) the start's view toward the Gate kept clear: the props in it are left out after the plan (so every other prop stands where it did)
    kinds[name] = { name, element: K.element, ring, list: list.filter((q) => !inStartView(q.x, q.z)) }
  }
  plan = { kinds, legs, counts: (x, z) => countNear(kinds, x, z) }
  return plan
}
function countNear(kinds, x, z) {
  const R2 = E().range ** 2
  return Object.values(kinds)
    .map((k) => `${k.name} ${k.list.filter((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < R2).length}`)
    .join(', ')
}

// ── THE FRAME: which props the GPU gets ─────────────────────────────────
// One pack a kind: its GPU arrays (aP: x, y, z, yaw; aS: size, height,
// tilt, seed), its live count, a version the scene uploads on. Set
// st.camX, st.camZ, st.share (the quality's share), then stepProps(st):
// it repacks only after you have walked elements.repack meters (or the
// share changed).
export function createProps(p = propPlan()) {
  const packs = Object.values(p.kinds).map((k) => ({ name: k.name, list: k.list, cap: k.list.length, aP: new Float32Array(Math.max(1, k.list.length) * 4), aS: new Float32Array(Math.max(1, k.list.length) * 4), count: 0, version: 0 }))
  const st = { packs, camX: 0.5, camZ: 0.5, share: 1, lastX: 1e9, lastZ: 1e9, lastShare: -1 }
  st.camX = 0
  st.camZ = 0
  return st
}
export function stepProps(st) {
  const P = E()
  const dx = st.camX - st.lastX
  const dz = st.camZ - st.lastZ
  if (dx * dx + dz * dz < P.repack * P.repack && st.share === st.lastShare) return 0
  st.lastX = st.camX
  st.lastZ = st.camZ
  st.lastShare = st.share
  const R2 = P.range * P.range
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
      pk.aS[j + 1] = q.h
      pk.aS[j + 2] = q.tilt
      pk.aS[j + 3] = q.seed
      n++
    }
    pk.count = n
    pk.version++
  }
  return 1
}

// ── THEIR LIFE: the particle pool's emitters (registered once) ──────────
// { kind (particles.js KIND name), x, y, z, dx, dy, dz, spread, color, strength, size }
export function elementEmitters(p = propPlan()) {
  const P = E()
  const L = P.life
  const out = []
  const r = rand(2727)
  // water: slow current motes drifting along the ring; earth: silt falling
  for (const [el, n] of [['water', L.currents], ['earth', L.silt]]) {
    const ring = P.rings.indexOf(el) + 1
    const legs = p.legs
    for (let i = 0, tries = 0; i < n && tries < n * 40; tries++) {
      const c = spotIn(ring, r)
      if (!propFree(c.x, c.z, 2, legs, [])) continue
      i++
      const a = Math.atan2(c.x, -c.z) + Math.PI / 2 // round the ring (clockwise)
      if (el === 'water') out.push({ kind: 'drift', x: c.x, y: 0.4, z: c.z, dx: Math.sin(a) * L.currentSpeed, dy: 0.02, dz: -Math.cos(a) * L.currentSpeed, spread: L.spread, color: L.currentColor, strength: 1, size: 1 })
      else out.push({ kind: 'drift', x: c.x, y: L.siltFrom, z: c.z, dx: 0.03, dy: -L.siltSpeed, dz: 0.02, spread: L.spread, color: L.siltColor, strength: 0.8, size: 1.3 })
    }
  }
  // air: a bubble column out of every vent
  for (const v of p.kinds.vent?.list ?? []) out.push({ kind: 'bubble', x: v.x, y: v.y + 0.05, z: v.z, dx: 0, dy: 1, dz: 0, spread: v.s * 0.35, color: config.particles.bubble.color, strength: L.ventBubbles, size: 1 })
  // fire: every hot vent puffs heat shimmer and sparks
  for (const v of p.kinds.hotVent?.list ?? []) {
    out.push({ kind: 'steam', x: v.x, y: v.y + v.s * 0.5, z: v.z, dx: 0, dy: 1, dz: 0, spread: 0.25, color: L.shimmerColor, strength: L.shimmer, size: 1.2 })
    out.push({ kind: 'spark', x: v.x, y: v.y + v.s * 0.55, z: v.z, dx: 0, dy: 1, dz: 0, spread: 0.6, color: L.sparkColor, strength: L.sparks, size: 0.8 })
  }
  return out
}
