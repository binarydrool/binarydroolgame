import config from '../game.config.js'
import { newPieces, newSelects } from './pieces.js'
import { createLeverFx, stepLevers, swingTo } from './levers.js'

// LESSON 26, LIGHT JARS (Run 13: sector 26, Ring 4 slice 2): memory. The
// Act 1 loop grown into a byte: 8 glass jars in a row, each a tiny loop of
// mirrors that holds light (ice blue) once filled. Above them a data rail
// of 8 lamps, fed by the branch, flashes 4 bytes, one a beat: 01000100,
// 01010101, 01000101, 01000111, then is dark for 4 beats, and repeats. A
// plaque carves 45 (hex). Pulling the write lever stores whatever the rail
// shows on the NEXT beat (a jar fills where its rail lamp is lit, empties
// where dark); writing again overwrites; the clear lever empties them all.
// The jars keep their light while the rail is dark: that is the lesson.
// Pull write during the 2nd byte's beat so the 3rd (01000101) is stored:
// the jars hold 45 and it completes (its top mirror turns). Plain
// JavaScript: the Node tests pull it on every beat of the cycle.

export const BITS = 8
export const BYTES = [0b01000100, 0b01010101, 0b01000101, 0b01000111] // the rail's 4 bytes (D U E G), a beat each...
export const CYCLE = 8 // ...then dark for 4 beats, and round again
export const GOAL = 0x45 // the plaque's 45: 01000101
export const WRITE = 0 // the levers
export const CLEAR = 1
export const CODEX_ID = 'light-jars-memory'
export const CODEX = 'You just stored a byte: light that holds itself is memory.'

// Which beat of the Gate it is at time t (seconds), and what the rail shows on beat n.
export const beatAt = (t) => Math.floor(t / config.act5.beat)
export function railAt(n) {
  const k = ((n % CYCLE) + CYCLE) % CYCLE
  return k < BYTES.length ? BYTES[k] : 0
}
export const jarLit = (v, i) => ((v >> (BITS - 1 - i)) & 1) === 1 // jar i (0 = the left, the highest bit)

// pending: the beat the write lever was pulled on (−1: none).
export function createJars(jars = 0, solved = false) {
  return { jars, solved, pending: -1 }
}
// Pull a lever on beat n. Returns { state, events }: 'write' (the write
// will land on the next beat) or 'clear' (every jar empties now).
export function pullJars(state, lever, n) {
  if (state.solved || (lever !== WRITE && lever !== CLEAR) || !Number.isInteger(n)) return { state, events: [] }
  if (lever === WRITE) return { state: { jars: state.jars, solved: false, pending: n }, events: ['write'] }
  return { state: { jars: 0, solved: false, pending: state.pending }, events: ['clear'] }
}
// The beat is now n: a write pulled on an earlier beat lands. The jars
// take what the rail showed on THE BEAT AFTER THE PULL (Run 14: worked out
// from the pull's own beat, so it is the same byte however late this is
// called: the kit lands it from the Gate's clock wherever you are).
// Returns { state, events }: 'stored', and 'match' the moment the jars hold 45.
export function landJars(state, n) {
  if (state.solved || state.pending < 0 || n === state.pending) return { state, events: [] }
  const jars = railAt(state.pending + 1)
  const match = jars === GOAL
  return { state: { jars, solved: match, pending: -1 }, events: match ? ['stored', 'match'] : ['stored'] }
}

// THE LOOK (no garbage). pieces 0..7: each jar's light (a bead running
// round its little loop of mirrors while it holds light; its glow); 8, 9:
// the write and clear levers (they swing down and spring back); 10: the
// bellows (they breathe); 11: the flywheel; 12: the piston. selects 0: the
// rail now; 1: the jars held; 2: the glass rods from the rail to the jars
// (the byte just written, for a moment). v: [0] when the last write
// landed, [1], [2] when the levers spring back. Set fx.now and fx.dt,
// then stepJarsFx(fx, jars).
export const PIECE_LEVER = BITS
export const PIECE_BELLOWS = BITS + 2
export const PIECE_FLYWHEEL = BITS + 3
export const PIECE_PISTON = BITS + 4
const TAU = Math.PI * 2
export function createJarsFx(jars) {
  const up = (config.act2.leverAngle * Math.PI) / 180
  const fx = { piece: newPieces(), sel: newSelects(), levers: createLeverFx(2, up, [true, true]), fill: new Float64Array(BITS), v: new Float64Array(3), now: 0.5, dt: 0.5 }
  fx.now = 0
  fx.dt = 0
  fx.v[0] = -10
  for (let i = 0; i < BITS; i++) fx.fill[i] = jarLit(jars, i) ? 1 : 0
  fx.sel[1] = jars
  return fx
}
// The jars were set from outside (a load): they snap.
export function setJarsFx(fx, jars) {
  for (let i = 0; i < BITS; i++) fx.fill[i] = jarLit(jars, i) ? 1 : 0
  fx.sel[1] = jars
}
// A lever pulled: it swings down, then springs back.
export function pullJarsFx(fx, lever) {
  const L = fx.levers
  L.now = fx.now
  swingTo(L, lever, false)
  fx.v[1 + lever] = fx.now + config.lightJars.springSeconds
}
// A write landed: the rods from the rail flash, the jars take it.
export function storeJarsFx(fx, jars) {
  fx.v[0] = fx.now
  fx.sel[2] = jars
  fx.sel[1] = jars
}
export function clearJarsFx(fx) {
  fx.sel[1] = 0
}
export function stepJarsFx(fx) {
  const J = config.lightJars
  const A = config.act5
  const P = fx.piece
  const v = fx.v
  fx.sel[0] = railAt(beatAt(fx.now))
  if (fx.now - v[0] > J.writeFlash || fx.now < v[0]) fx.sel[2] = 0
  const held = fx.sel[1] | 0
  const k = Math.min(1, fx.dt * 5)
  const turn = (fx.now * Math.round(300 / Math.max(0.2, J.beadSeconds)) * TAU) / 300 // (whole turns per 300 s: the clock's wrap never shows)
  for (let i = 0; i < BITS; i++) {
    const on = jarLit(held, i) ? 1 : 0
    fx.fill[i] += (on - fx.fill[i]) * k
    P[i * 4] = (turn + i * 0.7) % TAU
    P[i * 4 + 3] = fx.fill[i]
  }
  // the levers spring back
  const L = fx.levers
  L.now = fx.now
  for (let j = 0; j < 2; j++) if (v[1 + j] > 0 && fx.now >= v[1 + j]) {
    v[1 + j] = 0
    swingTo(L, j, true)
  }
  stepLevers(L, config.switchboard.levers)
  P[PIECE_LEVER * 4] = L.ang[0]
  P[(PIECE_LEVER + 1) * 4] = L.ang[1]
  const br = 0.5 - 0.5 * Math.cos((fx.now / Math.max(0.5, A.bellowsSeconds)) * TAU)
  P[PIECE_BELLOWS * 4 + 1] = br * A.bellowsRise
  const fw = (fx.now * Math.round(A.flywheelTurns) * TAU) / 300
  P[PIECE_FLYWHEEL * 4] = fw % TAU
  P[PIECE_PISTON * 4 + 1] = Math.cos(fw) * A.pistonStroke
}
