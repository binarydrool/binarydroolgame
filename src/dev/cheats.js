import config from '../game.config.js'

// (Run 23) THE CHEATS, in plain JavaScript (the Node tests run every one):
// each machine's click script enters its real answer FROM ITS CURRENT STATE
// through the SAME click handlers the mouse uses (never a state set), one
// click every dev.cheat.every seconds at 1x, so every part moves as if
// clicked. A machine's scene registers its entry while it is mounted
// (registerCheat): { use(pick, dir), plan() → steps, solved() → bool }.
// `use` is exactly what its close view's click calls (closeView.js
// bindPicking's use, or the Switchboard's own lever click). A plan is data:
//  { pick, dir }            one click on that part (dir −1: a right click,
//                           only for machines with wheels that turn back)
//  { wait: s }              a pause (seconds at 1x)
//  { until: () => bool, max: s }   wait for something timed (a beat, a
//                           program running out, a jar's blink), at most max
//  { turn: radians, seconds: s }   (the Run Stone) a camera turn, live.yaw
//  { act: () => … }         (the Run Stone) a move, never a puzzle's state: out of the close view, onto its plate
// A kit's plan is kit.cheat() (its puzzle's own state → its steps).
const REG = new Map()
export function registerCheat(owner, entry) {
  REG.set(owner, entry)
  return () => {
    if (REG.get(owner) === entry) REG.delete(owner)
  }
}
export const cheatOf = (owner) => REG.get(owner) ?? null
export const cheatOwners = () => [...REG.keys()]

// a kit's entry: its click handler (the scene's own `use`), its plan, solved once it says 'match'
export function kitCheat(kit, use, solved) {
  return { use, plan: () => (kit.cheat ? kit.cheat() : []), solved }
}

// ONE RUN of a cheat: { owner, steps, i, t (seconds to the next step), left (a wait's seconds), turned, done (1: finished), clicks, ok }
export function createCheatRun(owner, entry = cheatOf(owner)) {
  const run = { owner, entry, steps: [], i: 0, t: 0, left: 0, turned: 0, done: 0, clicks: 0, ok: 0, plans: 0, waited: 0 }
  if (!entry) {
    run.done = 1
    return run
  }
  run.steps = entry.plan() ?? []
  run.plans = 1
  return run
}
// one frame of it (dt seconds of real time; speed 1, 2 or 4); `turn(radians)` turns the camera (the Run Stone)
export function stepCheatRun(run, dt, speed = 1, turn = null) {
  if (run.done) return
  const e = run.entry
  const D = config.dev.cheat
  const step = dt * speed
  if (e.solved && e.solved()) {
    run.ok = 1
    run.done = 1
    return
  }
  run.t -= step
  if (run.t > 0) return
  const s = run.steps[run.i]
  if (!s) {
    // its steps ran out unsolved: plan again from where it is now (a timed one waits a while), a few times at most
    run.waited += step
    if (run.plans < D.replans && run.waited > D.settle) {
      run.steps = e.plan() ?? []
      run.i = 0
      run.plans++
      run.waited = 0
    } else if (run.plans >= D.replans && run.waited > D.giveUp) run.done = 1
    return
  }
  if (s.wait != null) {
    run.left = run.left > 0 ? run.left - step : s.wait - step
    if (run.left > 0) return
    run.left = 0
    run.i++
    return
  }
  if (s.until) {
    run.left += step
    if (!s.until() && run.left < (s.max ?? D.giveUp)) return
    run.left = 0
    run.i++
    return
  }
  if (s.act) {
    s.act()
    run.i++
    run.t = D.every
    return
  }
  if (s.turn != null) {
    // a camera turn spread over s.seconds (the Run Stone counts your turns)
    const per = (s.turn / Math.max(0.05, s.seconds)) * step
    turn?.(per)
    run.turned += Math.abs(per)
    if (run.turned < Math.abs(s.turn)) return
    run.turned = 0
    run.i++
    return
  }
  e.use(s.pick, s.dir ?? 1)
  run.clicks++
  run.i++
  run.t = D.every
}

// (for the tests and the walkthrough's Node run) a whole cheat at once, on fake time: tick(dt) runs the machine's clock between steps
export function runCheatNow(owner, entry, tick = () => {}, dt = 1 / 30, maxSeconds = 120) {
  const run = createCheatRun(owner, entry)
  for (let t = 0; t < maxSeconds && !run.done; t += dt) {
    tick(dt)
    stepCheatRun(run, dt, 1)
  }
  return run
}
