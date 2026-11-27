import { decode } from './circuit.js'

// (Run 20) THE ABACUS' GATE: OHM'S LAW. A 12 V battery (12 cells, carved
// as 12 studs), four copper coils of 1, 2, 4 and 8 ohms (each wound with
// that many turns), each switched into the loop by its lever (up: in
// series; down: a brass bar bypasses it), and an ammeter carved with a
// target mark at 2 A. The current is the push over the resistance, I = V /
// R: only 6 ohms (the 4 and the 2: binary weights again) gives 2 A. With
// every coil bypassed the battery is shorted (the needle pegs, the wire
// glows hot).
export const NAME = 'The Coil Bank'
export const REAL = "Ohm's law (V = I × R)"
export const CODEX_ID = 'gate-ohm'
export const CODEX = 'The current is the push over the resistance: 12 volts across 6 ohms drives 2 amps. Coils in a row add up, like bits.'
export const VOLTS = 12
export const COILS = [8, 4, 2, 1] // ohms (and turns), left to right
export const TARGET = 2 // amps: the ammeter's carved mark
export const SCALE = 6 // the ammeter reads 0 to this (amps)
export const CONTROLS = [2, 2, 2, 2] // each coil's lever: 0 down (bypassed), 1 up (in the loop)
export const KINDS = ['lever', 'lever', 'lever', 'lever']
export const START = 0b1111 // every coil in: 15 ohms, 0.8 A
export const ANSWER = 0b0110
export const WIRES = 5 // the loop's wire, then each coil (lit while current runs through it)
export const ohmsOf = (v) => decode(CONTROLS, v).reduce((s, up, i) => s + (up ? COILS[i] : 0), 0)
export function read(v) {
  const up = decode(CONTROLS, v)
  const R = ohmsOf(v)
  const hot = R === 0
  const amps = hot ? Infinity : VOLTS / R
  const k = Math.min(1, amps / TARGET)
  return { lamps: [], wires: [k, ...up.map((u) => (u ? k : 0))], bypass: up.map((u) => (u ? 0 : k)), hot, needle: hot ? 1.08 : Math.min(1.08, amps / SCALE), amps, ohms: R, right: !hot && amps === TARGET }
}
