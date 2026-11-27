import config from '../../game.config.js'
import { sectorIdOf } from '../../sectors/geometry.js'
import { settingsOf, turnControl } from './circuit.js'
import * as closedLoop from './closedLoop.js'
import * as seriesParallel from './seriesParallel.js'
import * as ohm from './ohm.js'
import * as divider from './divider.js'
import * as diode from './diode.js'
import * as magnet from './magnet.js'
import * as transistor from './transistor.js'
import * as capacitor from './capacitor.js'

// (Run 20) THE SECTOR GATES' PUZZLES, one a fenced sector (keyed by its
// branch stop: beam/branch.js), in plain JavaScript. Each teaches a piece
// of electricity with whole numbers and has exactly one answer (the Node
// test brute forces every setting; no setting starts right). A setting is
// one number (circuit.js: each control a digit); read(v) says what the
// machine shows for it (its lamps, the current on its wires, its meters)
// and whether it is right.
export const PUZZLES = { H: closedLoop, W: seriesParallel, A: ohm, V: divider, G: diode, N: magnet, J: transistor, Lp: capacitor }
export const FENCED = config.fences.keys
// each fenced sector's id (the same as beam/branch.js BRANCH_IDS: tested; kept here so the progress needs no layouts)
export const FENCE_SECTORS = { H: sectorIdOf(1, 2), W: sectorIdOf(1, 4), A: sectorIdOf(2, 5), V: sectorIdOf(2, 3), G: sectorIdOf(3, 3), N: sectorIdOf(3, 6), J: sectorIdOf(4, 2), Lp: sectorIdOf(4, 6) }
export const fenceKeyOf = (id) => FENCED.find((k) => FENCE_SECTORS[k] === id) ?? null
export const settingsCount = (key) => settingsOf(PUZZLES[key].CONTROLS)
export const startOf = (key) => PUZZLES[key].START
export const answerOf = (key) => PUZZLES[key].ANSWER
export const readGate = (key, v) => PUZZLES[key].read(v)
// A click on control i of gate `key` at setting v: the next setting (dir −1 turns a drum back).
export const clickGate = (key, v, i, dir = 1) => turnControl(PUZZLES[key].CONTROLS, v, i, dir)
