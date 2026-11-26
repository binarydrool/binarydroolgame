import config from '../game.config.js'
import { newPieces, newSelects } from './pieces.js'

// LESSON 18, POPPY FIELD (sector 20, Ring 3 slice 4): XOR, as lights out.
// A field of 3 rows by 4 glass poppies on brass stems in a carved stone
// bed. Pressing a poppy flips it and its up, down, left and right
// neighbors (lit violet or dark). Beside it a small demo bed: 2 poppies
// pressed in turn by a little brass arm, so the player sees that pressing
// twice cancels (each press flips both; the second flips them back). It
// starts with only row 1 column 3 and row 2 column 2 lit (row 1 on top,
// counting from 1). All 12 lit and it completes: its top mirror turns.
// The 3 by 4 flip matrix is invertible over XOR, so exactly one press set
// lights them all: row 1 col 1, row 1 col 4, row 2 col 3, row 3 col 2 and
// row 3 col 4, in any order (the Node tests try all 4096 press sets).
// Plain JavaScript.

export const ROWS = 3
export const COLS = 4
export const CELLS = ROWS * COLS
export const ALL = (1 << CELLS) - 1
// cell (r, c) (from 0: row 0 on top, col 0 on the left) is bit r * COLS + c
export const bitOf = (r, c) => 1 << (r * COLS + c)
export const START = bitOf(0, 2) | bitOf(1, 1)
export const GOAL = ALL
export const ANSWER = [[0, 0], [0, 3], [1, 2], [2, 1], [2, 3]] // the one press set (from 0)
export const CODEX_ID = 'poppy-xor'
export const CODEX = 'You just used XOR: flipping twice is the same as never flipping.'

// What pressing cell i (0..11) flips: itself and its 4 neighbors.
export function flipMask(i) {
  const r = Math.floor(i / COLS)
  const c = i % COLS
  let m = bitOf(r, c)
  if (r > 0) m |= bitOf(r - 1, c)
  if (r < ROWS - 1) m |= bitOf(r + 1, c)
  if (c > 0) m |= bitOf(r, c - 1)
  if (c < COLS - 1) m |= bitOf(r, c + 1)
  return m
}
const FLIPS = Array.from({ length: CELLS }, (_, i) => flipMask(i))
// The field after pressing the set `presses` (bit i = cell i pressed once) from `lit`.
export function afterPresses(lit, presses) {
  let v = lit
  for (let i = 0; i < CELLS; i++) if ((presses >> i) & 1) v ^= FLIPS[i]
  return v
}

export function createPoppies(lit = START, solved = false) {
  return { lit, solved }
}
// Press poppy i. Returns { state, events }: 'press', and 'match' the moment all 12 are lit.
export function pressPoppy(state, i) {
  if (state.solved || !Number.isInteger(i) || i < 0 || i >= CELLS) return { state, events: [] }
  const lit = state.lit ^ FLIPS[i]
  const match = lit === GOAL
  return { state: { lit, solved: match }, events: match ? ['press', 'match'] : ['press'] }
}

// The demo bed at time t: which of its 2 poppies the arm is over (0 or 1),
// and whether they are lit. Every 2 beats the arm presses the next one:
// beat 0 it presses poppy 0 (both flip on), beat 2 poppy 1 (both flip back off).
export const demoBeat = (t) => Math.floor(t / config.act4.beat) & 3
export const demoArm = (t) => (demoBeat(t) >> 1) & 1
export const demoLit = (t) => demoBeat(t) < 2

// THE LOOK (no garbage). pieces 0..11: the poppies (each dips down when
// pressed: slide; lit glass by select 0); 12: the demo arm (it turns
// between its 2 poppies and dips onto each); 13, 14: the demo poppies.
// selects 0: the field's lit poppies (bit i); 1: the demo's (bits 0, 1).
export const PIECE_ARM = CELLS
export const PIECE_DEMO = CELLS + 1
export function createPoppyFx(lit) {
  const fx = { piece: newPieces(), sel: newSelects(), t: new Float64Array(CELLS), now: 0.5, dt: 0.5 }
  fx.now = 0
  fx.dt = 0
  for (let i = 0; i < CELLS; i++) fx.t[i] = -10
  fx.sel[0] = lit
  return fx
}
export function setPoppyFx(fx, lit) {
  fx.sel[0] = lit
}
export function pressPoppyFx(fx, lit, i) {
  fx.t[i] = fx.now
  fx.sel[0] = lit
}
// a quick dip and back (0..1..0 over `s` seconds)
function dip(since, s) {
  if (since < 0 || since > s) return 0
  return Math.sin((since / s) * Math.PI)
}
export function stepPoppyFx(fx) {
  const C = config.poppy
  const P = fx.piece
  for (let i = 0; i < CELLS; i++) P[i * 4 + 1] = -C.dip * dip(fx.now - fx.t[i], C.dipSeconds)
  // the demo: the arm over its poppy, pressing at the start of each of its 2 beats
  const beat = config.act4.beat
  const b = demoBeat(fx.now)
  const into = fx.now - Math.floor(fx.now / beat) * beat // (seconds into this beat)
  const pressing = (b & 1) === 0 ? dip(into, C.dipSeconds) : 0
  const arm = demoArm(fx.now)
  // it swings over to the other poppy during the beat before it presses
  const swing = (b & 1) === 1 ? Math.min(1, into / (beat * 0.8)) : 0
  const side = arm === 0 ? swing : 1 - swing // 0: over poppy 0, 1: over poppy 1
  P[PIECE_ARM * 4] = (side - 0.5) * C.armSwing
  P[PIECE_ARM * 4 + 1] = -C.dip * pressing
  P[(PIECE_DEMO + arm) * 4 + 1] = -C.dip * pressing
  P[(PIECE_DEMO + 1 - arm) * 4 + 1] = 0
  fx.sel[1] = demoLit(fx.now) ? 3 : 0
}
