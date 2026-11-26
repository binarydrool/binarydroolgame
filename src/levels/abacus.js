import config from '../game.config.js'
import { newPieces } from './pieces.js'

// LESSON 9, THE ABACUS (sector 13, Ring 2 slice 5): adding with carries.
// A clockwork counting house: a tall brass abacus of three rows of 8 bead
// rods (bead up = 1). Rows 1 and 2 are fixed and carved: 01011011 and
// 00110110. Row 3 the player sets. Beside it a small working adder counts
// up by one each beat on 4 bead rods, so a carry ripples across when a rod
// passes 1 (it shows adding working). Set row 3 to the sum, 10010001, and it
// completes by itself: its top mirror turns and sends the branch to Mirror
// Rails. Plain JavaScript: the Node tests add it bit by bit.

export const BITS = 8
export const ROW1 = 0b01011011
export const ROW2 = 0b00110110
export const CODEX_ID = 'abacus-carry'
export const CODEX = 'You just added in binary: 1 + 1 is 0, carry the 1.'

// A RIPPLE CARRY ADDER, bit by bit from the right (the way the abacus is
// read): each column's sum bit and the carry it passes on.
export function addBits(a, b, bits = BITS) {
  let carry = 0
  let sum = 0
  const carries = []
  for (let i = 0; i < bits; i++) {
    const x = (a >> i) & 1
    const y = (b >> i) & 1
    const s = x ^ y ^ carry
    carry = (x & y) | (x & carry) | (y & carry)
    carries.push(carry)
    sum |= s << i
  }
  return { sum, carry, carries }
}
export const SUM = addBits(ROW1, ROW2).sum // 0b10010001
export const beadUp = (v, i) => ((v >> (BITS - 1 - i)) & 1) === 1 // rod i from the left

export function createAbacus(row3 = 0, solved = false) {
  return { row3, solved }
}
// Flip rod i of row 3 (0 = the left). Returns { state, events }: 'bead', and 'match' the moment row 3 is the sum.
export function flipBead(state, i) {
  if (state.solved || !Number.isInteger(i) || i < 0 || i >= BITS) return { state, events: [] }
  const row3 = state.row3 ^ (1 << (BITS - 1 - i))
  const match = row3 === SUM
  return { state: { row3, solved: match }, events: match ? ['bead', 'match'] : ['bead'] }
}

// THE SMALL ADDER: 4 rods counting up by one each beat (0 to 15, round
// again). When it adds one, the rods from the right that were 1 flip to 0
// one after another (the carry rippling across) and the first 0 flips to 1.
// Rod j (0 = the left) of the count at time t: where its bead is (0 down, 1 up).
export function counterBead(t, j) {
  const A = config.abacus
  const beat = Math.floor(t / A.beat)
  const now = beat % 16
  const was = (beat + 15) % 16
  const bit = 3 - j // its place value (0 = the right)
  const a = (was >> bit) & 1
  const b = (now >> bit) & 1
  if (a === b) return b
  // it flips: the carry reaches place `bit` after `bit` ripples
  const since = t - beat * A.beat - bit * A.ripple
  const u = Math.max(0, Math.min(1, since / Math.max(0.02, A.ripple * 1.5)))
  const e = u * u * (3 - 2 * u)
  return a + (b - a) * e
}

// THE LOOK (no garbage): row 3's beads ease up or down, the small adder's
// beads count. pieces 0..7: row 3's beads (slide up); 8..11 the adder's
// beads (slide up). Set fx.now and fx.dt, then stepAbacusFx(fx, row3).
export const PIECE_ADDER = BITS
export function createAbacusFx(row3) {
  const fx = { piece: newPieces(), shown: new Float64Array(BITS), now: 0.5, dt: 0.5 }
  for (let i = 0; i < BITS; i++) fx.shown[i] = beadUp(row3, i) ? 1 : 0
  fx.now = 0
  fx.dt = 0
  return fx
}
export function stepAbacusFx(fx, row3) {
  const A = config.abacus
  const travel = A.rod - 2 * A.bead - 0.04
  const k = Math.min(1, (fx.dt * 2.5) / Math.max(0.05, config.act2.pieceSeconds))
  const P = fx.piece
  for (let i = 0; i < BITS; i++) {
    const target = beadUp(row3, i) ? 1 : 0
    fx.shown[i] += (target - fx.shown[i]) * k
    P[i * 4 + 1] = fx.shown[i] * travel
  }
  const small = travel * 0.7
  for (let j = 0; j < 4; j++) P[(PIECE_ADDER + j) * 4 + 1] = counterBead(fx.now, j) * small
}
