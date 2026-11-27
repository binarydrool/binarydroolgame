import config from '../game.config.js'
import { DISC } from '../sectors/geometry.js'
import { BRANCH_LEGS, FINALE_LEGS, LOOP_LEGS } from './terrainLegs.js'

// THE SAND'S HEIGHT in plain JavaScript: the same slow mounds the sand's
// vertex shader raises (Sand.jsx: duneAt, from shaders.js's noise), so
// the camera and every puzzle piece stand on the sand you see.
// Every puzzle site (each sector's middle) sits on a flat, soft pad: the
// mounds ease down to flat around it (padAt), so nothing there sinks.
// (The GPU works in 32-bit floats, this in 64-bit: they agree to well
// under a centimeter.)
const fract = (v) => v - Math.floor(v)
function hash12(x, y) {
  let a = fract(x * 0.1031)
  let b = fract(y * 0.1031)
  let c = fract(x * 0.1031)
  const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33)
  a += d
  b += d
  c += d
  return fract((a + b) * c)
}
function vnoise(x, y) {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = x - ix
  const fy = y - iy
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  const a = hash12(ix, iy)
  const b = hash12(ix + 1, iy)
  const c = hash12(ix, iy + 1)
  const d = hash12(ix + 1, iy + 1)
  return a + (b - a) * ux + (c - a + (d - c - b + a) * ux) * uy
}
function fbmN(x, y, n) {
  let v = 0
  let amp = 0.5
  for (let i = 0; i < n; i++) {
    v += amp * vnoise(x, y)
    // p = r * p * 2.03 + 17.1, r = mat2(0.8, -0.6, 0.6, 0.8) (column major)
    const nx = (0.8 * x + 0.6 * y) * 2.03 + 17.1
    const ny = (-0.6 * x + 0.8 * y) * 2.03 + 17.1
    x = nx
    y = ny
    amp *= 0.5
  }
  return v / (1 - 2 * amp)
}
const smoothstep = (a, b, v) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// Run 14: one pad stands off its sector's middle: The Broken Program's
// (Ring 1 slice 8) is turned round Ring 1 toward slice 7 by
// brokenProgram.shift degrees (its machine, crystals and wisps go with it).
// PAD_SHIFT: k (the ring counted from the Gate: 3 = Ring 1), the slice
// index (0 = slice 1), and the turn (radians, clockwise from the dome).
export const PAD_SHIFT = { k: DISC.rings - 1, slice: DISC.slices - 1, turn: (config.brokenProgram.shift * Math.PI) / 180 }
// Where sector (ring, slice)'s pad has its middle ({ x, z }): its sector's middle, or the shifted one.
export function padCenter(ring, slice) {
  const k = DISC.rings - ring
  const rm = DISC.gateR + (k + 0.5) * DISC.ringW
  let a = (slice - 1) * DISC.sliceAngle
  if (k === PAD_SHIFT.k && slice - 1 === PAD_SHIFT.slice) a += PAD_SHIFT.turn
  return { x: Math.sin(a) * rm, z: -Math.cos(a) * rm }
}

// Meters from (x, z) to the middle of the pad of the sector it is in (1e4 in the Gate's area).
export function padDist(x, z) {
  const r = Math.hypot(x, z)
  if (r < DISC.gateR) return 1e4
  const k = Math.min(DISC.rings - 1, Math.floor((r - DISC.gateR) / DISC.ringW))
  const rm = DISC.gateR + (k + 0.5) * DISC.ringW
  const n = Math.floor(Math.atan2(x, -z) / DISC.sliceAngle + 0.5)
  let a = n * DISC.sliceAngle
  if (k === PAD_SHIFT.k && (n + DISC.slices) % DISC.slices === PAD_SHIFT.slice) a += PAD_SHIFT.turn
  return Math.hypot(x - Math.sin(a) * rm, z + Math.cos(a) * rm)
}
// 1 out on the plain sand, easing to 0 on the flat pad at the middle of
// the sector this spot is in (sand.padRadius, then padEase back to full).
export function padAt(x, z) {
  const s = config.world.sand
  return smoothstep(s.padRadius, s.padRadius + s.padEase, padDist(x, z))
}

// (Run 18) THE HILLS: real dunes and rolling hills on the open sand between
// the pads, up to sand.hills.height, from the one height function the
// sand's shader shares (Sand.jsx SAND_HEIGHT: the same math, line by
// line). Flat on every pad (they rise only past padRadius + hills.padFrom)
// and in the Gate's area (only its gentle mounds); low under every beam
// (capAt). Rolling hills: broad layered noise, rounded; dunes: long bent
// ridges, sharper on top.
export function hillsAt(x, z) {
  const H = config.world.sand.hills
  const s = config.world.sand
  const a = fbmN(x * H.scale + 31.7, z * H.scale - 12.3, 3)
  const roll = smoothstep(H.shape[0], H.shape[1], a)
  const w = fbmN(x * H.duneWarpScale + 7.7, z * H.duneWarpScale + 7.7, 2) * H.duneWarp
  const c = 0.5 + 0.5 * Math.sin((x * H.duneDir[0] + z * H.duneDir[1]) * H.duneScale + w)
  const dune = c * c
  const shape = (1 - H.duneShare) * roll + H.duneShare * dune * (0.4 + 0.6 * roll)
  const gate = smoothstep(DISC.gateR, DISC.gateR + H.gateEase, Math.hypot(x, z))
  const pad = smoothstep(s.padRadius + H.padFrom, s.padRadius + H.padFrom + H.padEase, padDist(x, z))
  return H.height * shape * gate * pad
}

// (Run 18) How high the sand may rise here (meters): within caps.near of a
// held loop leg caps.loop, of a branch leg caps.branch, under the finale
// beam's level leg caps.finale, easing back over caps.ease to no cap
// (caps.free, above any hill). The legs: terrainLegs.js (baked).
export const CAP_LEGS = [...LOOP_LEGS.map((l) => [...l, 0]), ...BRANCH_LEGS.map((l) => [...l, 1]), ...FINALE_LEGS.map((l) => [...l, 2])]
// (each leg's box, grown by the cap's reach, so a spot far from a leg skips it at once: no garbage per call)
const CAP_BOX = new Float64Array(CAP_LEGS.length * 4)
const CAP_LEG = new Float64Array(CAP_LEGS.length * 5)
{
  const C = config.world.sand.caps
  const g = C.near + C.ease
  CAP_LEGS.forEach((l, i) => {
    CAP_BOX.set([Math.min(l[0], l[2]) - g, Math.max(l[0], l[2]) + g, Math.min(l[1], l[3]) - g, Math.max(l[1], l[3]) + g], i * 4)
    CAP_LEG.set([l[0], l[1], l[2], l[3], l[4] === 0 ? C.loop : l[4] === 1 ? C.branch : C.finale], i * 5)
  })
}
export function capAt(x, z) {
  const C = config.world.sand.caps
  const free = C.free
  const near = C.near
  const ease = C.ease
  let cap = free
  for (let i = 0; i < CAP_LEGS.length; i++) {
    const b = i * 4
    if (x < CAP_BOX[b] || x > CAP_BOX[b + 1] || z < CAP_BOX[b + 2] || z > CAP_BOX[b + 3]) continue
    const o = i * 5
    const ax = CAP_LEG[o]
    const az = CAP_LEG[o + 1]
    const abx = CAP_LEG[o + 2] - ax
    const abz = CAP_LEG[o + 3] - az
    const t = Math.max(0, Math.min(1, ((x - ax) * abx + (z - az) * abz) / Math.max(abx * abx + abz * abz, 1e-6)))
    const qx = x - (ax + abx * t)
    const qz = z - (az + abz * t)
    const d = Math.sqrt(qx * qx + qz * qz)
    const c = CAP_LEG[o + 4]
    // (smoothstep(near, near + ease, d), inline)
    const u = Math.max(0, Math.min(1, (d - near) / ease))
    cap = Math.min(cap, c + (free - c) * u * u * (3 - 2 * u))
  }
  return cap
}
// a smooth minimum: never above either (k: how softly it rounds the corner)
export function smin(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}

// The sand's height (meters) at a spot on the disc: the slow mounds, the
// hills, and the cap under the beams. Everything that stands on the sand
// stands on this (the layouts' pieces; Run 18: plus the drifts against
// the machines for you and the sand itself, world/drifts.js sandAt).
export function groundAt(x, z) {
  const s = config.world.sand
  const mounds = (fbmN(x * 0.045, z * 0.045, 3) - 0.5) * 2 * s.dunes * smoothstep(s.dunesFrom, s.dunesTo, Math.hypot(x, z)) * padAt(x, z)
  const cap = capAt(x, z)
  return smin(mounds + hillsAt(x, z), cap, Math.min(s.caps.soft, cap * 0.5))
}
// The tallest the sand ever is (meters; Fly keeps the dome this far further off)
export const GROUND_MAX = config.world.sand.dunes + config.world.sand.hills.height

// ── THE FRAME'S HEIGHT (Run 18): the same sand, garbage free ────────────
// groundInto(p) reads p.x, p.z and writes p.y: exactly groundAt's math, but
// every number stays in local variables and scratch arrays (V8 boxes a
// number handed to, or returned from, a function it doesn't inline: a few
// hundred bytes a call). For what runs every frame (you, the rabbit, the
// jester); the layouts and the tests use groundAt.
const NS = new Float64Array(4) // the noise's scratch: x, y in; its value out
const HS = new Float64Array(4) // a cell's four corner hashes
// fbmN(NS[0], NS[1], n) into NS[2]
function fbmS(n) {
  let x = NS[0]
  let y = NS[1]
  let v = 0
  let amp = 0.5
  for (let i = 0; i < n; i++) {
    const ix = Math.floor(x)
    const iy = Math.floor(y)
    const fx = x - ix
    const fy = y - iy
    const ux = fx * fx * (3 - 2 * fx)
    const uy = fy * fy * (3 - 2 * fy)
    for (let k = 0; k < 4; k++) {
      const hx = ix + (k & 1)
      const hy = iy + (k >> 1)
      let a = hx * 0.1031
      a -= Math.floor(a)
      let b = hy * 0.1031
      b -= Math.floor(b)
      let c = hx * 0.1031
      c -= Math.floor(c)
      const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33)
      a += d
      b += d
      c += d
      const q = (a + b) * c
      HS[k] = q - Math.floor(q)
    }
    v += amp * (HS[0] + (HS[1] - HS[0]) * ux + (HS[2] - HS[0] + (HS[3] - HS[2] - HS[1] + HS[0]) * ux) * uy)
    const nx = (0.8 * x + 0.6 * y) * 2.03 + 17.1
    const ny = (-0.6 * x + 0.8 * y) * 2.03 + 17.1
    x = nx
    y = ny
    amp *= 0.5
  }
  NS[2] = v / (1 - 2 * amp)
}
// capAt(NS[0], NS[1]) into NS[3]
function capS() {
  const C = config.world.sand.caps
  const x = NS[0]
  const z = NS[1]
  const free = C.free
  let cap = free
  for (let i = 0; i < CAP_LEGS.length; i++) {
    const b = i * 4
    if (x < CAP_BOX[b] || x > CAP_BOX[b + 1] || z < CAP_BOX[b + 2] || z > CAP_BOX[b + 3]) continue
    const o = i * 5
    const ax = CAP_LEG[o]
    const az = CAP_LEG[o + 1]
    const abx = CAP_LEG[o + 2] - ax
    const abz = CAP_LEG[o + 3] - az
    const t = Math.max(0, Math.min(1, ((x - ax) * abx + (z - az) * abz) / Math.max(abx * abx + abz * abz, 1e-6)))
    const qx = x - (ax + abx * t)
    const qz = z - (az + abz * t)
    const d = Math.sqrt(qx * qx + qz * qz)
    const c = CAP_LEG[o + 4]
    const u = Math.max(0, Math.min(1, (d - C.near) / C.ease))
    cap = Math.min(cap, c + (free - c) * u * u * (3 - 2 * u))
  }
  NS[3] = cap
}
export function groundInto(p) {
  const s = config.world.sand
  const H = s.hills
  const x = p.x
  const z = p.z
  const r = Math.sqrt(x * x + z * z)
  // padDist, inline
  let pd = 1e4
  if (r >= DISC.gateR) {
    const k = Math.min(DISC.rings - 1, Math.floor((r - DISC.gateR) / DISC.ringW))
    const rm = DISC.gateR + (k + 0.5) * DISC.ringW
    const n = Math.floor(Math.atan2(x, -z) / DISC.sliceAngle + 0.5)
    let a = n * DISC.sliceAngle
    if (k === PAD_SHIFT.k && (n + DISC.slices) % DISC.slices === PAD_SHIFT.slice) a += PAD_SHIFT.turn
    const dx = x - Math.sin(a) * rm
    const dz = z + Math.cos(a) * rm
    pd = Math.sqrt(dx * dx + dz * dz)
  }
  NS[0] = x
  NS[1] = z
  capS()
  const cap = NS[3]
  // the slow mounds
  NS[0] = x * 0.045
  NS[1] = z * 0.045
  fbmS(3)
  let t = Math.max(0, Math.min(1, (r - s.dunesFrom) / (s.dunesTo - s.dunesFrom)))
  const fromGate = t * t * (3 - 2 * t)
  t = Math.max(0, Math.min(1, (pd - s.padRadius) / s.padEase))
  const padK = t * t * (3 - 2 * t)
  const mounds = (NS[2] - 0.5) * 2 * s.dunes * fromGate * padK
  // the hills
  NS[0] = x * H.scale + 31.7
  NS[1] = z * H.scale - 12.3
  fbmS(3)
  t = Math.max(0, Math.min(1, (NS[2] - H.shape[0]) / (H.shape[1] - H.shape[0])))
  const roll = t * t * (3 - 2 * t)
  NS[0] = x * H.duneWarpScale + 7.7
  NS[1] = z * H.duneWarpScale + 7.7
  fbmS(2)
  const c = 0.5 + 0.5 * Math.sin((x * H.duneDir[0] + z * H.duneDir[1]) * H.duneScale + NS[2] * H.duneWarp)
  const shape = (1 - H.duneShare) * roll + H.duneShare * c * c * (0.4 + 0.6 * roll)
  t = Math.max(0, Math.min(1, (r - DISC.gateR) / H.gateEase))
  const gate = t * t * (3 - 2 * t)
  t = Math.max(0, Math.min(1, (pd - s.padRadius - H.padFrom) / H.padEase))
  const pad = t * t * (3 - 2 * t)
  const h = mounds + H.height * shape * gate * pad
  // smin(h, cap, min(soft, cap / 2)), inline
  const kk = Math.min(s.caps.soft, cap * 0.5)
  const q = Math.max(kk - Math.abs(h - cap), 0) / kk
  p.y = Math.min(h, cap) - q * q * kk * 0.25
}
