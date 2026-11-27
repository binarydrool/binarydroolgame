import config from '../game.config.js'
import { DISC } from '../sectors/geometry.js'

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

// 1 out on the plain sand, easing to 0 on the flat pad at the middle of
// the sector this spot is in (sand.padRadius, then padEase back to full).
export function padAt(x, z) {
  const s = config.world.sand
  const r = Math.hypot(x, z)
  if (r < DISC.gateR) return 1
  const k = Math.min(DISC.rings - 1, Math.floor((r - DISC.gateR) / DISC.ringW))
  const rm = DISC.gateR + (k + 0.5) * DISC.ringW
  const n = Math.floor(Math.atan2(x, -z) / DISC.sliceAngle + 0.5)
  let a = n * DISC.sliceAngle
  if (k === PAD_SHIFT.k && (n + DISC.slices) % DISC.slices === PAD_SHIFT.slice) a += PAD_SHIFT.turn
  return smoothstep(s.padRadius, s.padRadius + s.padEase, Math.hypot(x - Math.sin(a) * rm, z + Math.cos(a) * rm))
}

// The sand's height (meters) at a spot on the disc.
export function groundAt(x, z) {
  const s = config.world.sand
  return (fbmN(x * 0.045, z * 0.045, 3) - 0.5) * 2 * s.dunes * smoothstep(s.dunesFrom, s.dunesTo, Math.hypot(x, z)) * padAt(x, z)
}
