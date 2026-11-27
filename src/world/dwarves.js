import config from '../game.config.js'
import { JB, POSE } from './critters.js'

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
//  sit     ...and sits down on the sand by the arch, legs out, leaning back
//          on his hands, for good (Run 21: no stool; a solved gate's jester
//          is found sitting there)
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
  const d = { prop: 0.5, x: 0.5, z: 0.5, y: 0.5, yaw: 0.5, sx: 0.5, sz: 0.5, sy: 0.5, tx: 0.5, tz: 0.5, ty: 0.5, face: 0.5, state: 0, t: 0.5, px: 0.5, pz: 0.5, now: 0.5, dt: 0.5, open: 0, head: 0.5, headUp: 0.5, wave: 0.5, waved: 0, awake: 0.5, near: 0.5, walk: 0.5, bow: 0.5, sit: 0.5, seed: 0.5, shown: 0, lean: 0.5 }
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
  return d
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
  const ph = t * 9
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
  out[POSE.rootY] = 0.02 * Math.abs(Math.cos(ph)) * wk - D.seatDrop * s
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
