// NO GARBAGE PER FRAME (Run 7): the Switchboard's frame update
// (levels/switchboard.js: stepSwitchboardFx) and the beam's (beam/beam.js:
// traceBeam, stepLoop) run 10,000 times here, in plain Node, and the heap
// must not grow past a small limit, both while they run (what they
// allocate: garbage the browser would have to collect) and after a full
// collection (what they keep: a leak). Garbage collection is switched on
// for the test with V8's own flag (the same as node --expose-gc).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import v8 from 'node:v8'
import vm from 'node:vm'
import config from '../src/game.config.js'
import { createSwitchboard, createSwitchboardFx, flip, sequenceOf, stepSwitchboardFx, swingLever } from '../src/levels/switchboard.js'
import { createLoop, createTrace, endsIn, stepLoop, traceBeam } from '../src/beam/beam.js'
import { makeSpine, solveSpine } from '../src/beam/spine.js'
import { createPulley, createPulleyFx, moveWeight, stepPulleyFx } from '../src/levels/pulley.js'
import { createLeverFx, stepLevers, swingTo } from '../src/levels/levers.js'
import { createTurnFx, stepTurn } from '../src/levels/dial.js'
import { AIMED, createMachine, setLaser, setSettings, stepMachine } from '../src/levels/act1.js'
import { addLights, lanterns, makeLight, stepLights, writeBeam } from '../src/world/lights.js'
import { KIND, addEmitters, makeEmitter, particleFx, setGroup, stepEmitters } from '../src/world/particles.js'
import { createMotion, driven, gearAt, needle, setAngle, stepMotion } from '../src/world/motion.js'

v8.setFlagsFromString('--expose-gc')
const gc = vm.runInNewContext('gc')

const FRAMES = 10000
const ALLOC_LIMIT = 160 * 1024 // bytes for all 10,000 frames (one small object a frame would be 300 kB or more)
const KEEP_LIMIT = 48 * 1024 // bytes still held after a full collection

// Runs `frame` FRAMES times after a warm-up (so the JIT has settled), and
// returns how much the heap grew while it ran and after a collection. It
// measures three windows and keeps the best: under load (the test files run
// in parallel) V8 can still be optimizing during the first window, and
// unoptimized code boxes its numbers; a frame that really makes garbage
// makes it in every window (the wasteful frame below proves the check).
// Run 12: each window is read in chunks of CHUNK frames with a collection
// before each, so a young-generation collection never lands inside a
// reading (one did, and the wasteful frame read 148 kB instead of over a MB).
const CHUNK = 1000
function measure(frame) {
  for (let i = 0; i < 3 * FRAMES; i++) frame(i) // warm up (so the optimizing compiler has finished)
  let best = { alloc: Infinity, kept: Infinity }
  for (let w = 0; w < 3; w++) {
    gc()
    gc()
    const h0 = process.memoryUsage().heapUsed
    let alloc = 0
    for (let c = 0; c < FRAMES; c += CHUNK) {
      gc()
      const a = process.memoryUsage().heapUsed
      for (let i = c; i < c + CHUNK; i++) frame(i)
      alloc += process.memoryUsage().heapUsed - a
    }
    gc()
    gc()
    const h2 = process.memoryUsage().heapUsed
    if (alloc < best.alloc) best = { alloc, kept: h2 - h0 }
  }
  return best
}

const kb = (b) => `${(b / 1024).toFixed(1)} kB`

test("the Switchboard's frame update makes no garbage (10,000 frames)", (t) => {
  const B = config.switchboard
  const seq = sequenceOf({ slot: B.slotBeats, pulse: B.pulseShare })
  const state = createSwitchboard()
  const solved = flip({ switches: [false, true, false, false, true, false, false, false], solved: false }, 7).state
  assert.equal(solved.solved, true)
  const fx = createSwitchboardFx(state)
  fx.now = 1000
  fx.dt = 1 / 60
  fx.lockAt = 1100
  const r = measure((i) => {
    fx.now += fx.dt // (the time lives in fx, as SwitchboardScene.jsx sets it)
    if (i % 97 === 0) swingLever(fx, i % 8, (i & 1) === 1, fx.now) // levers swinging now and then
    stepSwitchboardFx(fx, i % 2000 < 1000 ? state : solved, seq)
  })
  assert.ok(r.alloc < ALLOC_LIMIT, `allocated ${kb(r.alloc)} in ${FRAMES} frames (limit ${kb(ALLOC_LIMIT)})`)
  assert.ok(r.kept < KEEP_LIMIT, `kept ${kb(r.kept)} after a collection (limit ${kb(KEEP_LIMIT)})`)
  t.diagnostic(`switchboard: ${kb(r.alloc)} allocated in ${FRAMES} frames, ${kb(r.kept)} kept`)
  assert.ok(fx.level >= 0 && fx.level <= 1 && Number.isFinite(fx.ang[3]))
})

test("the beam's frame update makes no garbage (10,000 traces and loop steps)", (t) => {
  const sp = makeSpine()
  solveSpine(sp)
  const trace = createTrace(config.beam.maxBounces)
  const loop = createLoop(config.beam.holdSeconds)
  const dt = 1 / 60
  let locks = 0
  const r = measure((i) => {
    // turn B now and then (the beam breaks and comes back), trace, step the hold
    sp.cubes.B.turn = i % 1200 < 1100 ? 9 : 3
    traceBeam(sp.world, sp.laser, trace)
    if (stepLoop(loop, dt, endsIn(trace, 'switchboard')) === 1) locks++
  })
  assert.ok(r.alloc < ALLOC_LIMIT, `allocated ${kb(r.alloc)} in ${FRAMES} frames (limit ${kb(ALLOC_LIMIT)})`)
  assert.ok(r.kept < KEEP_LIMIT, `kept ${kb(r.kept)} after a collection (limit ${kb(KEEP_LIMIT)})`)
  t.diagnostic(`beam: ${kb(r.alloc)} allocated in ${FRAMES} frames, ${kb(r.kept)} kept`)
  assert.ok(locks > 0, 'the loop locked along the way')
})

test("Act 1's frame updates make no garbage: the Pulley, the dials, the turntables and the machine (10,000 frames)", (t) => {
  const pulley = createPulleyFx(createPulley(11))
  const levers = createLeverFx(4, 0.6, [true, false, true, true])
  const turn = createTurnFx(3)
  const m = createMachine()
  setLaser(m, true)
  const broken = { ...AIMED, turnB: 2 }
  setSettings(m, AIMED)
  const V = config.switchboard.levers
  const dt = 1 / 60
  let locks = 0
  const r = measure((i) => {
    // weights and levers moving now and then, the turntable easing round, the beam breaking and coming back
    pulley.now += dt
    pulley.dt = dt
    if (i % 97 === 0) moveWeight(pulley, i % 4, (i & 1) === 1, i % 16)
    stepPulleyFx(pulley)
    levers.now = pulley.now
    if (i % 89 === 0) swingTo(levers, i % 4, (i & 2) === 2)
    stepLevers(levers, V)
    turn.dt = dt
    if (i % 101 === 0) turn.target = i % 16
    stepTurn(turn)
    m.dt = dt
    if (i % 1200 === 0) setSettings(m, i % 2400 === 0 ? broken : AIMED, true)
    if (stepMachine(m) === 1) locks++
  })
  assert.ok(r.alloc < ALLOC_LIMIT, `allocated ${kb(r.alloc)} in ${FRAMES} frames (limit ${kb(ALLOC_LIMIT)})`)
  assert.ok(r.kept < KEEP_LIMIT, `kept ${kb(r.kept)} after a collection (limit ${kb(KEEP_LIMIT)})`)
  t.diagnostic(`act 1: ${kb(r.alloc)} allocated in ${FRAMES} frames, ${kb(r.kept)} kept`)
  assert.ok(Number.isFinite(pulley.shown) && Number.isFinite(turn.shown) && Number.isFinite(levers.ang[2]))
  assert.ok(m.red >= 0 && m.red <= 1)
})

test("Run 9's frame updates make no garbage: the lantern lights, the particle emitters and sparks, the beam's light, the gears and gauges (10,000 frames)", (t) => {
  // a few machines' lanterns and a disc's worth of emitters, you walking about
  const off = addLights(Array.from({ length: 9 }, (_, i) => makeLight({ x: Math.cos(i) * 40, y: 0.4, z: Math.sin(i) * 40, phase: i, on: i % 3 !== 0 })))
  const ems = []
  for (let i = 0; i < 160; i++) ems.push(makeEmitter({ kind: 1 + (i % 5), x: Math.cos(i * 0.7) * (20 + i), y: 0.3, z: Math.sin(i * 0.7) * (20 + i), group: i < 10 ? 'machine' : '' }))
  const offE = addEmitters(ems)
  const m = createMachine()
  setLaser(m, true)
  setSettings(m, AIMED)
  m.dt = 1 / 60
  stepMachine(m)
  const dt = 1 / 60
  // a machine's living parts: needles, a free gear, a set wheel and gears driven by it
  const mo = createMotion()
  needle(mo, 0, 0.2)
  gearAt(mo, 1, 20)
  setAngle(mo, 2)
  driven(mo, 3, 2, -1.3)
  driven(mo, 4, 1, -1.6)
  const r = measure((i) => {
    mo.now += dt
    mo.dt = dt
    mo.target[0] = (i % 300) / 300
    mo.target[2] = i * 0.01
    stepMotion(mo)
    lanterns.now += dt
    lanterns.camX = Math.cos(i * 0.001) * 60
    lanterns.camZ = Math.sin(i * 0.001) * 60
    stepLights(lanterns)
    particleFx.now += dt
    particleFx.camX = lanterns.camX
    particleFx.camZ = lanterns.camZ
    particleFx.spark.on = i % 200 < 150
    if (i % 500 === 0) setGroup(particleFx, 'machine', (i & 512) === 0)
    stepEmitters(particleFx)
    if (i % 300 === 0) writeBeam(m.trace, (i & 256) === 0) // the beam's light, when its path changes
  })
  off()
  offE()
  assert.ok(r.alloc < ALLOC_LIMIT, `allocated ${kb(r.alloc)} in ${FRAMES} frames (limit ${kb(ALLOC_LIMIT)})`)
  assert.ok(r.kept < KEEP_LIMIT, `kept ${kb(r.kept)} after a collection (limit ${kb(KEEP_LIMIT)})`)
  t.diagnostic(`run 9 (lights, particles, sparks, beam light on the sand, gears, gauges): ${kb(r.alloc)} allocated in ${FRAMES} frames, ${kb(r.kept)} kept`)
  assert.equal(KIND.wisp, 4)
  assert.ok(Number.isFinite(mo.spin[0]) && Number.isFinite(mo.spin[4]))
})

test('the garbage check really catches a frame that makes an object', (t) => {
  const keep = { last: null }
  const r = measure((i) => {
    keep.last = { i, x: i * 0.5, y: [i] } // one small object and array a frame
  })
  t.diagnostic(`a deliberately wasteful frame: ${kb(r.alloc)} allocated in ${FRAMES} frames`)
  assert.ok(r.alloc >= ALLOC_LIMIT, 'one small object and array a frame is over the limit')
})
