import config from '../game.config.js'
import { newPieces, newSelects } from './pieces.js'

// LESSON 7, FIRST WORDS (sector 4, Ring 1 slice 4): letters are numbers
// (ASCII). Telegraph works: the branch arrives into a brass telegraph that
// has punched a paper tape: the word DROOL as 5 ASCII bytes (a hole = 1,
// 8 holes across the tape, the highest bit at the top), hanging in view.
// Beside it a brass typewriter with keys A to Z and a back key: each key
// typed punches its own byte onto a second tape under the first, and shows
// its letter on the carriage, so the player compares the bytes and learns
// that letters are numbers. When the typewriter reads DROOL it completes by
// itself: the telegraph relays the beam (its mirror flips) to Ring Lock L.
// Plain JavaScript: the Node tests decode the tape and type it.

export const WORD = 'DROOL'
export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
export const BACK = LETTERS.length // the back key's index (26)
export const KEYS = LETTERS.length + 1
export const CODEX_ID = 'first-words-ascii'
export const CODEX = 'You just read ASCII: every letter is a number, and every number is a byte.'

// A word's bytes (its ASCII codes), and a byte's 8 holes (highest bit first).
export const tapeOf = (word) => [...word].map((c) => c.charCodeAt(0))
export const holesOf = (byte) => Array.from({ length: 8 }, (_, i) => (byte >> (7 - i)) & 1)
// Reading a tape: each column of 8 holes is a number, the number a letter.
export function decodeTape(columns) {
  return columns.map((holes) => String.fromCharCode(holes.reduce((v, h) => v * 2 + h, 0))).join('')
}
export const TAPE = tapeOf(WORD) // the telegraph's tape (D R O O L: 68 82 79 79 76)

export function createWords(typed = '', solved = false) {
  return { typed, solved }
}
// Press key k (0..25 a letter, BACK the back key). Returns { state, events }:
// 'key', and 'match' the moment the typewriter reads DROOL.
export function pressKey(state, k) {
  if (state.solved || !Number.isInteger(k) || k < 0 || k >= KEYS) return { state, events: [] }
  let typed = state.typed
  if (k === BACK) typed = typed.slice(0, -1)
  else if (typed.length < config.firstWords.maxLetters) typed += LETTERS[k]
  else return { state, events: ['full'] }
  const match = typed === WORD
  return { state: { typed, solved: match }, events: match ? ['key', 'match'] : ['key'] }
}
// The keys that type a word (the solver: what a player presses).
export const keysFor = (word) => [...word].map((c) => LETTERS.indexOf(c))

// THE LOOK (no garbage): the key last pressed dips, the carriage moves one
// place per letter, the carriage shows the typed letters and the second
// tape their holes. `piece`: pieces 0..26 the keys (slide: down), 27 the
// carriage (slide: along), 28 the punch arm (angle). `sel` (the material's
// uSel): channels 0..4 the carriage's letters (0 = none, 1..26 = A..Z),
// 5..9 the second tape's bytes. Set fx.now (and fx.dt), then stepWordsFx(fx).
export const PIECE_CARRIAGE = KEYS
export const PIECE_PUNCH = KEYS + 1
export function createWordsFx(typed) {
  const fx = { piece: newPieces(), sel: newSelects(), codes: new Uint8Array(8), n: 0, pressed: -1, pressAt: -9.5, carriage: 0.5, now: 0.5, dt: 0.5 }
  fx.pressAt = -10
  fx.carriage = typed.length
  fx.now = 0
  fx.dt = 0
  setTyped(fx, typed)
  return fx
}
// The typed letters changed (an event: a key, or a load).
export function setTyped(fx, typed) {
  fx.n = Math.min(typed.length, fx.codes.length)
  for (let i = 0; i < fx.codes.length; i++) fx.codes[i] = i < fx.n ? typed.charCodeAt(i) : 0
}
export function pressFx(fx, k) {
  fx.pressed = k
  fx.pressAt = fx.now
}
export function stepWordsFx(fx) {
  const P = fx.piece
  const T = Math.max(0.05, config.act2.pieceSeconds)
  for (let k = 0; k < KEYS; k++) {
    let dip = 0
    if (k === fx.pressed) {
      const u = (fx.now - fx.pressAt) / T
      dip = u < 0 || u > 1 ? 0 : Math.sin(u * Math.PI)
    }
    P[k * 4 + 1] = -0.018 * dip
  }
  // the carriage eases one place per letter
  fx.carriage += (fx.n - fx.carriage) * Math.min(1, fx.dt * 10)
  P[PIECE_CARRIAGE * 4 + 1] = -fx.carriage
  // the punch arm strikes once per key
  const u = (fx.now - fx.pressAt) / T
  P[PIECE_PUNCH * 4] = u < 0 || u > 1 ? 0 : -0.5 * Math.sin(u * Math.PI)
  const S = fx.sel
  for (let i = 0; i < 5; i++) {
    const c = fx.codes[i]
    S[i] = c >= 65 && c <= 90 ? c - 64 : 0
    S[5 + i] = c
  }
}
