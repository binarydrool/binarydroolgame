import config from '../game.config.js'

// THE 4 LEVER TURN DIAL (A, B and C), in plain JavaScript: 4 brass levers,
// up = 1, read left to right, highest bit first (8, 4, 2, 1). The number
// they make (0 to 15) is the cube's turn: 22.5 degrees a step.
// B's and C's first puzzle: a carved arrow in the sand shows a direction;
// set the levers to the turn that faces the cube's mirror along it (the
// answers: beam/spine.js ARROW_TURNS). It completes the moment it matches.

export const DIAL_BITS = 4

// The dial's value from its levers (left = highest bit).
export function dialValue(levers) {
  let v = 0
  for (let i = 0; i < DIAL_BITS; i++) v = v * 2 + (levers[i] ? 1 : 0)
  return v
}
// ...and the levers for a value.
export function dialLevers(value) {
  return Array.from({ length: DIAL_BITS }, (_, i) => ((value >> (DIAL_BITS - 1 - i)) & 1) === 1)
}

// A dial puzzle: { value, goal, solved }. goal < 0: no puzzle (A's dial
// only aims). `locked`: the loop holds it, the levers no longer move.
export function createDial(value = 0, goal = -1, solved = false) {
  return { value, goal, solved }
}

// Flip lever i. Returns { state, events }: 'flip', and 'match' the moment
// the value first equals the goal.
export function flipDial(state, i) {
  if (!Number.isInteger(i) || i < 0 || i >= DIAL_BITS) return { state, events: [] }
  const value = state.value ^ (1 << (DIAL_BITS - 1 - i))
  const match = !state.solved && state.goal >= 0 && value === state.goal
  return { state: { ...state, value, solved: state.solved || match }, events: match ? ['flip', 'match'] : ['flip'] }
}

// THE TURNTABLE'S LOOK (no garbage): the cube's shown turn (in steps, a
// fraction while it turns) eases the shortest way round toward the dial's
// value. Set fx.dt, then call stepTurn(fx).
export function createTurnFx(value) {
  const fx = { shown: value + 0.5, target: value, dt: 0.5 }
  fx.shown = value
  fx.dt = 0
  return fx
}
export function stepTurn(fx) {
  const n = config.beam.cube.turnSteps
  let d = (((fx.target - fx.shown) % n) + n) % n
  if (d > n / 2) d -= n
  const speed = 2.5 / Math.max(0.05, config.turntable.turnSeconds) // (eases in: fast far away, gentle on arrival)
  const k = 1 - Math.exp(-speed * fx.dt)
  fx.shown += Math.abs(d) < 0.002 ? d : d * k
  fx.shown = ((fx.shown % n) + n) % n
}
