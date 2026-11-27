import config from '../game.config.js'
import { ADD, END, FLASH, JUMP, JZ, LOAD, STING, argMax, lineOf, wheelLevel } from './program.js'
import { createProgramFx, setProgramFx, stepProgramFx } from './programFx.js'

// THE GATE'S PROCESSOR (Run 15: sector 33, the finale's puzzle), in plain
// JavaScript (no three.js): the Node tests solve it, the 3D side shows it.
// A brass and carved stone console at the Gate's foot (on the side facing
// the Pulley). It runs the program engine (program.js) with one more
// opcode: 50 FLASH sends the byte at memory address A up the column as
// light (that memory row's shutter opens and its byte runs up the column
// as bands of light). Its MEMORY WALL has 16 rows of 8 lamps (each row's
// address carved as 4 dots, filled = 1), each holding a capital letter's
// ASCII byte: 0 E, 1 I, 2 D, 3 R, 4 L, 5 A, 6 W, 7 N, 8 O, 9 S, A T, B H,
// C V, D G, E K, F U. The player matches rows against the four rings'
// bands on the column (L, O, V, E). Its FLASH REGISTER shows the bytes
// flashed this run, in order, as rows of lamps (up to 4; a 5th clears it
// red). The roll has 5 lines, their opcodes punched: LOAD, FLASH, jump if
// zero, ADD, JUMP. It completes when a run flashes exactly L, O, V, E and
// ends: LOAD 4, FLASH, jump if zero to 5 (the end stop), ADD 4, JUMP 1
// (the only one of 16 × 6 × 16 × 6: tested).

export const LETTERS = 'EIDRLAWNOSTHVGKU' // the memory wall, address 0 at the top
export const MEMORY = Uint8Array.from([...LETTERS].map((c) => c.charCodeAt(0)))
export const WORD = Uint8Array.from([...'LOVE'].map((c) => c.charCodeAt(0)))
export const LINES = 5
export const OPS = [LOAD, FLASH, JZ, ADD, JUMP]
const HEX16 = Array.from({ length: 16 }, (_, i) => i)
const upTo = (m) => Array.from({ length: m + 1 }, (_, i) => i)
// the open wheels: the numbers of lines 0 (LOAD), 2 (jump if zero: 0 to the end stop, 5), 3 (ADD) and 4 (JUMP)
export const WHEELS = [0, 2, 3, 4].map((line) => ({ line, field: 'arg', faces: OPS[line] === JZ || OPS[line] === JUMP ? upTo(argMax(OPS[line], LINES)) : HEX16 }))
export const ANSWER = [4, 5, 4, 1] // the answer's numbers, wheel by wheel
// the bytes a run flashed (its addresses read off the memory wall)
export const bytesOf = (addresses) => addresses.map((a) => MEMORY[a])
export const isWord = (addresses) => addresses.length === WORD.length && addresses.every((a, i) => MEMORY[a] === WORD[i])
export const level = wheelLevel({
  base: OPS.map((op) => lineOf(op, 0)),
  wheels: WHEELS,
  check: (r) => r.ended && !r.stung && isWord(r.flashes),
  done: (r) => r.beats, // it shows complete the beat its run ends
  maxBeats: 120,
})
export const GOAL = level.encode(level.facesOf(ANSWER)) // the saved answer
export const START = 0
export const CODEX_ID = 'gate-processor'
export const CODEX = 'You just ran the whole machine: memory, a loop and a choice, all in light.'

// ── ITS LOOK (no garbage) ───────────────────────────────────────────────
// The program engine's look (programFx.js: the roll's wheels, the pointer,
// register A, the run with the Gate's beat; it has no board, so its bot is
// a piece nothing draws) plus the processor's own: each memory row's
// brass shutter (it opens while that row's byte is flashed), the 8 glass
// rods in to the column's foot (each glows while its bit of the flashed
// byte is 1), the flash register (selects SEL_FLASH01, SEL_FLASH23: rows
// 0 and 1, 2 and 3, a byte each at bit 8 × (row & 1)), how many rows it
// holds (SEL_FLASHES), and the light running up the column (fx.up: the
// flashed byte and how far it has run, for GateBands.jsx).
export const SEL_FLASH01 = 8
export const SEL_FLASH23 = 9
export const SEL_FLASHES = 13
export const SEL_FLASHED = 14 // the row being flashed (−1 none)
export const registerBit = (row, j) => 8 * (row & 1) + (7 - j) // row's lamp j (0 = the left: the byte's high bit)
export const PIECES_OF = { wheels: [0, 1, 2, 3], shutters: Array.from({ length: 16 }, (_, i) => 4 + i), rods: Array.from({ length: 8 }, (_, i) => 20 + i), bellows: 28, flywheel: 29, piston: 30, bot: 39 }

export function processorSpec() {
  const P = PIECES_OF
  return { n: LINES, wheels: P.wheels.map((piece) => ({ piece, step: false })), bot: P.bot, cell: 0, demo: null, hornets: [], mask: 0, bellows: P.bellows, flywheel: P.flywheel, piston: P.piston, bead: -1, shutter: -1, lift: 0 }
}
export function createProcessorFx(prog, faces) {
  const fx = createProgramFx(processorSpec(), prog, faces)
  fx.shut = new Float64Array(16) // each row's shutter, open 0..1 (shown)
  fx.up = new Float64Array(4) // [0] the flashed byte, [1] how far its light has run up the column (0..1, −1 none), [2] the row, [3] spare
  fx.up[1] = -1
  fx.up[2] = -1
  fx.seen = -1 // the last beat a flash was taken from
  return fx
}
export const setProcessorFx = (fx, prog, faces) => setProgramFx(fx, prog, faces)
export function stepProcessorFx(fx) {
  stepProgramFx(fx)
  const C = config.processor
  const r = fx.board.run
  const sel = fx.sel
  const P = fx.piece
  const dt = fx.dt
  // the flash register (the bytes flashed this run, in order) and how many it holds
  let lo = 0
  let hi = 0
  for (let k = 0; k < r.flashes; k++) {
    const b = MEMORY[(r.flash >> (4 * k)) & 15]
    if (k < 2) lo += b * (k === 0 ? 1 : 256)
    else hi += b * (k === 2 ? 1 : 256)
  }
  sel[SEL_FLASH01] = lo
  sel[SEL_FLASH23] = hi
  sel[SEL_FLASHES] = r.flashes
  // a new flash this beat: its row's shutter opens and its light runs up the column
  if (r.flashed >= 0 && fx.board.beat !== fx.seen) {
    fx.seen = fx.board.beat
    fx.up[0] = MEMORY[r.flashed]
    fx.up[1] = 0
    fx.up[2] = r.flashed
  }
  sel[SEL_FLASHED] = fx.up[2]
  if (fx.up[1] >= 0) {
    fx.up[1] += dt / Math.max(0.2, C.flashSeconds)
    if (fx.up[1] >= 1) {
      fx.up[1] = -1
      fx.up[2] = -1
    }
  }
  const k = Math.min(1, dt / Math.max(0.05, C.shutterSeconds))
  const PO = PIECES_OF
  for (let row = 0; row < 16; row++) {
    fx.shut[row] += ((row === fx.up[2] ? 1 : 0) - fx.shut[row]) * k
    P[PO.shutters[row] * 4] = -fx.shut[row] * C.shutterOpen
  }
  // the glass rods: lit while their bit of the flashed byte is 1 (brightest as it leaves)
  const run = fx.up[1]
  const b = fx.up[0]
  const glow = run >= 0 ? 1.6 * (1 - run * 0.6) : 0
  for (let j = 0; j < 8; j++) P[PO.rods[j] * 4 + 3] = run >= 0 && ((b >> (7 - j)) & 1) === 1 ? glow : 0.12
  // a 5th flash cleared the register red (the run stopped: it reruns, like a sting)
  if (r.status === STING) fx.v[2] = Math.max(fx.v[2], config.program.red * 0.8)
}
export const runEnded = (fx) => fx.board.run.status === END

// The flashed byte's light up the column, for GateBands.jsx's uniforms
// (Run 19: 8 soft pulses in a short train rising, the top one the high
// bit; fl: [the top pulse's middle, between pulses, how bright, −]; bits:
// its 8 bits, the top pulse first). The train starts with its top pulse at
// flashFrom (the rest below it, unseen) and rises until its last pulse has
// passed flashTo; the column's shader fades it in and out at both ends.
export function writeFlash(fx, fl, bits) {
  const C = config.processor
  const up = fx.up
  if (up[1] < 0) {
    fl[2] = 0
    return
  }
  const e = up[1]
  const gap = C.flash.spacing
  fl[0] = C.flashFrom + (C.flashTo + 7 * gap + 1 - C.flashFrom) * e * (1.5 - 0.5 * e)
  fl[1] = gap
  fl[2] = Math.min(1, (1 - e) * 4) * Math.min(1, e * 12)
  for (let j = 0; j < 8; j++) bits[j] = (up[0] >> (7 - j)) & 1
}
