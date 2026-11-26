// THE PLACEHOLDER SHAPES: one simple scene shape per level, built from a few
// boxes, cylinders, cones, balls and rings, that hints at its puzzle. They
// show as holograms in new and open sectors, and turn solid when you walk
// in (until the real puzzle is built). Plain data (meters; the sector's
// middle is 0, 0; +z points toward the Gate; y = each part's center height).
//  ['box', x, y, z, width, height, depth, turn]   (turn: degrees around up)
//  ['cyl', x, y, z, radius, height]   ['hex', x, y, z, radius, height]
//  ['cone', x, y, z, radius, height, upsideDown]   ['ball', x, y, z, radius]
//  ['ring', x, y, z, radius, thickness, flat]   (flat: lying on the sand)

import config from '../game.config.js'
import { sectorIdOf } from '../sectors/geometry.js'

const row = (n, gap, make) => Array.from({ length: n }, (_, k) => make((k - (n - 1) / 2) * gap, k))

// a Ring Lock: a standing ring on a plinth with 8 knobs (the ring's byte)
const ringLock = () => [
  ['box', 0, 0.3, 0, 3, 0.6, 1.2],
  ['ring', 0, 2.3, 0, 1.6, 0.14],
  ...Array.from({ length: 8 }, (_, k) => {
    const a = (k / 8) * Math.PI * 2
    return ['ball', Math.sin(a) * 1.6, 2.3 + Math.cos(a) * 1.6, 0, 0.17]
  }),
]

// Act 1's holograms (Run 8: each has a real machine that turns solid out
// of it), sized from config so they stand where the machines do.
const K = config.beam.cube
const PU = config.pulley
const cubeY = (notch) => K.base + notch * K.step + K.size / 2
// the notch whose mirror window spans the laser (the emitter's height)
const beamStep = Math.floor((config.switchboard.emitter.height - K.base - (K.size - K.mirror) / 2) / K.step)
// A, the Pulley: the frame of two posts and a top beam, the cube on its
// chain, the weight bar and the backstop stone behind
const pulley = () => [
  ['box', 0, PU.plinth.height / 2, 0, PU.plinth.width, PU.plinth.height, PU.plinth.depth],
  ['cyl', -PU.postX, PU.height / 2, 0, PU.post, PU.height],
  ['cyl', PU.postX, PU.height / 2, 0, PU.post, PU.height],
  ['box', 0, PU.height, 0, 2 * PU.postX + 0.24, 0.14, 0.16],
  ['box', 0, (PU.height + cubeY(0)) / 2, 0, 0.02, PU.height - cubeY(0), 0.02],
  ['box', 0, cubeY(0), 0, K.size, K.size, K.size],
  ['box', (PU.postX + PU.barTo) / 2, PU.barHeight, 0, PU.barTo - PU.postX, 0.06, 0.07],
  ['box', 0, config.beam.receiverHeight / 2, -config.beam.receiverBack, config.beam.receiverSize, config.beam.receiverHeight, 0.3],
]
// B and C: a mirror cube on a turntable at the beam's height (the hologram turns slowly)
const mirrorStand = () => {
  const y = cubeY(beamStep)
  const T = config.turntable
  return [
    ['cyl', 0, T.drumHeight / 2, 0, T.drum, T.drumHeight],
    ['cyl', 0, (T.drumHeight + y - K.size / 2) / 2, 0, T.spindle, y - K.size / 2 - T.drumHeight],
    ['box', 0, y, 0, K.size, K.size, K.size],
    ['box', 0, y, K.size / 2 + 0.01, K.size * 0.8, K.mirror, 0.02],
  ]
}
// sectors whose hologram turns (the mirror cubes)
export const SPINNING = new Set([sectorIdOf(3, 8), sectorIdOf(3, 2)])

// One shape per LESSON (1..32; sectors.js PLAN says which sector holds
// which), so a lesson's hologram follows it wherever it sits on the disc.
export const SHAPES = {
  // Act 1 (real machines: their holograms fade as they turn solid)
  // 1 the Switchboard: a tall panel between two pillars, a row of 8 levers (its real orb glows above it)
  1: [['box', 0, 0.13, 0, 4.16, 0.26, 1.16], ['box', 0, 1.44, 0, 3.8, 2.36, 0.8], ['box', -1.75, 1.525, 0, 0.3, 3.05, 0.9], ['box', 1.75, 1.525, 0, 0.3, 3.05, 0.9], ...row(8, 0.4, (x) => ['box', x, 1.32, 0.56, 0.07, 0.07, 0.32])],
  2: pulley(), // A, the Pulley (the Scale's lesson)
  3: mirrorStand(), // B, the West Mirror (counting to 15)
  4: mirrorStand(), // C, the East Mirror (a number into bits)
  // Signal
  5: [['hex', 0, 0.9, 0, 0.8, 1.8], ...Array.from({ length: 6 }, (_, k) => ['hex', Math.cos((k * Math.PI) / 3) * 1.4, 0.5 + (k % 3) * 0.3, Math.sin((k * Math.PI) / 3) * 1.4, 0.8, 1 + (k % 3) * 0.6])],
  6: [...row(7, 0.9, (x, k) => ['box', x, k === 4 ? 0.7 : 0.45, 0, 0.6, k === 4 ? 1.4 : 0.9, 0.6, k === 4 ? 12 : 0])],
  7: [['box', 0, 1.4, -0.6, 2.8, 2.8, 0.3], ['ball', 0, 3.4, -0.6, 0.35], ...row(3, 1, (x) => ['box', x, 0.4, 1, 0.7, 0.8, 0.2])],
  8: ringLock(),
  // Arithmetic
  9: [['box', -1.8, 1.3, 0, 0.15, 2.6, 0.15], ['box', 1.8, 1.3, 0, 0.15, 2.6, 0.15], ...row(4, 0.5, (y) => ['box', 0, 1.3 + y, 0, 3.6, 0.05, 0.05]), ...row(5, 0.55, (x, k) => ['ball', x, 0.55 + (k % 4) * 0.5, 0, 0.17])],
  10: [['box', -0.8, 0.15, 0, 0.12, 0.3, 6], ['box', 0.8, 0.15, 0, 0.12, 0.3, 6], ['box', 0, 1, -1.5, 1.2, 1.6, 0.08, 45], ['box', 0, 1, 1.5, 1.2, 1.6, 0.08, -45]],
  11: [...Array.from({ length: 9 }, (_, k) => ['box', ((k % 3) - 1) * 1.1, 0.3 + Math.floor(k / 3) * 0.6, 0, 0.9, 0.5, 0.9])],
  12: [['ring', 0, 0.2, 0, 2.2, 0.25, true], ['ball', 0, 1.2, 0, 0.8], ['cyl', 0, 0.3, 0, 0.5, 0.6]],
  13: [...row(4, 0.7, (x, k) => ['box', x - 1.3, 0.3 + k * 0.3, 0, 0.6, 0.6 + k * 0.6, 0.6]), ...row(2, 0.7, (x, k) => ['box', x + 1.6, 0.3 + k * 0.3, 0, 0.6, 0.6 + k * 0.6, 0.6])],
  14: [['box', -1.4, 2, 0, 0.2, 4, 0.2], ['box', 1.4, 2, 0, 0.2, 4, 0.2], ['box', 0, 4, 0, 3, 0.15, 0.2], ['ring', 0, 3.5, 0, 0.5, 0.08], ['box', 0.5, 2.4, 0, 0.04, 2.2, 0.04], ['box', 0.5, 1.1, 0, 0.6, 0.6, 0.6]],
  15: [['box', 0, 1.7, 0, 3.4, 3.4, 0.6], ['ring', 0, 1.7, 0.4, 0.7, 0.1], ['box', 0, 1.7, 0.45, 1.2, 0.1, 0.1]],
  16: ringLock(),
  // Logic and Light
  17: [...row(2, 2.4, (x) => ['box', x, 1.4, 0, 1.6, 2.8, 0.25]), ['ball', 0, 1, 1.4, 0.3]],
  18: [...Array.from({ length: 9 }, (_, k) => ['cyl', ((k % 3) - 1) * 1.2, 0.45, (Math.floor(k / 3) - 1) * 1.2, 0.05, 0.9]), ...Array.from({ length: 9 }, (_, k) => ['ball', ((k % 3) - 1) * 1.2, 1, (Math.floor(k / 3) - 1) * 1.2, 0.2])],
  19: [...row(3, 1.8, (x) => ['box', x, 1.2, 0, 1.2, 2.4, 0.3]), ...row(3, 1.8, (x) => ['ball', x, 0.3, 1, 0.3])],
  20: [['cone', 0, 2.2, 0, 0.9, 2.2], ['cone', 0, 0.6, 0, 0.9, 1.2, true]],
  21: [['cyl', -1.2, 0.5, 1.4, 0.12, 1], ['cyl', 1.2, 0.5, 1.4, 0.12, 1], ['ball', 0, 1.2, 0, 0.5], ['cone', 0, 2.3, 0, 0.35, 1.2]],
  22: [...row(3, 1.2, (x) => ['cyl', x, 0.5, 1.6, 0.12, 1]), ['ball', -0.7, 1.2, 0, 0.45], ['ball', 0.7, 1.2, -0.6, 0.45], ['cone', 0.7, 2.2, -0.6, 0.3, 1]],
  23: [['ring', 0, 1.8, 0, 1.6, 0.18], ['ring', 0, 1.8, 0, 0.9, 0.12], ['box', 0, 0.4, 0, 1, 0.8, 0.6]],
  24: ringLock(),
  // The Machine
  25: [['cyl', 0, 2, 0, 1.6, 0.2], ['box', 0, 2.5, 0.15, 0.08, 1.1, 0.06], ['box', 0.35, 2, 0.15, 0.7, 0.08, 0.06], ['box', 0, 0.9, 0, 0.4, 1.8, 0.4]],
  26: [...row(8, 0.6, (x) => ['cyl', x, 0.45, 0, 0.22, 0.9])],
  27: [...Array.from({ length: 8 }, (_, k) => ['cyl', ((k % 4) - 1.5) * 0.7, 0.45, Math.floor(k / 4) * 0.8 - 0.4, 0.22, 0.9])],
  28: [...Array.from({ length: 9 }, (_, k) => ['box', ((k % 3) - 1) * 1, 0.04, Math.floor(k / 3) - 1, 0.9, 0.08, 0.9]), ['box', 0, 0.45, 0, 0.5, 0.6, 0.5], ['ball', 0, 0.95, 0, 0.22]],
  29: [['ring', 0, 0.15, 0, 2, 0.15, true], ['ball', 2, 0.45, 0, 0.3], ['box', 0, 0.9, 0, 0.5, 1.8, 0.5]],
  30: [['box', -2, 0.6, 0, 0.3, 1.2, 4], ['box', 2, 0.6, 0, 0.3, 1.2, 4], ['box', 0, 0.6, -2, 4, 1.2, 0.3], ['box', 0.5, 0.6, 0.4, 2.5, 1.2, 0.3], ['box', -0.8, 0.6, -0.8, 0.3, 1.2, 1.6]],
  31: [...row(5, 0, (x, k) => ['box', k === 3 ? 0.35 : 0, 0.3 + k * 0.6, 0, 1.2, 0.55, 1.2, k === 3 ? 18 : 0])],
  32: ringLock(),
}
// the lessons with a real machine (Act 1): their holograms fade as the machine turns solid
export const REAL = new Set([1, 2, 3, 4])

// The height of a shape (meters), for the rising edge of its hologram.
export function shapeHeight(parts) {
  let top = 0
  for (const [type, , y, , a, b] of parts) {
    const half = type === 'box' ? b / 2 : type === 'cyl' || type === 'hex' || type === 'cone' ? b / 2 : type === 'ball' ? a : a + b
    top = Math.max(top, y + half)
  }
  return top
}
