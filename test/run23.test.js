// RUN 23's TESTS: every machine's cheat through its real click handler and
// the whole game played start to end. (Run 24: Run 23's spider (its
// sensors, its laser lock, the lives, riding it), the little jesters'
// hangouts and the big jester leading you are gone, and their tests with
// them; the whole game is 47 steps again.)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

globalThis.self ??= globalThis
const config = (await import('../src/game.config.js')).default
const ROOT = path.resolve(import.meta.dirname, '..')
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8')

// ── PART C: THE CHEATS AND THE WHOLE WALKTHROUGH ────────────────────────
test('every branch machine\'s cheat solves it through its real click handler (kit.click, then its solve), from the walkthrough\'s state before its lesson and from scrambled states', async (t) => {
  const { MIRRORS } = await import('../src/beam/branch.js')
  const { runKitCheat } = await import('./helpers/kitCheat.js')
  let worst = 0
  for (const key of MIRRORS) {
    for (const [scramble, seed] of [[0, 1], [3, 2], [9, 3]]) {
      const r = runKitCheat(key, { scramble, seed })
      assert.ok(r.ok, `${key} (scramble ${scramble}): solved by its cheat`)
      if (r.kit) assert.equal(typeof r.kit.cheat, 'function', `${key} has its cheat`)
      worst = Math.max(worst, r.seconds)
    }
  }
  t.diagnostic(`28 branch machines, 3 states each: the slowest cheat ${worst.toFixed(1)} s of game time`)
})

test('every gate machine\'s cheat reaches its answer from every one of its settings by its own click rule, never through a setting that burns its fuse; Act 1\'s, the cradle\'s, the processor\'s, the stones\' and the jar\'s cheats solve them through their real handlers from the walkthrough\'s states', async () => {
  const { PUZZLES, clickGate, settingsCount } = await import('../src/levels/gates/index.js')
  const { gatePlan } = await import('../src/world/fenceKits.js')
  for (const k of Object.keys(PUZZLES)) {
    const P = PUZZLES[k]
    for (let v = 0; v < settingsCount(k); v++) {
      if (P.read(v).burn) continue
      let x = v
      for (const st of gatePlan(k, v)) {
        x = clickGate(k, x, st.pick, st.dir)
        assert.ok(!P.read(x).burn, `${k} from ${v}: never burns`)
      }
      assert.equal(x, P.ANSWER, `${k} from ${v}`)
    }
  }
  // the rest, each from the walkthrough's state just before its step, through the Node world's real handlers
  const { createPlayEnv } = await import('./helpers/playEnv.js')
  const { createCheatRun, stepCheatRun } = await import('../src/dev/cheats.js')
  const { STEPS, runNextStep } = await import('../src/dev/walkthrough.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { freshProgress } = await import('../src/progress/progress.js')
  const OWNER = { 1: 'switchboard', 2: 'pulley', 3: 'turntable B', 4: 'turntable C', 5: 'switchboard' }
  const obs = allObstacles()
  let p = freshProgress()
  for (const step of STEPS) {
    const owner = OWNER[step.n] ?? (step.fence ? `gate ${step.fence}` : step.name === 'The gem cradle' ? 'gate cradle' : step.name === 'The processor' ? 'gate processor' : step.name === 'The Wing Stone' ? 'wing stone' : step.name === 'The Run Stone' ? 'run stone' : null)
    if (owner) {
      const env = createPlayEnv(p)
      for (let i = 0; i < 90; i++) env.tick(1 / 30) // (the surges land, the Switchboard wakes)
      if (owner === 'run stone') {
        const { live } = await import('../src/engine/live.js')
        live.yaw = 0
      }
      const run = createCheatRun(owner, env.cheat(owner))
      for (let i = 0; i < 30 * 120 && !run.done; i++) {
        env.tick(1 / 30)
        stepCheatRun(run, 1 / 30, 1, (r) => env.turn(r))
      }
      for (let i = 0; i < 30 * 5; i++) env.tick(1 / 30)
      assert.ok(step.done(env.progress()), `step ${step.n} (${step.name}): solved by its cheat (${run.clicks} clicks)`)
    }
    p = runNextStep(p, obs).p
  }
  // the jar's note: its scene registers its own use (Run 24: no little jesters, no spider to ride)
  assert.match(read('src/world/Finale.jsx'), /registerCheat\(JAR_OWNER/)
  // the cheats click through the same handlers the mouse uses (the scenes' own use)
  assert.match(read('src/world/BranchScene.jsx'), /registerCheat\(kit\.owner, \{ \.\.\.kitCheat\(kit, use,/)
  assert.match(read('src/world/FinaleScene.jsx'), /\.\.\.kitCheat\(kit, use,/)
  assert.match(read('src/world/SwitchboardScene.jsx'), /const flipLever = \(k\) => switchboardClick\(c, k\)/)
  assert.match(read('src/world/PulleyScene.jsx'), /const hangOrLift = \(i\) => pulleyWeight\(c, i\)/)
  assert.match(read('src/world/TurntableScene.jsx'), /const flipLever = \(i\) => turntableLever\(c, i\)/)
  assert.equal(config.dev.cheat.every, 0.45)
})

test('play the whole game (fake time, from a fresh game): every one of the 47 steps (Run 24) done by its glide, close view, cheat and completion with no fallback, to won; the held loop home and locked after every step; how long it takes at 1x, 2x and 4x', async (t) => {
  const { createPlayEnv } = await import('./helpers/playEnv.js')
  const { createPlay, startPlay, stepPlay } = await import('../src/dev/playthrough.js')
  const { STEPS } = await import('../src/dev/walkthrough.js')
  const { machine } = await import('../src/levels/act1.js')
  const { endsIn } = await import('../src/beam/beam.js')
  assert.equal(STEPS.length, 47) // (Run 24: 47 again)
  const times = {}
  for (const speed of [4, 2, 1]) {
    const env = createPlayEnv()
    const P = createPlay(env)
    P.speed = speed
    startPlay(P)
    const dt = 1 / 30
    let time = 0
    let last = null
    const seen = []
    while (!P.done && time < 3600) {
      env.tick(dt)
      stepPlay(P, dt)
      time += dt
      if (P.step !== last) {
        if (last) {
          assert.ok(last.done(env.progress()), `step ${last.n} done before the next`)
          if (env.progress().act1.loop) assert.ok(machine.locked && endsIn(machine.trace, 'switchboard'), `after step ${last.n}: the loop home and locked`)
        }
        last = P.step
        if (P.step) seen.push(P.step.n)
      }
    }
    const p = env.progress()
    assert.ok(P.done, `${speed}x: played to the end`)
    assert.equal(P.misses, 0, `${speed}x: no step fell back to its own solve (${P.log.join('; ')})`)
    assert.deepEqual(seen, STEPS.map((s) => s.n), 'every step, in order')
    assert.ok(STEPS.every((s) => s.done(p)), 'every step done')
    assert.ok(p.gate.won && p.gate.shot, 'won')
    assert.equal(env.W.lockedBad, 0, 'the held loop locked throughout')
    assert.ok(env.W.glides >= 47, 'a glide to every step')
    times[speed] = time
  }
  t.diagnostic(`play the whole game: ${(times[1] / 60).toFixed(1)} min at 1x, ${(times[2] / 60).toFixed(1)} min at 2x, ${(times[4] / 60).toFixed(1)} min at 4x (the finale and the note always at real speed)`)
})

test('the dev tools: the close views\' brass cheat button, the panel\'s play the whole game (pause / resume, next, 1x 2x 4x, stop; any key pauses), the glides as flight arcs (never a jump), 47 steps for next step too (Run 24: the spider stays as it is)', async () => {
  // (Run 27) the button lives in the dev chunk; App shows it only with the dev switch on
  assert.match(read('src/dev/DevTools.jsx'), /className="cheat-button"/)
  assert.match(read('src/App.jsx'), /DEV && inWorld && closeView && !mapOpen && !codexOpen && !shot && <dev\.mod\.CheatButton \/>/)
  assert.match(read('src/styles.css'), /\.cheat-button \{[^}]*right: 22px;[^}]*bottom: 22px;/)
  const dp = read('src/dev/DevPanel.jsx')
  for (const want of ["'play the whole game'", "'resume'", "'pause'", 'nextPlay', 'speedPlay(s)', 'endPlay', "window.addEventListener('keydown', key)"]) assert.ok(dp.includes(want), want)
  assert.deepEqual(config.dev.play.speeds, [1, 2, 4])
  assert.match(read('src/world/Spider.jsx'), /s\.on = live\.spiderOn \? 1 : 0/) // (Run 24: play the whole game no longer switches it off)
  const pe = read('src/dev/playEnv.js')
  assert.match(pe, /createFlight\(live\.x, live\.z, live\.alt, s\.x, s\.z\)/)
  assert.match(pe, /f\.peak = C\.rise/)
  assert.equal(config.dev.play.rise, 6)
  assert.deepEqual(config.dev.play.glide, [2, 4])
  const { STEPS, stepLabel } = await import('../src/dev/walkthrough.js')
  assert.equal(stepLabel(STEPS[46]), 'step 47 of 47: The Wing Stone')
})
