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

// THE WORKBENCH: a long brass and stone table; each tool's board stands up
// behind its top (tool i at tools[i]): the byte register, the gate bench,
// the 4 bit adder, the program roll (with its little pixel board).
const DEG = Math.PI / 180
export function workbenchLayout() {
  const B = config.workbench
  const c = pointAt(B.bearing * DEG, B.radius)
  const land = { x: 0, z: config.player.startDistance }
  const f = frameToward(c, land)
  const place = placer(f)
  const center = place(0, 0)
  const T = B.table
  const lanterns = B.lanterns.map(([x, z]) => lanternAt(place, x, z))
  const [xr, xg, xa, xp] = B.tools
  const gap = B.leverGap
  const lz = T.depth / 2 - 0.12 // the levers' row: near the table's front edge (local z)
  const ly = T.height + 0.04
  const row = (x0, n, g = gap) => Array.from({ length: n }, (_, i) => ({ lx: x0 + (i - (n - 1) / 2) * g, ly, lz }))
  const register = { x: xr, levers: row(xr, 8) }
  const gates = { x: xg, levers: row(xg - 0.18, 2, 0.12), socket: { lx: xg + 0.16, ly: ly + 0.05, lz } }
  const adder = { x: xa, a: row(xa, 4), b: row(xa, 4).map((l) => ({ ...l, lz: lz - 0.17 })) }
  // the program roll: 8 lines on its own upright board (its opcode and number wheels), a small pixel board beside it
  const G = config.program
  const lineY = (i) => B.rollTop - i * B.pitch
  const roll = { x: xp - 0.12, lineY, opX: xp - 0.22, argX: xp - 0.07, lampX: xp + 0.05, z: -T.depth / 2 + 0.2, pointerX: xp - 0.33 }
  const wheels = []
  for (let i = 0; i < 8; i++) for (const field of ['op', 'arg']) wheels.push({ line: i, field, lx: field === 'op' ? roll.opX : roll.argX, ly: lineY(i), lz: roll.z + 0.05 })
  const board = { x: xp + 0.33, y: 1.42, z: -T.depth / 2 + 0.24, cell: 0.06, tilt: G.tilt }
  const foot = [...footprint(place, 0, 0, T.width / 2, T.depth / 2), ...lanterns.flatMap((l) => l.foot)]
  const blockers = [-1.3, -0.45, 0.45, 1.3].map((x) => ({ ...place(x, 0), r: 0.62 })).concat(lanternBlocks(lanterns))
  return { turn: f.turn, toWorld: f.toWorld, center, place, table: T, register, gates, adder, roll, wheels, board, lanterns, steam: [], foot, blockers, view: B.view }
}
