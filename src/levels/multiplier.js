import config from '../game.config.js'
import { newPieces, newSelects } from './pieces.js'
import { createLeverFx, setLever, stepLevers, swingTo } from './levers.js'
import { carriesOf, createRipple, rippleSet, rippleTo, stepRipple } from './ripple.js'

// LESSON 11, THE MULTIPLIER (sector 15, Ring 2 slice 7): shift and add. A
// brass multiplying engine: a fixed carved register 00001011 on top, and
// under it 4 rows that hold it shifted 0, 1, 2 and 3 places left
// (00001011, 00010110, 00101100, 01011000), each with a big lever that
// drops it into the sum or lifts it out. A running sum register (an adder
// like the Abacus, its carries rippling) shows the total of the rows
// dropped in. An ornate plaque is carved ×0101. Drop in rows 0 and 2 only
// (one row for every 1 in 0101): the sum reads 00110111 (11 × 5 = 55) and it
// completes by itself. Plain JavaScript: the Node tests try all 16 choices.

export const BITS = 8
export const A = 0b1011 // the carved register (11)
export const B = 0b0101 // the plaque's × 0101 (5)
export const ROWS = 4
export const rowValue = (k) => (A << k) & 0xff // row k: A shifted k places left
export const GOAL = B // the rows to drop in: bit k = row k (rows 0 and 2)
export const PRODUCT = A * B // 55: 00110111
export const CODEX_ID = 'multiplier-shift-add'
export const CODEX = 'You just multiplied: shift and add, one row for every 1.'

// The sum of the rows dropped in (`rows`: bit k = row k in).
export function sumOf(rows) {
  let s = 0
  for (let k = 0; k < ROWS; k++) if ((rows >> k) & 1) s += rowValue(k)
  return s & 0xff
}
export const rowIn = (rows, k) => ((rows >> k) & 1) === 1
export const bitOf = (v, i) => ((v >> (BITS - 1 - i)) & 1) === 1 // column i from the left

export function createMultiplier(rows = 0, solved = false) {
  return { rows, solved }
}
// Pull row k's lever (it drops in or lifts out). Returns { state, events }:
// 'drop' or 'lift', and 'match' the moment the sum is 1011 × 0101 with
// exactly rows 0 and 2 in.
export function pullRow(state, k) {
  if (state.solved || !Number.isInteger(k) || k < 0 || k >= ROWS) return { state, events: [] }
  const rows = state.rows ^ (1 << k)
  const match = rows === GOAL
  const ev = rowIn(rows, k) ? 'drop' : 'lift'
  return { state: { rows, solved: match }, events: match ? [ev, 'match'] : [ev] }
}

// THE LOOK (no garbage). pieces 0..3: the rows (slide forward into the sum,
// glow while in); 4..7: their levers (angle). `sel` channel 0: the sum
// register's lamps (the bits shown), 1: the carry lamps lit. Set fx.now
// and fx.dt, then stepMultiplierFx(fx, rows).
export const PIECE_LEVER = ROWS
export function createMultiplierFx(rows) {
  const up = (config.act2.leverAngle * Math.PI) / 180
  const fx = {
    levers: createLeverFx(ROWS, up, Array.from({ length: ROWS }, (_, k) => rowIn(rows, k))),
    piece: newPieces(),
    sel: newSelects(),
    sum: createRipple(sumOf(rows)),
    shown: new Float64Array(ROWS),
    now: 0.5,
    dt: 0.5,
  }
  for (let k = 0; k < ROWS; k++) fx.shown[k] = rowIn(rows, k) ? 1 : 0
  fx.now = 0
  fx.dt = 0
  return fx
}
// A pull: its lever swings, and the sum ripples to the new total (adding
// a row: its carries ripple across; lifting one out takes it away).
export function pullFx(fx, rows, k) {
  swingTo(fx.levers, k, rowIn(rows, k))
  const old = fx.sum[1] | 0
  const added = rowIn(rows, k)
  rippleTo(fx.sum, sumOf(rows), fx.now, added ? carriesOf(old, rowValue(k)) : 0)
}
export function setMultiplierFx(fx, rows) {
  for (let k = 0; k < ROWS; k++) {
    setLever(fx.levers, k, rowIn(rows, k))
    fx.shown[k] = rowIn(rows, k) ? 1 : 0
  }
  rippleSet(fx.sum, sumOf(rows))
}
export function stepMultiplierFx(fx, rows) {
  const M = config.multiplier
  fx.levers.now = fx.now
  stepLevers(fx.levers, config.switchboard.levers)
  const P = fx.piece
  const k = Math.min(1, (fx.dt * 2.5) / Math.max(0.05, config.act2.pieceSeconds))
  for (let r = 0; r < ROWS; r++) {
    fx.shown[r] += ((rowIn(rows, r) ? 1 : 0) - fx.shown[r]) * k
    const e = fx.shown[r]
    P[r * 4 + 1] = e * M.drop
    P[r * 4 + 3] = 0.12 + 0.88 * e
    P[(PIECE_LEVER + r) * 4] = fx.levers.ang[r]
  }
  stepRipple(fx.sum, fx.now, M.ripple)
  fx.sel[0] = fx.sum[4]
  fx.sel[1] = fx.sum[5]
}
