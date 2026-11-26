import config from '../game.config.js'
import { newPieces, newSelects } from './pieces.js'
import { COMBOS, comboA, comboAt, comboB } from './logic.js'

// LESSON 20, ONE CRYSTAL (sector 22, Ring 3 slice 6): every gate from NAND.
// Three brass boards in glass cases, each with a carved target table: NOT
// (1100 for AB 00, 01, 10, 11), AND (0001) and OR (0111). Inputs A and B
// cycle a combination a beat. Every crystal is a NAND (one shape, its
// table etched 1110). Each crystal has two small feed mirrors; a click
// turns a feed mirror to its next source. What each feed can see:
//   NOT board: crystal 1 sees A or B.
//   AND board: crystal 1 sees A or B; crystal 2 sees A, B or crystal 1.
//   OR board:  crystal 1 sees A only; crystal 2 sees A or B; crystal 3
//              sees A, B, crystal 1 or crystal 2.
// A board's output is its last crystal. The answers: NOT: both feeds A.
// AND: crystal 1 A and B, crystal 2 both crystal 1. OR: crystal 1 both A,
// crystal 2 both B, crystal 3 crystal 1 and crystal 2. Each board has
// exactly one wiring that works, counting a crystal's two feeds as
// unordered (tested). All three right and the great NAND crystal on top
// (the top mirror) turns and sends the branch on. Plain JavaScript.

export const A = 0
export const B = 1
export const C1 = 2
export const C2 = 3
export const BOARDS = [
  { target: 0b1100, crystals: [[A, B]] }, // NOT
  { target: 0b0001, crystals: [[A, B], [A, B, C1]] }, // AND
  { target: 0b0111, crystals: [[A], [A, B], [A, B, C1, C2]] }, // OR
]
export const CODEX_ID = 'one-crystal-nand'
export const CODEX = 'You just built every gate from NAND alone: one kind of crystal can make them all.'

// THE FEEDS: every crystal's two feed mirrors, board by board, in order
// (feed f: its board, its crystal, its side 0 or 1, the sources it can see).
export const FEEDS = []
BOARDS.forEach((bd, b) => bd.crystals.forEach((sources, c) => [0, 1].forEach((side) => FEEDS.push({ b, c, side, sources }))))
const FIRST_FEED = BOARDS.map((_, b) => FEEDS.findIndex((x) => x.b === b)) // each board's first feed
export const CRYSTALS = BOARDS.reduce((n, bd) => n + bd.crystals.length, 0) // 6
// the crystal index (0..5) of board b's crystal c
export const crystalIndex = (b, c) => BOARDS.slice(0, b).reduce((n, bd) => n + bd.crystals.length, 0) + c
// The whole wiring is one number: feed f's choice (an index into its sources) in mixed radix, feed 0 the lowest digit.
const RADIX = FEEDS.map((f) => f.sources.length)
const PLACE = RADIX.map((_, f) => RADIX.slice(0, f).reduce((p, r) => p * r, 1))
export const WIRINGS = RADIX.reduce((p, r) => p * r, 1) // 9216
export const feedOf = (v, f) => Math.floor(v / PLACE[f]) % RADIX[f]
export const withFeed = (v, f, choice) => v + (choice - feedOf(v, f)) * PLACE[f]
const encode = (choices) => choices.reduce((v, ch, f) => v + ch * PLACE[f], 0)
// sources (as A, B, C1, C2) → choices (indexes into each feed's sources), feed by feed
const choicesOf = (list) => list.map((src, f) => FEEDS[f].sources.indexOf(src))
// The start: the NOT board's crystal sees A and B; every other feed sees A.
export const START = encode(choicesOf([A, B, A, A, A, A, A, A, A, A, A, A]))
// The answer (feeds in order): NOT A A; AND A B, C1 C1; OR A A, B B, C1 C2.
export const GOAL = encode(choicesOf([A, A, A, B, C1, C1, A, A, B, B, C1, C2]))

// A source's value for combination k on board b (the crystals before it worked out).
const nand = (x, y) => 1 - (x & y)
// Board b's crystals' outputs for combination k under wiring v, into out[0..] (a reused array).
export function boardOutputs(v, b, k, out) {
  const bd = BOARDS[b]
  const a = comboA(k)
  const bb = comboB(k)
  let f = FIRST_FEED[b]
  for (let c = 0; c < bd.crystals.length; c++) {
    let x = 0
    let y = 0
    for (let side = 0; side < 2; side++) {
      const src = bd.crystals[c][feedOf(v, f + side)]
      const val = src === A ? a : src === B ? bb : out[src - C1]
      if (side === 0) x = val
      else y = val
    }
    out[c] = nand(x, y)
    f += 2
  }
  return out[bd.crystals.length - 1]
}
// Board b's live table under wiring v.
const scratch = new Uint8Array(3)
export function boardTable(v, b) {
  let t = 0
  for (let k = 0; k < COMBOS; k++) t |= boardOutputs(v, b, k, scratch) << (3 - k)
  return t
}
export const boardRight = (v, b) => boardTable(v, b) === BOARDS[b].target
export const allRight = (v) => boardRight(v, 0) && boardRight(v, 1) && boardRight(v, 2)

export function createOneCrystal(value = START, solved = false) {
  return { value, solved }
}
// Click feed f: it turns to its next source. Returns { state, events }:
// 'turn', 'board' when a board comes right, and 'match' when all three are.
export function turnFeed(state, f) {
  if (state.solved || !Number.isInteger(f) || f < 0 || f >= FEEDS.length) return { state, events: [] }
  const value = withFeed(state.value, f, (feedOf(state.value, f) + 1) % RADIX[f])
  const events = ['turn']
  const b = FEEDS[f].b
  if (!boardRight(state.value, b) && boardRight(value, b)) events.push('board')
  const match = allRight(value)
  if (match) events.push('match')
  return { state: { value, solved: match }, events }
}

// THE RODS: every feed's possible light rods (feed f from source s), board
// by board; rod j of board b is bit j of its two select channels.
export const RODS = FEEDS.map((fd, f) => fd.sources.map((s, si) => ({ f, s, si, b: fd.b, bit: 0 })))
for (let b = 0; b < BOARDS.length; b++) {
  let j = 0
  for (const list of RODS) for (const r of list) if (r.b === b) r.bit = j++
}

// THE LOOK (no garbage). pieces 0..5: the crystals (lit while their output
// is 1); 6..17: the feed mirrors (each turns to face its source; `angles`,
// from the layout: feed f's angle for its choice c at angles[f * 4 + c]).
// selects 2b, 2b + 1: board b's rods lit and dark (bit: the rod); 6: the
// live tables (bit 4b + 3 − k); 7: the boards that are right (bit b); 8:
// the input rods now (bit 0 A, bit 1 B); 9: the combination now (0..3).
export const PIECE_FEED = CRYSTALS
export function createOneFx(value, angles) {
  const fx = { piece: newPieces(), sel: newSelects(), angles, ang: new Float64Array(FEEDS.length), out: new Uint8Array(3), now: 0.5, dt: 0.5 }
  fx.now = 0
  fx.dt = 0
  setOneFx(fx, value)
  return fx
}
export function setOneFx(fx, value) {
  for (let f = 0; f < FEEDS.length; f++) fx.ang[f] = fx.angles[f * 4 + feedOf(value, f)]
  writeTables(fx, value)
}
function writeTables(fx, value) {
  let live = 0
  let right = 0
  for (let b = 0; b < BOARDS.length; b++) {
    const t = boardTable(value, b)
    live += t * (1 << (4 * b))
    if (t === BOARDS[b].target) right |= 1 << b
  }
  fx.sel[6] = live
  fx.sel[7] = right
}
export function turnFeedFx(fx, value) {
  writeTables(fx, value)
}
export function stepOneFx(fx, value) {
  const k = comboAt(fx.now)
  const a = comboA(k)
  const bb = comboB(k)
  fx.sel[8] = a | (bb << 1)
  fx.sel[9] = k
  const P = fx.piece
  const out = fx.out
  let ci = 0
  let f0 = 0
  for (let b = 0; b < BOARDS.length; b++) {
    boardOutputs(value, b, k, out)
    const n = BOARDS[b].crystals.length
    let lit = 0
    let dark = 0
    for (let c = 0; c < n; c++) {
      P[(ci + c) * 4 + 3] = out[c] ? 1 : 0.12
      for (let side = 0; side < 2; side++) {
        const f = f0 + c * 2 + side
        const ch = feedOf(value, f)
        const src = BOARDS[b].crystals[c][ch]
        const val = src === A ? a : src === B ? bb : out[src - C1]
        const bit = RODS[f][ch].bit
        if (val) lit |= 1 << bit
        else dark |= 1 << bit
      }
    }
    fx.sel[2 * b] = lit
    fx.sel[2 * b + 1] = dark
    ci += n
    f0 += 2 * n
  }
  // the feed mirrors ease round to their sources
  const e = 1 - Math.exp((-4 * fx.dt) / Math.max(0.05, config.oneCrystal.turnSeconds))
  for (let f = 0; f < FEEDS.length; f++) {
    const want = fx.angles[f * 4 + feedOf(value, f)]
    fx.ang[f] += (want - fx.ang[f]) * e
    P[(PIECE_FEED + f) * 4] = fx.ang[f]
  }
}
