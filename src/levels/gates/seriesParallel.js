import { INNER, WIRE, decode, lampShare, solve } from './circuit.js'

// (Run 20) FIRST WORDS' GATE: TWO LAMPS, IN SERIES OR IN PARALLEL. A
// battery (6 V) and two lamps (6 ohms each): the first lamp's top is wired
// to the battery's plus side, the second lamp's foot to its minus side.
// Three plug sockets join the rest: the first lamp's foot to the second
// lamp's top (end to end: in series, both dim), the first lamp's foot to
// the minus side, the second lamp's top to the plus side (side by side:
// in parallel, both bright). A carved picture shows two bright lamps; all
// three plugged shorts the battery (the wires glow hot).
export const NAME = 'Two Lamps'
export const REAL = 'series and parallel'
export const CODEX_ID = 'gate-two-lamps'
export const CODEX = 'End to end (in series) two lamps share the battery and glow dim. Side by side (in parallel) each gets all of it and glows bright.'
export const VOLTS = 6
export const LAMP = 6
export const CONTROLS = [2, 2, 2] // the plugs: 0 out, 1 in (end to end; lamp one's foot to minus; lamp two's top to plus)
export const KINDS = ['plug', 'plug', 'plug']
export const START = 0b001 // in series: both lamps dim
export const ANSWER = 0b110
export const WIRES = 5 // the end to end plug, lamp one's return, lamp two's feed, lamp one's leg, lamp two's leg
export function read(v) {
  const [k1, k2, k3] = decode(CONTROLS, v)
  const parts = [{ kind: 'v', a: 1, b: 0, volts: VOLTS, ohms: INNER }, { kind: 'r', a: 1, b: 2, ohms: LAMP }, { kind: 'r', a: 3, b: 0, ohms: LAMP }]
  const idx = {}
  if (k1) idx.k1 = parts.push({ kind: 'r', a: 2, b: 3, ohms: WIRE }) - 1
  if (k2) idx.k2 = parts.push({ kind: 'r', a: 2, b: 0, ohms: WIRE }) - 1
  if (k3) idx.k3 = parts.push({ kind: 'r', a: 3, b: 1, ohms: WIRE }) - 1
  const r = solve({ nodes: 4, parts })
  const at = (k) => (idx[k] == null ? 0 : Math.abs(r.i[idx[k]]))
  const full = VOLTS / LAMP
  const hot = Math.abs(r.i[0]) > 5 * full
  const lamps = [lampShare(r.i[1], LAMP, VOLTS), lampShare(r.i[2], LAMP, VOLTS)]
  const wires = [at('k1'), at('k2'), at('k3'), Math.abs(r.i[1]), Math.abs(r.i[2])].map((a) => Math.min(1, a / full))
  return { lamps, wires, hot, right: lamps[0] > 0.8 && lamps[1] > 0.8 && !hot }
}
