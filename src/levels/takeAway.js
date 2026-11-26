import config from '../game.config.js'
import { newPieces, newSelects } from './pieces.js'
import { createLeverFx, stepLevers, swingTo } from './levers.js'
import { addBits } from './abacus.js'
import { invert, plusOne } from './darkRing.js'
import { createRipple, rippleSet, rippleTo, stepRipple } from './ripple.js'

// LESSON 13, TAKE AWAY (sector 9, Ring 2 slice 1): subtract by adding a
// negative. A brass adding engine with no minus anywhere: row 1 fixed and
// carved 01011001 (89), row 2 the player's 8 bead rods, the sum row worked
// by the engine (its carries ripple across), and a carry that falls past
// the 8th rod drops as a brass ball into a little tray with a clink. Over
// it a plaque carved 01011001 − 00011101 (89 − 29). The engine only adds,
// so the player sets row 2 to −29, 11100011 (the Dark Ring's invert and +1
// levers are here too): the sum reads 00111100 (60) and it completes.
// Plain JavaScript: the Node tests try every row 2.

export const BITS = 8
export const ROW1 = 0b01011001 // 89
export const TAKE = 0b00011101 // 29: the plaque's − 00011101
export const GOAL = -TAKE & 0xff // 0b11100011: row 2
export const DIFFERENCE = ROW1 - TAKE // 60: 00111100
export const INVERT = BITS // the invert lever (after the 8 rods)
export const PLUS_ONE = BITS + 1
export const CODEX_ID = 'take-away-negative'
export const CODEX = 'You just subtracted by adding a negative: the extra carry falls away.'

// What the engine shows for row 2: the sum row (8 bits) and the carry past the 8th rod.
export function engine(row2) {
  const { sum, carry, carries } = addBits(ROW1, row2)
  let mask = 0
  carries.forEach((c, i) => (mask |= c << i))
  return { sum, carry, carries: mask }
}
export const beadUp = (v, i) => ((v >> (BITS - 1 - i)) & 1) === 1 // rod i from the left

export function createTakeAway(row2 = 0, solved = false) {
  return { row2, solved }
}
// Click rod i (0..7 flips its bead), or pull INVERT or PLUS_ONE. Returns
// { state, events }: 'bead', 'invert' or 'plus', 'carry' when a carry
// falls past the 8th rod, and 'match' the moment row 2 is −29.
export function workTakeAway(state, i) {
  if (state.solved || !Number.isInteger(i) || i < 0 || i > PLUS_ONE) return { state, events: [] }
  let row2 = state.row2
  let ev = 'bead'
  if (i === INVERT) {
    row2 = invert(row2)
    ev = 'invert'
  } else if (i === PLUS_ONE) {
    row2 = plusOne(row2)
    ev = 'plus'
  } else row2 ^= 1 << (BITS - 1 - i)
  const events = [ev]
  if (engine(row2).carry) events.push('carry')
  const match = row2 === GOAL
  if (match) events.push('match')
  return { state: { row2, solved: match }, events }
}

// THE LOOK (no garbage). pieces 0..7: row 2's beads (slide up); 8..15:
// the sum row's beads (slide up, rippling); 16: the carry ball (it falls
// into the tray); 17, 18: the invert and +1 levers (they swing down and
// spring back). `sel` 0: the ball shown (1 while there is a carry), 1:
// the carry lamps lit over the sum row. Set fx.now and fx.dt, then
// stepTakeAwayFx(fx, row2).
export const PIECE_SUM = BITS
export const PIECE_BALL = 2 * BITS
export const PIECE_LEVER = 2 * BITS + 1
export function createTakeAwayFx(row2) {
  const up = (config.act2.leverAngle * Math.PI) / 180
  const e = engine(row2)
  const fx = { piece: newPieces(), sel: newSelects(), levers: createLeverFx(2, up, [true, true]), sum: createRipple(e.sum), beads: new Float64Array(2 * BITS), t: new Float64Array(4), now: 0.5, dt: 0.5 }
  // t[0]: when the carry ball last fell (its fall), t[1]: 1 while it is there; t[2], t[3]: the levers spring back
  for (let i = 0; i < BITS; i++) {
    fx.beads[i] = beadUp(row2, i) ? 1 : 0
    fx.beads[BITS + i] = beadUp(e.sum, i) ? 1 : 0
  }
  fx.t[0] = -10
  fx.t[1] = e.carry
  fx.now = 0
  fx.dt = 0
  return fx
}
// Row 2 changed (`lever`: INVERT or PLUS_ONE if a lever did it): the sum
// ripples across with its carries; a new carry past the 8th rod drops its ball.
export function workFx(fx, row2, lever = -1) {
  const e = engine(row2)
  rippleTo(fx.sum, e.sum, fx.now, e.carries)
  if (e.carry && !fx.t[1]) fx.t[0] = fx.now + BITS * config.takeAway.ripple // (when the carry gets past the 8th rod)
  fx.t[1] = e.carry
  if (lever >= INVERT) {
    const j = lever - INVERT
    swingTo(fx.levers, j, false)
    fx.t[2 + j] = fx.now + 0.45
  }
}
export function setTakeAwayFx(fx, row2) {
  const e = engine(row2)
  rippleSet(fx.sum, e.sum)
  fx.t[0] = -10
  fx.t[1] = e.carry
}
export function stepTakeAwayFx(fx, row2) {
  const T = config.takeAway
  const travel = T.rod - 2 * T.bead - 0.04
  const k = Math.min(1, (fx.dt * 2.5) / Math.max(0.05, config.act2.pieceSeconds))
  stepRipple(fx.sum, fx.now, T.ripple)
  const shown = fx.sum[4] | 0
  const P = fx.piece
  for (let i = 0; i < BITS; i++) {
    fx.beads[i] += ((beadUp(row2, i) ? 1 : 0) - fx.beads[i]) * k
    P[i * 4 + 1] = fx.beads[i] * travel
    const j = BITS + i
    fx.beads[j] += ((beadUp(shown, i) ? 1 : 0) - fx.beads[j]) * k * 1.6
    P[j * 4 + 1] = fx.beads[j] * travel
  }
  // the carry ball: it waits at the 8th rod's end until the carry gets there, then falls
  const f = Math.max(0, Math.min(1, (fx.now - fx.t[0]) / 0.35))
  P[PIECE_BALL * 4 + 1] = -f * f * T.ballDrop
  fx.sel[0] = fx.t[1] && fx.now >= fx.t[0] - BITS * T.ripple ? 1 : 0
  fx.sel[1] = fx.sum[5]
  // the levers spring back
  const L = fx.levers
  L.now = fx.now
  for (let j = 0; j < 2; j++) if (fx.t[2 + j] > 0 && fx.now >= fx.t[2 + j]) {
    fx.t[2 + j] = 0
    swingTo(L, j, true)
  }
  stepLevers(L, config.switchboard.levers)
  P[PIECE_LEVER * 4] = L.ang[0]
  P[(PIECE_LEVER + 1) * 4] = L.ang[1]
}
// Did the ball just land (for its clink)? True once, the frame after it falls.
export function ballLanded(fx) {
  if (fx.t[0] > 0 && fx.now >= fx.t[0] + 0.35) {
    fx.t[0] = -fx.t[0] // (marked: it has landed)
    return true
  }
  return false
}
