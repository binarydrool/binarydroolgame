import { decode } from './circuit.js'

// (Run 20) LIGHT JARS' GATE: A TRANSISTOR AS A SWITCH. A small cell feeds a
// tiny lever and a small lamp into the transistor's base; a big battery
// (4 cells) feeds a main switch and the big lamp, whose plug goes in one of
// two sockets: the collector (the path the base current opens) or, as a
// decoy, the base itself. A small base current lets the big current flow
// through the lamp. The carved picture shows both lamps lit. The big
// current sent into the base burns its fuse: the plug clacks back out a
// moment later.
export const NAME = 'The Little Lever'
export const REAL = 'a transistor as a switch'
export const CODEX_ID = 'gate-transistor'
export const CODEX = "A tiny current into a transistor's base lets a big current flow through it. Billions of these switches are a computer."
export const CONTROLS = [2, 3, 2] // the tiny base lever (0 off, 1 on); the big lamp's plug (0 out, 1 the collector, 2 the base); the main switch (0 off, 1 on)
export const KINDS = ['tiny', 'plug3', 'switch']
export const START = 0
export const ANSWER = 1 + 2 * 1 + 6 * 1 // the base on, the plug in the collector, the main switch on
export const WIRES = 3 // the base current, the big lamp's current, the main feed
export const PLUG_OUT = 0
export function read(v) {
  const [base, plug, main] = decode(CONTROLS, v)
  const burn = plug === 2 && main === 1
  const small = base === 1 && !burn
  const big = main === 1 && plug === 1 && base === 1
  return { lamps: [small ? 1 : 0, big ? 1 : 0], wires: [small ? 0.4 : 0, big ? 1 : 0, big ? 1 : burn ? 1 : 0], hot: burn, burn, right: small && big }
}
