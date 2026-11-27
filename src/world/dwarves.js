import config from '../game.config.js'
import { JB, POSE } from './critters.js'
import { sandInto } from './drifts.js'
import { DISC } from '../sectors/geometry.js'

const DISC_EDGE = DISC.edge
// (Run 22) the sand's height through a scratch of the player's foot's own shape (sandInto sees one shape more, never a new one: megamorphic code boxes numbers)
const FOOT = { x: 0.5, z: 0.5, y: 0.5 }

// (Run 20) THE LITTLE DWARF JESTERS, one at each sector gate, in plain
// JavaScript (the Node tests run them; their frame makes no garbage). Each
// is the big jester's skeleton family (critters.js JB, POSE: the same 25
// bones, the same pose array), scaled down (about 0.9 m) and restyled
// (dwarfParts.js: his own motley, his cap, his prop). Every number a frame
// changes lives in his own fields.
//  idle    he stands by the arch tapping a foot, looks at you as you come
//          near (within dwarves.look), waves a little once (within wave),
//          and plays with his prop: a little drum, a lute, a hand bell, a
//          lantern held up, a big brass key ring jingling, three balls
//          juggled, a nap leaning on the arch (he wakes as you come within
//          wake), a tiny book read
//  bow     you solved his gate: he bows...
//  walk    ...then steps aside...
//  sit     ...and sits down on the sand by his gate machine, legs out,
//          leaning back on his hands (Run 21: no stool; a solved gate's jester
//          is found sitting there), waiting to be collected
//  (Run 22) hop    you click him: he hops up and waves...
//  (Run 22) follow ...and follows you from then on (followDwarf): his own
//          place in the parade behind you and to one side, out of every keep
//          out, never under the center dot, sitting on the sand when you
//          stop; after a jump or a flight he pops in near his place, out of
//          view. Hidden in a close view and the final shot (Fences.jsx).
// Never in a beam (he stands outside the fence, 30 m and more from every
// held loop leg: tested), never saved.
export const PROPS = ['drum', 'lute', 'bell', 'lantern', 'keys', 'juggle', 'nap', 'book']
export const CAPS = ['three', 'two', 'floppy', 'crown']
const TAU = Math.PI * 2
const I = Object.fromEntries(Object.entries(JB).map(([k, v]) => [k, v * 3]))
// the dwarf's own bone places (meters: the big jester's bones, his proportions: short legs, a big head)
export const DWARF_BONES = [
  ['root', -1, 0, 0, 0],
  ['pelvis', 0, 0, 0.3, 0],
  ['chest', 1, 0, 0.36, 0],
  ['neck', 2, 0, 0.53, 0],
  ['head', 3, 0, 0.56, 0],
  ['capL', 4, -0.045, 0.71, 0],
  ['capC', 4, 0, 0.73, 0],
  ['capR', 4, 0.045, 0.71, 0],
  ['shoulderL', 2, -0.12, 0.51, 0],
  ['elbowL', 8, -0.13, 0.41, 0],
  ['wristL', 9, -0.13, 0.31, 0],
  ['shoulderR', 2, 0.12, 0.51, 0],
  ['elbowR', 11, 0.13, 0.41, 0],
  ['wristR', 12, 0.13, 0.31, 0],
  ['hipL', 1, -0.055, 0.3, 0],
  ['kneeL', 14, -0.055, 0.17, 0],
  ['ankleL', 15, -0.055, 0.045, 0],
  ['hipR', 1, 0.055, 0.3, 0],
  ['kneeR', 17, 0.055, 0.17, 0],
  ['ankleR', 18, 0.055, 0.045, 0],
  ['key', 2, 0, 0.44, -0.11],
  ['wrench', 13, 0.13, 0.28, 0.02],
  ['ball0', 0, 0, 0.55, 0.18],
  ['ball1', 0, 0, 0.55, 0.18],
  ['ball2', 0, 0, 0.55, 0.18],
]

// One dwarf at a gate: fc (levels/gates/fences.js fenceAt), his style (config.dwarves.styles)
export function createDwarf(fc, style) {
  const d = { prop: 0.5, x: 0.5, z: 0.5, y: 0.5, yaw: 0.5, sx: 0.5, sz: 0.5, sy: 0.5, tx: 0.5, tz: 0.5, ty: 0.5, face: 0.5, state: 0, t: 0.5, px: 0.5, pz: 0.5, now: 0.5, dt: 0.5, open: 0, head: 0.5, headUp: 0.5, wave: 0.5, waved: 0, awake: 0.5, near: 0.5, walk: 0.5, bow: 0.5, sit: 0.5, seed: 0.5, shown: 0, lean: 0.5, slot: 0, pyaw: 0.5, eyeX: 0.5, eyeZ: 0.5, lookX: 0.5, lookZ: 0.5, alt: 0.5, lastPX: 0.5, lastPZ: 0.5, still: 0.5, ox: 0.5, oz: 0.5, pad: 0.5, qx: 0.5, qz: 0.5, gx: 0.5, gz: 0.5, pops: 0, walkT: 0.5, hopK: 0.5, hidden: 0 }
  d.prop = PROPS.indexOf(style.prop)
  d.sx = d.x = fc.dwarf.x
  d.sz = d.z = fc.dwarf.z
  d.sy = d.y = fc.dwarf.y
  d.tx = fc.seat.x
  d.tz = fc.seat.z
  d.ty = fc.seat.y
  d.face = fc.dwarf.turn
  d.yaw = fc.dwarf.turn
  d.t = 0
  d.px = 0
  d.pz = 0
  d.now = 0
  d.dt = 0
  d.head = 0
  d.headUp = 0
  d.wave = 0
  d.awake = d.prop === 6 ? 0 : 1
  d.near = 1e3
  d.walk = 0
  d.bow = 0
  d.sit = 0
  d.seed = (fc.center.x * 0.37 + fc.center.z * 0.11) % 1
  d.lean = 0
  d.pyaw = 0
  d.eyeX = 0
  d.eyeZ = 0
  d.lookX = 0
  d.lookZ = 0
  d.alt = 0
  d.lastPX = 0
  d.lastPZ = 0
  d.still = 0
  d.ox = d.x
  d.oz = d.z
  d.pad = config.dwarves.radius
  d.qx = 0
  d.qz = 0
  d.gx = 0
  d.gz = 0
  d.walkT = 0
  d.hopK = 0
  return d
}
// (Run 22) back home at his gate (a reset): standing by it (or sitting, if his gate is open), out of the parade
export function homeDwarf(d, open) {
  d.state = 0
  d.x = d.sx
  d.z = d.sz
  d.y = d.sy
  d.yaw = d.face
  d.sit = 0
  d.walk = 0
  d.hopK = 0
  d.hidden = 0
  d.waved = 0
  d.wave = 0
  if (open) seatDwarf(d)
}
// (Run 22) you clicked him (his gate open, him sitting there): he hops up and waves, then follows (slot: his place in the parade)
export function collectLook(d, slot) {
  if (d.state >= 4) return
  d.state = 4
  d.t = 0
  d.slot = slot
  d.wave = 1e-3
  d.waved = 1
}
// (Run 22) collected in a save: he is already in the parade, popped in near his place by you
export function joinParade(d, slot, px, pz, pyaw) {
  d.state = 5
  d.slot = slot
  d.sit = 0
  d.px = px
  d.pz = pz
  d.pyaw = pyaw
  d.lastPX = px
  d.lastPZ = pz
  paradeSpot(d)
  d.x = d.gx
  d.z = d.gz
  d.ox = d.x
  d.oz = d.z
}
// his gate was already open (a load, a skip): sitting on the sand by the arch
export function seatDwarf(d) {
  d.state = 3
  d.x = d.tx
  d.z = d.tz
  d.y = d.ty
  d.yaw = d.face
  d.sit = 1
  d.bow = 0
  d.walk = 0
  d.awake = 1
}

// One frame: set d.px, d.pz (you), d.now, d.dt, d.open (his gate open: 1), then stepDwarf(d).
export function stepDwarf(d) {
  const D = config.dwarves
  const dt = d.dt
  const dx = d.px - d.x
  const dz = d.pz - d.z
  d.near = Math.sqrt(dx * dx + dz * dz)
  if (d.state === 0 && d.open === 1) {
    d.state = 1
    d.t = 0
  }
  d.t += dt
  if (d.state === 1) {
    // the bow: down and up again
    const u = Math.min(1, d.t / D.bowSeconds)
    d.bow = Math.sin(u * Math.PI)
    if (u >= 1) {
      d.state = 2
      d.t = 0
      d.bow = 0
    }
  } else if (d.state === 2) {
    // a few steps aside, facing the way he goes, then round to face out
    const u = Math.min(1, d.t / D.walkSeconds)
    const e = u * u * (3 - 2 * u)
    d.x = d.sx + (d.tx - d.sx) * e
    d.z = d.sz + (d.tz - d.sz) * e
    d.y = d.sy + (d.ty - d.sy) * e
    d.walk = u < 1 ? 1 : 0
    const go = Math.atan2(d.tx - d.sx, d.tz - d.sz)
    let want = u < 0.85 ? go : d.face
    let da = want - d.yaw
    da = Math.atan2(Math.sin(da), Math.cos(da))
    d.yaw += da * Math.min(1, dt * 6)
    if (u >= 1) {
      d.state = 3
      d.t = 0
      d.walk = 0
    }
  } else if (d.state >= 4) {
    return // (Run 22: collected: followDwarf moves him)
  } else if (d.state === 3) {
    d.sit = Math.min(1, d.sit + dt / D.sitSeconds)
    let da = d.face - d.yaw
    da = Math.atan2(Math.sin(da), Math.cos(da))
    d.yaw += da * Math.min(1, dt * 4)
  }
  // his head turns to you as you come near (never past his shoulder)
  let want = 0
  let up = 0
  if (d.near < D.look && d.awake > 0.5) {
    let a = Math.atan2(dx, dz) - d.yaw
    a = Math.atan2(Math.sin(a), Math.cos(a))
    want = Math.max(-1.1, Math.min(1.1, a))
    up = 0.25
  }
  const k = Math.min(1, dt * 4)
  d.head += (want - d.head) * k
  d.headUp += (up - d.headUp) * k
  // a small wave, once, as you come within reach of it (again once you have gone off)
  if (d.state === 0 && d.waved === 0 && d.near < D.wave && d.awake > 0.5) {
    d.waved = 1
    d.wave = 1e-3
  }
  if (d.near > D.look + 2) d.waved = 0
  if (d.wave > 0) {
    d.wave += dt / 1.6
    if (d.wave >= 1) d.wave = 0
  }
  // the napper: asleep against the arch until you come near
  if (d.prop === 6) {
    const target = d.near < D.wake || d.state > 0 ? 1 : d.near > D.wake + 4 ? 0 : d.awake > 0.5 ? 1 : 0
    d.awake += (target - d.awake) * Math.min(1, dt * 2.5)
  }
}

// His pose (the same array layout as the big jester's: critters.js POSE).
export function dwarfPose(d, out) {
  const D = config.dwarves
  const t = d.now
  const s = d.sit
  const bw = d.bow
  const wk = d.walk
  const idle = d.state === 0 ? 1 : 0
  const prop = d.prop
  const nap = prop === 6 ? 1 - d.awake : 0
  const ph = d.state === 5 ? d.walkT : t * 9 // (Run 22: following, his steps go with the ground he covers)
  const stride = Math.sin(ph) * 0.5 * wk
  // tapping a foot (standing only)
  const tap = Math.max(0, Math.sin((t * TAU) / D.tapEvery)) * (1 - s) * (1 - wk) * (1 - nap) * (1 - bw)
  for (let i = 0; i < out.length; i++) out[i] = 0
  // legs: walking, sitting on the sand (Run 21: thighs forward, legs out straight, one knee a little up), the tap
  out[I.hipL] = -stride - 1.5 * s
  out[I.kneeL] = Math.max(0, Math.sin(ph + 1.3)) * 0.6 * wk + 0.12 * s
  out[I.hipR] = stride - 1.3 * s
  out[I.kneeR] = Math.max(0, Math.sin(ph + 1.3 + Math.PI)) * 0.6 * wk + 0.5 * s
  out[I.ankleR] = -0.35 * tap - 0.15 * s
  out[I.ankleL] = -0.25 * s
  out[POSE.rootY] = 0.02 * Math.abs(Math.cos(ph)) * wk - D.seatDrop * s + D.hop * d.hopK // (Run 22: his hop up once collected)
  // the body: the bow (from the hips), the nap (leaning back on the arch), a little breath
  const breath = Math.sin(t * 1.9 + d.seed * 9) * 0.03
  out[I.pelvis] = 0.85 * bw - 0.18 * nap
  out[I.pelvis + 2] = 0.12 * nap
  out[I.chest] = 0.35 * bw + breath - D.sitLean * s
  // the head: looking at you (or bowed, or nodding off)
  out[I.neck] = 0.3 * bw + 0.35 * nap - d.headUp * 0.3
  out[I.head] = 0.15 * nap + Math.sin(t * 0.8) * 0.04
  out[I.head + 1] = d.head * (1 - nap)
  out[I.head + 2] = 0.25 * nap
  // the arms: hanging, swinging as he walks, the bow's sweep, the wave, and his prop
  let sL = 0.15 * stride
  let sR = -0.15 * stride
  let eL = -0.25
  let eR = -0.25
  let zL = -0.1
  let zR = 0.1
  let wR = 0
  const p = idle * (1 - nap)
  if (prop === 0) {
    // the little drum: both sticks beating on it
    sL += -0.5 * p
    sR += -0.5 * p
    eL += (-0.9 + 0.35 * Math.max(0, Math.sin(t * 9))) * p
    eR += (-0.9 + 0.35 * Math.max(0, Math.sin(t * 9 + Math.PI))) * p
  } else if (prop === 1) {
    // the lute: the left hand on its neck, the right strumming
    sL += -0.7 * p
    eL += -0.9 * p
    zL += 0.35 * p
    sR += -0.35 * p
    eR += (-0.7 + 0.25 * Math.sin(t * 7)) * p
  } else if (prop === 2) {
    // the hand bell: rung up and down now and then
    const ring = Math.max(0, Math.sin(t * 1.3)) * Math.sin(t * 14)
    sR += (-0.9 + 0.25 * ring) * p
    eR += -0.6 * p
    wR = 0.4 * ring * p
  } else if (prop === 3) {
    // the lantern: held up high
    sL += -2.1 * p
    eL += -0.25 * p
  } else if (prop === 4) {
    // the key ring: jingled on his right hand
    sR += -0.6 * p
    eR += (-0.8 + 0.15 * Math.sin(t * 11)) * p
    wR = 0.3 * Math.sin(t * 6) * p
  } else if (prop === 5) {
    // juggling: the hands toss
    const w = t * 5.7
    sL += (-0.75 - 0.18 * Math.sin(w * 1.5)) * p
    sR += (-0.75 - 0.18 * Math.sin(w * 1.5 + Math.PI)) * p
    eL += (-0.7 + 0.18 * Math.sin(w * 1.5)) * p
    eR += (-0.7 + 0.18 * Math.sin(w * 1.5 + Math.PI)) * p
  } else if (prop === 7) {
    // the tiny book: held open in front of him, his head down to read (up when you are near)
    sL += -0.7 * p
    sR += -0.7 * p
    eL += -1.0 * p
    eR += -1.0 * p
    zL += 0.25 * p
    zR -= 0.25 * p
    out[I.neck] += 0.35 * p * (1 - d.headUp * 3)
  } else {
    // the napper: arms folded over his belly
    sL += -0.3 * nap
    sR += -0.3 * nap
    eL += -1.3 * nap
    eR += -1.3 * nap
    zL += 0.5 * nap
    zR -= 0.5 * nap
  }
  // the wave (his right hand up, waggling)
  const wv = d.wave > 0 ? Math.sin(d.wave * Math.PI) : 0
  sR += (-2.4 - sR) * wv
  eR += (-0.4 - eR) * wv
  zR += 0.25 * Math.sin(d.wave * 30) * wv
  // the bow's sweep: one arm across the belly, the other out behind
  sR += -0.7 * bw
  eR += -1.2 * bw
  sL += 0.5 * bw
  // sitting: leaning back on his hands, on the sand behind him
  sL += 0.55 * s
  sR += 0.55 * s
  eL += 0.2 * s
  eR += 0.2 * s
  zL += -0.25 * s
  zR += 0.25 * s
  out[I.shoulderL] = sL
  out[I.shoulderL + 2] = zL
  out[I.elbowL] = eL
  out[I.shoulderR] = sR
  out[I.shoulderR + 2] = zR
  out[I.elbowR] = eR
  out[I.wristR] = wR
  // his cap's points sway (and bob when he walks)
  const sw = 0.08 * Math.sin(t * 2.1 + d.seed * 5) + 0.12 * Math.abs(Math.sin(ph)) * wk
  out[I.capL + 2] = -sw
  out[I.capC] = -sw * 0.5
  out[I.capR + 2] = sw
  // the juggled balls (his own space)
  for (let b = 0; b < 3; b++) {
    const tt = t * 5.7 + (b * TAU) / 3
    const k = POSE.balls + b * 3
    const up2 = Math.sin(tt)
    out[k] = 0.1 * Math.cos(tt)
    out[k + 1] = 0.5 + 0.22 * (up2 > 0 ? up2 * up2 : 0)
    out[k + 2] = 0.17
  }
  out[POSE.ballsOn] = prop === 5 ? p : 0
  out[POSE.wrenchOn] = 0
}

// ── (Run 22) THE PARADE ─────────────────────────────────────────────────
// Every number a frame changes lives in his own fields (none handed to a
// call or returned: V8 would box them). His own copies of the keep out
// rules (one shape of walker a function: a shared one turns megamorphic).
const COL = config.world.gate.radius + config.player.gateClearance
// his place in the parade: behind you and to one side, each pair a row farther back (into d.gx, d.gz)
function paradeSpot(d) {
  const F = config.dwarves.follow
  const row = Math.floor(d.slot / 2)
  const side = d.slot % 2 === 0 ? -1 : 1
  const fx = -Math.sin(d.pyaw)
  const fz = -Math.cos(d.pyaw)
  const back = F.back + F.row * row
  const off = (F.side + F.spread * row) * side
  d.gx = d.px - fx * back + fz * -off
  d.gz = d.pz - fz * back - fx * -off
}
// is (d.qx, d.qz) near your sight line (from your eyes along the center dot, its first dwarves.sight meters)?
function onDot(d) {
  const vx = d.lookX - d.eyeX
  const vz = d.lookZ - d.eyeZ
  let t = ((d.qx - d.eyeX) * vx + (d.qz - d.eyeZ) * vz) / (vx * vx + vz * vz || 1)
  t = t < 0 ? 0 : t > 1 ? 1 : t
  const qx = d.qx - (d.eyeX + vx * t)
  const qz = d.qz - (d.eyeZ + vz * t)
  const c = config.dwarves.sightClear
  return qx * qx + qz * qz < c * c
}
// out of the column, every machine's circle, every shut wall's wedge, the disc's wall (a few rounds)
function dwarfKeep(d, blockers) {
  const pad = d.pad
  for (let round = 0; round < 3; round++) {
    let moved = 0
    let r = Math.sqrt(d.x * d.x + d.z * d.z)
    if (r < COL + pad) {
      const k = (COL + pad) / (r || 1e-6)
      d.x *= k
      d.z *= k
      moved = 1
    }
    for (let i = 0; i < blockers.length; i++) {
      const b = blockers[i]
      if (b.wedge === 1) {
        const x = d.x
        const z = d.z
        const dx = x - b.x
        const dz = z - b.z
        const R = b.r + pad
        if (dx * dx + dz * dz > R * R) continue
        const lo = b.lo - pad
        const p0 = x * b.c0 + z * b.s0 - lo
        if (p0 <= 0) continue
        const p1 = -(x * b.c1 + z * b.s1) - lo
        if (p1 <= 0) continue
        const rr = Math.sqrt(x * x + z * z)
        const pi = rr - (b.rIn - pad)
        if (pi <= 0) continue
        const po = b.rOut + pad - rr
        if (po <= 0) continue
        if (p0 <= p1 && p0 <= pi && p0 <= po) {
          d.x = x - b.c0 * (p0 + 1e-4)
          d.z = z - b.s0 * (p0 + 1e-4)
        } else if (p1 <= pi && p1 <= po) {
          d.x = x + b.c1 * (p1 + 1e-4)
          d.z = z + b.s1 * (p1 + 1e-4)
        } else {
          const k = rr > 1e-6 ? 1 / rr : 0
          const m = pi <= po ? -(pi + 1e-4) : po + 1e-4
          d.x = x + x * k * m
          d.z = z + z * k * m
        }
        moved = 1
        continue
      }
      const R = b.r + pad
      const dx = d.x - b.x
      const dz = d.z - b.z
      const d2 = dx * dx + dz * dz
      if (d2 >= R * R) continue
      const dd = Math.sqrt(d2)
      d.x = b.x + (dd > 1e-4 ? dx / dd : 0) * R
      d.z = b.z + (dd > 1e-4 ? dz / dd : 1) * R
      moved = 1
    }
    const wall = DISC_EDGE - config.world.wallInset - pad
    r = Math.sqrt(d.x * d.x + d.z * d.z)
    if (r > wall) {
      d.x *= wall / r
      d.z *= wall / r
    }
    if (moved === 0) return
  }
  // still inside something (squeezed between keep outs): back where he was
  if (dwarfIn(d, blockers)) {
    d.x = d.ox
    d.z = d.oz
  }
}
// is he inside a keep out? (his own copy)
function dwarfIn(d, blockers) {
  const x = d.x
  const z = d.z
  for (let i = 0; i < blockers.length; i++) {
    const b = blockers[i]
    const dx = x - b.x
    const dz = z - b.z
    if (b.wedge === 1) {
      if (dx * dx + dz * dz > b.r * b.r) continue
      if (x * b.c0 + z * b.s0 <= b.lo || -(x * b.c1 + z * b.s1) <= b.lo) continue
      const rr = Math.sqrt(x * x + z * z)
      if (rr > b.rIn && rr < b.rOut) return true
      continue
    }
    if (dx * dx + dz * dz < b.r * b.r) return true
  }
  return false
}
// One frame of a collected one: set d.px, d.pz, d.pyaw (you), d.eyeX, d.eyeZ, d.lookX, d.lookZ (your sight line), d.alt (your feet over the sand), d.now, d.dt; then followDwarf(d, blockers).
export function followDwarf(d, blockers) {
  const D = config.dwarves
  const dt = d.dt
  d.t += dt
  d.near = 0
  const mx = d.px - d.lastPX
  const mz = d.pz - d.lastPZ
  const moved = Math.sqrt(mx * mx + mz * mz)
  d.lastPX = d.px
  d.lastPZ = d.pz
  d.still = moved < 0.15 * dt ? d.still + dt : 0
  if (d.state === 4) {
    // the hop up and the wave, at his seat
    const u = Math.min(1, d.t / D.hopSeconds)
    d.hopK = Math.sin(Math.PI * Math.min(1, u * 2)) * (u < 0.5 ? 1 : 0)
    d.sit = Math.max(0, d.sit - dt * 3)
    if (d.wave > 0) {
      d.wave += dt / 1.2
      if (d.wave >= 1) d.wave = 0
    }
    let da = Math.atan2(d.px - d.x, d.pz - d.z) - d.yaw
    da = Math.atan2(Math.sin(da), Math.cos(da))
    d.yaw += da * Math.min(1, dt * 5)
    if (u >= 1) {
      d.state = 5
      d.hopK = 0
      d.wave = 0
    }
    FOOT.x = d.x
    FOOT.z = d.z
    sandInto(FOOT)
    d.y = FOOT.y
    d.hidden = 0
    return
  }
  paradeSpot(d)
  // his place under the center dot? a little farther out to his side
  d.qx = d.gx
  d.qz = d.gz
  if (onDot(d)) {
    const side = d.slot % 2 === 0 ? -1 : 1
    d.gx += Math.cos(d.pyaw) * D.sightClear * 2 * side
    d.gz -= Math.sin(d.pyaw) * D.sightClear * 2 * side
  }
  const ex = d.gx - d.x
  const ez = d.gz - d.z
  const far = Math.sqrt(ex * ex + ez * ez)
  d.hidden = d.alt > 0.5 ? 1 : 0 // (you are flying: he waits out of sight)
  if ((far > D.popFar || moved > 6) && d.alt < 0.5) {
    // a jump or a flight: he pops in at his place (behind you: out of view)
    d.x = d.gx
    d.z = d.gz
    d.ox = d.px // (squeezed in: by you instead)
    d.oz = d.pz
    dwarfKeep(d, blockers)
    d.pops++
    d.walk = 0
  } else if (far > D.near && d.hidden === 0) {
    let v = far * D.gain
    if (v > D.maxSpeed) v = D.maxSpeed
    let step = v * dt
    if (step > far) step = far
    d.ox = d.x
    d.oz = d.z
    d.x += (ex / far) * step
    d.z += (ez / far) * step
    dwarfKeep(d, blockers)
    const sx = d.x - d.ox
    const sz = d.z - d.oz
    const got = Math.sqrt(sx * sx + sz * sz)
    d.walkT += got * D.stride
    d.walk += ((got > 0.2 * dt ? 1 : 0) - d.walk) * Math.min(1, dt * 8)
    if (got > 0.2 * dt) {
      let da = Math.atan2(sx, sz) - d.yaw
      da = Math.atan2(Math.sin(da), Math.cos(da))
      d.yaw += da * Math.min(1, dt * 8)
    }
  } else {
    d.walk += (0 - d.walk) * Math.min(1, dt * 8)
    let da = Math.atan2(d.px - d.x, d.pz - d.z) - d.yaw
    da = Math.atan2(Math.sin(da), Math.cos(da))
    d.yaw += da * Math.min(1, dt * 3)
  }
  // never under the center dot: on its line, he steps out of it (to his own side)
  if (d.hidden === 0) {
    const vx = d.lookX - d.eyeX
    const vz = d.lookZ - d.eyeZ
    const L2 = vx * vx + vz * vz || 1
    let t = ((d.x - d.eyeX) * vx + (d.z - d.eyeZ) * vz) / L2
    t = t < 0 ? 0 : t > 1 ? 1 : t
    let ox = d.x - (d.eyeX + vx * t)
    let oz = d.z - (d.eyeZ + vz * t)
    const od = Math.sqrt(ox * ox + oz * oz)
    const c = D.sightClear
    if (od < c) {
      if (od < 1e-4) {
        const side = d.slot % 2 === 0 ? -1 : 1
        const L = Math.sqrt(L2)
        ox = (vz / L) * side
        oz = (-vx / L) * side
      } else {
        ox /= od
        oz /= od
      }
      d.ox = d.x
      d.oz = d.z
      d.x = d.eyeX + vx * t + ox * c
      d.z = d.eyeZ + vz * t + oz * c
      dwarfKeep(d, blockers)
    }
  }
  // you stopped: he sits down on the sand (up again as you go)
  const sitting = d.still > D.sitAfter && d.walk < 0.2 ? 1 : 0
  d.sit += (sitting - d.sit) * Math.min(1, dt * (sitting === 1 ? 2.5 : 6))
  FOOT.x = d.x
  FOOT.z = d.z
  sandInto(FOOT)
  d.y = FOOT.y
}
