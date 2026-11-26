import config from '../game.config.js'
import { newPieces, newSelects } from './pieces.js'
import { createLeverFx, setLever, stepLevers, swingTo } from './levers.js'

// LESSON 25, THE CLOCK (Run 13: sector 25, Ring 4 slice 1): sync to the
// Gate's pulse. An organ hall clock: a beat lamp fed by brass cables from
// the Gate pulses with the Gate's heartbeat (0.75 s). Beside it an
// escapement with a hammer that strikes a small bell each tick; its tick
// is set by 4 levers (up = 1): the count times 1/8 s (0 = stopped). Its
// ticks start on the Gate's beat, so only the period matters. A great
// shutter wheel stands in the branch, closed (its glass eye catches it,
// glowing red), until the tick matches the beat: 0110, 6/8 s = 0.75 s.
// Solved, the wheel lifts and spins in time with the beat, its open hub
// lets the branch through (the beam engine sees it open: the branch stays
// steady), a flyball governor spins, and the fixed mirror behind sends
// the branch on. Only 0110 of the 16 completes (12 strikes on every other
// beat: tested). Plain JavaScript.

export const LEVERS = 4
export const START = 0 // stopped
export const CODEX_ID = 'clock-sync'
export const CODEX = 'You just set the clock: every part of a computer moves on the same beat.'

// Times in eighths of a second (exact integers): the beat is 6 of them.
export const BEAT_EIGHTHS = Math.round(config.act5.beat / config.clock.period)
export const GOAL = BEAT_EIGHTHS // 0110
// Lever i (0 = the left, worth 8) is up in count n?
export const leverUp = (n, i) => ((n >> (LEVERS - 1 - i)) & 1) === 1
// The tick (seconds) the count n makes (0: stopped).
export const tickOf = (n) => n * config.clock.period
// In step with the Gate: over a stretch of beats (the ticks start on a
// beat), every beat has a strike and every strike lands on a beat.
export function inStep(n, beats = 24) {
  if (!(n > 0)) return false
  const end = beats * BEAT_EIGHTHS
  for (let t = 0; t < end; t += n) if (t % BEAT_EIGHTHS !== 0) return false // a strike between beats
  for (let t = 0; t < end; t += BEAT_EIGHTHS) if (t % n !== 0) return false // a beat with no strike
  return true
}

export function createClock(count = START, solved = false) {
  return { count, solved }
}
// Flip lever i. Returns { state, events }: 'flip', and 'match' the moment its tick matches the beat.
export function flipClock(state, i) {
  if (state.solved || !Number.isInteger(i) || i < 0 || i >= LEVERS) return { state, events: [] }
  const count = state.count ^ (1 << (LEVERS - 1 - i))
  const match = inStep(count)
  return { state: { count, solved: match }, events: match ? ['flip', 'match'] : ['flip'] }
}

// THE LOOK (no garbage). pieces 0..3: the levers; 4: the hammer (it draws
// back, then falls onto the bell on each tick); 5: the escape wheel (a
// tooth a tick); 6: the beat lamp (its glow pulses on the Gate's beat); 7:
// the bell (it glows after a strike); 8: the shutter wheel (it lifts as
// it opens, then turns a blade a beat); 9: the governor (it spins once
// solved); 10: the bellows (they breathe); 11: the flywheel; 12: the
// piston (its crank rides the flywheel). selects 0: the levers' count.
// v: [0] when the ticks started (a beat), [1] the last tick counted, [2]
// the bell's last strike, [3] the governor's angle, [4] the governor's
// speed. fx.open (0..1) is set by the branch machine's ease; fx.struck is
// 1 the frame the hammer strikes. Set fx.now and fx.dt, then stepClockFx(fx, count, solved).
export const PIECE_HAMMER = LEVERS
export const PIECE_ESCAPE = LEVERS + 1
export const PIECE_LAMP = LEVERS + 2
export const PIECE_BELL = LEVERS + 3
export const PIECE_WHEEL = LEVERS + 4
export const PIECE_GOVERNOR = LEVERS + 5
export const PIECE_BELLOWS = LEVERS + 6
export const PIECE_FLYWHEEL = LEVERS + 7
export const PIECE_PISTON = LEVERS + 8
const TAU = Math.PI * 2
const nextBeat = (t) => Math.ceil(t / config.act5.beat - 1e-9) * config.act5.beat
export function createClockFx(count) {
  const up = (config.act2.leverAngle * Math.PI) / 180
  const fx = { piece: newPieces(), sel: newSelects(), levers: createLeverFx(LEVERS, up, []), v: new Float64Array(5), open: 0.5, struck: 0, now: 0.5, dt: 0.5 }
  fx.open = 0
  fx.now = 0
  fx.dt = 0
  fx.v[2] = -10
  setClockFx(fx, count)
  return fx
}
// The count set from outside (a load): the levers snap; the ticks start on the next beat.
export function setClockFx(fx, count) {
  for (let i = 0; i < LEVERS; i++) setLever(fx.levers, i, leverUp(count, i))
  fx.sel[0] = count
  fx.v[0] = nextBeat(fx.now)
  fx.v[1] = -1
}
// Lever i flipped: it swings, and the new tick starts on the next beat.
export function flipClockFx(fx, count, i) {
  fx.levers.now = fx.now
  swingTo(fx.levers, i, leverUp(count, i))
  fx.sel[0] = count
  fx.v[0] = nextBeat(fx.now)
  fx.v[1] = -1
}
export function stepClockFx(fx, count, solved) {
  const C = config.clock
  const A = config.act5
  const B = A.beat
  const v = fx.v
  const P = fx.piece
  const L = fx.levers
  L.now = fx.now
  stepLevers(L, config.switchboard.levers)
  for (let i = 0; i < LEVERS; i++) P[i * 4] = L.ang[i]
  if (fx.now < v[0] - 2 * B) v[0] = nextBeat(fx.now) // (the clock was wrapped back by a whole loop)
  // the beat lamp: a pulse on every beat of the Gate
  const q = (fx.now - Math.floor(fx.now / B) * B) / B
  P[PIECE_LAMP * 4 + 3] = 0.15 + 0.85 * Math.exp(-q * 7)
  // the escapement: the hammer draws back through the tick and falls onto the bell on it
  fx.struck = 0
  const T = count * C.period
  const since = fx.now - v[0]
  if (count > 0 && since >= 0) {
    const k = Math.floor(since / T + 1e-9)
    const u = (since - k * T) / T
    if (k !== v[1]) {
      v[1] = k
      v[2] = fx.now
      fx.struck = 1
    }
    const s = Math.min(1, Math.max(0, (u - 0.08) / 0.62))
    P[PIECE_HAMMER * 4] = C.hammerLift * s * s * (3 - 2 * s)
    P[PIECE_ESCAPE * 4] = -(k % 15) * (TAU / 15)
  } else {
    P[PIECE_HAMMER * 4] = C.hammerLift // stopped: drawn back, waiting
  }
  const ring = Math.max(0, 1 - (fx.now - v[2]) / Math.max(0.05, C.ringSeconds))
  P[PIECE_BELL * 4 + 3] = ring
  P[PIECE_BELL * 4] = 0.06 * ring * Math.sin((fx.now - v[2]) * 40)
  // the shutter wheel: it lifts as it opens; once open it turns a blade a beat, in time with the Gate
  const o = fx.open
  const e = o * o * (3 - 2 * o)
  P[PIECE_WHEEL * 4 + 1] = e * C.wheel.lift
  if (solved) {
    const n = Math.floor(fx.now / B)
    const w = Math.min(1, (fx.now - n * B) / (B * 0.35))
    P[PIECE_WHEEL * 4] = -((n % C.wheel.blades) + w * w * (3 - 2 * w)) * (TAU / C.wheel.blades) * e
  } else P[PIECE_WHEEL * 4] = 0
  // the governor spins up once solved (and runs down if not)
  v[4] += ((solved ? C.governorSpeed : 0) - v[4]) * Math.min(1, fx.dt * 0.8)
  v[3] = (v[3] + v[4] * fx.dt) % TAU
  P[PIECE_GOVERNOR * 4] = v[3]
  // the bellows breathe; the flywheel turns and its piston rides its crank
  const br = 0.5 - 0.5 * Math.cos((fx.now / Math.max(0.5, A.bellowsSeconds)) * TAU)
  P[PIECE_BELLOWS * 4 + 1] = br * A.bellowsRise
  const fw = (fx.now * Math.round(A.flywheelTurns) * TAU) / 300
  P[PIECE_FLYWHEEL * 4] = fw % TAU
  P[PIECE_PISTON * 4 + 1] = Math.cos(fw) * A.pistonStroke
}
