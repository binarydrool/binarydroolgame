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

v8.setFlagsFromString('--expose-gc')
const gc = vm.runInNewContext('gc')

const FRAMES = 10000
const ALLOC_LIMIT = 160 * 1024 // bytes for all 10,000 frames (one small object a frame would be 300 kB or more)
const KEEP_LIMIT = 48 * 1024 // bytes still held after a full collection

// Runs `frame` FRAMES times after a warm-up (so the JIT has settled), and
// returns how much the heap grew while it ran and after a collection.
function measure(frame) {
  for (let i = 0; i < 3 * FRAMES; i++) frame(i) // warm up (so the optimizing compiler has finished)
  gc()
  gc()
  const h0 = process.memoryUsage().heapUsed
  for (let i = 0; i < FRAMES; i++) frame(i)
  const h1 = process.memoryUsage().heapUsed
  gc()
  gc()
  const h2 = process.memoryUsage().heapUsed
  return { alloc: h1 - h0, kept: h2 - h0 }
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

test('the garbage check really catches a frame that makes an object', (t) => {
  const keep = { last: null }
  const r = measure((i) => {
    keep.last = { i, x: i * 0.5, y: [i] } // one small object and array a frame
  })
  t.diagnostic(`a deliberately wasteful frame: ${kb(r.alloc)} allocated in ${FRAMES} frames`)
  assert.ok(r.alloc >= ALLOC_LIMIT, 'one small object and array a frame is over the limit')
})
