import config from '../game.config.js'
import { newPieces, newSelects } from './pieces.js'

// LESSON 14, OVERFLOW (sector 10, Ring 2 slice 2): 8 bits wrap. A tall
// brass odometer of 8 bit wheels reading 11111010 (250) to start, and hooks
// for 5 brass weights, 16, 8, 4, 2 and 1 (like the Pulley's discs: count
// their studs). Hanging a weight adds its value to the counter, lifting it
// takes it away; the wheels roll, and when they pass 11111111 they roll
// over to 00000000 and the 9th bit drops a ball into a tray. A plaque is
// carved 3. Hang 8 and 1 (250 + 9 = 259, which 8 bits read as 3:
// 00000011) and it completes by itself. Gems are not used.
// Plain JavaScript: the Node tests try all 32 choices.

export const BITS = 8
export const WEIGHTS = [16, 8, 4, 2, 1] // weight k (0 = the left)
export const TARGET = 3
export const GOAL = (1 << WEIGHTS.indexOf(8)) | (1 << WEIGHTS.indexOf(1)) // the weights to hang: 8 and 1 (bit k = weight k: 0b10010)
export const CODEX_ID = 'overflow-wrap'
export const CODEX = "You just overflowed: 8 bits can't hold past 255, so it wraps round to 0."

export const start = () => config.overflow.start
export const hung = (mask, k) => ((mask >> k) & 1) === 1
// The weights hung, added up.
export function loadOf(mask) {
  let s = 0
  for (let k = 0; k < WEIGHTS.length; k++) if (hung(mask, k)) s += WEIGHTS[k]
  return s
}
// The total the wheels count to (it may pass 255) and what 8 bits read of it.
export const totalOf = (mask) => start() + loadOf(mask)
export const counterOf = (mask) => totalOf(mask) & 0xff
export const overflowed = (mask) => totalOf(mask) > 0xff

export function createOverflow(mask = 0, solved = false) {
  return { mask, solved }
}
// Hang or lift weight k. Returns { state, events }: 'hang' or 'lift',
// 'wrap' when the counter rolls past 11111111, and 'match' the moment it reads 3.
export function moveWeight(state, k) {
  if (state.solved || !Number.isInteger(k) || k < 0 || k >= WEIGHTS.length) return { state, events: [] }
  const mask = state.mask ^ (1 << k)
  const events = [hung(mask, k) ? 'hang' : 'lift']
  if (overflowed(mask) && !overflowed(state.mask)) events.push('wrap')
  const match = counterOf(mask) === TARGET
  if (match) events.push('match')
  return { state: { mask, solved: match }, events }
}

// The angle (radians, mod 2π) of bit wheel i (place value 2^i) when the
// odometer has counted to c (a real number: between whole counts the
// wheels that flip are rolling). Each wheel shows 0 on its face at 0 and 1
// at π, and rolls on by half a turn every time its bit flips.
export function wheelAngle(c, i) {
  const k = Math.floor(c)
  const f = c - k
  const p = 1 << i
  const flips = Math.floor(k / p) % 2
  const rolling = (k + 1) % p === 0
  const e = f * f * (3 - 2 * f)
  return Math.PI * (flips + (rolling ? e : 0))
}

// THE LOOK (no garbage). pieces 0..4: the weights (they slide up from the
// shelf onto their hooks); 5..12: the bit wheels (wheel 5 + j is column j
// from the left, so place value 2^(7 − j)); 13: the 9th bit's ball (it
// falls into the tray). `sel` 0: the ball shown. v[0]: the count the wheels
// show (it rolls toward the total at overflow.countRate), v[1]: how far the
// ball has fallen. Set fx.dt, then stepOverflowFx(fx, mask).
export const PIECE_WHEEL = WEIGHTS.length
export const PIECE_BALL = PIECE_WHEEL + BITS
export function createOverflowFx(mask) {
  const fx = { piece: newPieces(), sel: newSelects(), v: new Float64Array(2), hang: new Float64Array(WEIGHTS.length), dt: 0.5, now: 0.5 }
  fx.v[0] = totalOf(mask)
  fx.v[1] = overflowed(mask) ? 1 : 0
  for (let k = 0; k < WEIGHTS.length; k++) fx.hang[k] = hung(mask, k) ? 1 : 0
  fx.dt = 0
  fx.now = 0
  return fx
}
export function setOverflowFx(fx, mask) {
  fx.v[0] = totalOf(mask)
  fx.v[1] = overflowed(mask) ? 1 : 0
}
// Returns 1 the frame the ball lands in the tray (its clink), else 0.
export function stepOverflowFx(fx, mask) {
  const O = config.overflow
  const P = fx.piece
  const k = Math.min(1, (fx.dt * 2.5) / Math.max(0.05, config.act2.pieceSeconds * 1.6))
  const H = O.hookY - O.shelfY
  for (let w = 0; w < WEIGHTS.length; w++) {
    fx.hang[w] += ((hung(mask, w) ? 1 : 0) - fx.hang[w]) * k
    P[w * 4 + 1] = fx.hang[w] * H
  }
  // the wheels roll toward the total, a count at a time
  const total = totalOf(mask)
  const step = fx.dt * O.countRate
  const v = fx.v
  if (v[0] < total) v[0] = Math.min(total, v[0] + step)
  else if (v[0] > total) v[0] = Math.max(total, v[0] - step)
  for (let j = 0; j < BITS; j++) P[(PIECE_WHEEL + j) * 4] = wheelAngle(v[0], BITS - 1 - j)
  // the 9th bit: past 255 its ball falls into the tray
  const was = v[1]
  v[1] = v[0] >= 256 ? Math.min(1, v[1] + fx.dt / 0.35) : 0
  P[PIECE_BALL * 4 + 1] = -(v[1] * v[1]) * O.ballDrop
  fx.sel[0] = v[0] >= 256 ? 1 : 0
  return was < 1 && v[1] >= 1 ? 1 : 0
}
