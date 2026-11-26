import config from '../game.config.js'
import { newPieces, newSelects } from './pieces.js'
import { createLeverFx, setLever, stepLevers, swingTo } from './levers.js'

// LESSON 27, ADDRESSES (Run 13: sector 27, Ring 4 slice 3): choose which
// jar to read. A memory wall of 8 rows of jars behind iron shutters, each
// row a fixed byte, its number carved as 3 dots (filled = 1). A 3 lever
// address dial turns a reading mirror to its row: only that row's shutter
// opens and its byte lights the read register. A glass rod (8 of them, a
// bit each) runs over the sand from Light Jars, carrying whatever its jars
// hold, live, to a comparator lamp beside the read register. Address 110
// reads 01000101, the byte Light Jars holds: it completes (its top mirror
// turns and sends the branch to Instructions' receiver). Only row 110
// holds it (tested). Plain JavaScript.

export const ROWS = [0b01001100, 0b01000100, 0b01010101, 0b01000111, 0b01001001, 0b01000001, 0b01000101, 0b01001111] // rows 000 to 111 (L D U G I A E O)
export const LEVERS = 3
export const BITS = 8
export const HELD = 0x45 // the byte Light Jars holds once solved
export const GOAL = ROWS.indexOf(HELD) // 110
export const START = 0
export const CODEX_ID = 'addresses-memory'
export const CODEX = 'You just read memory by address: the number says where, the byte is what.'

export const leverUp = (a, i) => ((a >> (LEVERS - 1 - i)) & 1) === 1 // lever i (0 = the left, worth 4)
export const readAt = (address) => ROWS[address & 7]
// It completes when the read register equals what Light Jars holds, and that is 01000101.
export const works = (address, held) => held === HELD && readAt(address) === held

export function createAddresses(address = START, solved = false) {
  return { address, solved }
}
// Flip address lever i (Light Jars holds `held`). Returns { state, events }: 'flip', and 'match'.
export function flipAddress(state, i, held) {
  if (state.solved || !Number.isInteger(i) || i < 0 || i >= LEVERS) return { state, events: [] }
  const address = state.address ^ (1 << (LEVERS - 1 - i))
  const match = works(address, held)
  return { state: { address, solved: match }, events: match ? ['flip', 'match'] : ['flip'] }
}
// Light Jars' byte changed (it is live): does the wall now complete?
export function checkAddresses(state, held) {
  if (state.solved || !works(state.address, held)) return { state, events: [] }
  return { state: { address: state.address, solved: true }, events: ['match'] }
}

// THE LOOK (no garbage). pieces 0..7: the rows' iron shutters (the chosen
// one swings up); 8..10: the address levers; 11: the reading mirror (it
// tilts to face the chosen row); 12: the bellows; 13: the flywheel; 14:
// the piston. selects 0: the address (the reading beam to its row); 1: the
// read register; 2: Light Jars' byte (the 8 rods over the sand and their
// lamps); 3: the comparator (1 when they match). Set fx.now and fx.dt,
// then stepAddressesFx(fx).
export const PIECE_LEVER = BITS
export const PIECE_MIRROR = BITS + LEVERS
export const PIECE_BELLOWS = BITS + LEVERS + 1
export const PIECE_FLYWHEEL = BITS + LEVERS + 2
export const PIECE_PISTON = BITS + LEVERS + 3
const TAU = Math.PI * 2
export function createAddressesFx(address, held, mirrorAngles) {
  const up = (config.act2.leverAngle * Math.PI) / 180
  const fx = { piece: newPieces(), sel: newSelects(), levers: createLeverFx(LEVERS, up, []), open: new Float64Array(BITS), angles: mirrorAngles, tilt: 0.5, now: 0.5, dt: 0.5 }
  fx.now = 0
  fx.dt = 0
  setAddressesFx(fx, address, held)
  for (let r = 0; r < BITS; r++) fx.open[r] = r === address ? 1 : 0
  fx.tilt = mirrorAngles[address & 7]
  return fx
}
function writeSel(fx, address, held) {
  fx.sel[0] = address
  fx.sel[1] = readAt(address)
  fx.sel[2] = held
  fx.sel[3] = readAt(address) === held ? 1 : 0
}
// The address or Light Jars' byte set from outside: the levers snap.
export function setAddressesFx(fx, address, held) {
  for (let i = 0; i < LEVERS; i++) setLever(fx.levers, i, leverUp(address, i))
  writeSel(fx, address, held)
}
export function heldFx(fx, address, held) {
  writeSel(fx, address, held)
}
export function flipAddressFx(fx, address, held, i) {
  fx.levers.now = fx.now
  swingTo(fx.levers, i, leverUp(address, i))
  writeSel(fx, address, held)
}
export function stepAddressesFx(fx) {
  const D = config.addresses
  const A = config.act5
  const P = fx.piece
  const address = fx.sel[0] | 0
  const k = Math.min(1, (fx.dt * 2.5) / Math.max(0.05, D.shutterSeconds))
  for (let r = 0; r < BITS; r++) {
    fx.open[r] += ((r === address ? 1 : 0) - fx.open[r]) * k
    const e = fx.open[r]
    P[r * 4] = -e * e * (3 - 2 * e) * D.shutterOpen
  }
  const L = fx.levers
  L.now = fx.now
  stepLevers(L, config.switchboard.levers)
  for (let i = 0; i < LEVERS; i++) P[(PIECE_LEVER + i) * 4] = L.ang[i]
  fx.tilt += (fx.angles[address] - fx.tilt) * k
  P[PIECE_MIRROR * 4] = fx.tilt
  const br = 0.5 - 0.5 * Math.cos((fx.now / Math.max(0.5, A.bellowsSeconds)) * TAU)
  P[PIECE_BELLOWS * 4 + 1] = br * A.bellowsRise
  const fw = (fx.now * Math.round(A.flywheelTurns) * TAU) / 300
  P[PIECE_FLYWHEEL * 4] = fw % TAU
  P[PIECE_PISTON * 4 + 1] = Math.cos(fw) * A.pistonStroke
}
