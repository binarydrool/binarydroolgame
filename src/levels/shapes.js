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

// a Ring Lock: a standing ring on a plinth with 8 knobs (the ring's byte).
// Run 10: Ring Lock L's real lock (lesson 8) is the great brass ring on its
// carved base, its letter wheel and the mirror behind its top.
const ringLockL = () => {
  const K = config.ringLock
  return [['box', 0, 0.19, 0, 2 * K.radius + 0.7, 0.38, 0.75], ['ring', 0, K.y, 0, K.radius, 0.1], ['ring', 0, K.y, 0.03, K.wheel * 0.86, 0.02], ['box', 0, BY, MZ, 0.5, 0.5, 0.1], ['cyl', 0, (BY - 0.25) / 2, MZ, 0.04, BY - 0.25], ...K.lanterns.map(([x, z]) => ['cyl', x, 0.4, z, 0.1, 0.8])]
}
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

// RUN 10'S MACHINES' SHAPES (lessons 5 to 10), from the same numbers as
// their scenes (act2Layout.js, act2Parts.js): the big pieces only, and the
// top mirror at the branch's height.
const BY = config.branch.height
const MZ = config.act2.mirrorZ
const mirrorAt = (x, z) => [['box', x, BY, z, 0.5, 0.5, 0.1], ['cyl', x, (BY - 0.25) / 2, z, 0.04, BY - 0.25]]
const lanternsOf = (list) => list.map(([x, z]) => ['cyl', x, 0.4, z, 0.1, 0.8])
const honeycomb = () => {
  const H = config.honeycomb
  const w = Math.sqrt(3) * H.cell
  const hw = 2 * w + w / 4
  const top = H.wallY + 2 * H.cell + 4.5 * H.cell
  const C = H.console
  const cells = Array.from({ length: 16 }, (_, d) => {
    const r = Math.floor(d / 4)
    const c = d % 4
    return ['hex', (c - 1.5) * w + (r % 2 ? w / 4 : -w / 4), H.wallY + H.cell + (3 - r) * 1.5 * H.cell, H.wallZ, H.cell * 0.9, 0.12]
  }).map(([t, x, y, z, rr, h]) => [t, x, y, z, rr, h])
  return [['box', 0, H.wallY / 2, H.wallZ - 0.12, 2 * hw + 0.5, H.wallY, 0.6], ['box', 0, (H.wallY + top) / 2, H.wallZ - 0.12, 2 * hw + 0.2, top - H.wallY, 0.16], ...cells.map(([, x, y, z, rr]) => ['ring', x, y, z + 0.04, rr, 0.03]), ['hex', 0, BY, MZ, 0.25, 0.5], ['box', 0, C.height / 2, C.z, C.width, C.height, C.depth], ['cyl', H.plaque.x, H.plaque.y / 2, H.plaque.z, 0.04, H.plaque.y], ['box', H.plaque.x, H.plaque.y, H.plaque.z, H.plaque.width, H.plaque.height, 0.04], ...lanternsOf(H.lanterns)]
}
const liar = () => {
  const L = config.liar
  const bottom = L.topY - L.stone / 2 - 0.04 - 4 * L.pitch - L.stone / 2 - 0.04
  const hx = 2 * L.pitch + L.stone / 2 + 0.1
  const stones = []
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if (r < 4 || c < 4) stones.push(['box', (c - 2) * L.pitch, L.topY - L.stone / 2 - 0.04 - r * L.pitch, L.z - 0.05, L.stone, L.stone, 0.1])
  return [['box', 0, bottom / 2, L.z - 0.05, 2 * hx + 0.3, bottom, 0.62], ['box', 0, (bottom + L.topY) / 2, L.z - 0.1, 2 * hx + 0.2, L.topY - bottom, 0.08], ...stones, ...mirrorAt(0, L.mirrorZ), ...L.examples.map(([x, z]) => ['box', x, 0.5, z, 0.5, 1.0, 0.5]), ...lanternsOf(L.lanterns)]
}
const firstWords = () => {
  const W = config.firstWords
  const D = W.desk
  return [['box', 0, D.height - 0.03, D.z, D.width, 0.06, D.depth], ...[-1, 1].flatMap((sx) => [['box', sx * (D.width / 2 - 0.08), D.height / 2, D.z, 0.07, D.height, D.depth - 0.1]]), ['box', 0.15, D.height + 0.08, D.z - 0.05, 0.98, 0.16, 0.42], ['box', 0.15, W.tapeY[0], -0.05, 0.75, W.tapeWidth, 0.01], ['box', 0.15, W.tapeY[1], -0.05, 0.75, W.tapeWidth, 0.01], ['box', -0.78, D.height + 0.13, D.z - 0.12, 0.36, 0.26, 0.32], ...mirrorAt(W.telegraph[0], W.telegraph[1]), ...lanternsOf(W.lanterns)]
}
const abacus = () => {
  const A = config.abacus
  const top = A.rowY[0] + A.rod / 2 + 0.18
  return [['box', 0, 0.15, 0, A.width + 0.6, 0.3, 0.6], ['box', -(A.width / 2 + 0.1), top / 2, 0, 0.09, top, 0.12], ['box', A.width / 2 + 0.1, top / 2, 0, 0.09, top, 0.12], ['box', 0, top, 0, A.width + 0.32, 0.08, 0.1], ...A.rowY.flatMap((y) => [['box', 0, y - A.rod / 2, 0, A.width + 0.1, 0.04, 0.07], ['box', 0, y + A.rod / 2, 0, A.width + 0.1, 0.04, 0.07], ...row(8, A.width / 8, (x) => ['ball', x, y, 0, A.bead])]), ['box', A.adder[0], 0.55, A.adder[1], 0.56, 1.1, 0.3], ...mirrorAt(0, MZ), ...lanternsOf(A.lanterns)]
}
const mirrorRails = () => {
  const M = config.rails
  const hw = 4 * M.pitch + 0.2
  const gy = BY - 0.37
  return [['box', 0, 0.12, 0, 2 * hw + 0.5, 0.25, 0.55], ['box', 0, M.lampY, 0, 2 * hw, 0.4, 0.26], ...row(8, M.pitch, (x) => ['ball', x, M.lampY, 0.13, 0.05]), ['box', -(hw + 0.12), gy / 2, -0.12, 0.09, gy, 0.1], ['box', hw + 0.12, gy / 2, -0.12, 0.09, gy, 0.1], ['box', 0, gy, -0.12, 2 * hw + 0.34, 0.06, 0.1], ['box', 0, M.combY, -0.02, 8 * M.pitch + 0.1, 0.06, 0.06], ['box', M.levers[0], 0.52, M.levers[1], 0.8, 1.05, 0.4], ['box', M.plaque.x, M.plaque.y, M.plaque.z, M.plaque.width, M.plaque.height, 0.04], ['cyl', M.plaque.x, M.plaque.y / 2, M.plaque.z, 0.04, M.plaque.y], ...mirrorAt(0, MZ), ...lanternsOf(M.lanterns)]
}

// One shape per LESSON (1..32; sectors.js PLAN says which sector holds
// which), so a lesson's hologram follows it wherever it sits on the disc.
export const SHAPES = {
  // Act 1 (real machines: their holograms fade as they turn solid)
  // 1 the Switchboard: a tall panel between two pillars, a row of 8 levers (its real orb glows above it)
  1: [['box', 0, 0.13, 0, 4.16, 0.26, 1.16], ['box', 0, 1.44, 0, 3.8, 2.36, 0.8], ['box', -1.75, 1.525, 0, 0.3, 3.05, 0.9], ['box', 1.75, 1.525, 0, 0.3, 3.05, 0.9], ...row(8, 0.4, (x) => ['box', x, 1.32, 0.56, 0.07, 0.07, 0.32])],
  2: pulley(), // A, the Pulley (the Scale's lesson)
  3: mirrorStand(), // B, the West Mirror (counting to 15)
  4: mirrorStand(), // C, the East Mirror (a number into bits)
  // Signal (Run 10: real machines; each shape is its scene's own, facing the way you come in)
  5: honeycomb(),
  6: liar(),
  7: firstWords(),
  8: ringLockL(),
  // Arithmetic
  9: abacus(),
  10: mirrorRails(),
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
// the lessons with a real machine (Act 1, and Run 10's 5 to 10): their holograms fade as the machine turns solid
export const REAL = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) // (Run 10: lessons 5 to 10 too)

// The height of a shape (meters), for the rising edge of its hologram.
export function shapeHeight(parts) {
  let top = 0
  for (const [type, , y, , a, b] of parts) {
    const half = type === 'box' ? b / 2 : type === 'cyl' || type === 'hex' || type === 'cone' ? b / 2 : type === 'ball' ? a : a + b
    top = Math.max(top, y + half)
  }
  return top
}
