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
  return [['box', 0, D.height - 0.03, D.z, D.width, 0.06, D.depth], ...[-1, 1].flatMap((sx) => [['box', sx * (D.width / 2 - 0.08), D.height / 2, D.z, 0.07, D.height, D.depth - 0.1]]), ['box', 0.15, D.height + 0.08, D.z - 0.05, 8 * W.keyGap + 0.14, 0.16, 0.42], ['box', 0.15, W.tapeY[0], -0.05, 0.75, W.tapeWidth, 0.01], ['box', 0.15, W.tapeY[1], -0.05, 0.75, W.tapeWidth, 0.01], ['box', -0.78, D.height + 0.13, D.z - 0.12, 0.36, 0.26, 0.32], ...mirrorAt(W.telegraph[0], W.telegraph[1]), ...lanternsOf(W.lanterns)]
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

// RUN 11'S MACHINES' SHAPES (lessons 11 to 16, all of Ring 2), the same way.
const multiplier = () => {
  const M = config.multiplier
  const hw = 4 * M.pitch + 0.12
  const top = M.regY + 0.2
  return [['box', 0, 0.15, 0, 2 * hw + 0.8, 0.3, 0.62], ['box', -(hw + 0.05), top / 2, 0, 0.09, top, 0.12], ['box', hw + 0.05, top / 2, 0, 0.09, top, 0.12], ['box', M.leverX, top / 2, 0, 0.14, top, 0.16], ['box', 0.12, top, 0, 2 * hw + 0.45, 0.08, 0.1], ['box', 0, M.regY, 0, 2 * hw, 0.2, 0.08], ...M.rowY.map((y) => ['box', 0, y, 0.03, 2 * hw, 0.17, 0.05]), ['box', 0, (M.sumY + M.carryY) / 2, 0, 2 * hw, 0.34, 0.1], ['box', M.plaque.x, M.plaque.y, M.plaque.z, M.plaque.width, M.plaque.height, 0.04], ['cyl', M.plaque.x, M.plaque.y / 2, M.plaque.z, 0.04, M.plaque.y], ...mirrorAt(0, MZ), ...lanternsOf(M.lanterns)]
}
const darkRing = () => {
  const D = config.darkRing
  const C = D.console
  return [['box', 0, 0.15, -0.12, 2 * D.radius + 0.5, 0.3, 0.6], ['box', 0, (D.y - D.radius) / 2 + 0.2, -0.12, 0.6, D.y - D.radius, 0.36], ['ring', 0, D.y, -0.12, D.radius, 0.06], ['ring', 0, D.y, -0.08, D.marks, 0.06], ['cyl', 0, D.y - 0.1, -0.05, D.hub, 0.2], ['box', 0, C.height / 2, C.z, C.width, C.height, C.depth], ['box', D.plaque.x, D.plaque.y, D.plaque.z, D.plaque.width, D.plaque.height, 0.04], ['cyl', D.plaque.x, D.plaque.y / 2, D.plaque.z, 0.04, D.plaque.y], ...mirrorAt(0, MZ), ...lanternsOf(D.lanterns)]
}
const takeAway = () => {
  const T = config.takeAway
  const top = T.rowY[0] + T.rod / 2 + 0.18
  return [['box', 0, 0.15, 0, T.width + 0.9, 0.3, 0.6], ['box', -(T.width / 2 + 0.1), top / 2, 0, 0.09, top, 0.12], ['box', T.width / 2 + 0.1, top / 2, 0, 0.09, top, 0.12], ['box', 0, top, 0, T.width + 0.32, 0.08, 0.1], ...T.rowY.flatMap((y) => [['box', 0, y - T.rod / 2, 0, T.width + 0.1, 0.04, 0.07], ['box', 0, y + T.rod / 2, 0, T.width + 0.1, 0.04, 0.07], ...row(8, T.width / 8, (x) => ['ball', x, y, 0, T.bead])]), ['box', T.levers[0], 0.5, T.levers[1], 0.54, 1.0, 0.36], ['box', T.plaque.x, T.plaque.y, T.plaque.z, T.plaque.width, T.plaque.height, 0.04], ['cyl', T.plaque.x, T.plaque.y / 2, T.plaque.z, 0.04, T.plaque.y], ...mirrorAt(0, MZ), ...lanternsOf(T.lanterns)]
}
const overflow = () => {
  const O = config.overflow
  const hw = 4 * O.pitch + 0.2
  const top = O.wheelY + O.wheel + 0.16
  return [['box', 0, 0.15, 0, 2 * hw + 0.6, 0.3, 0.72], ['box', -hw, top / 2, 0, 0.1, top, 0.14], ['box', hw, top / 2, 0, 0.1, top, 0.14], ['box', 0, top, 0, 2 * hw + 0.2, 0.08, 0.12], ...row(8, O.pitch, (x) => ['box', x, O.wheelY, 0, O.wheelWidth, 2 * O.wheel, 2 * O.wheel]), ['box', 0, O.hookY + 0.1, 0.16, 2 * hw, 0.06, 0.08], ['box', 0, O.shelfY, 0.16, 2 * hw, 0.04, 0.26], ...row(5, O.hookGap, (x, k) => ['cyl', x, O.shelfY + 0.12, 0.16, 0.06 + 0.012 * (4 - k), 0.05]), ['box', O.plaque.x, O.plaque.y, O.plaque.z, O.plaque.width, O.plaque.height, 0.04], ['cyl', O.plaque.x, O.plaque.y / 2, O.plaque.z, 0.04, O.plaque.y], ...mirrorAt(0, MZ), ...lanternsOf(O.lanterns)]
}
const vault = () => {
  const V = config.vault
  const d = V.door
  return [['box', 0, 0.17, 0, 2 * V.frame + 0.4, 0.35, 0.9], ['ring', 0, d.y, 0, (V.frame + d.radius) / 2, (V.frame - d.radius) / 2], ['cyl', 0, d.y, d.z, d.radius, 0.05], ['ring', 0, d.y, d.z + 0.14, d.radius * 0.6, 0.03], ...V.lecterns.map(([x, z]) => ['box', x, (V.plaqueY + 0.17) / 2, z, 0.84, V.plaqueY + 0.17, 0.36]), ...mirrorAt(0, V.mirrorZ), ...lanternsOf(V.lanterns)]
}
const ringLockO = () => {
  const K = config.ringLock
  return [['box', 0, 0.19, 0, 2 * K.radius + 0.7, 0.38, 0.75], ['ring', 0, K.y, 0, K.radius, 0.1], ['ring', 0, K.y, 0.03, K.wheel * 0.86, 0.02], ...mirrorAt(0, MZ), ...lanternsOf(config.ringLockO.lanterns)]
}

// RUN 12'S MACHINES' SHAPES (lessons 17 to 22, Act 4), the same way.
const doors = () => {
  const D = config.doors
  const C = D.console
  const hw = D.width / 2
  return [['box', 0, D.sill / 2, D.frameZ, D.width + 0.9, D.sill, 0.7], ['box', -hw / 2, (D.sill + D.height) / 2, D.frameZ, hw, D.height - D.sill, D.depth], ['box', hw / 2, (D.sill + D.height) / 2, D.frameZ, hw, D.height - D.sill, D.depth], ['box', -(hw + 0.13), D.frameTop / 2, D.frameZ, 0.16, D.frameTop, 0.2], ['box', hw + 0.13, D.frameTop / 2, D.frameZ, 0.16, D.frameTop, 0.2], ['box', 0, D.height + 0.12, D.frameZ, D.width + 0.42, 0.14, 0.22], ['box', C.x, C.height / 2, C.z, C.width, C.height, C.depth], ['box', C.x, C.height + D.board.height / 2, C.z - C.depth / 2 + 0.08, C.width - 0.08, D.board.height, 0.04], ...D.demos.map(([x, z]) => ['box', x, D.demoY / 2 + 0.1, z, 0.42, D.demoY + 0.2, 0.36]), ...mirrorAt(0, D.mirrorZ), ...lanternsOf(D.lanterns)]
}
const poppyField = () => {
  const P = config.poppy
  const B = P.bed
  const hx = 2 * B.pitch + 0.22
  const hz = 1.5 * B.pitch + 0.2
  const blooms = Array.from({ length: 12 }, (_, i) => ['ball', ((i % 4) - 1.5) * B.pitch, B.y + P.stem + P.bloom, B.z + (Math.floor(i / 4) - 1) * B.pitch, P.bloom])
  return [['box', 0, B.y / 2, B.z, 2 * hx, B.y, 2 * hz], ...blooms, ['box', P.demo.x, 0.42, P.demo.z, 0.6, 0.84, 0.32], ...mirrorAt(0, P.mirrorZ), ...lanternsOf(P.lanterns)]
}
const truthStones = () => {
  const T = config.truth
  const d = T.door
  const F = T.frame
  return [['box', T.roll / 2, 0.06, d.z, 2 * d.radius + T.roll + 0.4, 0.12, d.depth + 0.3], ['ring', 0, d.y, d.z, d.radius * 0.6, d.radius * 0.4], ['box', -F.x, F.top / 2, F.z, 0.4, F.top, 0.32], ['box', F.x, F.top / 2, F.z, 0.4, F.top, 0.32], ['box', 0, F.top - 0.125, F.z, 2 * F.x + 0.6, 0.25, 0.42], ['box', 0, T.bench.height / 2, T.bench.z, T.bench.width, T.bench.height, T.bench.depth], ...mirrorAt(0, T.mirrorZ), ...lanternsOf(T.lanterns)]
}
const oneCrystal = () => {
  const O = config.oneCrystal
  const B = O.board
  return [...O.boards.flatMap(([x, z, r]) => [['box', x, 0.31, z, B.width * 0.55, 0.62, 0.3, (r * 180) / Math.PI], ['box', x, B.y, z, B.width, B.height, 0.06, (r * 180) / Math.PI]]), ['hex', 0, BY, O.mirrorZ, 0.25, 0.5], ['cyl', 0, (BY - 0.25) / 2, O.mirrorZ, 0.04, BY - 0.25], ...lanternsOf(O.lanterns)]
}
const halfAdder = () => {
  const H = config.halfAdder
  const B = H.board
  const T = H.table
  return [['box', 0, 0.17, 0, B.width + 0.6, 0.34, 0.62], ['box', 0, (B.y - B.height / 2 + 0.34) / 2, 0, B.width * 0.6, B.y - B.height / 2 - 0.34, 0.28], ['box', 0, B.y, 0, B.width, B.height, 0.04], ...H.sockets.map((x) => ['cyl', x, H.socketY, 0.1, 0.05, 0.13]), ['box', T.x, (T.y + T.height / 2) / 2, T.z, T.width, T.y + T.height / 2, 0.22], ...mirrorAt(0, H.mirrorZ), ...lanternsOf(H.lanterns)]
}
const fullAdder = () => {
  const F = config.fullAdder
  const S = F.station
  return [...F.stationX.flatMap((x) => [['box', x, 0.18, 0, S.width + 0.16, 0.36, S.depth + 0.16], ['box', x, (0.36 + S.height) / 2, 0, S.width, S.height - 0.36, S.depth], ['box', x, F.stoneY + 0.07, 0.02, 0.16, 0.26, 0.08]]), ...F.mirrorX.map((x) => ['box', x, F.mirrorY / 2, F.mirrorFront, 0.12, F.mirrorY, 0.06]), ...F.plaques.map(([x, z]) => ['box', x, F.plaqueY / 2, z, 0.8, F.plaqueY, 0.3]), ...mirrorAt(0, F.mirrorZ), ...lanternsOf(F.lanterns)]
}

// RUN 13'S MACHINES' SHAPES (lessons 23 to 27), the same way.
const cipher = () => {
  const C = config.cipher
  const T = C.tablet
  const K = C.console
  return [['box', 0, T.y / 2, T.z, T.width, T.y + T.height / 2, T.depth], ...C.rowY.flatMap((y) => [['box', C.codedX, y, T.z + T.depth / 2, 8 * C.lampGap, 0.06, 0.03], ['box', C.liveX, y, T.z + T.depth / 2, 8 * C.lampGap, 0.06, 0.03], ['cyl', C.wheelX, y, T.z + T.depth / 2 + 0.04, C.wheel, 0.1]]), ['box', K.x, K.height / 2, K.z, K.width, K.height, K.depth], ['ring', C.emblem.x, C.emblem.y, K.z + K.depth / 2, C.emblem.r, 0.03], ['box', C.demo.x, C.demo.y / 2, C.demo.z, 0.6, C.demo.y, 0.4], ...mirrorAt(0, C.mirrorZ), ...lanternsOf(C.lanterns)]
}
const ringLockV = () => {
  const K = config.ringLock
  return [['box', 0, 0.19, 0, 2 * K.radius + 0.7, 0.38, 0.75], ['ring', 0, K.y, 0, K.radius, 0.1], ['ring', 0, K.y, 0.03, K.wheel * 0.86, 0.02], ...mirrorAt(0, MZ), ...lanternsOf(config.ringLockV.lanterns)]
}
const clock = () => {
  const C = config.clock
  const W = C.wheel
  const F = C.frame
  const K = C.console
  const L = C.beatLamp
  const E = C.escapement
  return [['box', 0, 0.15, W.z, 2 * F.x + 0.4, 0.3, 0.64], ['ring', 0, BY - W.lift, W.z, W.radius, 0.06], ['cyl', 0, BY - W.lift, W.z, W.hub, W.depth], ['box', 0, BY, W.z + W.depth / 2 + 0.02, 0.15, 0.15, 0.03], ['box', -F.x, F.top / 2, W.z, 0.16, F.top, 0.2], ['box', F.x, F.top / 2, W.z, 0.16, F.top, 0.2], ['box', 0, F.top, W.z, 2 * F.x + 0.3, 0.16, 0.24], ['ball', 0, F.top + 0.35, W.z, 0.12], ['cyl', L.x, L.y / 2, L.z, 0.05, L.y], ['ball', L.x, L.y + 0.1, L.z, 0.13], ['box', E.x, E.y / 2, E.z, 0.5, E.y, 0.42], ['box', K.x, K.height / 2, K.z, K.width, K.height, K.depth], ...mirrorAt(0, C.mirrorZ), ...lanternsOf(C.lanterns)]
}
const lightJars = () => {
  const J = config.lightJars
  const hw = 4 * J.pitch + 0.15
  return [['box', 0, J.jar.y / 2, J.bench.z, 2 * hw, J.jar.y, J.bench.depth], ...row(8, J.pitch, (x) => ['cyl', x, J.jar.y + J.jar.height / 2, J.bench.z, J.jar.radius, J.jar.height]), ['box', 0, J.railY, J.bench.z, 2 * hw, 0.08, 0.08], ['box', -hw, J.railY / 2, J.bench.z, 0.06, J.railY, 0.06], ['box', hw, J.railY / 2, J.bench.z, 0.06, J.railY, 0.06], ['box', 0, J.levers.y / 2, J.levers.z, 0.8, J.levers.y, 0.3], ['box', J.plaque.x, J.plaque.y, J.plaque.z, J.plaque.width, J.plaque.height, 0.04], ['cyl', J.plaque.x, J.plaque.y / 2, J.plaque.z, 0.04, J.plaque.y], ...mirrorAt(0, J.mirrorZ), ...lanternsOf(J.lanterns)]
}
const addresses = () => {
  const D = config.addresses
  const W = D.wall
  const K = D.console
  return [['box', 0, W.top / 2, W.z, W.width, W.top, W.depth], ...Array.from({ length: 8 }, (_, r) => ['box', 0, D.rowY - r * D.rowGap, W.z + W.depth / 2 + 0.02, 8 * D.jarGap, 0.15, 0.03]), ['cyl', D.mirror.x, 0.85, D.mirror.z, 0.03, 1.7], ['box', D.mirror.x, 1.72, D.mirror.z, 0.22, 0.16, 0.03], ['box', 0, K.height / 2, K.z, K.width, K.height, K.depth], ...mirrorAt(0, D.mirrorZ), ...lanternsOf(D.lanterns)]
}

// Run 14: the program machines (a roll of lines, a pixel board leaning back on its stand, maybe a target board and a demo plinth)
const programShape = (C, lines, { target = false, demo = false } = {}) => {
  const G = config.program
  const R = C.roll
  const p = C.pitch ?? G.pitch
  const cx = R.x + (G.row.pointer + G.row.lamps + 7 * G.row.lampGap) / 2
  const hw = (G.row.lamps + 7 * G.row.lampGap - G.row.pointer) / 2 + 0.07
  const top = R.top + p * 0.6 + 0.08
  const B = C.board
  const side = 4 * G.cell + 0.14
  const out = [
    ['box', cx, top / 2, R.z - 0.07, 2 * hw, top, 0.14],
    ...row(lines, p, (y) => ['cyl', R.x + G.row.op, R.top - (lines - 1) / 2 * p + y, R.z + 0.04, 0.05, 0.02]),
    ['box', B.x, B.y, B.z, side, side + 0.12, 0.06],
    ['box', B.x, (B.y - side / 2) / 2, B.z - 0.12, 0.3, B.y - side / 2, 0.26],
    ...mirrorAt(0, C.mirrorZ),
    ...lanternsOf(C.lanterns),
  ]
  if (target) {
    const T = C.target
    out.push(['box', T.x, G.targetStand / 2, T.z, 0.5, G.targetStand, 0.3], ['box', T.x, T.y, T.z + 0.06, 4 * T.cell + 0.1, 4 * T.cell + 0.1, 0.06])
  }
  if (demo) {
    const D = C.demo
    out.push(['box', D.x, D.y / 2, D.z, 0.6, D.y, 0.42], ['box', D.x + 0.12, D.y + 0.15, D.z, 4 * D.cell + 0.06, 4 * D.cell + 0.06, 0.04])
  }
  return out
}
const instructions = () => programShape(config.instructions, 6, { target: true, demo: true })
const loops = () => {
  const C = config.loops
  const M = C.mirrorRing
  return [...programShape(C, 4, { target: true }), ['ring', 0, BY - M.below, C.mirrorZ, M.radius, 0.03, true]]
}
const choices = () => {
  const C = config.choices
  const S = C.shutter
  return [...programShape(C, 5, { demo: true }), ...[-1, 1].map((sx) => ['box', sx * C.frame.x, C.frame.top / 2, S.z, 0.2, C.frame.top, 0.24]), ['box', 0, C.frame.top, S.z, 2 * C.frame.x + 0.3, 0.16, 0.26], ['box', 0, BY, S.z, S.width, S.height, S.depth]]
}
const brokenProgram = () => programShape(config.brokenProgram, 10, { target: true })
const ringLockE = () => {
  const K = config.ringLock
  return [['box', 0, 0.19, 0, 2 * K.radius + 0.7, 0.38, 0.75], ['ring', 0, K.y, 0, K.radius, 0.1], ['ring', 0, K.y, 0.03, K.wheel * 0.86, 0.02], ...mirrorAt(0, MZ), ...lanternsOf(config.ringLockE.lanterns)]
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
  // Run 11 (all of Ring 2): real machines too
  11: multiplier(),
  12: darkRing(),
  13: takeAway(),
  14: overflow(),
  15: vault(),
  16: ringLockO(),
  // Logic and Light (Run 12: real machines too)
  17: doors(),
  18: poppyField(),
  19: truthStones(),
  20: oneCrystal(),
  21: halfAdder(),
  22: fullAdder(),
  // Run 13: the end of Act 4 and the start of The Machine (real machines too)
  23: cipher(),
  24: ringLockV(),
  // The Machine
  25: clock(),
  26: lightJars(),
  27: addresses(),
  // Run 14: the rest of The Machine (real machines too)
  28: instructions(),
  29: loops(),
  30: choices(),
  31: brokenProgram(),
  32: ringLockE(),
}
// the lessons with a real machine (Act 1, Run 10's 5 to 10, Run 11's 11 to 16, Run 12's 17 to 22, Run 13's 23 to 27, Run 14's 28 to 32): their holograms fade as the machine turns solid
export const REAL = new Set(Array.from({ length: 32 }, (_, i) => i + 1))

// RUN 15: THE GATE'S PROCESSOR (sector 33, the finale's puzzle), from the
// same numbers as its scene (levels/gateLayout.js, world/gateParts.js):
// its roll, the memory wall, the flash register, the flywheel and bellows,
// two lanterns (its local frame: +z away from the Gate).
export function processorShape() {
  const C = config.processor
  const M = C.wall
  const Q = C.register
  const H = C.hall
  const R = C.roll
  return [
    ['box', R.x, 0.08, R.z - 0.08, 1.2, 0.16, 0.4],
    ['box', R.x - 0.03, (R.top + 0.4) / 2 + 0.2, R.z - 0.05, 1.0, R.top - 0.2, 0.1],
    ['box', M.x, M.top / 2, M.z, M.width, M.top, M.depth],
    ['box', Q.x, Q.y / 2 + 0.2, Q.z - 0.05, 0.6, Q.y + 0.4, 0.12],
    ['ring', H.flywheel[0], 0.6, H.flywheel[1], H.flywheel[2], 0.04],
    ['box', H.bellows[0], 0.3, H.bellows[1], 0.55, 0.6, 0.45],
    ['box', (H.pipes[0] + H.pipes[1]) / 2, H.pipes[4] / 2, H.pipes[2], H.pipes[1] - H.pipes[0], H.pipes[4], 0.1],
    ['box', M.x, C.rods.y, -C.radius / 2 + 1, 0.2, 0.04, C.radius - 4],
    ...C.lanterns.map(([x, z]) => ['cyl', x, 0.4, z, 0.1, 0.8]),
  ]
}

// The height of a shape (meters), for the rising edge of its hologram.
export function shapeHeight(parts) {
  let top = 0
  for (const [type, , y, , a, b] of parts) {
    const half = type === 'box' ? b / 2 : type === 'cyl' || type === 'hex' || type === 'cone' ? b / 2 : type === 'ball' ? a : a + b
    top = Math.max(top, y + half)
  }
  return top
}
