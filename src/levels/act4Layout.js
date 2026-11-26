import config from '../game.config.js'
import { base, footprint, lanternBlocks } from './act2Layout.js'
import { FEEDS } from './oneCrystal.js'

// WHERE ACT 4'S PIECES STAND (Run 12: lessons 17 to 22), in plain
// JavaScript (no three.js), like act2Layout.js: each machine stands on its
// sector's flat sand pad and FACES THE WAY YOU COME IN (local +z toward the
// stop the branch arrives from; local x left to right as you face it), and
// every piece stands on the sand's real height. Each layout gives turn,
// toWorld, center, mirror (its top mirror at the branch's height),
// lanterns, blockers, foot, steam, view and its own pieces' places.

const MZ = (z) => [0, z]

// LESSON 17, DOORS: the observatory frame and its two glass doors on their
// carved step (the target and live rows on its face), the fixed mirror
// behind, the console with the A and B rods and the three crystal sockets,
// the three demo gates on their plinths (NOT, AND, OR).
export function doorsLayout(center, toward) {
  const D = config.doors
  const { place, out } = base(center, toward, D.lanterns, MZ(D.mirrorZ))
  const C = D.console
  const B = D.board
  const hw = D.width / 2
  const top = C.height + B.height
  const boardZ = C.z - C.depth / 2 + 0.08 // the board stands on the console's back edge
  // the three sockets on the board (A's, B's, the join), in scene space
  const sockets = [
    { lx: C.x + B.socketX, ly: B.rodA, lz: boardZ + 0.06 },
    { lx: C.x + B.socketX, ly: B.rodB, lz: boardZ + 0.06 },
    { lx: C.x + B.joinX, ly: (B.rodA + B.rodB) / 2, lz: boardZ + 0.06 },
  ]
  const demos = D.demos.map(([x, z]) => ({ ...place(x, z), foot: footprint(place, x, z, 0.26, 0.22) }))
  return {
    ...out,
    hw,
    boardZ,
    top,
    sockets,
    demos,
    // the frame's two posts reach over the branch's height: the branch passes between them (tested)
    posts: [-1, 1].map((s) => ({ ...place(s * (hw + 0.13), D.frameZ), hx: 0.1, hz: 0.12, y1: D.frameTop })),
    steam: [[1.75, 0.4, -0.55]],
    foot: [...footprint(place, 0, D.frameZ, hw + 0.3, 0.32), ...footprint(place, 0, D.mirrorZ, 0.2, 0.2), ...footprint(place, C.x, C.z, C.width / 2, C.depth / 2), ...demos.flatMap((d) => d.foot)],
    view: D.view,
    blockers: [-0.75, 0, 0.75].map((x) => ({ ...place(x, D.frameZ), r: 0.5 })).concat(
      [-0.35, 0.35].map((x) => ({ ...place(C.x + x, C.z), r: 0.38 })),
      demos.map((d) => ({ x: d.x, z: d.z, r: 0.32 })),
      [{ ...place(0, D.mirrorZ), r: 0.25 }],
      lanternBlocks(out.lanterns),
    ),
  }
}

// LESSON 18, POPPY FIELD: the carved stone bed of 3 rows by 4 poppies
// (poppy i = row i >> 2, col i & 3: row 0 the far row), its top mirror
// behind on a brass post, the demo bed beside it with its arm.
export function poppyLayout(center, toward) {
  const P = config.poppy
  const { place, out } = base(center, toward, P.lanterns, MZ(P.mirrorZ))
  const Bd = P.bed
  const poppies = Array.from({ length: 12 }, (_, i) => {
    const r = Math.floor(i / 4)
    const c = i % 4
    return { r, c, lx: (c - 1.5) * Bd.pitch, lz: Bd.z + (r - 1) * Bd.pitch, ly: Bd.y + P.stem }
  })
  const hx = 2 * Bd.pitch + 0.22
  const hz = 1.5 * Bd.pitch + 0.2
  const Dm = P.demo
  return {
    ...out,
    poppies,
    bed: { hx, hz },
    demo: { ...place(Dm.x, Dm.z), poppies: [-1, 1].map((s) => ({ lx: Dm.x + (s * Dm.gap) / 2, lz: Dm.z })) },
    steam: [[-1.7, 0.4, -0.6]],
    foot: [...footprint(place, 0, Bd.z, hx, hz), ...footprint(place, 0, P.mirrorZ, 0.18, 0.18), ...footprint(place, Dm.x, Dm.z, 0.36, 0.22)],
    view: P.view,
    blockers: [-0.65, 0.65].flatMap((x) => [-0.35, 0.35].map((z) => ({ ...place(x, Bd.z + z), r: 0.5 }))).concat([{ ...place(0, P.mirrorZ), r: 0.25 }, { ...place(Dm.x, Dm.z), r: 0.38 }], lanternBlocks(out.lanterns)),
  }
}

// LESSON 19, TRUTH STONES: the great round stone door in its track (it
// rolls aside to the right), the three truth stones set in it, the pillars
// and lintel just behind its track, the fixed mirror behind, the bench in
// front with each stone's two levers (lever j: stone j >> 1) and its cradle.
export function truthLayout(center, toward) {
  const T = config.truth
  const { place, out } = base(center, toward, T.lanterns, MZ(T.mirrorZ))
  const Bn = T.bench
  const face = Bn.z + Bn.depth / 2
  const levers = Array.from({ length: 6 }, (_, j) => ({ lx: T.stones[j >> 1] + ((j & 1) - 0.5) * T.leverGap, ly: Bn.height - 0.22, lz: face + 0.02 }))
  const cradles = T.stones.map((x) => ({ lx: x, ly: Bn.height, lz: Bn.z }))
  const R = T.door.radius
  return {
    ...out,
    face,
    levers,
    cradles,
    posts: [-1, 1].map((s) => ({ ...place(s * T.frame.x, T.frame.z), hx: 0.22, hz: 0.18, y1: T.frame.top })),
    steam: [[-1.9, 0.4, -0.75]],
    foot: [...footprint(place, T.roll / 2, T.door.z, R + T.roll / 2 + 0.15, 0.3), ...footprint(place, 0, T.frame.z, T.frame.x + 0.25, 0.2), ...footprint(place, 0, T.mirrorZ, 0.2, 0.2), ...footprint(place, 0, Bn.z, Bn.width / 2, Bn.depth / 2)],
    view: T.view,
    blockers: [-1.1, -0.35, 0.35, 1.1, 2.0, 2.8, 3.6, 4.4].map((x) => ({ ...place(x, T.door.z), r: 0.45 })).concat(
      [-1, 1].map((s) => ({ ...place(s * T.frame.x, T.frame.z), r: 0.3 })),
      [-1, 0, 1].map((x) => ({ ...place(x, Bn.z), r: 0.45 })),
      [{ ...place(0, T.mirrorZ), r: 0.25 }],
      lanternBlocks(out.lanterns),
    ),
  }
}

// LESSON 20, ONE CRYSTAL: the three boards in their glass cases (board b
// at boards[b], turned toward the middle), each one's emitters, NAND
// crystals and feed mirrors (on the board: u across, v up), the great NAND
// crystal on its post behind. toScene(b, u, v, w) gives a board point in
// scene space; feedAngles: feed f's turn for its choice c (feed f * 4 + c),
// so its mirror faces the source it sees.
export function oneCrystalLayout(center, toward) {
  const O = config.oneCrystal
  const { place, out } = base(center, toward, O.lanterns, MZ(O.mirrorZ))
  const Bd = O.board
  const toScene = (b, u, v, w = 0) => {
    const [x, z, r] = O.boards[b]
    return { x: x + u * Math.cos(r) + w * Math.sin(r), y: Bd.y + v, z: z - u * Math.sin(r) + w * Math.cos(r) }
  }
  // a source's point on board b (0 A, 1 B, 2.. crystal c's output side)
  const sourceUV = (b, s) => {
    const p = O.pieces[b]
    if (s === 0) return p.a
    if (s === 1) return p.b
    const c = p.crystals[s - 2]
    return [c[0] + 0.07, c[1]]
  }
  const feedAngles = new Float64Array(FEEDS.length * 4)
  FEEDS.forEach((fd, f) => {
    const m = O.pieces[fd.b].feeds[fd.c][fd.side]
    fd.sources.forEach((s, ch) => {
      const [su, sv] = sourceUV(fd.b, s)
      feedAngles[f * 4 + ch] = Math.atan2(sv - m[1], su - m[0])
    })
  })
  return {
    ...out,
    toScene,
    sourceUV,
    feedAngles,
    boards: O.boards.map(([x, z]) => ({ ...place(x, z), foot: footprint(place, x, z, Bd.width / 2 + 0.1, 0.3) })),
    steam: [[1.95, 0.4, -0.7]],
    foot: [...O.boards.flatMap(([x, z]) => footprint(place, x, z, Bd.width / 2 + 0.1, 0.3)), ...footprint(place, 0, O.mirrorZ, 0.22, 0.22)],
    view: O.view,
    blockers: O.boards.flatMap(([x, z]) => [-0.35, 0.35].map((u) => ({ ...place(x + u, z), r: 0.42 }))).concat([{ ...place(0, O.mirrorZ), r: 0.28 }], lanternBlocks(out.lanterns)),
  }
}

// LESSON 21, HALF ADDER: the brass and glass adder's board (its two
// emitters, its two sockets and their lamps), its top mirror behind, the
// carved table of 4 rows on its stand to the left.
export function halfAdderLayout(center, toward) {
  const H = config.halfAdder
  const { place, out } = base(center, toward, H.lanterns, MZ(H.mirrorZ))
  const Tb = H.table
  return {
    ...out,
    sockets: H.sockets.map((x) => ({ lx: x, ly: H.socketY, lz: 0.09 })),
    table: { ...place(Tb.x, Tb.z), foot: footprint(place, Tb.x, Tb.z, Tb.width / 2, 0.22) },
    steam: [[1.5, 0.4, -0.5]],
    foot: [...footprint(place, 0, 0, H.board.width / 2 + 0.3, 0.32), ...footprint(place, Tb.x, Tb.z, Tb.width / 2, 0.22), ...footprint(place, 0, H.mirrorZ, 0.2, 0.2)],
    view: H.view,
    blockers: [-0.5, 0.5].map((x) => ({ ...place(x, 0), r: 0.5 })).concat([{ ...place(Tb.x, Tb.z), r: 0.45 }, { ...place(0, H.mirrorZ), r: 0.25 }], lanternBlocks(out.lanterns)),
  }
}

// LESSON 22, FULL ADDER: the 4 stations in a row (station i at
// stationX[i]: the 1s on the right), the 3 carry mirrors between them, the
// fifth lamp on the left, the three sums' lecterns in front, its top mirror.
export function fullAdderLayout(center, toward) {
  const F = config.fullAdder
  const { place, out } = base(center, toward, F.lanterns, MZ(F.mirrorZ))
  const S = F.station
  const plaques = F.plaques.map(([x, z]) => ({ ...place(x, z), foot: footprint(place, x, z, 0.4, 0.2) }))
  const hw = -F.stationX[3] + S.width / 2 + 0.2
  return {
    ...out,
    hw,
    plaques,
    mirrors: F.mirrorX.map((x) => ({ lx: x, ly: F.mirrorY, lz: F.mirrorFront })),
    steam: [[3.3, 0.4, -0.55]],
    foot: [...footprint(place, 0, 0, hw + 1.0, S.depth / 2 + 0.1), ...plaques.flatMap((p) => p.foot), ...footprint(place, 0, F.mirrorZ, 0.2, 0.2)],
    view: F.view,
    blockers: [...F.stationX, F.fifth].map((x) => ({ ...place(x, 0), r: 0.55 })).concat(
      F.mirrorX.map((x) => ({ ...place(x, F.mirrorFront), r: 0.2 })),
      plaques.map((p) => ({ x: p.x, z: p.z, r: 0.38 })),
      [{ ...place(0, F.mirrorZ), r: 0.25 }],
      lanternBlocks(out.lanterns),
    ),
  }
}
