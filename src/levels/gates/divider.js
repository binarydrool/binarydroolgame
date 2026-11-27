import { decode } from './circuit.js'

// (Run 20) THE VAULT'S GATE: A VOLTAGE DIVIDER. A 12 V battery and two
// resistor drums in a row (each 1 to 8 ohms, carved on its faces); a
// voltmeter across the lower one carved with a target at 8 V, and an
// ammeter carved with a limit at 1 A. The lower resistor gets its share of
// the voltage, Vout = V × R2 / (R1 + R2): 8 V needs the lower drum twice
// the upper (1 and 2, 2 and 4, 3 and 6, 4 and 8), and only the biggest
// pair keeps the current, V / (R1 + R2), within the limit. Over the limit
// the wires glow hot.
export const NAME = 'The Divider'
export const REAL = 'a voltage divider'
export const CODEX_ID = 'gate-divider'
export const CODEX = 'Two resistors in a row split the voltage by their sizes. A bigger pair in the same ratio splits it the same, with less current.'
export const VOLTS = 12
export const TARGET = 8 // volts: the voltmeter's carved mark
export const LIMIT = 1 // amps: the ammeter's carved limit
export const AMP_SCALE = 6 // the ammeter reads 0 to this
export const CONTROLS = [8, 8] // the upper drum, the lower drum: ohms 1 to 8 (a face each)
export const KINDS = ['drum', 'drum']
export const START = 0 // 1 and 1: 6 V, 6 A
export const ANSWER = 3 + 8 * 7 // 4 and 8 ohms
export const WIRES = 3 // the feed, between the drums, the return
export function read(v) {
  const [a, b] = decode(CONTROLS, v)
  const r1 = a + 1
  const r2 = b + 1
  const amps = VOLTS / (r1 + r2)
  const out = (VOLTS * r2) / (r1 + r2)
  const hot = amps > LIMIT
  const k = Math.min(1, amps / LIMIT)
  return { lamps: [], wires: [k, k, k], hot, needle: out / VOLTS, needle2: Math.min(1.08, amps / AMP_SCALE), volts: out, amps, r1, r2, right: VOLTS * r2 === TARGET * (r1 + r2) && amps <= LIMIT }
}
