import config from '../game.config.js'
import { newPieces, newSelects } from './pieces.js'
import { createLeverFx, setLever, stepLevers, swingTo } from './levers.js'
import { AND, GATE_TABLES, NOR, OR, XOR, gate } from './logic.js'

// LESSON 19, TRUTH STONES (sector 21, Ring 3 slice 5): find the hidden
// gate. A great carved stone door stands in the branch with three sealed
// truth stones set in it (left, middle, right). Each stone has two input
// levers (A and B, up = 1) feeding glass rods into it, and one output lamp:
// the gate sealed inside lights it or not. In front of each, a brass cradle
// holds one of six crystals, turned by clicks: AND, OR, XOR, NAND, NOR,
// XNOR, each etched with its own 4 lamp truth table (no words), and lit
// with its own output for the levers, so the player can compare it with
// the stone's lamp, combination by combination. The hidden gates: left
// XOR, middle NOR, right AND. All three cradles right and the door rolls
// aside; the fixed mirror behind it sends the branch on. Only 1 of the 216
// cradle settings opens it (tested). Plain JavaScript.

export const STONES = 3
export const KINDS = GATE_TABLES.length // the six crystals
export const HIDDEN = [XOR, NOR, AND]
export const LEVERS = STONES * 2 // stone i's A is lever 2i, its B lever 2i + 1
export const CRADLES = KINDS ** STONES // 216 settings
export const CODEX_ID = 'truth-stones'
export const CODEX = 'You just read a gate by its truth table: try every input and watch what comes out.'

// The cradles as one number (0..215): stone 0's crystal is the highest base-6 digit.
export const cradleOf = (c, i) => Math.floor(c / KINDS ** (STONES - 1 - i)) % KINDS
export const withCradle = (c, i, kind) => c + (kind - cradleOf(c, i)) * KINDS ** (STONES - 1 - i)
export const GOAL = HIDDEN.reduce((c, g) => c * KINDS + g, 0)
export const START_CRADLES = [OR, OR, OR].reduce((c, g) => c * KINDS + g, 0) // every cradle starts with OR (none right)
// The 6 levers as one number: bit 5 is lever 0 (stone 0's A).
export const leverUp = (v, j) => (v >> (LEVERS - 1 - j)) & 1
// Stone i's lamp for the levers v (its hidden gate on its two inputs).
export const stoneOut = (v, i) => gate(HIDDEN[i], leverUp(v, 2 * i), leverUp(v, 2 * i + 1))
// A crystal of kind g's own output for stone i's levers.
export const crystalOut = (v, i, g) => gate(g, leverUp(v, 2 * i), leverUp(v, 2 * i + 1))
// Does the cradle setting match every hidden gate? (its tables equal: the gates are all different)
export const opens = (c) => [0, 1, 2].every((i) => GATE_TABLES[cradleOf(c, i)] === GATE_TABLES[HIDDEN[i]])

export function createTruth(levers = 0, cradles = START_CRADLES, solved = false) {
  return { levers, cradles, solved }
}
// A click: picks 0..5 flip lever j; picks 6..8 turn cradle i (pick − 6) to
// its next crystal. Returns { state, events }: 'flip' or 'turn', and
// 'match' the moment all three cradles hold the right crystal.
export const PICK_CRADLE = LEVERS
export function workTruth(state, p) {
  if (state.solved || !Number.isInteger(p) || p < 0 || p >= LEVERS + STONES) return { state, events: [] }
  if (p < LEVERS) return { state: { ...state, levers: state.levers ^ (1 << (LEVERS - 1 - p)) }, events: ['flip'] }
  const i = p - LEVERS
  const cradles = withCradle(state.cradles, i, (cradleOf(state.cradles, i) + 1) % KINDS)
  const match = opens(cradles)
  return { state: { levers: state.levers, cradles, solved: match }, events: match ? ['turn', 'match'] : ['turn'] }
}

// THE LOOK (no garbage). pieces 0..2: the cradles' crystals (a quick turn
// on a click; lit with their own output for their stone's levers); 3: the
// great stone door (it rolls aside: slide along x, turning about its axle);
// 4..9: the levers. selects 0: the stones' lamps (bit i); 1: the input rods
// (bit j: lever j up); 2..4: each cradle's crystal (0..5: its shape and
// etched table show). Set fx.open (how far the branch machine has eased it).
export const PIECE_CRADLE = 0
export const PIECE_DOOR = 3
export const PIECE_LEVER = 4
export function createTruthFx(levers, cradles) {
  const up = (config.act2.leverAngle * Math.PI) / 180
  const fx = { levers: createLeverFx(LEVERS, up, Array.from({ length: LEVERS }, (_, j) => leverUp(levers, j) === 1)), piece: newPieces(), sel: newSelects(), t: new Float64Array(STONES), open: 0.5, now: 0.5, dt: 0.5 }
  fx.open = 0
  fx.now = 0
  fx.dt = 0
  for (let i = 0; i < STONES; i++) fx.t[i] = -10
  setTruthFx(fx, levers, cradles)
  return fx
}
export function setTruthFx(fx, levers, cradles) {
  for (let j = 0; j < LEVERS; j++) setLever(fx.levers, j, leverUp(levers, j) === 1)
  writeSel(fx, levers, cradles)
}
function writeSel(fx, levers, cradles) {
  let lamps = 0
  for (let i = 0; i < STONES; i++) lamps |= stoneOut(levers, i) << i
  fx.sel[0] = lamps
  let rods = 0
  for (let j = 0; j < LEVERS; j++) rods |= leverUp(levers, j) << j
  fx.sel[1] = rods
  for (let i = 0; i < STONES; i++) fx.sel[2 + i] = cradleOf(cradles, i)
}
export function workTruthFx(fx, levers, cradles, p) {
  if (p < LEVERS) swingTo(fx.levers, p, leverUp(levers, p) === 1)
  else fx.t[p - LEVERS] = fx.now
  writeSel(fx, levers, cradles)
}
export function stepTruthFx(fx, levers, cradles) {
  const T = config.truth
  fx.levers.now = fx.now
  stepLevers(fx.levers, config.switchboard.levers)
  const P = fx.piece
  for (let j = 0; j < LEVERS; j++) P[(PIECE_LEVER + j) * 4] = fx.levers.ang[j]
  for (let i = 0; i < STONES; i++) {
    const s = Math.min(1, (fx.now - fx.t[i]) / Math.max(0.05, T.turnSeconds))
    const j = (PIECE_CRADLE + i) * 4
    P[j] = (1 - s * s * (3 - 2 * s)) * Math.PI * 2 * (1 / KINDS) * -1
    P[j + 3] = crystalOut(levers, i, cradleOf(cradles, i)) ? 1 : 0.12
  }
  // the door rolls aside (its slide along x, its turn about its axle: it rolls without slipping)
  const o = fx.open
  const e = o * o * (3 - 2 * o)
  const d = e * T.roll
  P[PIECE_DOOR * 4] = -d / T.door.radius
  P[PIECE_DOOR * 4 + 1] = d
}
