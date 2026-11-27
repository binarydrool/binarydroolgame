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
// THE TURN CHECK. Every number a frame changes lives in its own fields:
// set x, z (where you stand), yaw (where you look: radians, unwrapped or
// not) and dt (seconds), then stepTurnCheck(c). px, pz: the plate's middle.
export function createTurnCheck(px = 0.5, pz = 0.5) {
  const c = { px, pz, x: 0.5, z: 0.5, yaw: 0.5, dt: 0.5, last: 0.5, sum: 0.5, back: 0.5, t: 0.5, on: 0, has: 0, turns: 0, done: 0 }
  c.x = 0
  c.z = 0
  c.yaw = 0
  c.dt = 0
  c.last = 0
  restart(c)
  return c
}
function restart(c) {
  c.sum = 0 // how far you have turned one way this try (radians, signed)
  c.back = 0 // how far you have turned back against it (radians)
  c.t = 0 // how long this try has run (seconds, from its first turn)
  c.turns = 0 // whole turns so far (0..DOTS: the plate's lamps)
}
// One frame: 1 the frame the third whole turn completes (once), else 0.
export function stepTurnCheck(c) {
  if (c.done) return 0
  const S = config.runStone
  const dx = c.x - c.px
  const dz = c.z - c.pz
  if (dx * dx + dz * dz > S.plateRadius * S.plateRadius) {
    c.on = 0
    c.has = 0
    restart(c)
    return 0
  }
  c.on = 1
  if (!c.has) {
    c.has = 1
    c.last = c.yaw
    restart(c)
    return 0
  }
  let d = c.yaw - c.last
  c.last = c.yaw
  if (d > Math.PI) d -= TAU // (a frame turns far less than half a turn)
  else if (d < -Math.PI) d += TAU
  if (c.sum !== 0 || c.back !== 0) c.t += c.dt
  if (c.t > S.seconds) restart(c) // too slow: the count starts again (from the next turn)
  if (d === 0) return 0
  if (c.sum === 0 || (d > 0) === (c.sum > 0)) {
    c.sum += d
    c.back = Math.max(0, c.back - Math.abs(d))
  } else {
    c.sum += d
    c.back += Math.abs(d)
    if (c.back > S.jitter) {
      restart(c) // turned back: mixed directions never count
      return 0
    }
  }
  c.turns = Math.min(DOTS, (Math.abs(c.sum) / TAU) | 0) // (an int: a double here would change the field's kind and keep it from optimizing)
  if (Math.abs(c.sum) >= DOTS * TAU) {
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
    c.x = x
    c.z = z
    c.yaw = yaw
    c.dt = dt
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
