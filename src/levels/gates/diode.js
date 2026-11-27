import { INNER, decode, lampShare, solve } from './circuit.js'

// (Run 20) DOORS' GATE: THE DIODE. A battery (6 V), two lamps (6 ohms) and
// three glass diodes, each flippable (a little arrow of light inside shows
// which way it lets current through). The first diode feeds the left lamp's
// node from the plus side, the second joins the left lamp's node to the
// right lamp's, the third feeds the right lamp's node from the plus side.
// A carved picture shows the left lamp dark and the right lamp lit: only
// one way of turning the three does that. Every diode starts pointing on
// (both lamps lit).
export const NAME = 'The One Way Glass'
export const REAL = 'a diode'
export const CODEX_ID = 'gate-diode'
export const CODEX = 'A diode lets current through only one way, the way its arrow points. Turned round, it blocks.'
export const VOLTS = 6
export const LAMP = 6
export const DIODE = 0.5 // ohms, forward
export const CONTROLS = [2, 2, 2] // each diode: 0 its arrow along its wire, 1 flipped
export const KINDS = ['diode', 'diode', 'diode']
export const START = 0
export const ANSWER = 0b001
export const WIRES = 5 // through each diode (3), then each lamp's leg (2)
// each diode's ends as it is first set: [anode, cathode] (nodes: 0 minus, 1 plus, 2 the left lamp's, 3 the right lamp's)
const ENDS = [[1, 2], [2, 3], [1, 3]]
export function read(v) {
  const flip = decode(CONTROLS, v)
  const parts = [{ kind: 'v', a: 1, b: 0, volts: VOLTS, ohms: INNER }, { kind: 'r', a: 2, b: 0, ohms: LAMP }, { kind: 'r', a: 3, b: 0, ohms: LAMP }]
  ENDS.forEach(([a, b], i) => parts.push(flip[i] ? { kind: 'd', a: b, b: a, ohms: DIODE } : { kind: 'd', a, b, ohms: DIODE }))
  const r = solve({ nodes: 4, parts })
  const full = VOLTS / LAMP
  const lamps = [lampShare(r.i[1], LAMP, VOLTS), lampShare(r.i[2], LAMP, VOLTS)]
  const wires = [r.i[3], r.i[4], r.i[5], r.i[1], r.i[2]].map((a) => Math.min(1, Math.abs(a) / full))
  return { lamps, wires, hot: false, right: lamps[0] < 0.02 && lamps[1] > 0.5 }
}
