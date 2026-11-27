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

// LESSON 16, RING LOCK O (Run 11: sector 12, Ring 2 slice 4): the same
// brass lock and letter wheel. When its sector opens, Ring 2's byte,
// 01001111, shows on the Gate column as its own 8 bands (above L's: the
// bands plan, game.config.js gateBands.rings). Set it to O: a deep tone, 1
// gem, and its mirror sends the branch inward to Doors' receiver.
export const RING_LETTER_O = 'O' // Ring 2's letter
export const GOAL_O = LETTERS.indexOf(RING_LETTER_O)
export const BAND_BYTE_O = byteOf(RING_LETTER_O) // '01001111'
export const CODEX_ID_O = 'ring-lock-o'
export const CODEX_O = 'You just read O off the machine: 01001111.'

// LESSON 24, RING LOCK V (Run 13: sector 17, Ring 3 slice 1): the same
// lock again, in Act 4's violet. When its sector opens, Ring 3's byte,
// 01010110, shows on the Gate column as its own 8 bands (73 to 91 m, the
// bands plan). Set it to V (21 clicks on from A, or 5 back): a deep tone,
// 1 gem (4 by now), and its mirror sends the branch inward to The Clock.
export const RING_LETTER_V = 'V' // Ring 3's letter
export const GOAL_V = LETTERS.indexOf(RING_LETTER_V)
export const BAND_BYTE_V = byteOf(RING_LETTER_V) // '01010110'
export const CODEX_ID_V = 'ring-lock-v'
export const CODEX_V = 'You just read V off the machine: 01010110.'

// LESSON 32, RING LOCK E (Run 14: sector 32, Ring 4 slice 8): the same
// lock once more, in Act 5's ice blue. When its sector opens, Ring 4's
// byte, 01000101, shows on the Gate column as its own 8 bands (94 to 106
// m, the bands plan). Set it to E (4 clicks on from A, or 22 back): a deep
// tone, 1 gem (7 by now), and its mirror sends the branch to the Gate's
// receiver.
export const RING_LETTER_E = 'E' // Ring 4's letter
export const GOAL_E = LETTERS.indexOf(RING_LETTER_E)
export const BAND_BYTE_E = byteOf(RING_LETTER_E) // '01000101'
export const CODEX_ID_E = 'ring-lock-e'
export const CODEX_E = 'You just read E off the machine: 01000101.'

// The letter a byte stands for (the bands, read like a player).
export const letterOfByte = (bits) => String.fromCharCode(parseInt(bits, 2))

// `goal`: the letter that opens it (GOAL: L; GOAL_O: O).
export function createLock(index = 0, solved = false, goal = GOAL) {
  return { index, solved, goal }
}
// Turn the wheel one letter (dir +1 or −1). Returns { state, events }: 'turn', and 'match' the moment it reads its letter.
export function turnLock(state, dir) {
  if (state.solved || (dir !== 1 && dir !== -1)) return { state, events: [] }
  const goal = state.goal ?? GOAL
  const index = (state.index + dir + LETTERS.length) % LETTERS.length
  const match = index === goal
  return { state: { index, solved: match, goal }, events: match ? ['turn', 'match'] : ['turn'] }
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
