import config from '../game.config.js'

// ACT 4'S LOGIC (Run 12), shared by lessons 17 to 22, in plain JavaScript
// (no three.js). Two inputs A and B make 4 combinations, stepped one a
// beat (the Gate's heartbeat, act4.beat): 00, 01, 10, 11 (A is the high
// bit: combination k has A = k >> 1, B = k & 1).
// A TRUTH TABLE is 4 bits written in that order, left to right: bit 3 is
// the output for 00, bit 0 for 11. So AND is 0001, OR 0111, NAND 1110.
// Every gate is read off its table (no branches per gate), so a frame that
// works out gates makes no garbage.

export const COMBOS = 4
export const comboA = (k) => (k >> 1) & 1
export const comboB = (k) => k & 1
// The combination shown at time t (seconds): one a beat, round and round.
export const comboAt = (t, beat = config.act4.beat) => Math.floor(t / beat) & 3

// The gates, by number (a crystal's kind).
export const AND = 0
export const OR = 1
export const XOR = 2
export const NAND = 3
export const NOR = 4
export const XNOR = 5
export const GATE_NAMES = ['AND', 'OR', 'XOR', 'NAND', 'NOR', 'XNOR']
export const GATE_TABLES = [0b0001, 0b0111, 0b0110, 0b1110, 0b1000, 0b1001]

// A table's output for combination k (0 or 1).
export const tableBit = (table, k) => (table >> (3 - k)) & 1
// Gate g on inputs a and b (0 or 1).
export const gate = (g, a, b) => tableBit(GATE_TABLES[g], (a << 1) | b)
// The table of a function of (a, b).
export function tableOf(fn) {
  let t = 0
  for (let k = 0; k < COMBOS; k++) t |= (fn(comboA(k), comboB(k)) ? 1 : 0) << (3 - k)
  return t
}
// A table written as its 4 digits ('0010').
export const tableText = (t) => t.toString(2).padStart(4, '0')
