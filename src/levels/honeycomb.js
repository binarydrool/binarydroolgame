import config from '../game.config.js'
import { newPieces } from './pieces.js'
import { createLeverFx, setLever, stepLevers, swingTo } from './levers.js'

// LESSON 5, HONEYCOMB (sector 2, Ring 1 slice 2): hex. A great honeycomb
// wall of 16 cells in order, 0 1 2 ... 9 A B C D E F, each with its digit
// carved big and its 4 bit pattern in 4 small lamps under it (0000 to
// 1111, lit warm), so 4 bits make one hex digit. In front: 8 brass levers
// (up = 1) in two groups of 4 and an ornate plaque carved 4C. Set the
// levers to 01001100 and it completes by itself: the hex crystal at the
// top turns and sends the branch on to The Liar. Wrong just doesn't work.
// Plain JavaScript (no three.js): the Node tests solve it.

export const HEX = '0123456789ABCDEF'
export const LEVERS = 8
export const GOAL = 0x4c // 0100 1100: the plaque's 4C
export const GOAL_TEXT = '4C'
export const CODEX_ID = 'honeycomb-hex'
export const CODEX = 'You just read hex: each digit is 4 bits, so two digits make a byte.'

// A cell's 4 lamps (highest bit first): 0 → 0000 ... 15 → 1111.
export const cellBits = (d) => [8, 4, 2, 1].map((b) => ((d & b) !== 0 ? 1 : 0))
// A byte as two hex digits ('4C').
export const hexOf = (v) => HEX[(v >> 4) & 15] + HEX[v & 15]
// Lever i (0 = the left, the byte's highest bit) is up in value v?
export const leverUp = (v, i) => ((v >> (LEVERS - 1 - i)) & 1) === 1

export function createHoneycomb(value = 0, solved = false) {
  return { value, solved }
}
// Flip lever i. Returns { state, events }: 'flip', and 'match' the moment it reads 4C.
export function flipHoneycomb(state, i) {
  if (state.solved || !Number.isInteger(i) || i < 0 || i >= LEVERS) return { state, events: [] }
  const value = state.value ^ (1 << (LEVERS - 1 - i))
  const match = value === GOAL
  return { state: { value, solved: match }, events: match ? ['flip', 'match'] : ['flip'] }
}

// THE LOOK (no garbage): the levers swing (levers.js), the brass clockwork
// hornets crawl over the comb, the hex crystal turns once solved. Every
// number a frame changes lives in the fx object; `piece` IS the material's
// uPiece array (vec4 per piece: angle, slide, slide2, glow):
//  pieces 0..7  the levers (angle)
//  pieces 8..   the hornets (angle: heading; slide, slide2: where on the comb)
// Set fx.now, then stepHoneycombFx(fx).
export const PIECE_HORNET = LEVERS
export function createHoneycombFx(value, wall) {
  const up = (config.act2.leverAngle * Math.PI) / 180
  const n = config.honeycomb.hornets
  const fx = {
    levers: createLeverFx(LEVERS, up, Array.from({ length: LEVERS }, (_, i) => leverUp(value, i))),
    piece: newPieces(),
    hornets: n,
    // the comb's face (meters, local): the hornets crawl inside it
    cx: wall.cx + 0.5,
    cy: wall.cy + 0.5,
    ax: wall.hw * 0.86 + 0.5,
    ay: wall.hh * 0.84 + 0.5,
    now: 0.5,
  }
  fx.cx = wall.cx
  fx.cy = wall.cy
  fx.ax = wall.hw * 0.86
  fx.ay = wall.hh * 0.84
  fx.now = 0
  return fx
}
export function setHoneycombLevers(fx, value) {
  for (let i = 0; i < LEVERS; i++) setLever(fx.levers, i, leverUp(value, i))
}
export function swingHoneycomb(fx, value, i) {
  swingTo(fx.levers, i, leverUp(value, i))
}

const TAU = Math.PI * 2
// a hornet's path: two slow waves across the comb (whole loops per 300 s,
// so the clock's wrap never shows), with a stop-and-go crawl
const W1 = [5, 7, 4, 6, 8, 5, 9]
const W2 = [3, 4, 6, 5, 3, 7, 4]
export function stepHoneycombFx(fx) {
  fx.levers.now = fx.now
  stepLevers(fx.levers, config.switchboard.levers)
  const P = fx.piece
  for (let i = 0; i < LEVERS; i++) P[i * 4] = fx.levers.ang[i]
  const speed = config.honeycomb.hornetSpeed
  for (let h = 0; h < fx.hornets; h++) {
    const k = h % 7
    // the crawl: a hornet's own time runs faster and slower (it stops and goes)
    const t = (fx.now * speed * TAU) / 300
    const s = t + (0.85 * Math.sin(t * 40 + h * 1.7)) / 40
    const p1 = h * 2.1
    const p2 = h * 1.3 + 0.7
    const x = fx.cx + fx.ax * Math.sin(W1[k] * s + p1)
    const y = fx.cy + fx.ay * Math.sin(W2[k] * s + p2)
    const vx = fx.ax * W1[k] * Math.cos(W1[k] * s + p1)
    const vy = fx.ay * W2[k] * Math.cos(W2[k] * s + p2)
    const j = (PIECE_HORNET + h) * 4
    P[j] = Math.atan2(vy, vx)
    P[j + 1] = x
    P[j + 2] = y
    P[j + 3] = 0
  }
}
