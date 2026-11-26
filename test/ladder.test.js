// The quality ladder: its order (resolution first, 30 fps last), the
// starting step picked from the GPU, and replays of real frame timings
// through the frame loop (src/engine/loop.js) with a fake clock.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import config from '../src/game.config.js'
import { buildLadder, classifyGpu, startStepFor } from '../src/engine/ladder.js'

const P = config.performance
const auto = { ...P, quality: 'auto' }
const names = (l) => l.map((s) => `${s.scale}x ${s.level}@${s.fps}`)

test('the ladder lowers the resolution first, then the effects, and 30 fps comes last', () => {
  const retina = buildLadder(auto, 2)
  assert.deepEqual(names(retina), [
    '1.5x high@60',
    '1.25x high@60',
    '1x high@60',
    '0.85x high@60',
    '0.85x medium@60',
    '0.85x low@60',
    '0.85x low@30',
  ])
  // never above the screen's own pixel ratio: a plain screen skips 1.5x and 1.25x
  assert.deepEqual(names(buildLadder(auto, 1)), ['1x high@60', '0.85x high@60', '0.85x medium@60', '0.85x low@60', '0.85x low@30'])
  for (const dpr of [1, 1.25, 1.5, 2, 3]) {
    const l = buildLadder(auto, dpr)
    for (let i = 1; i < l.length; i++) {
      const a = l[i - 1]
      const b = l[i]
      // each step draws fewer pixels, or cuts effects at the same pixels, or (last) halves the rate
      assert.ok(b.scale < a.scale || (b.scale === a.scale && (b.level !== a.level || b.fps < a.fps)))
      if (b.level !== 'high') assert.equal(b.scale, l.findLast((s) => s.level === 'high').scale, 'effects are cut only at the lowest resolution')
      assert.ok(b.scale <= dpr + 1e-9)
    }
    assert.equal(l.at(-1).fps, P.fallbackFps)
    assert.equal(l.filter((s) => s.fps === P.fallbackFps).length, 1, '30 fps only as the very last step')
  }
  assert.equal(buildLadder({ ...P, quality: 'medium' }, 2).length, 1)
})

test('the GPU picks the starting step: weak Intel graphics start lower, strong GPUs start at the top', () => {
  assert.equal(classifyGpu('ANGLE (Intel Inc., Intel(R) UHD Graphics 630, OpenGL 4.1)'), 'weak')
  assert.equal(classifyGpu('Intel(R) Iris(TM) Plus Graphics 655'), 'weak')
  assert.equal(classifyGpu('ANGLE (AMD, AMD Radeon Pro 560X OpenGL Engine, OpenGL 4.1)'), 'strong')
  assert.equal(classifyGpu('ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)'), 'strong')
  assert.equal(classifyGpu('ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)'), 'strong')
  assert.equal(classifyGpu('AMD Radeon(TM) Graphics'), 'weak')
  assert.equal(classifyGpu('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)'), 'weak')
  assert.equal(classifyGpu('Apple GPU'), 'unknown')
  assert.equal(classifyGpu(''), 'unknown')

  const retina = buildLadder(auto, 2)
  const at = (kind) => retina[startStepFor(retina, kind, P)]
  assert.equal(at('strong').scale, P.gpuStart.strong)
  assert.equal(at('weak').scale, P.gpuStart.weak)
  assert.equal(at('unknown').scale, P.gpuStart.unknown)
  for (const kind of ['strong', 'weak', 'unknown']) assert.equal(at(kind).level, 'high', 'every start keeps the full effects')
  assert.ok(startStepFor(retina, 'weak', P) > startStepFor(retina, 'strong', P))
  // on a plain screen the weak start is still a real step
  const plain = buildLadder(auto, 1)
  assert.equal(plain[startStepFor(plain, 'strong', P)].scale, 1)
})

// Runs the real frame loop with a fake clock. next(i, t) gives the gap to
// the next rAF call (ms). Returns the loop's live numbers after `seconds`.
async function replay(next, seconds, setup) {
  let t = 0
  let cb = null
  globalThis.document = { hidden: false, addEventListener() {} }
  globalThis.performance = { now: () => t }
  globalThis.requestAnimationFrame = (f) => ((cb = f), 1)
  globalThis.cancelAnimationFrame = () => {}
  const loop = await import(`../src/engine/loop.js?replay=${Math.random()}`)
  setup?.(loop)
  loop.addDriver({ wants: () => true, tick() {} })
  for (let i = 0; t < seconds * 1000; i++) {
    const f = cb
    cb = null
    f(t)
    t += next(i, t)
  }
  return loop.pace
}

const VSYNC = 1000 / 60
// a seeded random source, so the replays are the same every run
const seeded = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)

test('the ladder steps down at 37 fps with 38% of frames on beat (the Run 2 report)', async () => {
  const r = seeded(7)
  // a 60 Hz screen, frames take one refresh or two: 38% / 62% ≈ 37 fps, jitter ≈ 8 ms
  const pace = await replay(() => (r() < 0.38 ? 1 : 2) * VSYNC, 12)
  assert.ok(pace.step >= 2, `stepped down twice in 12 s (step ${pace.step})`)
  assert.ok(Math.abs(pace.refreshHz - 60) < 1, 'still knows the screen is 60 Hz')
})

test('a GPU that steadily needs 20 ms a frame is not mistaken for a 50 Hz screen', async () => {
  const r = seeded(3)
  const pace = await replay(() => 19.5 + r(), 15)
  assert.ok(Math.abs(pace.refreshHz - 60) < 1, `refresh stays 60 Hz (got ${pace.refreshHz.toFixed(1)})`)
  assert.ok(pace.step >= 1, 'and the ladder steps down')
})

test('a real 50 Hz screen (a steady beat) is still believed, and 50 fps there is full speed', async () => {
  const r = seeded(5)
  const pace = await replay(() => 20 + (r() - 0.5) * 0.08, 20)
  assert.ok(Math.abs(pace.refreshHz - 50) < 0.5)
  assert.equal(pace.step, 0)
})

test('one long stall (a shader compiling) does not hide a slow second', async () => {
  const r = seeded(11)
  const pace = await replay((i) => (i === 30 ? 1047 : (r() < 0.38 ? 1 : 2) * VSYNC), 8)
  assert.ok(pace.step >= 1)
  assert.ok(pace.stalls >= 1, 'the stall was left out, not the whole second')
})

test('smooth frames stay at the starting step (60 Hz, and 120 Hz drawing every other refresh)', async () => {
  let pace = await replay(() => VSYNC, 20, (loop) => loop.startAt(1))
  assert.equal(pace.step, 1)
  assert.equal(pace.divider, 1)
  pace = await replay(() => VSYNC / 2, 20)
  assert.equal(pace.step, 0)
  assert.equal(pace.divider, 2)
  assert.ok(Math.abs(pace.fps - 60) < 1.5)
})
