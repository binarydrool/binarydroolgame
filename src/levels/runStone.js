import config from '../game.config.js'

// THE RUN STONE (Run 16: an optional power up, never on the main path), in
// plain JavaScript (no three.js): the Node tests check it, the 3D side
// (world/powerKits.js) shows it. It stands at the front right edge of
// First Words' pad (sector 4, Ring 1), so it is readable once lesson 7
// teaches letters: a carved stone slab with a brass punched strip, the
// ASCII bytes of TURN as holes (8 holes across, the high bit on top, a
// hole = 1, like First Words' tape), then 3 carved dots. A round brass
// plate lies on the sand in front of it. Stand on the plate (within
// runStone.plateRadius of its middle) and turn round 3 full times the same
// way within runStone.seconds: the strip glows, a chime, and Run unlocks
// (Shift runs: player.runSpeed). Stepping off, turning back past
// runStone.jitter or running out of time starts the count again.

export const MESSAGE = 'TURN'
export const BYTES = [...MESSAGE].map((c) => c.charCodeAt(0)) // 84 85 82 78
export const DOTS = 3 // the carved dots after the word: how many turns
export const holesOf = (byte) => Array.from({ length: 8 }, (_, i) => (byte >> (7 - i)) & 1) // the high bit on top
export const decode = (bytes) => bytes.map((b) => String.fromCharCode(b)).join('')
export const CODEX_ID = 'run-stone'
export const CODEX = 'You just read an order in ASCII and did it: TURN, three times round. Now Shift runs.'

const TAU = Math.PI * 2
// THE TURN CHECK. Every number a frame changes lives in one Float64Array
// (c.v: a double in an object's field or handed to a call can be boxed by
// V8's quicker compilers): set c.v[X], c.v[Z] (where you stand), c.v[YAW]
// (where you look: radians, unwrapped or not) and c.v[DT] (seconds), then
// stepTurnCheck(c). The plate's middle: c.v[PX], c.v[PZ].
export const X = 0
export const Z = 1
export const YAW = 2
export const DT = 3
const LAST = 4
const SUM = 5 // how far you have turned one way this try (radians, signed)
const BACK = 6 // how far you have turned back against it (radians)
const T = 7 // how long this try has run (seconds, from its first turn)
export const PX = 8
export const PZ = 9
export function createTurnCheck(px = 0, pz = 0) {
  const c = { v: new Float64Array(10), on: 0, has: 0, going: 0, turns: 0, done: 0 }
  c.v[PX] = px
  c.v[PZ] = pz
  restart(c)
  return c
}
function restart(c) {
  c.v[SUM] = 0
  c.v[BACK] = 0
  c.v[T] = 0
  c.going = 0 // this try has begun (its first turn: an int, so no rarely run float test keeps the code from staying optimized)
  c.turns = 0 // whole turns so far (0..DOTS: the plate's lamps)
}
// One frame: 1 the frame the third whole turn completes (once), else 0.
export function stepTurnCheck(c) {
  if (c.done) return 0
  const S = config.runStone
  const v = c.v
  const dx = v[X] - v[PX]
  const dz = v[Z] - v[PZ]
  if (dx * dx + dz * dz > S.plateRadius * S.plateRadius) {
    c.on = 0
    c.has = 0
    restart(c)
    return 0
  }
  c.on = 1
  if (!c.has) {
    c.has = 1
    v[LAST] = v[YAW]
    restart(c)
    return 0
  }
  const raw = v[YAW] - v[LAST]
  v[LAST] = v[YAW]
  const d = raw - TAU * Math.round(raw / TAU) // (a frame turns far less than half a turn; no rarely run branch)
  if (c.going) v[T] += v[DT]
  if (v[T] > S.seconds) restart(c) // too slow: the count starts again (from the next turn)
  if (d === 0) return 0
  c.going = 1
  const sum = v[SUM]
  if (sum === 0 || (d > 0) === (sum > 0)) {
    v[SUM] = sum + d
    v[BACK] = Math.max(0, v[BACK] - Math.abs(d))
  } else {
    v[SUM] = sum + d
    v[BACK] += Math.abs(d)
    if (v[BACK] > S.jitter) {
      restart(c) // turned back: mixed directions never count
      return 0
    }
  }
  const a = Math.abs(v[SUM])
  c.turns = Math.min(DOTS, (a / TAU) | 0) // (an int)
  if (a >= DOTS * TAU) {
    c.done = 1
    c.turns = DOTS
    return 1
  }
  return 0
}

// For the tests (makes garbage: not a frame's work): a list of [x, z, yaw,
// dt] samples run through a fresh check; did it unlock?
export function runSamples(px, pz, samples) {
  const c = createTurnCheck(px, pz)
  for (const [x, z, yaw, dt] of samples) {
    c.v[X] = x
    c.v[Z] = z
    c.v[YAW] = yaw
    c.v[DT] = dt
    if (stepTurnCheck(c)) return true
  }
  return false
}

// ITS LOOK (no garbage): selects 0 the turns done (bit i: turn i: the
// plate's 3 lamps), 1 on the plate (its rim lit), 2 done (the strip's
// holes lit from behind).
export function writeRunLook(sel, c) {
  sel[0] = c.done ? 7 : (1 << c.turns) - 1
  sel[1] = c.on && !c.done ? 1 : 0
  sel[2] = c.done
}
