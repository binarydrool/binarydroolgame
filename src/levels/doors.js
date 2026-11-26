import config from '../game.config.js'
import { newPieces, newSelects } from './pieces.js'
import { AND, OR, comboA, comboAt, comboB, gate, tableOf } from './logic.js'

// LESSON 17, DOORS (sector 19, Ring 3 slice 3): NOT, AND and OR, built out
// of light. Three small demo gates on plinths (NOT, AND, OR) show each rule
// working: their input rods cycle every beat and their output rod lights
// when it should. The main piece: tall glass doors in a brass observatory
// frame, standing in the branch (a glass eye at its top catches it). Two
// input rods A and B cycle 00, 01, 10, 11, a combination a beat. Three
// crystal sockets: one on A (clear glass or NOT), one on B (clear glass or
// NOT), one joining them (AND or OR); a click turns a crystal to its other
// kind. Under the door a carved row of 4 lamps shows the target 0010 (lit
// only for A 1, B 0); a live row beside it shows the door's own output for
// each of the 4 combinations. When both rows match (A clear, B NOT, join
// AND) it completes: the doors swing open and the fixed mirror behind them
// sends the branch on. Plain JavaScript: the Node tests try all 8 settings.

export { AND, OR }
export const SOCKETS = 3 // 0: on A, 1: on B, 2: the join
export const TARGET = 0b0010 // lit only for A 1, B 0
export const CODEX_ID = 'doors-logic'
export const CODEX = 'You just built logic out of light: NOT flips it, AND needs both, OR needs either.'

// A setting is 3 bits: bit 2 A's crystal is NOT, bit 1 B's is NOT, bit 0 the join is OR.
export const notA = (v) => (v >> 2) & 1
export const notB = (v) => (v >> 1) & 1
export const joinOf = (v) => (v & 1 ? OR : AND)
export const GOAL = 0b010 // A clear, B NOT, join AND
export const START = 0b001 // A clear, B clear, join OR (it lets most light through: 0111)
// The door's output for inputs a, b under setting v.
export const doorOut = (v, a, b) => gate(joinOf(v), a ^ notA(v), b ^ notB(v))
// Its whole table (the live row).
export const tableOfSetting = (v) => tableOf((a, b) => doorOut(v, a, b))

export function createDoors(value = START, solved = false) {
  return { value, solved }
}
// Click socket i: its crystal turns to its other kind. Returns { state,
// events }: 'turn', and 'match' the moment the live row reads 0010.
export function turnDoors(state, i) {
  if (state.solved || !Number.isInteger(i) || i < 0 || i >= SOCKETS) return { state, events: [] }
  const value = state.value ^ (1 << (2 - i))
  const match = tableOfSetting(value) === TARGET
  return { state: { value, solved: match }, events: match ? ['turn', 'match'] : ['turn'] }
}

// THE LOOK (no garbage). pieces 0..2: the socket crystals (a quick half
// turn when clicked; their glow: lit while their own output is 1); 3, 4:
// the left and right doors (they swing open on their outer hinges); 6..8:
// the demo gates' crystals (NOT, AND, OR: lit with their output).
// selects 0: the demo rods (bits: NOT in, NOT out, AND a, AND b, AND out,
// OR a, OR b, OR out); 1: the main rods (A in, B in, A after its crystal,
// B after its crystal, the door's output); 2: the live row (bit 3 − k: the
// output for combination k); 3: the sockets' kinds (bit 2 − i: NOT or OR);
// 4: the combination now (0..3: the pointer over its column).
// v[0]: how far open (0..1; set by the branch machine's ease, fx.open).
export const PIECE_CRYSTAL = 0
export const PIECE_DOOR = 3
export const PIECE_DEMO = 6
export function createDoorsFx(value) {
  const fx = { piece: newPieces(), sel: newSelects(), t: new Float64Array(SOCKETS), open: 0.5, now: 0.5, dt: 0.5 }
  fx.open = 0
  fx.now = 0
  fx.dt = 0
  for (let i = 0; i < SOCKETS; i++) fx.t[i] = -10
  setDoorsFx(fx, value)
  return fx
}
export function setDoorsFx(fx, value) {
  fx.sel[2] = tableOfSetting(value)
  fx.sel[3] = value
}
export function turnDoorsFx(fx, value, i) {
  fx.t[i] = fx.now
  setDoorsFx(fx, value)
}
export function stepDoorsFx(fx, value) {
  const D = config.doors
  const k = comboAt(fx.now)
  const a = comboA(k)
  const b = comboB(k)
  // the demo gates: NOT shows A's half of the cycle (0, 0, 1, 1 → 1, 1, 0, 0)
  const nOut = a ^ 1
  const andOut = a & b
  const orOut = a | b
  fx.sel[0] = a | (nOut << 1) | (a << 2) | (b << 3) | (andOut << 4) | (a << 5) | (b << 6) | (orOut << 7)
  const a2 = a ^ notA(value)
  const b2 = b ^ notB(value)
  const out = doorOut(value, a, b)
  fx.sel[1] = a | (b << 1) | (a2 << 2) | (b2 << 3) | (out << 4)
  fx.sel[4] = k
  const P = fx.piece
  const glow = (on) => (on ? 1 : 0.12)
  // the socket crystals: a half turn on a click (eased), lit with their own output
  for (let i = 0; i < SOCKETS; i++) {
    const s = Math.min(1, (fx.now - fx.t[i]) / Math.max(0.05, D.turnSeconds))
    P[(PIECE_CRYSTAL + i) * 4] = (1 - s * s * (3 - 2 * s)) * Math.PI
  }
  P[(PIECE_CRYSTAL + 0) * 4 + 3] = glow(a2)
  P[(PIECE_CRYSTAL + 1) * 4 + 3] = glow(b2)
  P[(PIECE_CRYSTAL + 2) * 4 + 3] = glow(out)
  P[(PIECE_DEMO + 0) * 4 + 3] = glow(nOut)
  P[(PIECE_DEMO + 1) * 4 + 3] = glow(andOut)
  P[(PIECE_DEMO + 2) * 4 + 3] = glow(orOut)
  // the doors swing open (each on its outer hinge, the left one turning left)
  const o = fx.open
  const e = o * o * (3 - 2 * o)
  const swing = e * ((D.openAngle * Math.PI) / 180)
  P[PIECE_DOOR * 4] = swing
  P[(PIECE_DOOR + 1) * 4] = -swing
}
