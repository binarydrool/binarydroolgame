import config from '../game.config.js'
import { newPieces } from './pieces.js'
import { byteOf } from '../sectors/sectors.js'

// LESSON 8, RING LOCK L (sector 5, Ring 1 slice 5): read the ring's byte
// off the machine. When the sector opens, Ring 1's byte, 01001100, shows on
// the Gate column as 8 tall bands of light (lit = 1, top to bottom), seen
// across the disc (world/GateBands.jsx). The lock: a great round brass lock
// with a letter wheel (A to Z, turned a letter a click). Set it to L and it
// opens: a deep tone, 1 gem, and its mirror sends the branch inward to The
// Abacus. The bands stay lit. Plain JavaScript: the Node tests turn it.

export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
export const RING_LETTER = 'L' // Ring 1's letter
export const GOAL = LETTERS.indexOf(RING_LETTER)
export const BAND_BYTE = byteOf(RING_LETTER) // '01001100': the bands on the Gate, top to bottom
export const CODEX_ID = 'ring-lock-l'
export const CODEX = 'You just read a letter straight off the machine: 01001100 is L.'

// The letter a byte stands for (the bands, read like a player).
export const letterOfByte = (bits) => String.fromCharCode(parseInt(bits, 2))

export function createLock(index = 0, solved = false) {
  return { index, solved }
}
// Turn the wheel one letter (dir +1 or −1). Returns { state, events }: 'turn', and 'match' the moment it reads L.
export function turnLock(state, dir) {
  if (state.solved || (dir !== 1 && dir !== -1)) return { state, events: [] }
  const index = (state.index + dir + LETTERS.length) % LETTERS.length
  const match = index === GOAL
  return { state: { index, solved: match }, events: match ? ['turn', 'match'] : ['turn'] }
}

// THE LOOK (no garbage): the wheel eases round to its letter (the shortest
// way), and once open the 4 bolts slide back into the ring. piece 0: the
// wheel (angle about its face's axis); pieces 1..4: the bolts (slide).
// The moving numbers live in a Float64Array (v: the letter shown, how far
// open), so the JIT keeps them plain doubles. Set fx.dt, then
// stepLockFx(fx, the state's index, solved).
export const PIECE_WHEEL = 0
export function createLockFx(index, solved) {
  const fx = { piece: newPieces(), v: new Float64Array(2), dt: 0.5, now: 0.5 }
  fx.v[0] = index
  fx.v[1] = solved ? 1 : 0
  fx.dt = 0
  fx.now = 0
  return fx
}
export function stepLockFx(fx, index, solved) {
  const n = LETTERS.length
  const v = fx.v
  // the shortest way round
  let d = index - v[0]
  d -= n * Math.round(d / n)
  const k = 1 - Math.exp((-4 * fx.dt) / Math.max(0.05, config.ringLock.turnSeconds))
  v[0] += Math.abs(d) < 0.002 ? d : d * k
  v[0] -= n * Math.floor(v[0] / n)
  v[1] = solved ? Math.min(1, v[1] + fx.dt / 1.2) : 0
  const P = fx.piece
  // letter i sits at the top when the wheel is turned by i steps (the letters run clockwise)
  P[0] = (v[0] * Math.PI * 2) / n
  const e = v[1] * v[1] * (3 - 2 * v[1])
  for (let b = 1; b <= 4; b++) P[b * 4 + 1] = -0.16 * e
}
