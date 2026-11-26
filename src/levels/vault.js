import config from '../game.config.js'
import { newPieces, newSelects } from './pieces.js'
import { createLeverFx, setLever, stepLevers, swingTo } from './levers.js'

// LESSON 15, THE VAULT (sector 11, Ring 2 slice 3): solve for x in binary.
// A great round vault door in carved stone and brass with three equation
// plaques, each with its own row of 4 levers for x (up = 1):
//   x + 0101 = 1100   (x = 0111)
//   x − 0101 = 0110   (x = 1011)
//   x × 0010 = 1100   (x = 0110)
// Each plaque's lamp lights when its x is right; all three right and the
// door's bolts slide back, it swings open, and the mirror inside sends the
// branch on to Ring Lock O. Room is kept at the pad's edge for the Wing
// Stone (Run 16). Plain JavaScript: the Node tests try every x.

export const PLAQUES = 3
export const XBITS = 4
export const EQUATIONS = [
  { op: '+', b: 0b0101, c: 0b1100, text: 'x+0101=1100' },
  { op: '-', b: 0b0101, c: 0b0110, text: 'x-0101=0110' },
  { op: '×', b: 0b0010, c: 0b1100, text: 'x×0010=1100' },
]
export const CODEX_ID = 'vault-x'
export const CODEX = 'You just solved for x in binary: the same algebra, in 1s and 0s.'

// Does x fit plaque p's equation (as whole numbers: nothing wraps)?
export function fits(p, x) {
  const { op, b, c } = EQUATIONS[p]
  return op === '+' ? x + b === c : op === '-' ? x - b === c : x * b === c
}
// The one x that fits each plaque: 0111, 1011, 0110.
export const ANSWERS = EQUATIONS.map((_, p) => Array.from({ length: 16 }, (_, x) => x).find((x) => fits(p, x)))
// The 12 levers as one number: plaque 0's x in the top 4 bits.
export const xOf = (v, p) => (v >> (XBITS * (PLAQUES - 1 - p))) & 15
export const GOAL = ANSWERS.reduce((v, x) => (v << XBITS) | x, 0)
// Which plaques' lamps are lit (bit p = plaque p right).
export function rightMask(v) {
  let m = 0
  for (let p = 0; p < PLAQUES; p++) if (fits(p, xOf(v, p))) m |= 1 << p
  return m
}
const ALL = (1 << PLAQUES) - 1
// Lever i (0..11: plaque i >> 2, from the left) up in v?
export const leverUp = (v, i) => ((v >> (PLAQUES * XBITS - 1 - i)) & 1) === 1

export function createVault(value = 0, solved = false) {
  return { value, solved }
}
// Flip lever i. Returns { state, events }: 'flip', 'lamp' when a plaque's
// lamp lights, and 'match' the moment all three are right.
export function flipVault(state, i) {
  if (state.solved || !Number.isInteger(i) || i < 0 || i >= PLAQUES * XBITS) return { state, events: [] }
  const value = state.value ^ (1 << (PLAQUES * XBITS - 1 - i))
  const events = ['flip']
  const before = rightMask(state.value)
  const after = rightMask(value)
  if (after & ~before) events.push('lamp')
  const match = after === ALL
  if (match) events.push('match')
  return { state: { value, solved: match }, events }
}

// THE LOOK (no garbage). pieces 0..11: the levers (angle); 12: the door
// (it swings on its left hinge); 13..16: the bolts (they slide back into
// the door, then swing with it). `sel` 0: the plaques' lamps lit (bit p).
// v[0]: how far open (0..1: the bolts slide back over the first third,
// the door swings over the rest). Set fx.now (and fx.dt), then
// stepVaultFx(fx, value, solved): `open` is how far the branch machine has
// eased its stop open (0..1), so the door and the branch keep step.
export const PIECE_DOOR = PLAQUES * XBITS
export const PIECE_BOLT = PIECE_DOOR + 1
export const BOLTS = 4
export function createVaultFx(value) {
  const up = (config.act2.leverAngle * Math.PI) / 180
  const fx = { levers: createLeverFx(PLAQUES * XBITS, up, Array.from({ length: PLAQUES * XBITS }, (_, i) => leverUp(value, i))), piece: newPieces(), sel: newSelects(), open: 0.5, now: 0.5, dt: 0.5 }
  fx.open = 0
  fx.now = 0
  fx.dt = 0
  fx.sel[0] = rightMask(value)
  return fx
}
export function flipVaultFx(fx, value, i) {
  swingTo(fx.levers, i, leverUp(value, i))
  fx.sel[0] = rightMask(value)
}
export function setVaultFx(fx, value) {
  for (let i = 0; i < PLAQUES * XBITS; i++) setLever(fx.levers, i, leverUp(value, i))
  fx.sel[0] = rightMask(value)
}
export function stepVaultFx(fx) {
  fx.levers.now = fx.now
  stepLevers(fx.levers, config.switchboard.levers)
  const P = fx.piece
  for (let i = 0; i < PLAQUES * XBITS; i++) P[i * 4] = fx.levers.ang[i]
  const o = fx.open
  const b = Math.min(1, o * 3)
  const s = Math.max(0, Math.min(1, (o - 1 / 3) * 1.5))
  const swing = s * s * (3 - 2 * s) * ((config.vault.openAngle * Math.PI) / 180)
  P[PIECE_DOOR * 4] = swing
  for (let k = 0; k < BOLTS; k++) {
    const j = (PIECE_BOLT + k) * 4
    P[j] = swing
    P[j + 1] = (k < 2 ? -1 : 1) * b * 0.16 // the top bolts slide down into the door, the bottom ones up
  }
}
