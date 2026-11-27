import { argMax, argOf, lineOf, maskOf, opOf, simulate } from './program.js'

// LESSON 31, THE BROKEN PROGRAM (Run 14: sector 8, Ring 1 slice 8): find
// and fix the bug. A roll of 10 lines, every wheel clickable (opcodes 1 to
// 4, numbers as the program engine offers them: 0 to F, a jump's 0 to the
// end stop, A). A target board carves an E: cells 0, 1, 2, 4, 8, 9, C, D,
// E. The program that draws it is 12 2F 44 31 24 24 21 23 21 21; the roll
// starts with one bug: line 2 reads 34 (JUMP 4) instead of 44 (jump if
// zero to 4), so the bot draws a slid, broken E (cells 1, 2, 5, 9, A, D,
// E, F). Only one line can be open at a time: a click on a line's number
// opens its wheels (its pins come out); opening another line, or clicking
// the open one's number again, puts the last one back as it was punched.
// It completes when the run ends and its trail is exactly the E (of every
// single line edit, only line 2 back to 44 does: tested). Its top mirror
// then turns. 1 gem.

export const LINES = 10
export const FIXED = Uint8Array.from([0x12, 0x2f, 0x44, 0x31, 0x24, 0x24, 0x21, 0x23, 0x21, 0x21]) // the program that draws the E
export const BUG_LINE = 2
export const ROLL = Uint8Array.from(FIXED.map((b, i) => (i === BUG_LINE ? 0x34 : b))) // the roll as it is punched (the bug in line 2)
export const E = [0, 1, 2, 4, 8, 9, 0xc, 0xd, 0xe] // the target board's carved E
export const E_MASK = maskOf(E)
export const OPS = [1, 2, 3, 4] // an opcode wheel's faces
export const NUMBER = 0 // the picks: 0..9 the line numbers, 10..19 the opcode wheels, 20..29 the number wheels
export const OP_WHEEL = LINES
export const ARG_WHEEL = 2 * LINES

// The program with line `open` set to `byte` (−1: as punched).
export function programOf(open, byte) {
  const p = Uint8Array.from(ROLL)
  if (open >= 0 && open < LINES) p[open] = byte
  return p
}
export const runOf = (prog) => simulate(prog, LINES, 0, 400, 64)
export const works = (prog) => {
  const r = runOf(prog)
  return r.ended && !r.stung && r.trail === E_MASK
}
export const doneBeats = (prog) => {
  const r = runOf(prog)
  return r.ended && !r.stung && r.trail === E_MASK ? r.beats : -1
}

// The state: { open (the open line, −1 none), byte (its byte now), solved, ok }.
// The save keeps it as one number: 0 none open, else (open + 1) × 256 + byte.
export const encode = (s) => (s.open < 0 ? 0 : (s.open + 1) * 256 + s.byte)
export const MAX = LINES * 256 + 255
const okByte = (b) => OPS.includes(opOf(b)) && argOf(b) <= argMax(opOf(b), LINES)
export function decode(code) {
  if (!Number.isInteger(code) || code <= 0 || code > MAX) return { open: -1, byte: 0 }
  const open = Math.floor(code / 256) - 1
  const byte = code % 256
  return open >= 0 && okByte(byte) ? { open, byte } : { open: -1, byte: 0 }
}
export const GOAL = encode({ open: BUG_LINE, byte: FIXED[BUG_LINE] }) // the fix, as the save holds it
export const START = 0
export function createBroken(code = START, solved = false) {
  const { open, byte } = decode(code)
  return { open, byte, solved, ok: works(programOf(open, byte)) }
}
const next = (open, byte, solved) => ({ open, byte, solved, ok: works(programOf(open, byte)) })
// A click on pick p (see NUMBER, OP_WHEEL, ARG_WHEEL). Returns { state, events }:
// 'open' (a line opened), 'close' (the open line went back as punched), 'turn' (a wheel of the open line turned).
export function clickBroken(state, p, dir = 1) {
  if (state.solved || !Number.isInteger(p) || p < 0 || p >= 3 * LINES) return { state, events: [] }
  const line = p % LINES
  if (p < OP_WHEEL) {
    if (state.open === line) return { state: next(-1, 0, false), events: ['close'] }
    return { state: next(line, ROLL[line], false), events: state.open >= 0 ? ['close', 'open'] : ['open'] }
  }
  if (line !== state.open) return { state, events: [] } // its pins are in: it does not turn
  let op = opOf(state.byte)
  let arg = argOf(state.byte)
  if (p < ARG_WHEEL) {
    op = OPS[(OPS.indexOf(op) + (dir < 0 ? OPS.length - 1 : 1)) % OPS.length] // (Run 15: dir −1 turns it back a face)
    arg = Math.min(arg, argMax(op, LINES))
  } else arg = (arg + (dir < 0 ? argMax(op, LINES) : 1)) % (argMax(op, LINES) + 1)
  return { state: next(line, lineOf(op, arg), false), events: ['turn'] }
}
// Every line byte a wheel can show (for the tests: every single line edit).
export const BYTES = OPS.flatMap((op) => Array.from({ length: argMax(op, LINES) + 1 }, (_, a) => lineOf(op, a)))
export const CODEX_ID = 'broken-program-bug'
export const CODEX = 'You just fixed a bug: one wrong bit can break a whole program, so you read it line by line.'
