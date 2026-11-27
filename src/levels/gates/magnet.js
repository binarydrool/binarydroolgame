import { decode } from './circuit.js'

// (Run 20) ONE CRYSTAL'S GATE: THE ELECTROMAGNET. A coil wound from four
// sections switched in by levers worth 8, 4, 2 and 1 turns, fed by 1 or 2
// cells (a lever between them), under an iron latch. Its pull is turns ×
// current. The latch is carved with its strength, 22: it lifts only at
// that pull; a carved limit just above it (23) means any stronger pull
// jams it (it rattles and stays). 22 = 11 turns × 2 cells, the only way.
export const NAME = 'The Lifting Coil'
export const REAL = 'an electromagnet'
export const CODEX_ID = 'gate-magnet'
export const CODEX = 'A coil with current running through it is a magnet. Its pull grows with its turns and its current: turns × amps.'
export const TURNS = [8, 4, 2, 1] // left to right
export const STRENGTH = 22 // the latch's carved pull
export const LIMIT = 23 // ...and its carved limit: past it the latch jams
export const SCALE = 30 // the pull meter reads 0 to this
export const CONTROLS = [2, 2, 2, 2, 2] // the four turn levers (0 out, 1 in), then the cell lever (0 one cell, 1 two)
export const KINDS = ['lever', 'lever', 'lever', 'lever', 'cells']
export const START = 0 // no turns, one cell
export const ANSWER = 0b11101 // 8 + 2 + 1 turns, two cells
export const WIRES = 3 // the cells' feed, the coil, the return
export function read(v) {
  const c = decode(CONTROLS, v)
  const turns = c.slice(0, 4).reduce((s, on, i) => s + (on ? TURNS[i] : 0), 0)
  const amps = c[4] ? 2 : 1
  const pull = turns * amps
  const k = turns > 0 ? amps / 2 : 0
  const jam = pull > LIMIT
  return { lamps: [], wires: [k, k, k], coil: turns / 15, cells: amps, hot: false, needle: Math.min(1.08, pull / SCALE), pull, jam, lift: pull >= STRENGTH && !jam, right: pull >= STRENGTH && pull <= LIMIT }
}
