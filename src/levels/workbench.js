import config from '../game.config.js'
import { GATE_ID } from '../sectors/geometry.js'
import { gate as gateOut, GATE_TABLES } from './logic.js'
import { ADD, FLASH, JUMP, JZ, LOAD, beatAt, createBoard, litOf, restartBoard, stepBoard, END, lineBit, lineChannel } from './program.js'
import { MEMORY } from './processor.js'
import { createLeverFx, setLever, stepLevers, swingTo } from './levers.js'
import { newPieces, newSelects } from './pieces.js'

// THE WORKBENCH (Run 16): a brass and stone free play table at the Gate,
// in plain JavaScript (no three.js): the Node tests check every readout,
// the 3D side (world/powerKits.js, workbenchParts.js) shows it. Present
// from the start; each tool appears once its lesson is solved (until then
// a covered brass plate). Nothing to solve: it is for trying things.
//  THE BYTE REGISTER (the Switchboard): 8 levers (up = 1, the left one the
//    high bit) and their byte shown as binary lamps and as hex; its capital
//    letter (First Words: blank if the byte is no capital) and signed (The
//    Dark Ring: two's complement, −128 to 127).
//  THE GATE BENCH (Doors: AND, OR, NOT on A; One Crystal: NAND; Truth
//    Stones: XOR, NOR, XNOR): A and B levers, a crystal socket a click
//    turns to the next gate it knows, the output lamp and the crystal's
//    etched truth table.
//  THE 4 BIT ADDER (The Abacus): two rows of 4 levers and their sum (5
//    lamps: the carry and 4 bits).
//  THE PROGRAM ROLL (Instructions: LOAD, ADD, JUMP; Choices: jump if zero;
//    the Gate solved: FLASH): 8 lines on its own board, an opcode wheel and
//    a number wheel a line, run a line a beat on a little pixel board (the
//    program engine, program.js); FLASH lights a small row of lamps with
//    the byte at memory address A (the Gate's memory wall: 0 E, 1 I, ...).

export const LINES = 8
export const GATES = ['AND', 'OR', 'XOR', 'NAND', 'NOR', 'XNOR', 'NOT'] // the crystal socket's kinds (logic.js's six, then NOT on A)
export const NOT_A = 6
export const NOT_TABLE = 0b1100 // NOT A for A B = 00, 01, 10, 11
export const gateTable = (g) => (g === NOT_A ? NOT_TABLE : GATE_TABLES[g])
export const gateOf = (g, a, b) => (g === NOT_A ? 1 - a : gateOut(g, a, b))
export const TOOLS = { register: 0, letter: 1, signed: 2, gates: 3, adder: 4, roll: 5, jz: 6, flash: 7, nand: 8, truth: 9 }
const solved = (p, id) => p.sectors[id]?.state === 'solved'
// Which tools the progress has earned (a bit each: TOOLS).
export function toolsOf(p) {
  const T = TOOLS
  let m = 0
  if (solved(p, 1)) m |= 1 << T.register
  if (solved(p, 4)) m |= 1 << T.letter
  if (solved(p, 16)) m |= 1 << T.signed
  if (solved(p, 19)) m |= 1 << T.gates
  if (solved(p, 13)) m |= 1 << T.adder
  if (solved(p, 28)) m |= 1 << T.roll
  if (solved(p, 31)) m |= 1 << T.jz
  if (solved(p, GATE_ID)) m |= 1 << T.flash
  if (solved(p, 22)) m |= 1 << T.nand
  if (solved(p, 21)) m |= 1 << T.truth
  return m
}
export const has = (tools, t) => ((tools >> t) & 1) === 1
// The gates the socket knows: Doors AND, OR, NOT; One Crystal NAND; Truth Stones XOR, NOR, XNOR.
export function gatesKnown(tools) {
  const out = []
  if (!has(tools, TOOLS.gates)) return out
  out.push(0, 1)
  if (has(tools, TOOLS.truth)) out.push(2)
  if (has(tools, TOOLS.nand)) out.push(3)
  if (has(tools, TOOLS.truth)) out.push(4, 5)
  out.push(NOT_A)
  return out
}
// The opcodes the roll's opcode wheel offers.
export function opsKnown(tools) {
  if (!has(tools, TOOLS.roll)) return []
  const out = [LOAD, ADD, JUMP]
  if (has(tools, TOOLS.jz)) out.push(JZ)
  if (has(tools, TOOLS.flash)) out.push(FLASH)
  return out
}

// ── THE READOUTS ────────────────────────────────────────────────────────
export const HEX = '0123456789ABCDEF'
export const signedOf = (b) => (b >= 128 ? b - 256 : b)
// The register's capital letter (1 = A .. 26 = Z), or 0 (blank: no capital letter).
export const letterOf = (b) => (b >= 65 && b <= 90 ? b - 64 : 0)
export const readByte = (b) => ({ bits: b.toString(2).padStart(8, '0'), hex: HEX[b >> 4] + HEX[b & 15], letter: letterOf(b) ? String.fromCharCode(b) : '', signed: signedOf(b) })
// The signed readout's digits as one select channel (lamps of carved glyphs
// shown by bit): bits 0..9 the ones digit, 10..19 the tens (only from 10),
// 20 the hundreds' 1 (only from 100), 21 the minus sign.
export const SIGN_TENS = 10
export const SIGN_HUNDRED = 20
export const SIGN_MINUS = 21
export function signedMask(b) {
  const v = signedOf(b)
  const a = Math.abs(v)
  let m = 1 << a % 10
  if (a >= 10) m |= 1 << (SIGN_TENS + (Math.floor(a / 10) % 10))
  if (a >= 100) m |= 1 << SIGN_HUNDRED
  if (v < 0) m |= 1 << SIGN_MINUS
  return m
}
// What the signed readout shows (for the tests): the mask read back as text
export function signedText(mask) {
  let t = (mask >> SIGN_MINUS) & 1 ? '-' : ''
  if ((mask >> SIGN_HUNDRED) & 1) t += '1'
  for (let d = 0; d < 10; d++) if ((mask >> (SIGN_TENS + d)) & 1) t += d
  for (let d = 0; d < 10; d++) if ((mask >> d) & 1) t += d
  return t
}
// The 4 bit adder: a + b as 5 bits (the carry on top).
export const add4 = (a, b) => (a & 15) + (b & 15)
// A program line: opcode and number.
export const lineByte = (op, n) => ((op & 15) << 4) | (n & 15)
// The next opcode the wheel offers after `op` (round again), or `op` if none is known.
export function nextOp(tools, op, dir = 1) {
  const ops = opsKnown(tools)
  if (!ops.length) return op
  const i = ops.indexOf(op)
  if (i < 0) return ops[0]
  return ops[(i + (dir < 0 ? ops.length - 1 : 1)) % ops.length]
}
export function nextGate(tools, g, dir = 1) {
  const list = gatesKnown(tools)
  if (!list.length) return g
  const i = list.indexOf(g)
  if (i < 0) return list[0]
  return list[(i + (dir < 0 ? list.length - 1 : 1)) % list.length]
}

// ── THE CLICKS (picks) ──────────────────────────────────────────────────
// 0..7 the register's levers, 8 lever A, 9 lever B, 10 the crystal socket,
// 11..14 the adder's top row, 15..18 its bottom row, 19.. the roll's
// wheels (line i: 19 + 2i its opcode, 20 + 2i its number).
export const PICK = { register: 0, a: 8, b: 9, socket: 10, addA: 11, addB: 15, wheels: 19 }
export const PICKS = PICK.wheels + 2 * LINES
// A click on pick `k` (dir −1: a right click turns a wheel or the socket back).
// bench: { reg, gates, gate, add, roll } (the save's). Returns the new bench, or null (nothing: the tool isn't there yet).
export function clickBench(bench, tools, k, dir = 1) {
  const b = { ...bench, roll: [...bench.roll] }
  if (k >= PICK.register && k < PICK.register + 8) {
    if (!has(tools, TOOLS.register)) return null
    b.reg ^= 1 << (7 - (k - PICK.register))
  } else if (k === PICK.a || k === PICK.b) {
    if (!has(tools, TOOLS.gates)) return null
    b.gates ^= k === PICK.a ? 2 : 1
  } else if (k === PICK.socket) {
    if (!has(tools, TOOLS.gates)) return null
    b.gate = nextGate(tools, b.gate, dir)
  } else if (k >= PICK.addA && k < PICK.addA + 8) {
    if (!has(tools, TOOLS.adder)) return null
    const j = k - PICK.addA // 0..3 the top row (a: the left its high bit), 4..7 the bottom (b)
    b.add ^= j < 4 ? 1 << (3 - j) : 1 << (4 + 3 - (j - 4))
  } else if (k >= PICK.wheels && k < PICKS) {
    if (!has(tools, TOOLS.roll)) return null
    const i = (k - PICK.wheels) >> 1
    const op = b.roll[i] >> 4
    const n = b.roll[i] & 15
    if ((k - PICK.wheels) & 1) b.roll[i] = lineByte(op, (n + (dir < 0 ? 15 : 1)) & 15)
    else b.roll[i] = lineByte(nextOp(tools, op, dir), n)
  } else return null
  return b
}
export const benchA = (bench) => (bench.gates >> 1) & 1
export const benchB = (bench) => bench.gates & 1
export const adderA = (bench) => bench.add & 15
export const adderB = (bench) => (bench.add >> 4) & 15
// (for the tests) the program's run from a cleared board: the bytes it flashed, in order
export function flashesOf(prog, maxBeats = 120) {
  const out = []
  const look = createBenchLook()
  look.prog.set(prog)
  restartBoard(look.board, 0)
  for (let beat = 1; beat <= maxBeats; beat++) {
    stepBoard(look.board, look.prog, LINES, 0, beat)
    if (look.board.run.flashed >= 0) out.push(MEMORY[look.board.run.flashed])
    if (look.board.run.status === END) break
  }
  return out
}

// ── THE LOOK (no garbage) ───────────────────────────────────────────────
// SELECTS (the pieces shader's uSel, fixed): 0..2 the roll's lines' bytes
// (line i in channel i / 3 at bit 8 (i % 3): program.js lineChannel,
// lineBit), 3 the flashed byte (8 lamps), 4 the board's trail, 5 the
// pointer (the line that ran), 6 register A (the board's 4 lamps), 7 the
// byte register, 8 its hex high digit, 9 its low digit, 10 its letter (0
// blank, 1..26), 11 its signed digits (signedMask), 12 the gate bench (A
// bit 0... see GATE_BITS), 13 the tools earned (TOOLS: each tool shown or
// covered), 14 the adder (a bits 0..3, b 4..7, the sum 8..12), 15 the
// socket's gate (0..6).
export const SEL = { flash: 3, trail: 4, pointer: 5, reg: 6, byte: 7, hexHi: 8, hexLo: 9, letter: 10, signed: 11, gates: 12, tools: 13, adder: 14, gate: 15 }
export const GATE_BITS = { a: 0, b: 1, out: 2, table: 3 } // table: bit 3 + k is the crystal's output for combination k (A B = 00, 01, 10, 11)
// PIECES: 0..7 the register's levers, 8 lever A, 9 lever B, 10..17 the adder's levers (the top row, then the bottom), 18 the crystal (it turns to its kind), 19..34 the roll's wheels (line i: 19 + 2i op, 20 + 2i number), 35 the bot.
export const PIECES_OF = { register: 0, a: 8, b: 9, adder: 10, crystal: 18, wheels: 19, bot: 35 }
const TAU = Math.PI * 2

export function createBenchLook(piece = newPieces(), sel = newSelects()) {
  const L = {
    piece,
    sel,
    levers: createLeverFx(18, (config.act2.leverAngle * Math.PI) / 180, new Array(18).fill(false)),
    prog: new Uint8Array(LINES),
    board: createBoard(0),
    ang: new Float64Array(2 * LINES + 1), // each wheel's angle shown (the last: the crystal's)...
    goal: new Float64Array(2 * LINES + 1), // ...easing to this
    reg: 0,
    gates: 0,
    gate: 0,
    add: 0,
    tools: 0,
    flashByte: 0,
    now: 0.5,
    dt: 0.5,
  }
  L.now = 0
  L.dt = 0
  L.prog.fill(0x10)
  return L
}
const leverStates = (L, out) => {
  for (let i = 0; i < 8; i++) out[i] = ((L.reg >> (7 - i)) & 1) === 1
  out[8] = ((L.gates >> 1) & 1) === 1
  out[9] = (L.gates & 1) === 1
  for (let j = 0; j < 4; j++) {
    out[10 + j] = ((L.add >> (3 - j)) & 1) === 1
    out[14 + j] = ((L.add >> (7 - j)) & 1) === 1
  }
  return out
}
// The bench set from the save (a load, the dev panel): everything snaps.
export function setBenchLook(L, bench, tools) {
  L.reg = bench.reg
  L.gates = bench.gates
  L.gate = bench.gate
  L.add = bench.add
  L.tools = tools
  for (let i = 0; i < LINES; i++) L.prog[i] = bench.roll[i]
  const st = leverStates(L, new Array(18))
  for (let i = 0; i < 18; i++) setLever(L.levers, i, st[i])
  for (let i = 0; i < LINES; i++) {
    L.goal[2 * i] = L.ang[2 * i] = ((L.prog[i] >> 4) * TAU) / 16
    L.goal[2 * i + 1] = L.ang[2 * i + 1] = ((L.prog[i] & 15) * TAU) / 16
  }
  L.goal[2 * LINES] = L.ang[2 * LINES] = (L.gate * TAU) / 7
  L.board.beat = -1
  L.flashByte = 0
}
// A click changed the bench (to `bench`): the levers swing, the wheels turn (dir), the board restarts if the program changed.
export function changeBenchLook(L, bench, dir = 1) {
  const before = leverStates(L, new Array(18))
  let progChanged = false
  for (let i = 0; i < LINES; i++) {
    if (L.prog[i] !== bench.roll[i]) {
      const o0 = L.prog[i] >> 4
      const o1 = bench.roll[i] >> 4
      const n0 = L.prog[i] & 15
      const n1 = bench.roll[i] & 15
      L.goal[2 * i] += (dir < 0 ? -1 : 1) * ((((dir < 0 ? o0 - o1 : o1 - o0) % 16) + 16) % 16) * (TAU / 16)
      L.goal[2 * i + 1] += (dir < 0 ? -1 : 1) * ((((dir < 0 ? n0 - n1 : n1 - n0) % 16) + 16) % 16) * (TAU / 16)
      L.prog[i] = bench.roll[i]
      progChanged = true
    }
  }
  if (bench.gate !== L.gate) {
    L.goal[2 * LINES] += (dir < 0 ? -1 : 1) * (TAU / 7)
    L.gate = bench.gate
  }
  L.reg = bench.reg
  L.gates = bench.gates
  L.add = bench.add
  const after = leverStates(L, new Array(18))
  for (let i = 0; i < 18; i++) if (after[i] !== before[i]) swingTo(L.levers, i, after[i])
  if (progChanged) {
    restartBoard(L.board, beatAt(L.now))
    L.flashByte = 0
  }
}
// One frame (set L.now, L.dt first): every select and piece.
export function stepBenchLook(L) {
  const P = L.piece
  const sel = L.sel
  const G = config.program
  // the program, a line a beat (the Gate's)
  const beat = Math.floor(L.now / config.act5.beat)
  const b = L.board
  b.v[4] = L.dt
  stepBoard(b, L.prog, LINES, 0, beat)
  const r = b.run
  if (r.flashed >= 0) L.flashByte = MEMORY[r.flashed]
  if (r.beats === 0) L.flashByte = 0
  for (let c = 0; c < 3; c++) sel[c] = 0
  for (let i = 0; i < LINES; i++) sel[lineChannel(i)] += L.prog[i] * (1 << (8 * (i % 3)))
  sel[SEL.flash] = L.flashByte
  sel[SEL.trail] = litOf(b)
  sel[SEL.pointer] = r.line
  sel[SEL.reg] = r.a
  let j = PIECES_OF.bot * 4
  P[j + 1] = b.v[0] * config.workbench.boardCell
  P[j + 2] = b.v[1] * config.workbench.boardCell
  P[j + 3] = G.botGlow[0] + (G.botGlow[1] - G.botGlow[0]) * b.v[2]
  // the register's readouts
  const v = L.reg
  sel[SEL.byte] = v
  sel[SEL.hexHi] = v >> 4
  sel[SEL.hexLo] = v & 15
  sel[SEL.letter] = v >= 65 && v <= 90 ? v - 64 : 0
  sel[SEL.signed] = signedMask(v)
  // the gate bench
  const A = (L.gates >> 1) & 1
  const B = L.gates & 1
  const g = L.gate
  const t = g === NOT_A ? NOT_TABLE : GATE_TABLES[g]
  const out = (t >> (3 - ((A << 1) | B))) & 1
  sel[SEL.gates] = A | (B << 1) | (out << 2) | (((t >> 3) & 1) << 3) | (((t >> 2) & 1) << 4) | (((t >> 1) & 1) << 5) | ((t & 1) << 6)
  sel[SEL.gate] = g
  sel[SEL.tools] = L.tools
  // the adder
  const a4 = L.add & 15
  const b4 = (L.add >> 4) & 15
  sel[SEL.adder] = a4 | (b4 << 4) | ((a4 + b4) << 8)
  // the levers swing; the wheels and the crystal ease round
  L.levers.now = L.now
  stepLevers(L.levers, config.switchboard.levers)
  for (let i = 0; i < 18; i++) P[i * 4] = L.levers.ang[i]
  const k = Math.min(1, (L.dt * 3) / Math.max(0.05, G.wheelSeconds))
  for (let w = 0; w <= 2 * LINES; w++) {
    L.ang[w] += (L.goal[w] - L.ang[w]) * k
    if (L.goal[w] > 64 * TAU || L.goal[w] < -64 * TAU) {
      const q = L.goal[w] > 0 ? 32 * TAU : -32 * TAU
      L.goal[w] -= q
      L.ang[w] -= q
    }
    j = (w < 2 * LINES ? PIECES_OF.wheels + w : PIECES_OF.crystal) * 4
    P[j] = L.ang[w] % TAU
  }
  P[PIECES_OF.crystal * 4 + 3] = 0.6 + out * 1.4 // the crystal glows with its output
}
