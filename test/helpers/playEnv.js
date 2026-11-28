// (Run 23) THE WHOLE GAME IN NODE, for "play the whole game" (dev/playthrough.js) on fake time:
// every machine's real click handler and its clock (the branch machines' kits, the gate
// machines, the cradle, the processor and the stones' kits, Act 1's handlers in
// world/act1Clicks.js), the held loop (levels/act1.js machine), the finale (levels/finale.js),
// the surges' veils landing a moment later, the little jesters and the spider's ride as their
// scenes do them. The camera is a point that glides (a timer) and turns (live.yaw).
import config from '../../src/game.config.js'
import { live, setReading } from '../../src/engine/live.js'
import { makeKit } from '../../src/world/act2Kits.js'
import { makeGateKit } from '../../src/world/gateKits.js'
import { createMotion } from '../../src/world/motion.js'
import { MIRRORS } from '../../src/beam/branch.js'
import { LOOP_LOCKED } from '../../src/beam/beam.js'
import { FENCED } from '../../src/levels/gates/fences.js'
import { CODEX_IDS, machine, stepMachine, syncMachine } from '../../src/levels/act1.js'
import { solveLevel } from '../../src/levels/act2.js'
import { BYTE, BYTE2, createSwitchboard, createSwitchboardFx } from '../../src/levels/switchboard.js'
import { createPulley, createPulleyFx } from '../../src/levels/pulley.js'
import { createDial, createTurnFx, dialLevers } from '../../src/levels/dial.js'
import { createLeverFx } from '../../src/levels/levers.js'
import { ARROW_TURNS, SPINE_IDS } from '../../src/beam/spine.js'
import { JAR_OWNER, TAKEN, finalShot, finaleMachine, jarReading, shotOn, startShot, stepFinale, stepShot, syncFinale } from '../../src/levels/finale.js'
import { LOOP_OPENS, act1Stage, addCodex, collectDwarf, lockLoop, opensOf, rideSpider, setGate, winGate } from '../../src/progress/progress.js'
import { getProgress, getVeiled, resetProgress, unveil, updateProgress, veil } from '../../src/progress/store.js'
import { standFor } from '../../src/dev/walkthrough.js'
import { allObstacles } from '../../src/sectors/obstacles.js'
import { kitCheat } from '../../src/dev/cheats.js'
import { pulleyLever, pulleyPlan, pulleyWeight, switchboardClick, switchboardPlan, turntableLever, turntablePlan } from '../../src/world/act1Clicks.js'

const firstPhase = (ph) => ph === 'first' || ph === 'firstDone'
function phaseOf(p, veiled) {
  const stage = act1Stage(p)
  if (stage === 'switchboard') return 'first'
  if (stage === 'pulley' || stage === 'mirrors' || (stage === 'wake' && veiled.includes('wake'))) return 'firstDone'
  return stage === 'wake' ? 'second' : 'secondDone'
}

export function createPlayEnv(start = null) {
  resetProgress()
  if (start) updateProgress(() => start)
  unveil()
  live.reading = null
  const obs = allObstacles()
  const W = { now: 10, gliding: 0, glides: 0, entries: new Map(), kits: [], lastP: null, surges: [], reading: null, opened: 0, lockedChecks: 0, lockedBad: 0 }
  const reg = (owner, entry) => W.entries.set(owner, entry)
  // ACT 1 (as SwitchboardScene, PulleyScene and TurntableScene keep them)
  const p0 = getProgress()
  syncMachine(machine, p0)
  const surge = (name, ids) => W.surges.push({ at: W.now + 2, ids })
  const sb = { game: { current: createSwitchboard(false, BYTE) }, look: { current: null }, phase: { current: phaseOf(p0, getVeiled()) }, f: { now: 0 }, hasNext: true, id: SPINE_IDS.switchboard }
  sb.look.current = createSwitchboardFx(sb.game.current)
  reg('switchboard', { use: (k) => switchboardClick(sb, k), plan: () => switchboardPlan(sb), solved: () => sb.phase.current === 'firstDone' || sb.phase.current === 'secondDone' })
  const pu = { game: { current: createPulley(machine.s.weights, false) }, dial: { current: createDial(machine.s.turnA) }, look: { current: null }, f: { now: 0 }, id: SPINE_IDS.A, surge }
  pu.look.current = { pulley: createPulleyFx(pu.game.current), levers: createLeverFx(4, 0.5, dialLevers(machine.s.turnA)), turn: createTurnFx(machine.s.turnA) }
  reg('pulley', { use: (p) => (p.kind === 'w' ? pulleyWeight(pu, p.i) : pulleyLever(pu, p.i)), plan: () => pulleyPlan(pu), solved: () => pulleyPlan(pu).length === 0 })
  const tts = ['B', 'C'].map((which) => {
    const key = which === 'B' ? 'turnB' : 'turnC'
    const c = { dial: { current: createDial(machine.s[key], ARROW_TURNS[which], false) }, look: { current: null }, f: { now: 0 }, id: SPINE_IDS[which], key, which, other: which === 'B' ? SPINE_IDS.C : SPINE_IDS.B, surge }
    c.look.current = { levers: createLeverFx(4, 0.5, dialLevers(machine.s[key])), turn: createTurnFx(machine.s[key]) }
    reg(`turntable ${which}`, { use: (i) => turntableLever(c, i), plan: () => turntablePlan(c), solved: () => turntablePlan(c).length === 0 })
    return c
  })
  // THE BRANCH MACHINES (BranchScene.jsx: a click, then its solve)
  for (const key of MIRRORS) {
    const kit = makeKit(key)
    kit.start(getProgress())
    const m = createMotion()
    kit.motion(m)
    const solve = () => updateProgress((q) => solveLevel(q, key))
    const use = (pick, dir = 1) => {
      if (kit.click(pick, W.now, kit.backs ? dir : 1) === 'match') solve()
    }
    reg(kit.owner, kitCheat(kit, use, () => getProgress().sectors[require_id(key)].state === 'solved'))
    W.kits.push({ kit, m, solve })
  }
  // THE GATE MACHINES, THE CRADLE, THE PROCESSOR, THE STONES (FinaleScene.jsx)
  for (const which of ['cradle', 'processor', 'runStone', 'wingStone', ...FENCED.map((k) => `fence:${k}`)]) {
    const kit = makeGateKit(which)
    kit.start(getProgress())
    const m = createMotion()
    kit.motion(m)
    const solve = () => kit.solve()
    const use = (pick, dir = 1) => {
      if (kit.click(pick, W.now, kit.backs ? dir : 1) === 'match') solve()
    }
    const solved = () => {
      const p = getProgress()
      return kit.fence ? p.fences[kit.fence].open : which === 'cradle' ? p.gate.cradle >= 7 : which === 'processor' ? p.gate.ran : which === 'runStone' ? p.power.run : p.power.fly
    }
    reg(kit.owner, kitCheat(kit, use, solved))
    W.kits.push({ kit, m, solve })
  }
  // the jar's note (Finale.jsx): closing it starts the final shot
  reg(JAR_OWNER, { use: () => env.close(), plan: () => [{ pick: 0 }], solved: () => getProgress().gate.shot })
  live.standOn = (x, z) => {
    env.close()
    live.x = x
    live.z = z
  }

  // ONE FRAME of the world (dt seconds)
  function tick(dt) {
    W.now += dt
    const p = getProgress()
    if (p !== W.lastP) {
      W.lastP = p
      for (const k of W.kits) k.kit.sync(p)
      syncMachine(machine, p)
      syncFinale(finaleMachine, p.gate)
    }
    // the Switchboard wakes for its second byte (SwitchboardScene's phase)
    const ph = phaseOf(p, getVeiled())
    if (ph !== sb.phase.current) {
      if (ph === 'second' && sb.phase.current === 'firstDone') sb.game.current = createSwitchboard(false, BYTE2)
      else if (ph === 'first' || ph === 'second') sb.game.current = createSwitchboard(false, firstPhase(ph) ? BYTE : BYTE2)
      sb.look.current = createSwitchboardFx(sb.game.current)
      sb.phase.current = ph
    }
    sb.f.now = pu.f.now = tts[0].f.now = tts[1].f.now = W.now
    // the surges land
    for (let i = W.surges.length - 1; i >= 0; i--)
      if (W.now >= W.surges[i].at) {
        unveil(W.surges[i].ids)
        W.surges.splice(i, 1)
      }
    // the held loop (Laser.jsx)
    machine.dt = dt
    if (stepMachine(machine) === LOOP_LOCKED) {
      veil(LOOP_OPENS)
      updateProgress((q) => addCodex(lockLoop(q), CODEX_IDS.loop))
      W.surges.push({ at: W.now + 1, ids: LOOP_OPENS })
    }
    // every kit's clock (BranchScene's and FinaleScene's frame)
    for (const k of W.kits) {
      const kit = k.kit
      if (kit.tick) {
        kit.t[0] = W.now
        if (kit.t.length > 1) kit.t[1] = dt
        kit.tick()
      }
      if (kit.poll && kit.poll() === 'match') k.solve()
      k.m.now = W.now
      k.m.dt = dt
      kit.frame(W.now, dt, k.m)
    }
    // the finale (Finale.jsx) and the final shot (Player.jsx)
    finaleMachine.dt = dt
    finaleMachine.now = W.now
    if (stepFinale(finaleMachine) === TAKEN) updateProgress(winGate)
    if (shotOn(finalShot)) stepShot(finalShot, dt)
    if (finalShot.done) {
      finalShot.done = false
      updateProgress((q) => setGate(q, { shot: true }), true)
    }
    // the veil of a sector a branch reaches lifts (the branch lands: act2.js)
    if (getVeiled().length && !W.surges.length) unveil(getVeiled().filter((v) => v !== 'wake'))
    if (W.gliding > 0) W.gliding -= dt
    // the held loop, once locked, home and locked always
    if (p.act1.loop) {
      W.lockedChecks++
      if (!machine.locked) W.lockedBad++
    }
  }
  const env = {
    W,
    tick,
    progress: () => getProgress(),
    stand: (step, p) => standFor(step, obs, p),
    glide: (s, speed) => {
      const C = config.dev.play
      const len = Math.hypot(s.x - live.x, s.z - live.z)
      W.gliding = Math.max(C.glide[0], Math.min(C.glide[1], len / C.glideSpeed)) / speed
      W.glides++
      live.x = s.x
      live.z = s.z
      live.yaw = s.yaw
    },
    gliding: () => W.gliding > 0,
    ready: (owner) => W.entries.has(owner),
    open: (owner) => {
      W.opened++
      setReading({ owner, free: true, x: 0, y: 0, z: 0, lookX: 0, lookY: 0, lookZ: 0, since: 0 })
    },
    close: () => {
      const was = live.reading?.owner === JAR_OWNER
      setReading(null)
      if (was && finaleMachine.won && !getProgress().gate.shot && !shotOn(finalShot)) startShot(finalShot, live.x, 2, live.z)
    },
    cheat: (owner) => W.entries.get(owner) ?? null,
    lookAt: () => {},
    turn: (rad) => (live.yaw += rad),
    collect: (key) => updateProgress((q) => collectDwarf(q, key)),
    awake: () => !getVeiled().includes('wake'),
    spider: () => {},
    spiderTo: () => {},
    mount: () => updateProgress(rideSpider),
    ride: () => {},
    dismount: () => {},
    jarLanded: () => finaleMachine.landed,
    openNote: () => setReading(jarReading(0)),
    solve: (step) => updateProgress(step.solve),
  }
  return env
}
// a branch stop's sector id
import { BRANCH_IDS } from '../../src/beam/branch.js'
const require_id = (key) => BRANCH_IDS[key]
void opensOf
