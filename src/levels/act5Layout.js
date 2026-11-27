import config from '../game.config.js'
import { groundAt } from '../world/ground.js'
import { base, footprint, frameToward, lanternBlocks, lockLayout, placer, plaqueOn } from './act2Layout.js'

// WHERE RUN 13'S PIECES STAND (lessons 23 to 27), in plain JavaScript (no
// three.js), like act2Layout.js and act4Layout.js: each machine stands on
// its sector's flat sand pad and FACES THE WAY YOU COME IN (local +z
// toward the stop the branch arrives from; local x left to right as you
// face it), and every piece stands on the sand's real height. Each layout
// gives turn, toWorld, center, mirror (its top mirror at the branch's
// height), lanterns, blockers, foot, steam, view and its own pieces'
// places. Ring Lock V and The Clock stand off the held loop's first leg
// (x = 0), which runs right through their sectors: each is shifted
// (config ringLockV.shift, clock.shift: world meters) like Take Away. The
// Cipher's branch reaches Ring Lock V by a fixed relay mirror on the open
// sand (relayLayout), round the West Mirror's far side.

const MZ = (z) => [0, z]
const shifted = (c, [dx, dz]) => ({ x: c.x + dx, z: c.z + dz })

// LESSON 23, THE CIPHER: the carved tablet (4 coded rows, their live rows
// and type wheels), the brass XOR engine in front (8 key levers, the Ring
// 1 emblem), the demo plinth with its arm, the top mirror behind.
export function cipherLayout(center, toward) {
  const C = config.cipher
  const { place, out } = base(center, toward, C.lanterns, MZ(C.mirrorZ))
  const T = C.tablet
  const K = C.console
  const face = T.z + T.depth / 2 // the tablet's face
  const kface = K.z + K.depth / 2 // the engine's face
  const col = (x0, i) => x0 + (i - 3.5) * C.lampGap
  return {
    ...out,
    face,
    kface,
    col,
    levers: Array.from({ length: 8 }, (_, i) => ({ lx: col(C.liveX, i), ly: C.leverY, lz: kface + 0.02 })),
    wheels: C.rowY.map((y) => ({ lx: C.wheelX, ly: y, lz: face + C.wheel * 0.6 })),
    demo: { ...place(C.demo.x, C.demo.z), foot: footprint(place, C.demo.x, C.demo.z, 0.36, 0.26) },
    steam: [[1.95, 0.4, -0.7]],
    foot: [...footprint(place, 0, T.z, T.width / 2 + 0.1, T.depth / 2 + 0.08), ...footprint(place, K.x, K.z, K.width / 2, K.depth / 2), ...footprint(place, C.demo.x, C.demo.z, 0.36, 0.26), ...footprint(place, 0, C.mirrorZ, 0.18, 0.18)],
    view: C.view,
    blockers: [-1.15, -0.4, 0.4, 1.15].map((x) => ({ ...place(x, T.z), r: 0.42 })).concat(
      [-0.5, 0.3, 1.1].map((x) => ({ ...place(x, K.z), r: 0.4 })),
      [{ ...place(C.demo.x, C.demo.z), r: 0.4 }, { ...place(0, C.mirrorZ), r: 0.25 }],
      lanternBlocks(out.lanterns),
    ),
  }
}

// THE CIPHER'S RELAY: a brass mast on the open sand (cipher.relay) with a
// fixed mirror at the branch's height; it faces The Cipher (`toward`).
export const relayLayout = (toward) => relayAt(config.cipher.relay, toward)

// LESSON 24, RING LOCK V: Ring Lock L's lock (act2Layout.js lockLayout), off the loop's first leg.
export const lockVLayout = (sectorCenter, toward) => lockLayout(shifted(sectorCenter, config.ringLockV.shift), toward, config.ringLockV.lanterns)

// LESSON 25, THE CLOCK: the shutter wheel in its riveted iron frame (the
// branch strikes the wheel's glass eye; solved, its open hub lets it
// through to the fixed mirror behind), the beat lamp and its cables to the
// Gate, the escapement with its hammer and bell, the 4 levers' console.
export function clockLayout(sectorCenter, toward) {
  const C = config.clock
  const center = shifted(sectorCenter, C.shift)
  const { place, out } = base(center, toward, C.lanterns, MZ(C.mirrorZ))
  const W = C.wheel
  const K = C.console
  const kface = K.z + K.depth / 2
  // the beat lamp's cables run along the sand toward the Gate (local), then dive in
  const f = frameToward(center, toward)
  const gx = -center.x
  const gz = -center.z
  const gl = Math.hypot(gx, gz) || 1
  const c = Math.cos(f.turn)
  const s = Math.sin(f.turn)
  // the Gate's direction in the scene's own x, z
  const gate = { lx: (gx * c - gz * s) / gl, lz: (gx * s + gz * c) / gl }
  const L = C.beatLamp
  const cableEnd = { lx: L.x + gate.lx * C.cableRun, lz: L.z + gate.lz * C.cableRun }
  return {
    ...out,
    kface,
    gate,
    cableEnd,
    levers: Array.from({ length: 4 }, (_, i) => ({ lx: K.x + (i - 1.5) * C.leverGap, ly: C.leverY, lz: kface + 0.02 })),
    // the frame's posts reach over the branch's height: the branch passes between them (tested)
    posts: [-1, 1].map((sx) => ({ ...place(sx * C.frame.x, W.z), hx: 0.1, hz: 0.12, y1: C.frame.top })),
    steam: [[1.45, 0.4, -0.45]],
    foot: [
      ...footprint(place, 0, W.z, C.frame.x + 0.2, 0.32),
      ...footprint(place, -1.85, -0.15, 0.3, 0.25), // the bellows
      ...footprint(place, 0.62, -1.3, 0.55, 0.06), // the organ pipes
      ...footprint(place, 1.2, -0.45, 0.25, 0.05), // the steam valve's pipe
      ...footprint(place, 0, C.mirrorZ, 0.2, 0.2),
      ...footprint(place, L.x, L.z, 0.2, 0.2),
      ...footprint(place, C.escapement.x, C.escapement.z, 0.3, 0.26),
      ...footprint(place, K.x, K.z, K.width / 2, K.depth / 2),
      ...footprint(place, -0.85, -1.25, 0.55, 0.3), // the flywheel and its piston, behind
    ],
    view: C.view,
    blockers: [-0.75, 0, 0.75].map((x) => ({ ...place(x, W.z), r: 0.45 })).concat(
      [-1, 1].map((sx) => ({ ...place(sx * C.frame.x, W.z), r: 0.2 })),
      [{ ...place(L.x, L.z), r: 0.25 }, { ...place(C.escapement.x, C.escapement.z), r: 0.38 }, { ...place(0, C.mirrorZ), r: 0.25 }, { ...place(-0.85, -1.25), r: 0.5 }, { ...place(-1.85, -0.15), r: 0.35 }, { ...place(0.62, -1.3), r: 0.3 }],
      [-0.25, 0.25].map((x) => ({ ...place(K.x + x, K.z), r: 0.3 })),
      lanternBlocks(out.lanterns),
    ),
  }
}

// LESSON 26, LIGHT JARS: the 8 jars on their bench (jar i at jarX(i): the
// first, the highest bit, on the left), the data rail over them, the write
// and clear levers' stand, the 45 plaque, the top mirror behind.
export function jarsLayout(center, toward) {
  const J = config.lightJars
  const { place, out } = base(center, toward, J.lanterns, MZ(J.mirrorZ))
  const jarX = (i) => (i - 3.5) * J.pitch
  const hw = 4 * J.pitch + 0.15
  const Lv = J.levers
  return {
    ...out,
    jarX,
    hw,
    levers: Lv.x.map((x) => ({ lx: x, ly: Lv.y, lz: Lv.z + 0.16 })),
    plaque: plaqueOn(place, J.plaque),
    // where the glass rods to Addresses leave (local): behind the bench
    port: { lx: 0.15, lz: J.bench.z - J.bench.depth / 2 - 0.15 },
    steam: [[-0.9, 0.4, -1.0]],
    foot: [...footprint(place, 0, J.bench.z, hw, J.bench.depth / 2), ...footprint(place, 0, -0.42, 1.2, 0.06), ...footprint(place, -1.1, -1.0, 0.25, 0.05), ...footprint(place, 0, Lv.z, 0.4, 0.18), ...footprint(place, 0, J.mirrorZ, 0.18, 0.18), ...footprint(place, 1.95, -0.25, 0.35, 0.3), ...footprint(place, -1.95, -0.25, 0.35, 0.3), place(J.plaque.x, J.plaque.z)],
    view: J.view,
    blockers: [-0.9, 0, 0.9].map((x) => ({ ...place(x, J.bench.z), r: 0.5 })).concat(
      [{ ...place(0, Lv.z), r: 0.35 }, { ...place(0, J.mirrorZ), r: 0.25 }, { ...place(J.plaque.x, J.plaque.z), r: 0.22 }, { ...place(1.95, -0.25), r: 0.4 }, { ...place(-1.95, -0.25), r: 0.4 }],
      lanternBlocks(out.lanterns),
    ),
  }
}

// LESSON 27, ADDRESSES: the memory wall (8 rows of 8 jars behind their
// shutters, row r at rowY(r): 000 at the top), the reading mirror, the
// console (the 3 address levers, the read register, Light Jars' byte and
// the comparator), its top mirror; and the 8 glass rods that run over the
// sand from Light Jars (`from`: Light Jars' layout) to the console.
export function addressesLayout(center, toward, from) {
  const D = config.addresses
  const { f, place, out } = base(center, toward, D.lanterns, MZ(D.mirrorZ))
  const W = D.wall
  const K = D.console
  const kface = K.z + K.depth / 2
  const rowY = (r) => D.rowY - r * D.rowGap
  const jarX = (j) => (j - 3.5) * D.jarGap
  const my = (rowY(0) + rowY(7)) / 2
  const M = D.mirror
  // the reading mirror's tilt to face row r (radians about local x: up is positive)
  const mirrorAngles = new Float64Array(8)
  for (let r = 0; r < 8; r++) mirrorAngles[r] = Math.atan2(rowY(r) - my, M.z - W.z)
  // the rods' path over the sand, in scene space (x, y, z): from Light Jars' port, straight to
  // the edge of this pad (beside the branch's leg), then in beside the console into its junction box
  const c = Math.cos(f.turn)
  const s = Math.sin(f.turn)
  const toLocal = (x, z) => ({ lx: (x - center.x) * c - (z - center.z) * s, lz: (x - center.x) * s + (z - center.z) * c })
  const port = from.toWorld(from.port.lx, from.port.lz)
  const p0 = toLocal(port.x, port.z)
  const junction = { lx: -(K.width / 2) - 0.2, lz: K.z }
  const corner = { lx: junction.lx, lz: 6.5 }
  const rodPath = []
  const add = (a, b, first) => {
    const len = Math.hypot(b.lx - a.lx, b.lz - a.lz)
    const n = Math.max(1, Math.ceil(len / D.postEvery))
    for (let i = first ? 0 : 1; i <= n; i++) rodPath.push({ lx: a.lx + ((b.lx - a.lx) * i) / n, lz: a.lz + ((b.lz - a.lz) * i) / n })
  }
  add(p0, corner, true)
  add(corner, junction, false)
  // each point rides the sand (the highest sand halfway to either neighbor, so a rod never dips into a mound)
  const sandAt = (p) => {
    const w = f.toWorld(p.lx, p.lz)
    return groundAt(w.x, w.z)
  }
  for (let i = 0; i < rodPath.length; i++) {
    const p = rodPath[i]
    let g = sandAt(p)
    for (const q of [rodPath[i - 1], rodPath[i + 1]]) if (q) g = Math.max(g, sandAt({ lx: (p.lx + q.lx) / 2, lz: (p.lz + q.lz) / 2 }))
    p.ly = g - out.center.y + D.rodY
    p.ground = sandAt(p) - out.center.y // its post stands on the sand here
    const w = f.toWorld(p.lx, p.lz)
    p.x = w.x
    p.z = w.z
  }
  return {
    ...out,
    kface,
    rowY,
    jarX,
    my,
    mirrorAngles,
    rodPath,
    junction,
    levers: Array.from({ length: 3 }, (_, i) => ({ lx: (i - 1) * D.leverGap - 0.25, ly: D.leverY, lz: kface + 0.02 })),
    steam: [[1.95, 0.4, 0.5]],
    foot: [...footprint(place, 0, W.z, W.width / 2 + 0.15, W.depth / 2 + 0.1), ...footprint(place, -1.28, -0.75, 0.3, 0.06), ...footprint(place, M.x, M.z, 0.15, 0.15), ...footprint(place, 0, K.z, K.width / 2, K.depth / 2), ...footprint(place, 0, D.mirrorZ, 0.18, 0.18), ...footprint(place, -1.8, -0.1, 0.35, 0.3), ...footprint(place, 1.8, -0.2, 0.3, 0.3), place(junction.lx, junction.lz)],
    view: D.view,
    blockers: [-0.5, 0.5].map((x) => ({ ...place(x, W.z), r: 0.5 })).concat(
      [{ ...place(M.x, M.z), r: 0.22 }, { ...place(0, D.mirrorZ), r: 0.25 }, { ...place(-1.8, -0.1), r: 0.42 }, { ...place(1.8, -0.2), r: 0.38 }],
      [-0.45, 0.45].map((x) => ({ ...place(x, K.z), r: 0.32 })),
      lanternBlocks(out.lanterns),
    ),
  }
}

// ── RUN 14: lessons 28 to 32 ────────────────────────────────────────────
// THE SECOND RELAY (and The Cipher's): a brass mast on the open sand at
// world (x, z) with a fixed mirror at the branch's height, facing the stop
// it comes from (`toward`).
export function relayAt([x, z], toward) {
  const f = frameToward({ x, z }, toward)
  const p = { x, z, y: groundAt(x, z) }
  // (Run 18) its mirror at the branch's height over the pads' level (0), whatever the hills do under its mast (the mast stands on the sand, p.y)
  return { turn: f.turn, toWorld: f.toWorld, center: p, mirror: { x, z, y: 0, lx: 0, lz: 0, ly: config.branch.height }, foot: [p], blockers: [{ x, z, r: 0.4 }] }
}

// A PROGRAM MACHINE (Instructions, Loops, Choices, The Broken Program):
// its roll of lines (line i at lineY(i); each line's pointer lamp, carved
// number, opcode and number wheels and 8 byte lamps along it), its pixel
// board leaning back (board.at(u, v, h): a point on it, u right and v up
// in meters from its middle, h out of its face), maybe a target board and
// a demo plinth, its top mirror behind, the engine hall round it. C: its
// config (instructions, loops, choices, brokenProgram); opt: { lines,
// wheels ([{ line, field }]: the clickable wheels, in pick order), numbers
// (The Broken Program: a click on a line's number opens it), demo, target }.
export function programLayout(center, toward, C, opt) {
  const G = config.program
  const H = G.hall
  const { place, out } = base(center, toward, C.lanterns, MZ(C.mirrorZ))
  const R = C.roll
  const pitch = C.pitch ?? G.pitch
  const n = opt.lines
  const lineY = (i) => R.top - i * pitch
  const rowX = (key) => R.x + G.row[key]
  const W = G.wheel
  const wz = R.z + W.radius * 0.45 // a wheel's axle: it stands half out of the roll's face
  const wheelAt = (line, field) => ({ lx: rowX(field), ly: lineY(line), lz: wz })
  const roll = {
    ...R,
    n,
    pitch,
    cx: R.x + (G.row.pointer + G.row.lamps + 7 * G.row.lampGap) / 2, // its middle (local x)
    hw: (G.row.lamps + 7 * G.row.lampGap - G.row.pointer) / 2 + 0.07, // its half width
    bottom: lineY(n - 1) - pitch * 1.15, // the end stop under the last line
    lineY,
    rowX,
    wz,
  }
  const B = C.board
  const t = G.tilt
  const board = { ...B, tilt: t, cell: G.cell, at: (u, v, h = 0) => ({ lx: B.x + u, ly: B.y + v * Math.cos(t) + h * Math.sin(t), lz: B.z - v * Math.sin(t) + h * Math.cos(t) }) }
  const foot = [
    ...footprint(place, roll.cx, R.z - 0.08, roll.hw, 0.14),
    ...footprint(place, B.x, B.z - 0.1, 0.36, 0.26),
    ...footprint(place, 0, C.mirrorZ, 0.17, 0.17),
    ...footprint(place, H.flywheel[0], H.flywheel[1] - 0.02, H.flywheel[2] + 0.15, 0.25),
    ...footprint(place, H.bellows[0], H.bellows[1], 0.3, 0.26),
    ...footprint(place, (H.pipes[0] + H.pipes[1]) / 2, H.pipes[2], (H.pipes[1] - H.pipes[0]) / 2 + 0.06, 0.06),
    ...footprint(place, H.steam[0], H.steam[2], 0.25, 0.05),
  ]
  const blockers = [-0.3, 0.25].map((x) => ({ ...place(roll.cx + x, R.z - 0.08), r: 0.42 })).concat(
    [{ ...place(B.x, B.z - 0.1), r: 0.42 }, { ...place(0, C.mirrorZ), r: 0.25 }, { ...place(H.flywheel[0], H.flywheel[1]), r: H.flywheel[2] + 0.2 }, { ...place(H.flywheel[0] + H.flywheel[2] + 0.2, H.flywheel[1]), r: 0.15 }, { ...place(H.bellows[0], H.bellows[1]), r: 0.38 }],
    lanternBlocks(out.lanterns),
  )
  let target = null
  if (opt.target) {
    const T = C.target
    target = { ...T, w: place(T.x, T.z) } // (x, z: local; w: where it stands in the world)
    foot.push(...footprint(place, T.x, T.z, 0.3, 0.2))
    blockers.push({ ...place(T.x, T.z), r: 0.35 })
  }
  let demo = null
  if (opt.demo) {
    const D = C.demo
    demo = { ...D, w: place(D.x, D.z) }
    foot.push(...footprint(place, D.x, D.z, 0.36, 0.26))
    blockers.push({ ...place(D.x, D.z), r: 0.42 })
  }
  return {
    ...out,
    roll,
    board,
    target,
    demo,
    wheels: opt.wheels.map((w) => ({ ...w, ...wheelAt(w.line, w.field) })),
    numbers: opt.numbers ? Array.from({ length: n }, (_, i) => ({ lx: rowX('number'), ly: lineY(i), lz: R.z + 0.03 })) : [],
    steam: [H.steam],
    foot,
    view: C.view,
    blockers,
  }
}

// LESSON 28, INSTRUCTIONS: the 6 line roll (5 open wheels), the board, the target board, the demo plinth.
export const instructionsLayout = (center, toward) => programLayout(center, toward, config.instructions, { lines: 6, wheels: [0, 1, 2, 3, 5].map((line) => ({ line, field: 'arg' })), target: true, demo: true })
// LESSON 29, LOOPS: the 4 line roll (4 open wheels), the board, the target board with its cycle; its mirror in a ring of small mirrors.
export const loopsLayout = (center, toward) => programLayout(center, toward, config.loops, { lines: 4, wheels: [0, 1, 2, 3].map((line) => ({ line, field: 'arg' })), target: true })
// LESSON 30, CHOICES: the 5 line roll (4 open wheels: two step wheels, the jumps'), the hornet maze, the demo plinth,
// the great iron shutter in the branch in its frame (the posts reach over the branch: it passes between them).
export function choicesLayout(center, toward) {
  const C = config.choices
  const lay = programLayout(center, toward, C, { lines: 5, wheels: [1, 2, 3, 4].map((line) => ({ line, field: 'arg' })), demo: true })
  const f = frameToward(center, toward)
  const place = placer(f)
  const S = C.shutter
  lay.posts = [-1, 1].map((sx) => ({ ...place(sx * C.frame.x, S.z), hx: 0.1, hz: 0.12, y1: C.frame.top }))
  lay.foot.push(...footprint(place, 0, S.z, C.frame.x + 0.2, 0.3))
  lay.blockers.push(...[-1, 1].map((sx) => ({ ...place(sx * C.frame.x, S.z), r: 0.22 })))
  return lay
}
// LESSON 31, THE BROKEN PROGRAM: the 10 line roll (every wheel open, one line at a time: a click on its
// number opens it), the board, the target board with its E. It stands off its sector's middle, turned
// round Ring 1 toward slice 7 (brokenProgram.shift degrees: its pad goes with it, world/ground.js).
export function brokenLayout(sectorCenter, toward) {
  const a = (config.brokenProgram.shift * Math.PI) / 180
  const c = Math.cos(a)
  const s = Math.sin(a)
  // (turned about the Gate, clockwise from the dome by a)
  const center = { x: sectorCenter.x * c - sectorCenter.z * s, z: sectorCenter.x * s + sectorCenter.z * c }
  const wheels = []
  for (const field of ['op', 'arg']) for (let line = 0; line < 10; line++) wheels.push({ line, field })
  return programLayout(center, toward, config.brokenProgram, { lines: 10, wheels, numbers: true, target: true })
}
// LESSON 32, RING LOCK E: Ring Lock L's lock again, shifted a little south west (ringLockE.shift).
export const lockELayout = (sectorCenter, toward) => lockLayout(shifted(sectorCenter, config.ringLockE.shift), toward, config.ringLockE.lanterns)

// THE GATE'S RECEIVER: a brass ring with a glass band round the Gate
// column at the branch's height; the branch (from Ring Lock E, `toward`)
// ends in the side of it that faces Ring Lock E. center: the Gate's middle.
export function gateReceiverLayout(toward) {
  const R = config.gateReceiver.radius
  const l = Math.hypot(toward.x, toward.z) || 1
  const hit = { x: (toward.x / l) * R, z: (toward.z / l) * R }
  const f = frameToward(hit, toward)
  return { turn: f.turn, toWorld: f.toWorld, center: { x: 0, z: 0, y: groundAt(0, 0) }, mirror: { ...hit, y: groundAt(0, 0), lx: 0, lz: 0, ly: config.branch.height }, hit: { hx: 0.3, hz: 0.06 }, foot: [], blockers: [] }
}
