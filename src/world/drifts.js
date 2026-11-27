import config from '../game.config.js'
import { makeSectors } from '../sectors/sectors.js'
import { SPINE_IDS } from '../beam/spine.js'
import { LAST, STOPS, branchLayouts } from '../beam/branch.js'
import { pulleyLayout, switchboardLayout, turntableLayout } from '../levels/layout.js'
import { cradleLayout, processorLayout } from '../levels/gateLayout.js'
import { runStoneLayout, wingStoneLayout, workbenchLayout } from '../levels/powerLayout.js'
import { FENCED, fenceAt } from '../levels/gates/fences.js'
import { groundAt, groundInto } from './ground.js'

// (Run 18) THE SAND DRIFTS AND THE CONTACT SHADOWS, in plain JavaScript
// (the Node tests run it; its frame update has no garbage).
// Every machine, lantern, stone, relay mast and the Gate column's foot has
// a FOOTPRINT: a rounded rectangle on the sand, worked out once from the
// layouts (the same pieces the big map outlines). While a machine is drawn
// (its scene switches its footprints on: useLanterns.js lightsOn, or
// footOn), its footprint fades in (contact.fade seconds) and
//  • the sand banks up against it: a soft skirt (contact.width wide) of
//    its drift height (15 to 25 cm by kind) round its base. It is part of
//    the sand's height: sandAt here (you, the rabbit and the jester stand
//    on it) and the sand's vertex shader (Sand.jsx, from the slots below)
//    agree; the machines' pieces stand on groundAt and sink into it
//  • the sand darkens softly under and round it, a little more on the side
//    away from the light above (Sand.jsx, from the slots)
// THE SLOTS: each frame the contact.slots nearest footprints that show go
// into fixed uniforms (never a changing count), and the nearest
// contact.spots crystal clusters get a small soft dark spot.

const S = () => config.contact
// one footprint: middle (x, z), its turn (radians), half sizes (meters) and corner radius, its drift height and shadow (0..1), what it is
function rect(kind, cx, cz, turn, hw, hd, r) {
  const C = S()
  const f = { kind, x: 0.5, z: 0.5, turn: 0.5, c: 0.5, s: 0.5, hw: 0.5, hd: 0.5, r: 0.5, drift: 0.5, shadow: 0.5, on: 0, k: 0, d2: 0.5 }
  f.x = cx
  f.z = cz
  f.turn = turn
  f.c = Math.cos(turn)
  f.s = Math.sin(turn)
  f.hw = Math.max(0.1, hw)
  f.hd = Math.max(0.1, hd)
  f.r = Math.min(r, f.hw, f.hd)
  f.drift = C.drift[kind]
  f.shadow = C.shadow[kind]
  return f
}
// the rectangle (in the machine's own frame) round its foot points within map.big.footReach of its middle (as the big map outlines it: Addresses' rods and the processor's run far off)
function machineRect(kind, center, turn, foot) {
  const C = S()
  const R2 = config.map.big.footReach ** 2
  const c = Math.cos(turn)
  const s = Math.sin(turn)
  let x0 = Infinity
  let x1 = -Infinity
  let z0 = Infinity
  let z1 = -Infinity
  for (const p of foot) {
    const dx = p.x - center.x
    const dz = p.z - center.z
    if (dx * dx + dz * dz > R2) continue
    const lx = dx * c - dz * s
    const lz = dx * s + dz * c
    x0 = Math.min(x0, lx)
    x1 = Math.max(x1, lx)
    z0 = Math.min(z0, lz)
    z1 = Math.max(z1, lz)
  }
  if (!Number.isFinite(x0)) return null
  const mx = (x0 + x1) / 2
  const mz = (z0 + z1) / 2
  // back to the world (the inverse turn)
  const wx = center.x + mx * c + mz * s
  const wz = center.z - mx * s + mz * c
  return rect(kind, wx, wz, turn, (x1 - x0) / 2, (z1 - z0) / 2, C.corner)
}
const lanternRect = (l) => rect('lantern', l.x, l.z, 0, config.lantern.footRadius * config.lantern.size * 1.3, config.lantern.footRadius * config.lantern.size * 1.3, 1)

// Every footprint, in groups (one group a machine: itself and its
// lanterns), each group findable by its first lantern (useLanterns.js) or
// its key (footOn).
function build() {
  const sectors = makeSectors()
  const at = (id) => sectors.find((s) => s.id === id).center
  const lays = branchLayouts(sectors)
  const groups = []
  const add = (key, kind, lay, foot, center = lay.center) => {
    const g = []
    const m = machineRect(kind, center, lay.turn ?? 0, foot)
    if (m) g.push(m)
    for (const l of lay.lanterns ?? []) g.push(lanternRect(l))
    g.key = key
    g.lantern = lay.lanterns?.[0] ?? null
    groups.push(g)
  }
  const sb = switchboardLayout(at(SPINE_IDS.switchboard))
  add('switchboard', 'machine', sb, sb.panel.foot, sb.panel)
  const pa = pulleyLayout(at(SPINE_IDS.A))
  add('A', 'machine', pa, [...pa.plinth.foot, ...pa.shelf.foot, ...pa.back.foot, ...pa.dial.pedestal.foot])
  for (const [key, which] of [['B', SPINE_IDS.B], ['C', SPINE_IDS.C]]) {
    const t = turntableLayout(at(which))
    add(key, 'machine', t, [...t.drum.foot, ...t.dial.pedestal.foot])
  }
  for (const k of STOPS) if (k !== LAST) add(k, 'machine', lays.stops[k], lays.stops[k].foot)
  add('prism', 'mast', lays.prism, lays.prism.foot)
  for (const [id, r] of Object.entries(lays.relays)) add(id, 'mast', r, r.blockers.flatMap((b) => [{ x: b.x - b.r, z: b.z }, { x: b.x + b.r, z: b.z }, { x: b.x, z: b.z - b.r }, { x: b.x, z: b.z + b.r }]))
  add('processor', 'machine', processorLayout(), processorLayout().foot)
  add('cradle', 'stone', cradleLayout(), cradleLayout().foot)
  add('workbench', 'machine', workbenchLayout(), workbenchLayout().foot)
  add('runStone', 'stone', runStoneLayout(lays), runStoneLayout(lays).foot)
  add('wingStone', 'stone', wingStoneLayout(lays), wingStoneLayout(lays).foot)
  // (Run 20) the sector gates' machines (their fences' posts stand sunk in the sand: no footprint each)
  for (const k of FENCED) add(`fence:${k}`, 'machine', fenceAt(k).machine, fenceAt(k).machine.foot)
  // the Gate column's foot: always there
  const R = config.world.gate.radius
  const col = [rect('column', 0, 0, 0, R, R, R)]
  col.key = 'gate'
  col.lantern = null
  col[0].on = 1
  col[0].k = 1
  groups.push(col)
  return groups
}

export const FOOT_GROUPS = build()
export const FOOTPRINTS = FOOT_GROUPS.flat()
const BY_KEY = new Map(FOOT_GROUPS.map((g) => [g.key, g]))
// a machine's footprints by its first lantern's spot (useLanterns.js); null if none
export function footGroupAt(l) {
  if (!l) return null
  for (const g of FOOT_GROUPS) if (g.lantern && Math.abs(g.lantern.x - l.x) < 1e-6 && Math.abs(g.lantern.z - l.z) < 1e-6) return g
  return null
}
export const footGroup = (key) => BY_KEY.get(key) ?? null
// a group shown or not (an indexed loop: no garbage)
export function groupOn(g, on) {
  if (!g) return
  for (let i = 0; i < g.length; i++) g[i].on = on ? 1 : 0
}
export const footOn = (key, on) => groupOn(BY_KEY.get(key), on)
// (the tests, and the shots of the whole world) every footprint shown at once
export function allFootprintsOn(on = true) {
  for (const f of FOOTPRINTS) {
    f.on = on || f.kind === 'column' ? 1 : 0
    f.k = f.on
  }
}

// a rounded rectangle's signed distance (meters: < 0 inside), at (x, z)
export function footDistance(f, x, z) {
  const dx = x - f.x
  const dz = z - f.z
  const lx = Math.abs(dx * f.c - dz * f.s) - (f.hw - f.r)
  const lz = Math.abs(dx * f.s + dz * f.c) - (f.hd - f.r)
  const ox = Math.max(lx, 0)
  const oz = Math.max(lz, 0)
  return Math.sqrt(ox * ox + oz * oz) + Math.min(Math.max(lx, lz), 0) - f.r
}
// a drift's height at signed distance d from its base (meters), for drift height h
export function driftProfile(d, h, w = S().width) {
  if (d <= 0) return h
  if (d >= w) return 0
  const t = d / w
  const q = 1 - t * t * (3 - 2 * t)
  return h * q * q
}
// The drifts' height here (meters over groundAt): the highest skirt of every footprint shown.
export function driftAt(x, z) {
  const w = S().width
  let h = 0
  for (let i = 0; i < FOOTPRINTS.length; i++) {
    const f = FOOTPRINTS[i]
    if (f.k <= 0) continue
    const dx = x - f.x
    const dz = z - f.z
    const reach = Math.max(f.hw, f.hd) + w
    if (dx * dx + dz * dz > reach * reach) continue
    const v = driftProfile(footDistance(f, x, z), f.drift * f.k, w)
    if (v > h) h = v
  }
  return h
}
// THE SAND YOU STAND ON (meters): the height function and the drifts (the
// same the sand's shader raises from the slots).
export const sandAt = (x, z) => groundAt(x, z) + driftAt(x, z)
// (the frame's: reads p.x, p.z, writes p.y; garbage free, the same as sandAt)
export function sandInto(p) {
  groundInto(p)
  const x = p.x
  const z = p.z
  const w = config.contact.width
  let h = 0
  for (let i = 0; i < FOOTPRINTS.length; i++) {
    const f = FOOTPRINTS[i]
    if (f.k <= 0) continue
    const dx = x - f.x
    const dz = z - f.z
    const reach = Math.max(f.hw, f.hd) + w
    if (dx * dx + dz * dz > reach * reach) continue
    // footDistance and driftProfile, inline
    const lx = Math.abs(dx * f.c - dz * f.s) - (f.hw - f.r)
    const lz = Math.abs(dx * f.s + dz * f.c) - (f.hd - f.r)
    const ox = Math.max(lx, 0)
    const oz = Math.max(lz, 0)
    const d = Math.sqrt(ox * ox + oz * oz) + Math.min(Math.max(lx, lz), 0) - f.r
    const top = f.drift * f.k
    let v = top
    if (d >= w) v = 0
    else if (d > 0) {
      const t = d / w
      const q = 1 - t * t * (3 - 2 * t)
      v = top * q * q
    }
    if (v > h) h = v
  }
  p.y += h
}
// the most a drift ever buries a base (meters)
export const DRIFT_MAX = Math.max(...Object.values(config.contact.drift))

// ── THE SLOTS ───────────────────────────────────────────────────────────
// The uniforms (plain typed arrays, shared by the sand's material): each
// slot (x, z, turn, corner) and (half width, half depth, drift, shadow);
// the crystal spots (x, z, radius, strength).
export const CONTACT_SLOTS = config.contact.slots
export const CONTACT_SPOTS = config.contact.spots
export const CONTACT_UNIFORMS = {
  uFootA: { value: new Float32Array(CONTACT_SLOTS * 4) },
  uFootB: { value: new Float32Array(CONTACT_SLOTS * 4) },
  uSpots: { value: new Float32Array(CONTACT_SPOTS * 4) },
  uContactK: { value: new Float32Array([config.contact.width, config.contact.darken, config.contact.reach, config.contact.lean]) }, // the skirt's width, how dark, how far the shadow reaches, how far it leans from the light
  uContactN: { value: new Float32Array([CONTACT_SLOTS, CONTACT_SPOTS]) }, // (Run 21) how many of them a pixel works out (the quality ladder's footSlots, spotSlots)
}
// the frame's state: set camX, camZ (where you are) and dt, then stepContact(contact)
export const contact = { camX: 0.5, camZ: 10.5, dt: 0.5, taken: new Uint8Array(FOOTPRINTS.length), spotTaken: new Uint8Array(1024), clusters: [] }
// the crystal clusters that get a spot ({ x, z, n }: the crystals' plan), once
export function setClusters(list) {
  contact.clusters = list
  contact.spotTaken = new Uint8Array(Math.max(1, list.length))
}

export function stepContact(st, u = CONTACT_UNIFORMS) {
  const C = config.contact
  const step = st.dt / Math.max(0.05, C.fade)
  const n = FOOTPRINTS.length
  for (let i = 0; i < n; i++) {
    const f = FOOTPRINTS[i]
    f.k = f.on ? Math.min(1, f.k + step) : Math.max(0, f.k - step)
    const dx = f.x - st.camX
    const dz = f.z - st.camZ
    f.d2 = dx * dx + dz * dz
    st.taken[i] = 0
  }
  const A = u.uFootA.value
  const B = u.uFootB.value
  for (let s = 0; s < CONTACT_SLOTS; s++) {
    let best = -1
    let bd = Infinity
    for (let i = 0; i < n; i++) {
      const f = FOOTPRINTS[i]
      if (f.k <= 0 || st.taken[i] === 1 || f.d2 >= bd) continue
      bd = f.d2
      best = i
    }
    const j = s * 4
    if (best < 0) {
      B[j + 2] = 0
      B[j + 3] = 0
      continue
    }
    st.taken[best] = 1
    const f = FOOTPRINTS[best]
    A[j] = f.x
    A[j + 1] = f.z
    A[j + 2] = f.turn
    A[j + 3] = f.r
    B[j] = f.hw
    B[j + 1] = f.hd
    B[j + 2] = f.drift * f.k
    B[j + 3] = f.shadow * f.k
  }
  // the nearest crystal clusters
  const cl = st.clusters
  const P = u.uSpots.value
  for (let i = 0; i < cl.length; i++) st.spotTaken[i] = 0
  for (let s = 0; s < CONTACT_SPOTS; s++) {
    let best = -1
    let bd = Infinity
    for (let i = 0; i < cl.length; i++) {
      if (st.spotTaken[i] === 1) continue
      const dx = cl[i].x - st.camX
      const dz = cl[i].z - st.camZ
      const d2 = dx * dx + dz * dz
      if (d2 >= bd) continue
      bd = d2
      best = i
    }
    const j = s * 4
    if (best < 0 || bd > C.spotRange * C.spotRange) {
      P[j + 3] = 0
      continue
    }
    st.spotTaken[best] = 1
    P[j] = cl[best].x
    P[j + 1] = cl[best].z
    P[j + 2] = C.spotRadius
    P[j + 3] = C.spotDark
  }
}
