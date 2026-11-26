import config from '../game.config.js'
import { newPieces, newSelects } from './pieces.js'
import { AND, NAND, NOR, OR, gate } from './logic.js'

// LESSON 22, FULL ADDER (sector 6, Ring 1 slice 6): chain adders, beams
// across the wide outer sector. Four full adder stations stand in a row
// across the pad (the right one is the 1s), each a small glass case with
// two half adders and one empty carry gate socket (AND, OR, NAND or NOR,
// turned by clicks). Between stations, three carry mirrors on brass posts
// start turned away; a click turns each to link (two states). Each station
// takes one bit of each number from carved stones above it and lights its
// sum lamp; the last carry lights a fifth lamp on the left. Three carved
// sums are fed in turn (each on its own plaque, the active one glowing):
//   1011 + 0110 = 10001,  0011 + 0001 = 00100,  1110 + 0101 = 10011.
// Every carry gate OR and all three mirrors linked, and all three come out
// right: it completes, its top mirror turns and sends the branch on to The
// Cipher's receiver. Of the 2048 settings only that one makes all three
// sums right (tested). Plain JavaScript.

export const STATIONS = 4
export const LINKS = 3
export const CHOICES = [AND, OR, NAND, NOR] // what a carry socket turns through
export const SUMS = [
  [0b1011, 0b0110],
  [0b0011, 0b0001],
  [0b1110, 0b0101],
]
export const SETTINGS = CHOICES.length ** STATIONS * 2 ** LINKS // 2048
export const CODEX_ID = 'full-adder'
export const CODEX = 'You just chained adders: each carry runs on to the next, the way a computer adds.'

// A setting is one number: the 4 sockets' choices (base 4, station 0 the
// lowest digit) × 8 + the 3 links (bit i: the mirror between station i and i + 1 linked).
export const socketOf = (v, i) => ((v >> 3) >> (2 * i)) & 3
export const linked = (v, i) => (v >> i) & 1
export const withSocket = (v, i, c) => (v & 7) | ((((v >> 3) & ~(3 << (2 * i))) | (c << (2 * i))) << 3)
// The start: the sockets mixed (station 0 to 3: NAND, AND, NOR, NAND), every mirror turned away
// (so clicking every part once is not the answer).
export const START = [NAND, AND, NOR, NAND].reduce((v, g, i) => withSocket(v, i, CHOICES.indexOf(g)), 0)
export const GOAL = (0b01010101 << 3) | 0b111 // every socket OR, all linked

// What the machine makes of a + b under setting v, station by station, into
// out (a reused Uint8Array of 4 × 5: per station its sum, its carry out,
// its carry in, its half adders' sum and carry). Returns the 5 bit result.
export function addUp(v, a, b, out = null) {
  let cin = 0
  let res = 0
  for (let i = 0; i < STATIONS; i++) {
    const x = (a >> i) & 1
    const y = (b >> i) & 1
    const s1 = x ^ y
    const c1 = x & y
    const s = s1 ^ cin
    const c2 = s1 & cin
    const co = gate(CHOICES[socketOf(v, i)], c1, c2)
    if (out !== null) {
      const j = i * 5
      out[j] = s
      out[j + 1] = co
      out[j + 2] = cin
      out[j + 3] = s1
      out[j + 4] = c1 | c2
    }
    res |= s << i
    if (i < STATIONS - 1) cin = linked(v, i) ? co : 0
    else res |= co << 4
  }
  return res
}
export const sumRight = (v, n) => addUp(v, SUMS[n][0], SUMS[n][1]) === SUMS[n][0] + SUMS[n][1]
export const rightMask = (v) => (sumRight(v, 0) ? 1 : 0) | (sumRight(v, 1) ? 2 : 0) | (sumRight(v, 2) ? 4 : 0)
export const works = (v) => rightMask(v) === 7
// The sum fed now (it moves on every fullAdder.sumBeats beats).
export const sumAt = (t) => Math.floor(t / (config.act4.beat * config.fullAdder.sumBeats)) % SUMS.length

export function createFullAdder(value = START, solved = false) {
  return { value, solved }
}
// A click: picks 0..3 turn station i's carry socket to its next gate;
// picks 4..6 turn mirror (pick − 4) between link and away. Returns
// { state, events }: 'turn' or 'link', and 'match' the moment all three sums come out right.
export const PICK_MIRROR = STATIONS
export function workFullAdder(state, p) {
  if (state.solved || !Number.isInteger(p) || p < 0 || p >= STATIONS + LINKS) return { state, events: [] }
  const v = state.value
  const value = p < STATIONS ? withSocket(v, p, (socketOf(v, p) + 1) % CHOICES.length) : v ^ (1 << (p - STATIONS))
  const match = works(value)
  const ev = p < STATIONS ? 'turn' : 'link'
  return { state: { value, solved: match }, events: match ? [ev, 'match'] : [ev] }
}

// THE LOOK (no garbage). pieces 0..3: the carry crystals (a quick turn on a
// click; lit with their carry out now); 4..6: the carry mirrors (they turn
// from away to linked). selects 0..3: each socket's gate (its index in
// CHOICES); 4: the sum fed now (0..2: its plaque glows, its bits show on
// the carved stones); 5: the result lamps now (bit i: station i's sum,
// bit 4 the fifth lamp); 6: the rods now (per station i, bits 5i..5i+4:
// a, b, carry in, carry out, the half adders' sum); 7: the sums that come
// out right (bit n).
export const PIECE_CRYSTAL = 0
export const PIECE_MIRROR = STATIONS
export function createFullFx(value) {
  const fx = { piece: newPieces(), sel: newSelects(), out: new Uint8Array(STATIONS * 5), t: new Float64Array(STATIONS), mir: new Float64Array(LINKS), now: 0.5, dt: 0.5 }
  fx.now = 0
  fx.dt = 0
  for (let i = 0; i < STATIONS; i++) fx.t[i] = -10
  for (let i = 0; i < LINKS; i++) fx.mir[i] = linked(value, i)
  setFullFx(fx, value)
  return fx
}
export function setFullFx(fx, value) {
  for (let i = 0; i < STATIONS; i++) fx.sel[i] = socketOf(value, i)
  fx.sel[7] = rightMask(value)
}
export function workFullFx(fx, value, p) {
  if (p < STATIONS) fx.t[p] = fx.now
  setFullFx(fx, value)
}
export function snapFullFx(fx, value) {
  for (let i = 0; i < LINKS; i++) fx.mir[i] = linked(value, i)
  setFullFx(fx, value)
}
export function stepFullFx(fx, value) {
  const F = config.fullAdder
  const n = sumAt(fx.now)
  fx.sel[4] = n
  const out = fx.out
  const res = addUp(value, SUMS[n][0], SUMS[n][1], out)
  fx.sel[5] = res
  let rods = 0
  for (let i = 0; i < STATIONS; i++) {
    const j = i * 5
    const a = (SUMS[n][0] >> i) & 1
    const b = (SUMS[n][1] >> i) & 1
    rods += (a | (b << 1) | (out[j + 2] << 2) | (out[j + 1] << 3) | (out[j + 3] << 4)) * (1 << j)
  }
  fx.sel[6] = rods
  const P = fx.piece
  for (let i = 0; i < STATIONS; i++) {
    const q = Math.min(1, (fx.now - fx.t[i]) / Math.max(0.05, F.turnSeconds))
    P[(PIECE_CRYSTAL + i) * 4] = -(1 - q * q * (3 - 2 * q)) * (Math.PI / 2)
    P[(PIECE_CRYSTAL + i) * 4 + 3] = out[i * 5 + 1] ? 1 : 0.12
  }
  const e = 1 - Math.exp((-4 * fx.dt) / Math.max(0.05, F.turnSeconds))
  for (let i = 0; i < LINKS; i++) {
    fx.mir[i] += (linked(value, i) - fx.mir[i]) * e
    P[(PIECE_MIRROR + i) * 4] = (1 - fx.mir[i]) * ((F.mirrorAway * Math.PI) / 180)
  }
}
