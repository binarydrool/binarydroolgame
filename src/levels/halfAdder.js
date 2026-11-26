import config from '../game.config.js'
import { newPieces, newSelects } from './pieces.js'
import { AND, COMBOS, NAND, OR, XOR, comboA, comboAt, comboB, gate } from './logic.js'

// LESSON 21, HALF ADDER (sector 23, Ring 3 slice 7): 1 + 1 with light. A
// brass and glass adder: inputs A and B cycle a combination a beat; two
// gate sockets, SUM and CARRY (two output lamps, the carry on the left),
// each turned by clicks through AND, OR, XOR and NAND. A carved table of 4
// rows shows 0+0 = 00, 0+1 = 01, 1+0 = 01, 1+1 = 10 as lamp pairs, and a
// live pair beside each row shows what the adder makes for it (a pointer
// steps down the rows with the beat). It starts SUM AND, CARRY OR (Run
// 13: neither starts right). SUM XOR and CARRY AND, and it
// completes: its top mirror turns and sends the branch out across Ring 2
// to Full Adder. Only 1 of the 16 settings works (tested). Plain JavaScript.

export const CHOICES = [AND, OR, XOR, NAND] // what a socket turns through, in order
export const SUM = 0 // the sockets
export const CARRY = 1
export const CODEX_ID = 'half-adder'
export const CODEX = 'You just built a half adder: XOR makes the sum, AND makes the carry.'

// A setting is 0..15: the sum socket's choice × 4 + the carry socket's.
export const sumGate = (v) => CHOICES[(v >> 2) & 3]
export const carryGate = (v) => CHOICES[v & 3]
export const GOAL = (CHOICES.indexOf(XOR) << 2) | CHOICES.indexOf(AND)
export const START = (CHOICES.indexOf(AND) << 2) | CHOICES.indexOf(OR) // (Run 13) SUM AND, CARRY OR: no socket starts right
// The adder's two lamps for a, b: the carry (left) and the sum, as a 2 bit number (carry × 2 + sum).
export const pairOf = (v, a, b) => (gate(carryGate(v), a, b) << 1) | gate(sumGate(v), a, b)
// What each row of the table should read: a + b.
export const rightPair = (a, b) => a + b
export const works = (v) => [0, 1, 2, 3].every((k) => pairOf(v, comboA(k), comboB(k)) === rightPair(comboA(k), comboB(k)))

export function createHalfAdder(value = START, solved = false) {
  return { value, solved }
}
// Click socket s (SUM or CARRY): it turns to its next gate. Returns { state, events }: 'turn', and 'match'.
export function turnSocket(state, s) {
  if (state.solved || (s !== SUM && s !== CARRY)) return { state, events: [] }
  const value = s === SUM ? (state.value + 4) & 15 : (state.value & 12) | ((state.value + 1) & 3)
  const match = works(value)
  return { state: { value, solved: match }, events: match ? ['turn', 'match'] : ['turn'] }
}

// THE LOOK (no garbage). pieces 0, 1: the sum and carry crystals (a quick
// turn on a click; lit with their output now). selects 0: the rods now
// (bit 0 A, bit 1 B, bit 2 the sum lamp, bit 3 the carry lamp); 1: the
// sum socket's gate (its index in CHOICES); 2: the carry socket's; 3: the
// live pairs (bits 2k, 2k + 1: row k's sum and carry); 4: the row now (0..3).
export function createHalfFx(value) {
  const fx = { piece: newPieces(), sel: newSelects(), t: new Float64Array(2), now: 0.5, dt: 0.5 }
  fx.now = 0
  fx.dt = 0
  fx.t[0] = fx.t[1] = -10
  setHalfFx(fx, value)
  return fx
}
export function setHalfFx(fx, value) {
  fx.sel[1] = (value >> 2) & 3
  fx.sel[2] = value & 3
  let live = 0
  for (let k = 0; k < COMBOS; k++) {
    const p = pairOf(value, comboA(k), comboB(k))
    live |= ((p & 1) << (2 * k)) | ((p >> 1) << (2 * k + 1))
  }
  fx.sel[3] = live
}
export function turnHalfFx(fx, value, s) {
  fx.t[s] = fx.now
  setHalfFx(fx, value)
}
export function stepHalfFx(fx, value) {
  const k = comboAt(fx.now)
  const a = comboA(k)
  const b = comboB(k)
  const p = pairOf(value, a, b)
  const sum = p & 1
  const carry = p >> 1
  fx.sel[0] = a | (b << 1) | (sum << 2) | (carry << 3)
  fx.sel[4] = k
  const P = fx.piece
  for (let s = 0; s < 2; s++) {
    const q = Math.min(1, (fx.now - fx.t[s]) / Math.max(0.05, config.halfAdder.turnSeconds))
    P[s * 4] = -(1 - q * q * (3 - 2 * q)) * (Math.PI / 2)
  }
  P[3] = sum ? 1 : 0.12
  P[7] = carry ? 1 : 0.12
}
