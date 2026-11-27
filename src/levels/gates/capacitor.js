import { decode } from './circuit.js'

// (Run 20) LOOPS' GATE: A CAPACITOR'S CHARGE TIME. A resistor drum (1 to 8
// ohms) and a capacitor drum (1 to 8, carved on their faces) feed a glass
// jar of light that fills and dumps: its lamp blinks once every R × C
// beats. A small beat lamp on the machine, fed from the Gate, blinks every
// 9 beats. Match it: R × C = 9, and with drums of 1 to 8 only 3 × 3 does.
export const NAME = 'The Charging Jar'
export const REAL = "a capacitor's charge time (R × C)"
export const CODEX_ID = 'gate-capacitor'
export const CODEX = 'A capacitor fills through a resistor, then dumps. The time it takes grows with both: R × C. Clocks are built this way.'
export const BEAT = 9 // the Gate's beat lamp blinks every this many beats
export const CONTROLS = [8, 8] // the resistor drum, the capacitor drum: 1 to 8 (a face each)
export const KINDS = ['drum', 'drum']
export const START = 0 // 1 and 1: a blink every beat
export const ANSWER = 2 + 8 * 2 // 3 and 3
export const WIRES = 2 // the charging wire, the jar's lamp leg
export const periodOf = (v) => {
  const [r, c] = decode(CONTROLS, v)
  return (r + 1) * (c + 1)
}
export function read(v) {
  const [r, c] = decode(CONTROLS, v)
  const period = (r + 1) * (c + 1)
  return { lamps: [], wires: [1, 1], hot: false, period, r: r + 1, c: c + 1, right: period === BEAT }
}
