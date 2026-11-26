import config from '../game.config.js'
import { groundAt } from '../world/ground.js'
import { base, footprint, frameToward, lanternBlocks, lockLayout, plaqueOn } from './act2Layout.js'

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
export function relayLayout(toward) {
  const [x, z] = config.cipher.relay
  const f = frameToward({ x, z }, toward)
  const p = { x, z, y: groundAt(x, z) }
  return { turn: f.turn, toWorld: f.toWorld, center: p, mirror: { x, z, y: p.y, lx: 0, lz: 0, ly: config.branch.height }, foot: [p], blockers: [{ x, z, r: 0.4 }] }
}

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
