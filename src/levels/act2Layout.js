import config from '../game.config.js'
import { groundAt } from '../world/ground.js'

// WHERE ACT 2'S AND ACT 3'S PIECES STAND (Run 10), in plain JavaScript (no
// three.js), so the scenes, the branch (beam/branch.js) and the Node tests
// agree. Each machine stands on its sector's flat sand pad and FACES THE
// WAY YOU COME IN: toward the stop the branch arrives from (local +z points
// there; local x runs left to right as you face the machine). Every piece
// stands on the sand's real height at its own spot. Each layout gives:
//  turn, toWorld, center      its frame (like layout.js sceneFrame)
//  mirror                     its top mirror (or receiver) at the branch's height: local lx, lz, world x, z
//  lanterns                   two lanterns (their feet and lights)
//  blockers                   circles you walk round
//  foot                       points that must sit on the sand (the tests)
//  steam                      where its steam valves puff (local [x, y, z])
//  view                       its close view (config)
//  ...and its own pieces' places.

// A frame at `center` whose local +z points toward `toward` ({ x, z }).
export function frameToward(center, toward) {
  const turn = Math.atan2(toward.x - center.x, toward.z - center.z)
  const c = Math.cos(turn)
  const s = Math.sin(turn)
  return { turn, toWorld: (lx, lz) => ({ x: center.x + lx * c + lz * s, z: center.z - lx * s + lz * c }) }
}
export function placer(f) {
  return (lx, lz) => {
    const w = f.toWorld(lx, lz)
    return { lx, lz, x: w.x, z: w.z, y: groundAt(w.x, w.z) }
  }
}
// the corners and edge points of a footprint (half sizes hx, hz around lx, lz)
export function footprint(place, lx, lz, hx, hz) {
  const out = []
  for (let i = 0; i <= 4; i++) {
    const u = -1 + i / 2
    out.push(place(lx + u * hx, lz - hz), place(lx + u * hx, lz + hz), place(lx - hx, lz + u * hz), place(lx + hx, lz + u * hz))
  }
  return out
}
const LB = () => config.lantern.blockRadius
export function lanternAt(place, lx, lz) {
  const p = place(lx, lz)
  const L = config.lantern
  const r = L.footRadius * L.size
  return { ...p, lightY: L.flameY * L.size, foot: Array.from({ length: 8 }, (_, k) => place(lx + Math.cos((k / 8) * Math.PI * 2) * r, lz + Math.sin((k / 8) * Math.PI * 2) * r)) }
}
// the frame, the placer, the lanterns and the top mirror every machine shares
export function base(center, toward, lanterns, mirror = [0, config.act2.mirrorZ]) {
  const f = frameToward(center, toward)
  const place = placer(f)
  const lt = lanterns.map(([x, z]) => lanternAt(place, x, z))
  return { f, place, out: { turn: f.turn, toWorld: f.toWorld, center: place(0, 0), mirror: { ...place(mirror[0], mirror[1]), ly: config.branch.height }, lanterns: lt } }
}
export const lanternBlocks = (lt) => lt.map((l) => ({ x: l.x, z: l.z, r: LB() }))

// THE PRISM (beside the Switchboard, in the loop's last leg): it splits the branch off the held loop.
export function prismLayout(point, toward) {
  const f = frameToward(point, toward)
  const place = placer(f)
  const P = config.prism
  return { turn: f.turn, toWorld: f.toWorld, center: place(0, 0), foot: footprint(place, 0, 0, P.side * 0.9, P.side * 0.9), blockers: [{ ...place(0, 0), r: P.blockRadius }] }
}

// LESSON 5, HONEYCOMB: the comb wall (16 hex cells, 0 to F, four to a row,
// odd rows set half a cell over), the hex crystal on top, the console with
// 8 levers in two groups of 4, the 4C plaque on its post.
export function honeycombLayout(center, toward) {
  const H = config.honeycomb
  const { place, out } = base(center, toward, H.lanterns)
  const R = H.cell
  const w = Math.sqrt(3) * R
  const pitch = 1.5 * R
  const cells = Array.from({ length: 16 }, (_, d) => {
    const r = Math.floor(d / 4)
    const c = d % 4
    return { digit: d, row: r, col: c, lx: (c - 1.5) * w + (r % 2 ? w / 4 : -w / 4), ly: H.wallY + R + (3 - r) * pitch }
  })
  const top = H.wallY + R * 2 + 3 * pitch
  const wall = { cx: 0, cy: (H.wallY + top) / 2, hw: 2 * w + w / 4, hh: (top - H.wallY) / 2, top, z: H.wallZ }
  const Cn = H.console
  const levers = Array.from({ length: 8 }, (_, i) => ({ ...place((i - 3.5) * H.leverGap + (i < 4 ? -1 : 1) * (H.groupGap - H.leverGap) / 2, Cn.z + Cn.depth / 2 + 0.02), ly: H.leverY }))
  const plaque = { ...place(H.plaque.x, H.plaque.z), ly: H.plaque.y }
  return {
    ...out,
    cells,
    wall,
    console: { ...place(0, Cn.z), foot: footprint(place, 0, Cn.z, Cn.width / 2, Cn.depth / 2) },
    levers,
    plaque,
    steam: [[1.55, 0.42, H.wallZ - 0.45]],
    foot: [...footprint(place, 0, H.wallZ - 0.12, wall.hw + 0.25, 0.32), ...footprint(place, 0, Cn.z, Cn.width / 2, Cn.depth / 2), place(H.plaque.x, H.plaque.z)],
    view: H.view,
    blockers: [-0.95, 0, 0.95].map((x) => ({ ...place(x, H.wallZ - 0.12), r: 0.55 })).concat([-0.5, 0.5].map((x) => ({ ...place(x, Cn.z), r: 0.5 })), [{ ...place(H.plaque.x, H.plaque.z), r: 0.22 }], lanternBlocks(out.lanterns)),
  }
}

// LESSON 6, THE LIAR: the 4 by 4 grid of shutter stones with its parity
// column (the right) and parity row (the foot), its stone frame and sill,
// the fixed mirror behind on its mast, and the three example plinths.
export function liarLayout(center, toward) {
  const L = config.liar
  const { place, out } = base(center, toward, L.lanterns, [0, L.mirrorZ])
  // stone (row, col), 0..4 (4: the parity row / column): its middle (local)
  const at = (r, c) => ({ lx: (c - 2) * L.pitch, ly: L.topY - L.stone / 2 - 0.04 - r * L.pitch })
  const bottom = at(4, 0).ly - L.stone / 2 - 0.04
  const hx = 2 * L.pitch + L.stone / 2 + 0.1
  return {
    ...out,
    at,
    grid: { hx, bottom, top: L.topY, z: L.z },
    examples: L.examples.map(([x, z]) => ({ ...place(x, z), foot: footprint(place, x, z, 0.3, 0.3) })),
    steam: [[-1.55, 0.36, -0.75]],
    foot: [...footprint(place, 0, L.z, hx, 0.35), ...footprint(place, 0, L.mirrorZ, 0.3, 0.3), ...L.examples.flatMap(([x, z]) => footprint(place, x, z, 0.3, 0.3))],
    view: L.view,
    blockers: [-0.9, 0, 0.9].map((x) => ({ ...place(x, L.z), r: 0.55 })).concat([{ ...place(0, L.mirrorZ), r: 0.32 }], L.examples.map(([x, z]) => ({ ...place(x, z), r: 0.45 })), lanternBlocks(out.lanterns)),
  }
}

// LESSON 7, FIRST WORDS: the oak desk with the typewriter (keys A to Z in
// three rows, the back key last), its carriage, the two tapes on their
// brass frame (the telegraph's DROOL above, the typed one under it), and
// the telegraph's mast with its relay mirror at the branch's height.
export function wordsLayout(center, toward) {
  const W = config.firstWords
  const { place, out } = base(center, toward, W.lanterns, W.telegraph)
  const D = W.desk
  const tx = 0.15 // the typewriter's middle (local x)
  const keys = Array.from({ length: 27 }, (_, k) => {
    const row = Math.floor(k / 9)
    const col = k % 9
    return { k, lx: tx + (col - 4) * W.keyGap + row * 0.03, ly: D.height + 0.21 - row * 0.045, lz: D.z - 0.02 + row * W.keyRow }
  })
  const bytes = Array.from({ length: 5 }, (_, i) => ({ lx: tx + (i - 2) * W.byteGap }))
  return {
    ...out,
    tx,
    keys,
    bytes,
    holeY: (tape, bit) => W.tapeY[tape] + (3.5 - bit) * (W.tapeWidth * 0.1),
    desk: { ...place(0, D.z), foot: footprint(place, 0, D.z, D.width / 2, D.depth / 2) },
    tapeZ: -0.05,
    runStone: place(W.runStone[0], W.runStone[1]),
    steam: [[-1.65, 0.4, -0.75]],
    foot: [...footprint(place, 0, D.z, D.width / 2, D.depth / 2), ...footprint(place, W.telegraph[0], W.telegraph[1], 0.3, 0.3), ...footprint(place, tx, -0.05, 0.55, 0.12)],
    view: W.view,
    blockers: [-0.6, 0.6].map((x) => ({ ...place(x, D.z), r: 0.55 })).concat([{ ...place(W.telegraph[0], W.telegraph[1]), r: 0.4 }, { ...place(tx, -0.05), r: 0.35 }], lanternBlocks(out.lanterns)),
  }
}

// LESSON 8, RING LOCK L: the great round brass lock on its carved base, the
// letter wheel in it, the two handles that turn it, the mirror behind its top.
// (Run 11: Ring Lock O, lesson 16, is the same lock: its own lanterns.)
export function lockLayout(center, toward, lanterns = config.ringLock.lanterns) {
  const K = config.ringLock
  const { place, out } = base(center, toward, lanterns)
  return {
    ...out,
    handles: [-1, 1].map((s) => ({ lx: s * (K.radius + 0.42), ly: K.y - 0.25, dir: s })),
    steam: [[1.35, 0.38, -0.55]],
    foot: [...footprint(place, 0, 0, K.radius + 0.62, 0.38), ...footprint(place, 0, config.act2.mirrorZ, 0.15, 0.15)],
    view: K.view,
    blockers: [-0.75, 0, 0.75].map((x) => ({ ...place(x, 0), r: 0.55 })).concat([-1, 1].map((s) => ({ ...place(s * (K.radius + 0.42), 0.05), r: 0.3 })), lanternBlocks(out.lanterns)),
  }
}

// LESSON 9, THE ABACUS: the tall brass frame of three rows of 8 rods (rod
// i at lx(i)), the top mirror, the small working adder on its stand.
export function abacusLayout(center, toward) {
  const A = config.abacus
  const { place, out } = base(center, toward, A.lanterns)
  const rodX = (i) => (i - 3.5) * (A.width / 8)
  return {
    ...out,
    rodX,
    adder: { ...place(A.adder[0], A.adder[1]), rodX: (j) => A.adder[0] + (j - 1.5) * 0.12, y: 1.05 },
    steam: [[-1.35, 0.4, -0.5]],
    foot: [...footprint(place, 0, 0, A.width / 2 + 0.3, 0.35), ...footprint(place, A.adder[0], A.adder[1], 0.3, 0.25)],
    view: A.view,
    blockers: [-0.7, 0, 0.7].map((x) => ({ ...place(x, 0), r: 0.5 })).concat([{ ...place(A.adder[0], A.adder[1]), r: 0.38 }], lanternBlocks(out.lanterns)),
  }
}

// LESSON 10, MIRROR RAILS: the register's 8 lamps, the rail and its comb
// of mirrors above them, the gantry with the top mirror, the three big
// levers on their stand, the 11 plaque.
export function railsLayout(center, toward) {
  const M = config.rails
  const { place, out } = base(center, toward, M.lanterns)
  const lampX = (i) => (i - 3.5) * M.pitch
  return {
    ...out,
    lampX,
    levers: [-1, 0, 1].map((k) => ({ lx: M.levers[0] + k * 0.26, ly: 0.95, lz: M.levers[1] + 0.25 })),
    plaque: { ...place(M.plaque.x, M.plaque.z), ly: M.plaque.y },
    steam: [[1.4, 0.38, -0.55]],
    foot: [...footprint(place, 0, 0, 1.25, 0.3), ...footprint(place, M.levers[0], M.levers[1], 0.4, 0.25), place(M.plaque.x, M.plaque.z)],
    view: M.view,
    blockers: [-0.8, 0, 0.8].map((x) => ({ ...place(x, 0), r: 0.5 })).concat([{ ...place(M.levers[0], M.levers[1]), r: 0.45 }, { ...place(M.plaque.x, M.plaque.z), r: 0.22 }], lanternBlocks(out.lanterns)),
  }
}

// A PLACEHOLDER RECEIVER (Run 10: The Multiplier's; Run 11: Doors'; Run
// 12: The Cipher's; Run 13: Instructions', sector 28, until Run 14): a
// brass post at its pad's edge, `d` meters from its middle toward the stop
// before, its glass eye at the branch's height.
export function receiverLayout(center, toward, d = config.instructions.receiver) {
  const f0 = frameToward(center, toward)
  const p = f0.toWorld(0, d)
  const f = frameToward(p, toward)
  const place = placer(f)
  return { turn: f.turn, toWorld: f.toWorld, center: place(0, 0), mirror: { ...place(0, 0), ly: config.branch.height }, foot: footprint(place, 0, 0, 0.25, 0.25), blockers: [{ ...place(0, 0), r: 0.35 }] }
}

// ── RING 2 (Run 11): lessons 11 to 16 ───────────────────────────────────
export const plaqueOn = (place, Q) => ({ ...place(Q.x, Q.z), ly: Q.y })

// LESSON 11, THE MULTIPLIER: the brass engine's 8 columns (column i at
// colX(i)), the fixed register on top, the 4 shifted rows, the sum and its
// carry lamps under them, the rows' levers on the right post, the ×0101 plaque.
export function multiplierLayout(center, toward) {
  const M = config.multiplier
  const { place, out } = base(center, toward, M.lanterns)
  const colX = (i) => (i - 3.5) * M.pitch
  const hw = 4 * M.pitch + 0.12
  return {
    ...out,
    colX,
    hw,
    top: M.regY + 0.2,
    levers: M.rowY.map((y) => ({ lx: M.leverX, ly: y, lz: 0.13 })),
    plaque: plaqueOn(place, M.plaque),
    steam: [[-1.3, 0.4, -0.55]],
    foot: [...footprint(place, 0, 0, hw + 0.4, 0.35), place(M.plaque.x, M.plaque.z)],
    view: M.view,
    blockers: [-0.65, 0, 0.65].map((x) => ({ ...place(x, 0), r: 0.5 })).concat([{ ...place(M.leverX, 0.05), r: 0.3 }, { ...place(M.plaque.x, M.plaque.z), r: 0.22 }], lanternBlocks(out.lanterns)),
  }
}

// LESSON 12, THE DARK RING: the ring of 16 marks (mark k at markAt(k):
// 0 at the top, clockwise as you face it), its hub and pointer, the
// console with the 8 levers, the invert and +1 levers and the register
// lamps, the −6 plaque.
export function darkRingLayout(center, toward) {
  const D = config.darkRing
  const { place, out } = base(center, toward, D.lanterns)
  const C = D.console
  const markAt = (k) => {
    const a = (k / 16) * Math.PI * 2
    return { lx: Math.sin(a) * D.marks, ly: D.y + Math.cos(a) * D.marks, a }
  }
  const face = C.z + C.depth / 2
  const levers = Array.from({ length: 10 }, (_, i) => (i < 8 ? { lx: (i - 3.5) * D.leverGap, ly: D.leverY, lz: face + 0.02 } : { lx: (i === 8 ? -1 : 1) * D.bigX, ly: D.leverY + 0.05, lz: face + 0.02 }))
  return {
    ...out,
    markAt,
    face,
    levers,
    ringZ: -0.12,
    plaque: plaqueOn(place, D.plaque),
    steam: [[-1.45, 0.4, -0.5]],
    foot: [...footprint(place, 0, -0.12, D.radius + 0.2, 0.3), ...footprint(place, 0, C.z, C.width / 2, C.depth / 2), place(D.plaque.x, D.plaque.z)],
    view: D.view,
    blockers: [-0.6, 0.6].map((x) => ({ ...place(x, -0.12), r: 0.5 })).concat([-0.7, 0, 0.7].map((x) => ({ ...place(x, C.z), r: 0.45 })), [{ ...place(D.plaque.x, D.plaque.z), r: 0.22 }], lanternBlocks(out.lanterns)),
  }
}

// LESSON 13, TAKE AWAY: like the Abacus (three rows of 8 rods, rod i at
// rodX(i)), the carry ball's chute and tray at the left of the sum row, the
// invert and +1 levers' stand, the plaque. It stands takeAway.shift meters
// east of its sector's middle (west: minus), off the held loop's first leg,
// which runs straight through the sector along x = 0.
export function takeAwayLayout(sectorCenter, toward) {
  const T = config.takeAway
  const center = { x: sectorCenter.x + T.shift, z: sectorCenter.z }
  const { place, out } = base(center, toward, T.lanterns)
  const rodX = (i) => (i - 3.5) * (T.width / 8)
  const [sx, sz] = T.levers
  return {
    ...out,
    rodX,
    top: T.rowY[0] + T.rod / 2 + 0.18,
    tray: { lx: -T.width / 2 - 0.32, ly: T.rowY[2] - T.ballDrop - 0.06 },
    levers: [-1, 1].map((k) => ({ lx: sx + k * 0.15, ly: 0.95, lz: sz + 0.22 })),
    plaque: plaqueOn(place, T.plaque),
    steam: [[1.3, 0.4, -0.5]],
    foot: [...footprint(place, 0, 0, T.width / 2 + 0.45, 0.35), ...footprint(place, sx, sz, 0.3, 0.22), place(T.plaque.x, T.plaque.z)],
    view: T.view,
    blockers: [-0.7, 0, 0.7].map((x) => ({ ...place(x, 0), r: 0.5 })).concat([{ ...place(sx, sz), r: 0.38 }, { ...place(T.plaque.x, T.plaque.z), r: 0.22 }], lanternBlocks(out.lanterns)),
  }
}

// LESSON 14, OVERFLOW: the odometer's 8 bit wheels (wheel j at wheelX(j)),
// the 5 hooks under it (hookX(k)) with the weights' shelf below, the 9th
// bit's ball and its tray at the left, the 3 plaque.
export function overflowLayout(center, toward) {
  const O = config.overflow
  const { place, out } = base(center, toward, O.lanterns)
  const wheelX = (j) => (j - 3.5) * O.pitch
  const hookX = (k) => (k - 2) * O.hookGap
  const hw = 4 * O.pitch + 0.2
  return {
    ...out,
    wheelX,
    hookX,
    hw,
    top: O.wheelY + O.wheel + 0.16,
    ball: { lx: -hw - 0.12, ly: O.wheelY },
    steam: [[1.35, 0.4, -0.5]],
    plaque: plaqueOn(place, O.plaque),
    foot: [...footprint(place, 0, 0, hw + 0.4, 0.38), place(O.plaque.x, O.plaque.z)],
    view: O.view,
    blockers: [-0.7, 0, 0.7].map((x) => ({ ...place(x, 0), r: 0.52 })).concat([{ ...place(O.plaque.x, O.plaque.z), r: 0.22 }], lanternBlocks(out.lanterns)),
  }
}

// LESSON 15, THE VAULT: the great round door in its stone and brass frame
// (it swings open on its left hinge), the mirror inside behind it, the
// three equation lecterns in front (clear of the door's swing), each with
// its plaque, lamp and 4 levers (lever i: lectern i >> 2), and the room
// kept for the Wing Stone.
export function vaultLayout(center, toward) {
  const V = config.vault
  const { place, out } = base(center, toward, V.lanterns, [0, V.mirrorZ])
  const R = V.door.radius
  const lecterns = V.lecterns.map(([x, z]) => ({ ...place(x, z), foot: footprint(place, x, z, 0.42, 0.22) }))
  const levers = Array.from({ length: 12 }, (_, i) => {
    const [x, z] = V.lecterns[i >> 2]
    return { lx: x + ((i & 3) - 1.5) * V.leverGap, ly: V.leverY, lz: z + 0.2 }
  })
  return {
    ...out,
    lecterns,
    levers,
    hinge: { lx: -R - 0.04, lz: V.door.z + V.door.depth / 2 + 0.02 },
    wingStone: place(V.wingStone[0], V.wingStone[1]),
    steam: [[1.75, 0.4, -0.45]],
    foot: [...footprint(place, 0, 0, V.frame + 0.15, 0.4), ...footprint(place, 0, V.mirrorZ, 0.2, 0.2), ...lecterns.flatMap((l) => l.foot)],
    view: V.view,
    blockers: [-1.1, -0.4, 0.4, 1.1].map((x) => ({ ...place(x, 0), r: 0.5 })).concat(V.lecterns.map(([x, z]) => ({ ...place(x, z), r: 0.42 })), lanternBlocks(out.lanterns)),
  }
}
