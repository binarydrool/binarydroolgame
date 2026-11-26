import config from '../game.config.js'
import { newPieces, newSelects } from './pieces.js'
import { createLeverFx, setLever, stepLevers, swingTo } from './levers.js'
import { byteOf } from '../sectors/sectors.js'

// LESSON 23, THE CIPHER (Run 13: sector 7, Ring 1 slice 7): XOR decode
// with a key from Ring 1. A carved stone tablet holds 4 coded bytes as
// lamp rows. Under it a brass XOR engine: 8 key levers (up = 1) with a
// carved Ring 1 emblem beside them (the disc's outer ring lit, Ring Lock
// L's wedge marked; no words), so the key is Ring 1's byte, the one the
// Gate's L bands show. Beside each coded row a live row shows coded XOR
// key, and a type wheel shows that byte's letter (as First Words prints;
// a byte that is no capital letter shows a blank). A small demo: one byte
// XORed with one key twice by a brass arm comes back to itself. The key
// 01001100 makes the four wheels read O P E N and it completes: its top
// mirror turns and sends the branch to Ring Lock V. Only that key of the
// 256 does (tested). Plain JavaScript.

export const BITS = 8
export const CODED = [0b00000011, 0b00011100, 0b00001001, 0b00000010] // the tablet's 4 coded rows
export const ROWS = CODED.length
export const KEY = parseInt(byteOf('L'), 2) // 01001100: Ring 1's byte (the Gate's L bands)
export const WORD = 'OPEN'
export const START = 0 // every key lever down
export const DEMO_BYTE = 0b10010110 // the demo's byte...
export const DEMO_KEY = 0b00111100 // ...and its key (carved)
export const CODEX_ID = 'cipher-xor'
export const CODEX = 'You just decoded a secret: XOR with the key hides it, XOR with the key again brings it back.'

// Lever i (0 = the left, the byte's highest bit) is up in key k?
export const leverUp = (k, i) => ((k >> (BITS - 1 - i)) & 1) === 1
// A byte's letter on a type wheel ('' when it is no capital letter), and its wheel face (0 blank, 1..26 A..Z).
export const letterOf = (b) => (b >= 65 && b <= 90 ? String.fromCharCode(b) : '')
export const wheelOf = (b) => (b >= 65 && b <= 90 ? b - 64 : 0)
// What the four wheels read for a key (a blank shows as a space).
export const decode = (key) => CODED.map((c) => letterOf(c ^ key) || ' ').join('')
export const works = (key) => decode(key) === WORD

export function createCipher(key = START, solved = false) {
  return { key, solved }
}
// Flip key lever i. Returns { state, events }: 'flip', and 'match' the moment the wheels read OPEN.
export function flipKey(state, i) {
  if (state.solved || !Number.isInteger(i) || i < 0 || i >= BITS) return { state, events: [] }
  const key = state.key ^ (1 << (BITS - 1 - i))
  const match = works(key)
  return { state: { key, solved: match }, events: match ? ['flip', 'match'] : ['flip'] }
}

// THE DEMO (a function of time only): the brass arm passes over the carved
// key once every demoBeats beats, the other way each time; as it crosses
// the key's middle the byte row turns to byte XOR key, then on the next
// pass back to the byte. demoPass(t): which pass has crossed (an integer);
// demoArm(t): the arm's place across the key, 0..1.
const passOf = (t) => {
  const P = config.act4.beat * config.cipher.demoBeats
  return Math.floor(t / P)
}
export function demoArm(t) {
  const B = config.act4.beat
  const n = passOf(t)
  const p = Math.min(1, (t - n * B * config.cipher.demoBeats) / B)
  const u = p * p * (3 - 2 * p)
  return n & 1 ? 1 - u : u
}
export function demoValue(t) {
  const B = config.act4.beat
  const n = passOf(t)
  const crossed = t - n * B * config.cipher.demoBeats >= B / 2 ? n : n - 1
  return crossed & 1 ? DEMO_BYTE : DEMO_BYTE ^ DEMO_KEY // (pass 0 XORs it, pass 1 XORs it back, ...)
}

// THE LOOK (no garbage). pieces 0..7: the key levers; 8..11: the type
// wheels (a quick roll when their letter changes); 12: the demo's arm.
// selects 0: the key (its lamps and the glass rods up the live columns);
// 1..4: each live row's byte; 5..8: each type wheel's face (0 blank,
// 1..26); 9: the demo's byte row. Set fx.now (and fx.dt), then stepCipherFx(fx).
export const PIECE_WHEEL = BITS
export const PIECE_ARM = BITS + ROWS
export function createCipherFx(key) {
  const up = (config.act2.leverAngle * Math.PI) / 180
  const fx = { piece: newPieces(), sel: newSelects(), levers: createLeverFx(BITS, up, []), roll: new Float64Array(ROWS), now: 0.5, dt: 0.5 }
  fx.now = 0
  fx.dt = 0
  for (let r = 0; r < ROWS; r++) fx.roll[r] = -10
  setCipherFx(fx, key)
  return fx
}
function writeKey(fx, key) {
  fx.sel[0] = key
  for (let r = 0; r < ROWS; r++) {
    const b = CODED[r] ^ key
    fx.sel[1 + r] = b
    fx.sel[5 + r] = wheelOf(b)
  }
}
// The key set from outside (a load): the levers snap.
export function setCipherFx(fx, key) {
  for (let i = 0; i < BITS; i++) setLever(fx.levers, i, leverUp(key, i))
  writeKey(fx, key)
}
// Lever i flipped (the key is now `key`): it swings; a wheel whose letter changes rolls.
export function flipCipherFx(fx, key, i) {
  fx.levers.now = fx.now
  swingTo(fx.levers, i, leverUp(key, i))
  for (let r = 0; r < ROWS; r++) if (fx.sel[5 + r] !== wheelOf(CODED[r] ^ key)) fx.roll[r] = fx.now
  writeKey(fx, key)
}
export function stepCipherFx(fx) {
  const C = config.cipher
  const L = fx.levers
  L.now = fx.now
  stepLevers(L, config.switchboard.levers)
  const P = fx.piece
  for (let i = 0; i < BITS; i++) P[i * 4] = L.ang[i]
  for (let r = 0; r < ROWS; r++) {
    const q = Math.max(0, Math.min(1, (fx.now - fx.roll[r]) / Math.max(0.05, C.wheelSeconds)))
    P[(PIECE_WHEEL + r) * 4] = -(1 - q * q * (3 - 2 * q)) * Math.PI * 0.6 // it rolls in from above
  }
  P[PIECE_ARM * 4] = (demoArm(fx.now) - 0.5) * C.armSwing
  fx.sel[9] = demoValue(fx.now)
}
