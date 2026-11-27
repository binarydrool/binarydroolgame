import config from '../game.config.js'
import { pointAt } from '../sectors/geometry.js'
import { branchLayouts } from '../beam/branch.js'
import { footprint, frameToward, lanternAt, lanternBlocks, placer } from './act2Layout.js'

// WHERE RUN 16'S PIECES STAND, in plain JavaScript (no three.js), like the
// other layouts: every piece on the sand's real height.
//  runStoneLayout   the Run Stone at First Words' pad's front right edge
//                   (the room kept since Run 10: firstWords.runStone),
//                   facing the way First Words does, its round brass
//                   plate on the sand in front
//  wingStoneLayout  the Wing Stone at The Vault's pad's left edge (the
//                   room kept since Run 11: vault.wingStone), facing the
//                   way The Vault does
//  workbenchLayout  the Workbench at the Gate, on the landing spot's left
//                   as you face north (workbench.bearing, radius), facing
//                   the landing spot, off its view north
// Local frames: +z toward you as you stand in front, x left to right.

// a frame at `c` turned `turn` (like the machine it stands by)
function frameTurned(c, turn) {
  return frameToward(c, { x: c.x + Math.sin(turn), z: c.z + Math.cos(turn) })
}

export function runStoneLayout(lays = branchLayouts()) {
  const W = lays.stops.W
  const S = config.runStone
  const f = frameTurned(W.runStone, W.turn)
  const place = placer(f)
  const center = place(0, 0)
  const lanterns = S.lanterns.map(([x, z]) => lanternAt(place, x, z))
  const plate = place(0, S.plate.z)
  return {
    turn: f.turn,
    toWorld: f.toWorld,
    center,
    plate,
    lanterns,
    steam: [],
    foot: [...footprint(place, 0, 0, S.slab.width / 2 + 0.1, S.slab.depth / 2 + 0.1), ...footprint(place, 0, S.plate.z, S.plate.radius, S.plate.radius)],
    blockers: [{ ...center, r: S.slab.width / 2 + 0.1 }, ...lanternBlocks(lanterns)],
    view: S.view,
  }
}

export function wingStoneLayout(lays = branchLayouts()) {
  const V = lays.stops.V
  const S = config.wingStone
  const f = frameTurned(V.wingStone, V.turn)
  const place = placer(f)
  const center = place(0, 0)
  const lanterns = S.lanterns.map(([x, z]) => lanternAt(place, x, z))
  const stoneX = (i) => (i - 1.5) * S.stones.gap + 0.1
  return {
    turn: f.turn,
    toWorld: f.toWorld,
    center,
    stoneX,
    lanterns,
    steam: [],
    foot: footprint(place, 0, 0, S.slab.width / 2 + 0.1, S.slab.depth / 2 + 0.12),
    blockers: [{ ...center, r: S.slab.width / 2 + 0.1 }, ...lanternBlocks(lanterns)],
    view: S.view,
  }
}

// THE WORKBENCH: a long brass and stone table with three tools' upright
// panels on its top (tool i at tools[i]: the byte register, the gate
// bench, the 4 bit adder: levers on each panel's face, their readouts
// above), the program roll standing on its own legs behind the table's
// right end (its 8 lines: an opcode and a number wheel each), its little
// pixel board on its stand beside it, and the flash lamps on the table in
// front of the roll.
const DEG = Math.PI / 180
export function workbenchLayout() {
  const B = config.workbench
  const c = pointAt(B.bearing * DEG, B.radius)
  const land = { x: 0, z: config.player.startDistance }
  const f = frameToward(c, land)
  const place = placer(f)
  const center = place(0, 0)
  const T = B.table
  const P = B.panel
  const lanterns = B.lanterns.map(([x, z]) => lanternAt(place, x, z))
  const [xr, xg, xa] = B.tools
  const face = P.z + P.depth / 2 // the panels' faces (local z)
  const lz = face + 0.02 // the levers' pivots stand just off them
  const row = (x0, n, y, g = B.leverGap) => Array.from({ length: n }, (_, i) => ({ lx: x0 + (i - (n - 1) / 2) * g, ly: y, lz }))
  const register = { x: xr, levers: row(xr, 8, P.leverY), lampY: P.lampY, readY: P.readY }
  const gates = { x: xg, levers: [{ lx: xg - 0.27, ly: P.leverY, lz }, { lx: xg - 0.11, ly: P.leverY, lz }], crystal: { lx: xg + 0.13, ly: P.leverY + 0.08, lz: face + 0.07 }, outX: xg + 0.32 }
  const adder = { x: xa, a: row(xa + 0.06, 4, P.leverY + 0.2), b: row(xa + 0.06, 4, P.leverY) }
  // the program roll (built like a program machine's: world/act5Parts.js programRoll)
  const G = config.program
  const R = B.roll
  const n = 8
  const pitch = B.pitch
  const lineY = (i) => B.rollTop - i * pitch
  const rowX = (key) => R.x + G.row[key]
  const wz = R.z + G.wheel.radius * 0.45
  const roll = {
    x: R.x,
    z: R.z,
    top: B.rollTop,
    n,
    pitch,
    cx: R.x + (G.row.pointer + G.row.lamps + 7 * G.row.lampGap) / 2,
    hw: (G.row.lamps + 7 * G.row.lampGap - G.row.pointer) / 2 + 0.07,
    bottom: lineY(n - 1) - pitch * 1.15,
    lineY,
    rowX,
    wz,
  }
  const wheels = []
  for (let i = 0; i < n; i++) for (const field of ['op', 'arg']) wheels.push({ line: i, field, lx: rowX(field), ly: lineY(i), lz: wz })
  const Bd = B.board
  const board = { ...Bd, cell: B.boardCell }
  const flash = { x: R.x, y: T.height + 0.07, z: T.depth / 2 - 0.16 }
  const foot = [
    ...footprint(place, 0, 0, T.width / 2, T.depth / 2),
    ...footprint(place, roll.cx, R.z - 0.08, roll.hw + 0.1, 0.18),
    ...footprint(place, Bd.x, Bd.z - 0.1, 0.36, 0.26),
    ...lanterns.flatMap((l) => l.foot),
  ]
  const blockers = [-1.45, -0.5, 0.45, 1.4].map((x) => ({ ...place(x, 0), r: 0.6 })).concat([{ ...place(roll.cx, R.z - 0.08), r: 0.45 }, { ...place(Bd.x, Bd.z - 0.1), r: 0.42 }], lanternBlocks(lanterns))
  return { turn: f.turn, toWorld: f.toWorld, center, place, table: T, panel: P, face, register, gates, adder, roll, wheels, board, flash, lanterns, steam: [], foot, blockers, view: B.view }
}
