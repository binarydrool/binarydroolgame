import config from '../game.config.js'
import { newPieces, newSelects } from './pieces.js'
import { createLeverFx, setLever, stepLevers, swingTo } from './levers.js'

// LESSON 12, THE DARK RING (sector 16, Ring 2 slice 8): negative numbers
// (two's complement). A dark iron ring of 16 carved marks round a brass hub
// with a pointer: the marks 0 to 7 bright, the marks 8 to 15 carved dark and
// read as −8 to −1 (each with a small dark notch, the minus), and the
// pointer slowly steps round them one a beat with its 4 bit pattern lit
// under it, so the player sees 1111 (−1) sit just before 0000. In front: 8
// levers (up = 1), an INVERT lever (flips all 8; the ring's shutters flip
// with them) and a +1 lever, and a plaque carved −6. Set 11111010 (any way:
// 6 is 00000110, flip every bit, add one) and it completes by itself.
// Plain JavaScript: the Node tests try every byte.

export const BITS = 8
export const MARKS = 16
export const TARGET = -6
export const GOAL = TARGET & 0xff // 0b11111010
export const LEVERS = BITS // 0..7 the byte's levers (0 = the left: the highest bit)
export const INVERT = 8
export const PLUS_ONE = 9
export const CODEX_ID = 'dark-ring-twos'
export const CODEX = 'You just made a negative number: flip every bit, then add one.'

// A mark's number as the ring reads it: 0..7, then 8..15 read −8..−1 (4 bit two's complement).
export const markValue = (k) => (k < 8 ? k : k - 16)
// A byte read as a signed number (two's complement): 11111010 is −6.
export const signedOf = (v) => (v & 0x80 ? v - 256 : v)
export const invert = (v) => ~v & 0xff
export const plusOne = (v) => (v + 1) & 0xff
export const leverUp = (v, i) => ((v >> (BITS - 1 - i)) & 1) === 1

export function createDarkRing(value = 0, solved = false) {
  return { value, solved }
}
// Pull lever `i` (0..7 flips one bit, INVERT flips all 8, PLUS_ONE adds
// one). Returns { state, events }: 'flip', 'invert' or 'plus', and 'match'
// the moment the byte reads 11111010.
export function pullDark(state, i) {
  if (state.solved || !Number.isInteger(i) || i < 0 || i > PLUS_ONE) return { state, events: [] }
  let value = state.value
  let ev = 'flip'
  if (i === INVERT) {
    value = invert(value)
    ev = 'invert'
  } else if (i === PLUS_ONE) {
    value = plusOne(value)
    ev = 'plus'
  } else value ^= 1 << (BITS - 1 - i)
  const match = value === GOAL
  return { state: { value, solved: match }, events: match ? [ev, 'match'] : [ev] }
}

// The mark the pointer stands on at time t (it steps one a beat, round and round).
export function pointerMark(t) {
  return Math.floor(t / config.darkRing.beat) % MARKS
}

// THE LOOK (no garbage). pieces 0..7: the levers (angle); 8, 9: the invert
// and +1 levers (they swing down and spring back); 10: the pointer (angle
// round the hub); 11..26: the ring's 16 mark shutters (they flip round on
// an invert, one after another). `sel` 0: the pointer's 4 bit pattern (the
// 4 lamps under the hub), 1: the byte (the register lamps over the levers).
// Set fx.now (and fx.dt), then stepDarkFx(fx).
export const PIECE_POINTER = 10
export const PIECE_MARK = 11
export function createDarkFx(value) {
  const up = (config.act2.leverAngle * Math.PI) / 180
  const states = Array.from({ length: PLUS_ONE + 1 }, (_, i) => (i < BITS ? leverUp(value, i) : true))
  const fx = { levers: createLeverFx(PLUS_ONE + 1, up, states), piece: newPieces(), sel: newSelects(), t: new Float64Array(4), now: 0.5, dt: 0.5 }
  // t[0]: when the shutters last flipped; t[1], t[2]: when the invert and +1 levers spring back
  fx.t[0] = -10
  fx.now = 0
  fx.dt = 0
  fx.sel[1] = value
  return fx
}
export function pullDarkFx(fx, value, i) {
  if (i < BITS) swingTo(fx.levers, i, leverUp(value, i))
  else {
    // the 8 levers follow the new byte, and the big lever swings down and springs back
    for (let j = 0; j < BITS; j++) if (leverUp(value, j) !== (fx.levers.to[j] > 0)) swingTo(fx.levers, j, leverUp(value, j))
    swingTo(fx.levers, i, false)
    fx.t[i === INVERT ? 1 : 2] = fx.now + 0.45
    if (i === INVERT) fx.t[0] = fx.now
  }
  fx.sel[1] = value
}
export function setDarkFx(fx, value) {
  for (let j = 0; j < BITS; j++) setLever(fx.levers, j, leverUp(value, j))
  fx.sel[1] = value
}
export function stepDarkFx(fx) {
  const D = config.darkRing
  const L = fx.levers
  L.now = fx.now
  for (let b = 1; b <= 2; b++) if (fx.t[b] > 0 && fx.now >= fx.t[b]) {
    fx.t[b] = 0
    swingTo(L, BITS + b - 1, true)
  }
  stepLevers(L, config.switchboard.levers)
  const P = fx.piece
  for (let i = 0; i <= PLUS_ONE; i++) P[i * 4] = L.ang[i]
  // the pointer: a step a beat, eased (clockwise as you face it)
  const beat = Math.max(0.1, D.beat)
  const n = Math.floor(fx.now / beat)
  const u = Math.min(1, (fx.now - n * beat) / Math.max(0.02, D.stepSeconds))
  const e = u * u * (3 - 2 * u)
  const mark = n % MARKS
  P[PIECE_POINTER * 4] = -((mark - 1 + e) * Math.PI * 2) / MARKS
  fx.sel[0] = mark
  // the shutters: each flips once round, one after another round the ring
  for (let k = 0; k < MARKS; k++) {
    const f = Math.max(0, Math.min(1, (fx.now - fx.t[0] - k * D.flipStagger) / Math.max(0.05, D.flipSeconds)))
    P[(PIECE_MARK + k) * 4] = f * f * (3 - 2 * f) * Math.PI * 2
  }
}
