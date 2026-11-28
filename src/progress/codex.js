import config from '../game.config.js'
import { GATE_ID } from '../sectors/geometry.js'
import { PLAN, actOf } from '../sectors/sectors.js'
import { CODEX as ACT1_TEXTS } from '../levels/act1.js'
import { LEVELS } from '../levels/act2.js'
import * as Processor from '../levels/processor.js'
import * as RunStone from '../levels/runStone.js'
import * as WingStone from '../levels/wingStone.js'
import { GATE_NAMES, GATE_TABLES, tableText } from '../levels/logic.js'
import { FENCED, FENCE_SECTORS, PUZZLES } from '../levels/gates/index.js'
import { FIGURES } from '../levels/gates/figures.js'

// THE CODEX (Run 16), in plain JavaScript (no React, no three.js): every
// lesson's entry in one table, so the Codex overlay (codex/Codex.jsx), the
// cheat sheet (codex/CheatSheet.jsx) and the Node tests read the same
// thing. One entry per sector (33: the 32 lessons and the Gate), each tied
// to its sector: its name, its real name, the Codex line its solve writes
// (its id in the progress's codex list) and, where it helps, a small
// drawing of its rule (a figure: rows of bytes or a small table). Extras
// (EXTRAS) are the other lines a sector earns: the Switchboard's second
// byte and the held loop, and the two power ups' stones.
// The pages go by act (1 to 5, then the Gate). An entry is earned once its
// codex id is in the progress (the solve adds it); until then it shows in
// its place with its number, its name and its place, "not yet solved" (Run 29;
// it was "???").

const bytes = (...rows) => ({ kind: 'bytes', rows }) // rows: [label, '01001100'] (lamps: 1 lit)
const table = (head, ...rows) => ({ kind: 'table', head, rows }) // a small table of text
const gateRow = (g) => [GATE_NAMES[g], ...tableText(GATE_TABLES[g])]
const GATE_HEAD = ['A B', '00', '01', '10', '11']

// [sector id, real name, codex id, its text, figure]
const ROWS = [
  [1, 'a byte: 8 bits', 'lantern-byte', ACT1_TEXTS['lantern-byte'], bytes(['', '01001001'])],
  [29, 'place values (8 4 2 1)', 'pulley-scale', ACT1_TEXTS['pulley-scale'], table(['8', '4', '2', '1', '='], ['1', '0', '1', '1', '11'])],
  [24, 'counting in binary', 'mirror-west', ACT1_TEXTS['mirror-west'], table(['0', '1', '2', '3', '…', '15'], ['0000', '0001', '0010', '0011', '…', '1111'])],
  [18, 'a number into bits', 'mirror-east', ACT1_TEXTS['mirror-east'], table(['8', '4', '2', '1', '='], ['1', '0', '1', '0', '10'])],
  [2, 'hexadecimal', LEVELS.H.codex, LEVELS.H.text, table(['hex', '0', '4', '9', 'C', 'F'], ['bits', '0000', '0100', '1001', '1100', '1111'])],
  [3, 'a parity bit', LEVELS.L.codex, LEVELS.L.text, table(['row', 'bits', 'parity'], ['even', '1 0 1 1', '1'], ['odd: a liar', '1 1 1 1', '1'])],
  [4, 'ASCII', LEVELS.W.codex, LEVELS.W.text, bytes(['D', '01000100'], ['R', '01010010'], ['O', '01001111'], ['O', '01001111'], ['L', '01001100'])],
  [5, 'a byte read as a letter', LEVELS.R.codex, LEVELS.R.text, bytes(['L', '01001100'])],
  [13, 'binary addition with carries', LEVELS.A.codex, LEVELS.A.text, bytes(['', '01011011'], ['+', '00110110'], ['=', '10010001'])],
  [14, 'bit shifts', LEVELS.M.codex, LEVELS.M.text, bytes(['88', '01011000'], ['>> 3', '00001011'], ['= 11', '00001011'])],
  [15, 'shift and add multiplication', LEVELS.X.codex, LEVELS.X.text, bytes(['×1', '00001011'], ['×4', '00101100'], ['= 55', '00110111'])],
  [16, "two's complement", LEVELS.D.codex, LEVELS.D.text, bytes(['6', '00000110'], ['flip', '11111001'], ['+1 = −6', '11111010'])],
  [9, 'subtraction by adding a negative', LEVELS.T.codex, LEVELS.T.text, bytes(['89', '01011001'], ['+ −29', '11100011'], ['= 60', '00111100'])],
  [10, 'overflow (8 bits wrap)', LEVELS.O.codex, LEVELS.O.text, bytes(['250', '11111010'], ['+ 9', '00001001'], ['= 3', '00000011'])],
  [11, 'solving for x in binary', LEVELS.V.codex, LEVELS.V.text, table(['', 'x'], ['x + 0101 = 1100', '0111'], ['x − 0101 = 0110', '1011'], ['x × 0010 = 1100', '0110'])],
  [12, 'a byte read as a letter', LEVELS.K.codex, LEVELS.K.text, bytes(['O', '01001111'])],
  [19, 'logic gates: NOT, AND, OR', LEVELS.G.codex, LEVELS.G.text, table(GATE_HEAD, ['NOT A', '1', '1', '0', '0'], gateRow(0), gateRow(1))],
  [20, 'XOR', LEVELS.P.codex, LEVELS.P.text, table(GATE_HEAD, gateRow(2))],
  [21, 'truth tables', LEVELS.S.codex, LEVELS.S.text, table(GATE_HEAD, gateRow(2), gateRow(4), gateRow(0))],
  [22, 'NAND, the universal gate', LEVELS.N.codex, LEVELS.N.text, table(GATE_HEAD, gateRow(3), ['NOT A = A NAND A', '', '', '', ''])],
  [23, 'a half adder', LEVELS.C.codex, LEVELS.C.text, table(['A + B', 'carry', 'sum'], ['0 + 0', '0', '0'], ['0 + 1', '0', '1'], ['1 + 0', '0', '1'], ['1 + 1', '1', '0'])],
  [6, 'a ripple carry adder', LEVELS.F.codex, LEVELS.F.text, bytes(['', '1011'], ['+', '0110'], ['=', '10001'])],
  [7, 'an XOR cipher', LEVELS.Q.codex, LEVELS.Q.text, bytes(['coded', '00000011'], ['XOR key', '01001100'], ['= O', '01001111'])],
  [17, 'a byte read as a letter', LEVELS.U.codex, LEVELS.U.text, bytes(['V', '01010110'])],
  [25, 'a clock signal', LEVELS.B.codex, LEVELS.B.text, table(['levers', 'tick'], ['0110', '6 × 1/8 s = 0.75 s'])],
  [26, 'memory (a register)', LEVELS.J.codex, LEVELS.J.text, bytes(['held', '01000101'])],
  [27, 'memory addresses', LEVELS.Y.codex, LEVELS.Y.text, bytes(['110 →', '01000101'])],
  [28, 'machine code (opcodes)', LEVELS.I.codex, LEVELS.I.text, table(['op', 'does'], ['1n', 'LOAD: A = n'], ['2n', 'ADD: A = A + n'], ['3n', 'JUMP to line n'])],
  [30, 'a loop', LEVELS.Lp.codex, LEVELS.Lp.text, table(['line', 'byte', 'does'], ['0', '10', 'LOAD 0'], ['1', '25', 'ADD 5'], ['2', '2F', 'ADD F'], ['3', '31', 'JUMP 1'])],
  [31, 'a conditional jump', LEVELS.Ch.codex, LEVELS.Ch.text, table(['op', 'does'], ['4n', 'jump to line n if A is 0'])],
  [8, 'debugging', LEVELS.Bp.codex, LEVELS.Bp.text, table(['line 2', 'byte'], ['bug', '34 (JUMP 4)'], ['fixed', '44 (jump if zero to 4)'])],
  [32, 'a byte read as a letter', LEVELS.E.codex, LEVELS.E.text, bytes(['E', '01000101'])],
  [GATE_ID, 'a processor running a program', Processor.CODEX_ID, Processor.CODEX, table(['line', 'byte', 'does'], ['0', '14', 'LOAD 4'], ['1', '50', 'FLASH'], ['2', '45', 'jump if zero to 5'], ['3', '24', 'ADD 4'], ['4', '31', 'JUMP 1'])],
]

const nameOf = (id) => (id === GATE_ID ? 'The Gate' : PLAN[id - 1][0] === 'Ring Lock' ? `Ring Lock ${'LOVE'[Math.floor((id - 1) / 8)]}` : PLAN[id - 1][0])
const lessonOf = (id) => (id === GATE_ID ? 33 : PLAN[id - 1][1])
export const PAGES = ['Act 1', 'Act 2: Signal', 'Act 3: Arithmetic', 'Act 4: Logic and Light', 'Act 5: The Machine', 'The Gate']
const pageOf = (lesson) => (lesson > 32 ? 5 : actOf(lesson) - 1)

// THE 33 ENTRIES, in lesson order: { sector, lesson, page (0..5), name, real, id, text, figure }
export const ENTRIES = ROWS.map(([sector, real, id, text, figure]) => ({ sector, lesson: lessonOf(sector), page: pageOf(lessonOf(sector)), name: nameOf(sector), real, id, text, figure })).sort((a, b) => a.lesson - b.lesson)

// THE EXTRAS: the other lines a sector earns (each after its sector's lesson on its page). (Run 29) `where` says where to look.
export const EXTRAS = [
  { sector: 1, lesson: 4.5, page: 0, name: 'The second byte', real: 'a signal: bits in time', id: 'second-byte', text: ACT1_TEXTS['second-byte'], figure: bytes(['', '01001100']), extra: true, where: "the Switchboard's second byte" },
  { sector: 1, lesson: 4.6, page: 0, name: 'The loop', real: 'a memory bit (a latch)', id: 'loop-memory', text: ACT1_TEXTS['loop-memory'], figure: null, extra: true, where: 'the held loop' },
  { sector: 4, lesson: 7.5, page: 1, name: 'The Run Stone', real: 'a message in ASCII (a power up)', id: RunStone.CODEX_ID, text: RunStone.CODEX, figure: bytes(...RunStone.BYTES.map((b, i) => [RunStone.MESSAGE[i], b.toString(2).padStart(8, '0')])), extra: true, power: 'run', where: `a carved stone near ${nameOf(4)}` },
  { sector: 11, lesson: 15.5, page: 2, name: 'The Wing Stone', real: 'solving for x (a power up)', id: WingStone.CODEX_ID, text: WingStone.CODEX, figure: table(['x + 0011 = 1010', 'x'], ['7 + 3 = 10', '0111']), extra: true, power: 'fly', where: `a carved stone by ${nameOf(11)}` },
]
// (Run 20) THE SECTOR GATES: an entry each, on its act's page, with a circuit drawing. (Run 29) In play order: just BEFORE
// its sector's lesson (its wall stands until its gate machine is solved); `where`: by its act's colored wall.
const ACT_WORD = (lesson) => config.themes[`act${actOf(lesson)}`].word
export const GATE_ENTRIES = FENCED.map((key) => {
  const sector = FENCE_SECTORS[key]
  const P = PUZZLES[key]
  const lesson = lessonOf(sector) - 0.5
  return { sector, lesson, page: pageOf(lessonOf(sector)), name: P.NAME, real: P.REAL, id: P.CODEX_ID, text: P.CODEX, figure: FIGURES[key], extra: true, gate: key, where: `a gate machine by the ${ACT_WORD(lessonOf(sector))} wall` }
})
EXTRAS.push(...GATE_ENTRIES)
// (Run 29) every entry numbered in play order (n: 1 .. 44)
export const ALL = [...ENTRIES, ...EXTRAS].sort((a, b) => a.page - b.page || a.lesson - b.lesson)
ALL.forEach((e, i) => (e.n = i + 1))
export const earned = (p, e) => p.codex.includes(e.id)
// (Run 29) an entry's place, as the map shows it: "Ring 1 · slice 1" (the Gate: "the Gate")
export const placeOf = (sector) => (sector === GATE_ID ? 'the Gate' : `Ring ${Math.ceil(sector / 8)} · slice ${((sector - 1) % 8) + 1}`)
// (Run 29) WHAT THE CODEX SHOWS OF AN ENTRY (Codex.jsx draws only this): always its number, its own name, its place and,
// for an extra, where to look; solved, its real name, its line and its drawing; unsolved, "not yet solved" (never an answer)
export function entryView(p, e) {
  const got = earned(p, e)
  const v = { n: e.n, id: e.id, name: e.name, place: placeOf(e.sector), where: e.where ?? null, earned: got, extra: !!e.extra, gate: e.gate ?? null, status: got ? null : 'not yet solved', real: null, text: null, figure: null }
  if (got) {
    v.real = e.real
    v.text = e.text
    v.figure = e.figure
  }
  return v
}
// The Codex's pages: [{ title, entries: [entryView] }]
export function codexPages(p) {
  return PAGES.map((title, i) => ({ title, entries: ALL.filter((e) => e.page === i).map((e) => entryView(p, e)) }))
}
export const earnedCount = (p) => ALL.filter((e) => earned(p, e)).length
