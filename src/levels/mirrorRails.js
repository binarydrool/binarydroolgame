import config from '../game.config.js'
import { newPieces, newSelects } from './pieces.js'
import { createLeverFx, stepLevers, swingTo } from './levers.js'

// LESSON 10, MIRROR RAILS (sector 14, Ring 2 slice 6): shifting doubles
// and halves. A brass register of 8 lamps lit by a comb of beams off small
// mirrors that ride a rail above it; it starts at 01011000. Two big levers
// slide the whole comb one place left or right per pull (bits that fall off
// the end are gone); a third resets it to the start. An ornate plaque at
// eye level is carved 11. Shift right 3 times (00001011) and it completes
// by itself: the rails lock and send the branch to The Multiplier's
// receiver. Plain JavaScript: the Node tests search every pull.

export const BITS = 8
export const START = 0b01011000
export const GOAL = 0b00001011 // 11
export const LEFT = 0
export const RIGHT = 1
export const RESET = 2
export const CODEX_ID = 'rails-shift'
export const CODEX = 'You just shifted: one place left doubles a number, one place right halves it.'

export const shiftLeft = (v) => (v << 1) & 0xff
export const shiftRight = (v) => v >> 1
export const lampOn = (v, i) => ((v >> (BITS - 1 - i)) & 1) === 1 // lamp i from the left

export function createRails(value = START, solved = false) {
  return { value, solved }
}
// Pull lever `which` (LEFT, RIGHT or RESET). Returns { state, events }:
// 'shift' or 'reset', 'lost' if a lit bit fell off the end, and 'match' the
// moment the register reads 11.
export function pull(state, which) {
  if (state.solved) return { state, events: [] }
  let value = state.value
  const events = []
  if (which === LEFT) {
    if (value & 0x80) events.push('lost')
    value = shiftLeft(value)
    events.unshift('shift')
  } else if (which === RIGHT) {
    if (value & 1) events.push('lost')
    value = shiftRight(value)
    events.unshift('shift')
  } else if (which === RESET) {
    value = START
    events.push('reset')
  } else return { state, events: [] }
  const match = value === GOAL
  if (match) events.push('match')
  return { state: { value, solved: match }, events }
}

// Every way to reach `goal` from `from` in at most `moves` pulls of the two
// shift levers (no reset): a list of move strings ('R', 'L'). For the tests.
export function pathsTo(goal, from = START, moves = 8) {
  const out = []
  const walk = (v, path) => {
    if (v === goal) out.push(path)
    if (path.length >= moves) return
    walk(shiftLeft(v), path + 'L')
    walk(shiftRight(v), path + 'R')
  }
  walk(from, '')
  return out
}

// THE LOOK (no garbage): the three levers swing (and spring back), the comb
// slides one place over shiftSeconds after a shift, and the lamps show the
// register. pieces 0..2: the levers (angle); 3: the comb (slide along);
// 4: the comb's mirrors' glow. `sel` channel 0: the register (lamps lit
// where its bits are), 1: the comb's teeth (the same bits). Set fx.now
// (and fx.dt), then stepRailsFx(fx, value).
export const PIECE_COMB = 3
export function createRailsFx(value) {
  const up = (config.act2.leverAngle * Math.PI) / 180
  const fx = { levers: createLeverFx(3, up, [true, true, true]), piece: newPieces(), sel: newSelects(), dir: 0, shiftAt: -9.5, backAt: new Float64Array(3), now: 0.5, dt: 0.5 }
  fx.shiftAt = -10
  fx.now = 0
  fx.dt = 0
  fx.sel[0] = value
  fx.sel[1] = value
  return fx
}
// A pull: the lever swings down (and springs back up), the comb starts its slide.
export function pullFx(fx, which, value) {
  swingTo(fx.levers, which, false)
  fx.backAt[which] = fx.now + 0.45
  fx.dir = which === LEFT ? -1 : which === RIGHT ? 1 : 0
  fx.shiftAt = fx.now
  fx.sel[0] = value
  fx.sel[1] = value
}
export function setRailsFx(fx, value) {
  fx.sel[0] = value
  fx.sel[1] = value
  fx.dir = 0
}
export function stepRailsFx(fx) {
  const L = fx.levers
  L.now = fx.now
  for (let i = 0; i < 3; i++) if (fx.backAt[i] > 0 && fx.now >= fx.backAt[i]) {
    fx.backAt[i] = 0
    swingTo(L, i, true)
  }
  stepLevers(L, config.switchboard.levers)
  const P = fx.piece
  for (let i = 0; i < 3; i++) P[i * 4] = L.ang[i]
  // the comb: it shows the new bits at once, slid back one place, and eases into place
  const u = Math.min(1, (fx.now - fx.shiftAt) / Math.max(0.05, config.rails.shiftSeconds))
  const e = u * u * (3 - 2 * u)
  P[PIECE_COMB * 4 + 1] = -fx.dir * (1 - e) * config.rails.pitch
  P[4 * 4 + 3] = 0.75 + 0.25 * Math.sin(fx.now * 2.1)
}
