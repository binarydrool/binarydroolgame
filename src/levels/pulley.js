import config from '../game.config.js'

// SECTOR A, THE PULLEY (the Scale's lesson: binary place values), in plain
// JavaScript (no React, no three.js): the Node tests solve it and run its
// frame update; PulleyScene.jsx only shows it.
//
// A tall brass frame holds a mirror cube on a chain, with 15 notches up its
// left post. 4 hooks on a brass bar hold weights 8, 4, 2 and 1 (left to
// right); a click hangs a weight or lifts it off onto the shelf below. The
// cube rides to the notch that equals the total hung. A stone in front has
// the goal carved in decimal: 11. Hang the weights that add to 11 (8 + 2 +
// 1) and the cube reaches notch 11: solved (one play, no enter button).
// Later (aiming the laser) the weights still work: they set the cube's
// notch, and the laser's height is notch 6 (beam/spine.js), never 11.

export const WEIGHTS = [8, 4, 2, 1]
export const GOAL = 11
export const NOTCHES = 15
export const CODEX_ENTRY = 'pulley-scale'
export const CODEX_TEXT = 'You just weighed a number in binary: each weight is twice the next (8, 4, 2, 1), and 11 is 8 + 2 + 1, or 1011.'

// The notch the hung weights make (0..15).
export function totalOf(hung) {
  let t = 0
  for (let i = 0; i < WEIGHTS.length; i++) if (hung[i]) t += WEIGHTS[i]
  return t
}
// ...and which weights hang for a total.
export function hungFor(total) {
  return WEIGHTS.map((w) => (total & w) !== 0)
}

// A visit: the weights as saved (a total), and whether it is solved.
export function createPulley(total = 0, solved = false) {
  return { hung: hungFor(total), solved }
}

// Hang or lift weight i. Returns { state, events }: 'hang' or 'lift', and
// 'match' the moment the total first equals the goal.
export function toggleWeight(state, i) {
  if (!Number.isInteger(i) || i < 0 || i >= WEIGHTS.length) return { state, events: [] }
  const hung = state.hung.slice()
  hung[i] = !hung[i]
  const match = !state.solved && totalOf(hung) === GOAL
  const events = [hung[i] ? 'hang' : 'lift']
  if (match) events.push('match')
  return { state: { hung, solved: state.solved || match }, events }
}

// ── THE FRAME UPDATE (no garbage: every number lives in fx) ─────────────
// The cube's shown notch (a fraction while it rides) eases toward the
// total; each weight's place between the shelf (0) and its hook (1) eases
// over pulley.moveSeconds. Set fx.now and fx.dt, then stepPulleyFx(fx).
export function createPulleyFx(state) {
  const fx = { now: 0.5, dt: 0.5, shown: 0.5, target: 0, place: new Float64Array(4), from: new Float64Array(4), to: new Float64Array(4), t0: new Float64Array(4) }
  fx.now = 0
  fx.dt = 0
  fx.target = totalOf(state.hung)
  fx.shown = fx.target
  for (let i = 0; i < 4; i++) {
    fx.place[i] = fx.from[i] = fx.to[i] = state.hung[i] ? 1 : 0
    fx.t0[i] = -1e9
  }
  return fx
}

// Weight i starts moving to its hook (hung) or the shelf, now; the cube's goal follows the total.
export function moveWeight(fx, i, hung, total) {
  fx.from[i] = fx.place[i]
  fx.to[i] = hung ? 1 : 0
  fx.t0[i] = fx.now
  fx.target = total
}

export function stepPulleyFx(fx) {
  const U = config.pulley
  const ms = Math.max(0.05, U.moveSeconds)
  for (let i = 0; i < 4; i++) {
    const p = Math.min(1, Math.max(0, (fx.now - fx.t0[i]) / ms))
    const e = p * p * (3 - 2 * p)
    fx.place[i] = fx.from[i] + (fx.to[i] - fx.from[i]) * e
  }
  // the cube rides at riseSpeed notches a second, easing in on arrival
  const d = fx.target - fx.shown
  const step = U.riseSpeed * fx.dt
  if (Math.abs(d) <= 0.002) fx.shown = fx.target
  else fx.shown += Math.sign(d) * Math.min(Math.abs(d), Math.max(step * Math.min(1, Math.abs(d) * 1.5), 0.002))
}
