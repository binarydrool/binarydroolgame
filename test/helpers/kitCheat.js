// (Run 23) A BRANCH MACHINE'S CHEAT IN NODE: its real kit (world/act2Kits.js makeKit), its real
// click handler (kit.click, as BranchScene.jsx's use calls it, then its solve), its clock (tick,
// poll, frame) on fake time, from the walkthrough's own state just before its lesson (and, with
// `scramble`, after that many random clicks first). Returns { ok, clicks, seconds, plans }.
import config from '../../src/game.config.js'
import { makeKit } from '../../src/world/act2Kits.js'
import { createMotion } from '../../src/world/motion.js'
import { STEPS, runNextStep } from '../../src/dev/walkthrough.js'
import { allObstacles } from '../../src/sectors/obstacles.js'
import { freshProgress } from '../../src/progress/progress.js'
import { getProgress, updateProgress } from '../../src/progress/store.js'
import { solveLevel } from '../../src/levels/act2.js'
import { createCheatRun, kitCheat, stepCheatRun } from '../../src/dev/cheats.js'

const BEFORE = new Map()
// the progress just before step `key`'s lesson (cached)
export function progressBefore(key) {
  if (BEFORE.has(key)) return BEFORE.get(key)
  let p = freshProgress()
  const obs = allObstacles()
  for (const s of STEPS) {
    if (s.key === key) break
    p = runNextStep(p, obs).p
  }
  BEFORE.set(key, p)
  return p
}
export function runKitCheat(key, { scramble = 0, seed = 1, dt = 1 / 30, maxSeconds = 180, p = null } = {}) {
  updateProgress(() => p ?? progressBefore(key))
  const kit = makeKit(key)
  kit.start(getProgress())
  const motion = createMotion()
  kit.motion(motion)
  let now = 10
  let solved = false
  const use = (pick, dir = 1) => {
    if (solved) return
    if (kit.click(pick, now, kit.backs ? dir : 1) === 'match') {
      solved = true
      updateProgress((q) => solveLevel(q, key))
    }
  }
  const tick = (d) => {
    now += d
    if (kit.tick) {
      kit.t[0] = now
      kit.tick()
    }
    if (kit.poll && kit.poll() === 'match' && !solved) {
      solved = true
      updateProgress((q) => solveLevel(q, key))
    }
    motion.now = now
    motion.dt = d
    kit.frame(now, d, motion)
  }
  // a few random clicks first (its "current state" is anything)
  let r = seed * 9301 + 49297
  for (let i = 0; i < scramble && !solved; i++) {
    r = (r * 9301 + 49297) % 233280
    const pk = kit.picks[r % kit.picks.length].pick
    use(pk, r % 3 === 0 ? -1 : 1)
    for (let k = 0; k < 15; k++) tick(dt)
  }
  if (solved) return { ok: true, clicks: 0, seconds: 0, plans: 0, scrambledIntoIt: true }
  const run = createCheatRun(kit.owner ?? key, kitCheat(kit, use, () => solved))
  let t = 0
  for (; t < maxSeconds && !run.done; t += dt) {
    tick(dt)
    stepCheatRun(run, dt, 1)
  }
  return { ok: solved, clicks: run.clicks, seconds: t, plans: run.plans, kit }
}
void config
