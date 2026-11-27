import { INNER, WIRE, decode, lampShare, solve } from './circuit.js'

// (Run 20) HONEYCOMB'S GATE: THE CLOSED LOOP. A battery (6 cells: 6 V), a
// lamp (6 ohms) and 4 knife switches. Three switches sit in the loop (the
// battery's plus side round to its minus side through the lamp); the
// fourth sits straight across the lamp: closing it shorts the lamp out (the
// lamp stays dark and the wire glows hot). The lamp lights only when the
// loop is closed and the short is open. Plain JS: the Node test brute
// forces all 16 settings.
export const NAME = 'The Closed Loop'
export const REAL = 'a closed circuit (and a short circuit)'
export const CODEX_ID = 'gate-closed-loop'
export const CODEX = 'Current only flows round a closed loop. A wire straight across the lamp is a short: the current skips the lamp and the wire runs hot.'
export const VOLTS = 6
export const LAMP = 6
export const CONTROLS = [2, 2, 2, 2] // the knife switches, left to right (0 open, 1 closed); the last one sits across the lamp
export const KINDS = ['switch', 'switch', 'switch', 'switch']
export const START = 0 // every switch open
export const ANSWER = 0b0111 // (the Node test proves it is the only one)
export const WIRES = 5 // glow groups: into S1, S1 to S2, the lamp's leg, S3 back, the shortcut across the lamp
export function read(v) {
  const [s1, s2, s3, s4] = decode(CONTROLS, v)
  const parts = [{ kind: 'v', a: 1, b: 0, volts: VOLTS, ohms: INNER }, { kind: 'r', a: 3, b: 4, ohms: LAMP }]
  const idx = {}
  if (s1) idx.s1 = parts.push({ kind: 'r', a: 1, b: 2, ohms: WIRE }) - 1
  if (s2) idx.s2 = parts.push({ kind: 'r', a: 2, b: 3, ohms: WIRE }) - 1
  if (s3) idx.s3 = parts.push({ kind: 'r', a: 4, b: 0, ohms: WIRE }) - 1
  if (s4) idx.s4 = parts.push({ kind: 'r', a: 3, b: 4, ohms: WIRE }) - 1
  const r = solve({ nodes: 5, parts })
  const at = (k) => (idx[k] == null ? 0 : Math.abs(r.i[idx[k]]))
  const full = VOLTS / LAMP
  const hot = Math.abs(r.i[0]) > 5 * full
  const lamp = lampShare(r.i[1], LAMP, VOLTS)
  const wires = [at('s1'), at('s2'), Math.abs(r.i[1]), at('s3'), at('s4')].map((a) => Math.min(1, a / full))
  return { lamps: [lamp], wires, hot, right: lamp > 0.8 && !hot }
}
