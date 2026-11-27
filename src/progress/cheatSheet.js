import config from '../game.config.js'
import { ALL, PAGES, earned } from './codex.js'
import { GATE_NAMES, GATE_TABLES, tableText } from '../levels/logic.js'
import { MEMORY } from '../levels/processor.js'
import { FENCED } from '../levels/gates/index.js'

// THE CHEAT SHEET (Run 16), in plain JavaScript: what one printed page
// holds, worked out here so the Node tests can check it fits. "Make a cheat
// sheet" in the Codex opens it (codex/CheatSheet.jsx draws exactly these
// blocks, column by column) and the browser's print dialog saves it as a
// PDF. It holds every Codex entry earned so far, by act, then the
// reference tables earned: bits and place values (the Pulley), hex 0 to F
// (Honeycomb), the ASCII capitals (First Words), the six gate tables (each
// once its lesson is solved), two's complement (The Dark Ring), the
// opcodes 1 to 5 (Instructions, Choices, the Gate) and LOVE in binary (a
// ring's row once its bands have shown on the Gate).
// THE PAGE BUDGET (config.cheatSheet): one page that fits both A4 and US
// Letter (the smaller of each side, less the margins), in `columns`
// columns of `lines` lines each; text wraps at `chars` characters (a safe
// guess for the column's width at its font size). Blocks never split: a
// block that won't fit a column's room starts the next one.

const bits = (v, n = 8) => v.toString(2).padStart(n, '0')
const solved = (p, id) => p.sectors[id]?.state === 'solved'
const shown = (p, id) => p.sectors[id] && p.sectors[id].state !== 'locked'

// Word wrap: how many lines `text` takes at `chars` a line.
export function wrapLines(text, chars = config.cheatSheet.chars) {
  if (!text) return 0
  let lines = 1
  let len = 0
  for (const w of text.split(/\s+/)) {
    if (!w) continue
    const n = w.length
    if (len === 0) len = n
    else if (len + 1 + n <= chars) len += 1 + n
    else {
      lines++
      len = n
    }
    while (len > chars) {
      lines++
      len -= chars
    }
  }
  return lines
}

// The reference tables: [{ key, title, rows: [text, ...] (monospace, a line each), when(p) }]
const HEX = '0123456789ABCDEF'
const groups = (list, k) => Array.from({ length: Math.ceil(list.length / k) }, (_, i) => list.slice(i * k, i * k + k).join('   '))
export const TABLES = [
  { key: 'place', title: 'Bits and place values', when: (p) => solved(p, 29), rows: () => ['128  64  32  16   8   4   2   1', '  1   0   0   1   0   0   1   1  = 147'] },
  { key: 'hex', title: 'Hex 0 to F', when: (p) => solved(p, 2), rows: () => groups([...HEX].map((h, i) => `${h} ${bits(i, 4)}`), 4) },
  { key: 'ascii', title: 'ASCII capitals', when: (p) => solved(p, 4), rows: () => groups([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((c) => `${c} ${bits(c.charCodeAt(0))}`), 3) },
  {
    key: 'gates',
    title: 'Gates (A B: 00 01 10 11)',
    when: (p) => solved(p, 19),
    rows: (p) => {
      const out = ['NOT A  1 1 0 0']
      const has = [solved(p, 19), solved(p, 19), solved(p, 20), solved(p, 22), solved(p, 21), solved(p, 21)] // AND, OR (Doors), XOR (Poppy Field), NAND (One Crystal), NOR, XNOR (Truth Stones)
      for (let g = 0; g < GATE_NAMES.length; g++) if (has[g]) out.push(`${GATE_NAMES[g].padEnd(5)}  ${[...tableText(GATE_TABLES[g])].join(' ')}`)
      return out
    },
  },
  { key: 'twos', title: "Two's complement", when: (p) => solved(p, 16), rows: () => ['  1 = 00000001     −1 = 11111111', '  6 = 00000110     −6 = 11111010', '127 = 01111111   −128 = 10000000', 'negate: flip every bit, then add 1'] },
  {
    key: 'ops',
    title: 'Opcodes (a line is one byte: op, number)',
    when: (p) => solved(p, 28),
    rows: (p) => {
      const out = ['1n LOAD  A = n', '2n ADD   A = A + n (4 bits wrap)', '3n JUMP  go to line n']
      if (solved(p, 31)) out.push('4n jump if zero: to line n if A is 0')
      if (p.codex.includes('gate-processor')) out.push('50 FLASH send the byte at address A')
      return out
    },
  },
  // (Run 20) once any sector gate is solved: Ohm's law and the series and parallel rules
  {
    key: 'circuits',
    title: "Circuits: Ohm's law",
    when: (p) => FENCED.some((k) => p.fences?.[k]?.open),
    rows: () => ['V = I × R   (volts = amps × ohms)', 'series: resistances add up, the', '  current is the same through each', 'parallel: each gets the whole voltage'],
  },
  {
    key: 'love',
    title: 'The rings in binary',
    when: (p) => shown(p, 5),
    rows: (p) => {
      const out = []
      const locks = [5, 12, 17, 32]
      'LOVE'.split('').forEach((c, i) => {
        if (shown(p, locks[i])) out.push(`Ring ${i + 1}  ${c}  ${bits(c.charCodeAt(0))}`)
      })
      return out
    },
  },
]
// (the processor's memory wall, for the curious: not on the sheet)
export const MEMORY_ROWS = Array.from(MEMORY, (b, a) => `${HEX[a]} ${String.fromCharCode(b)} ${bits(b)}`)

// THE SHEET'S BLOCKS, in order: { kind: 'act' | 'entry' | 'table', lines, ... }
export function sheetBlocks(p) {
  const S = config.cheatSheet
  const out = []
  PAGES.forEach((title, page) => {
    const list = ALL.filter((e) => e.page === page && earned(p, e))
    if (!list.length) return
    let first = true
    for (const e of list) {
      const head = `${e.name}: ${e.real}`
      const lines = wrapLines(head) + wrapLines(e.text)
      // an act's heading travels with its first entry (never alone at a column's foot)
      out.push({ kind: 'entry', act: first ? title : null, head, name: e.name, real: e.real, text: e.text, lines: lines + (first ? S.headLines : 0) + S.gapLines })
      first = false
    }
  })
  const tables = TABLES.filter((t) => t.when(p))
  tables.forEach((t, i) => {
    const rows = t.rows(p)
    out.push({ kind: 'table', act: i === 0 ? 'Tables' : null, title: t.title, rows, lines: 1 + rows.length + S.gapLines + (i === 0 ? S.headLines : 0) })
  })
  return out
}

// Flows the blocks into the columns: { columns: [[block, ...], ...], used: [lines a column], fits }
export function layoutSheet(blocks, columns = config.cheatSheet.columns, lines = config.cheatSheet.lines) {
  const cols = Array.from({ length: columns }, () => [])
  const used = new Array(columns).fill(0)
  let c = 0
  let fits = true
  for (const b of blocks) {
    while (c < columns && used[c] + b.lines > lines && used[c] > 0) c++
    if (c >= columns || b.lines > lines) {
      fits = false
      break
    }
    cols[c].push(b)
    used[c] += b.lines
  }
  return { columns: cols, used, fits }
}
export const cheatSheet = (p) => layoutSheet(sheetBlocks(p))
