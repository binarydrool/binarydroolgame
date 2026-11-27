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
    '0.7x low@60',
    '0.7x low@30',
  ])
  // never above the screen's own pixel ratio: a plain screen skips 1.5x and 1.25x
  assert.deepEqual(names(buildLadder(auto, 1)), ['1x high@60', '0.85x high@60', '0.85x medium@60', '0.85x low@60', '0.7x low@60', '0.7x low@30'])
  for (const dpr of [1, 1.25, 1.5, 2, 3]) {
    const l = buildLadder(auto, dpr)
    for (let i = 1; i < l.length; i++) {
      const a = l[i - 1]
      const b = l[i]
      // each step draws fewer pixels, or cuts effects at the same pixels, or (last) halves the rate
      assert.ok(b.scale < a.scale || (b.scale === a.scale && (b.level !== a.level || b.fps < a.fps)))
      // (Run 19: low then goes down once more, to performance.lowScale, before 30 fps)
      if (b.level !== 'high' && !(a.level === 'low' && b.level === 'low')) assert.equal(b.scale, l.findLast((s) => s.level === 'high').scale, 'effects are cut only at the lowest resolution')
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
async function replay(next, seconds, setup, { dpr = 1, watch } = {}) {
  let t = 0
  let cb = null
  globalThis.window = { devicePixelRatio: dpr }
  globalThis.document = { hidden: false, addEventListener() {} }
  globalThis.performance = { now: () => t }
  globalThis.requestAnimationFrame = (f) => ((cb = f), 1)
  globalThis.cancelAnimationFrame = () => {}
  const loop = await import(`../src/engine/loop.js?replay=${Math.random()}`)
  setup?.(loop)
  loop.onStep((step) => watch?.(step, loop.pace, t))
  loop.addDriver({ wants: () => true, tick() {} })
  for (let i = 0; t < seconds * 1000; i++) {
    const f = cb
    cb = null
    f(t)
    t += next(i, t)
  }
  delete globalThis.window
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

// a 60 Hz screen whose timestamps wobble: each frame lands on its vsync
// plus a random error (Brave on the 2018 MacBook Pro: about 1 to 2 ms)
function wobbly(hz, sd, seed) {
  const r = seeded(seed)
  const gauss = () => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r())
  let vsync = 0
  let t = 0
  return () => {
    vsync += 1000 / hz
    const next = Math.max(t + 2.5, vsync + gauss() * sd)
    const gap = next - t
    t = next
    return gap
  }
}

test('the Run 3 report: 60.0 fps, 100% on beat, 0% missed never steps down (and the screen reads 60 Hz, not 66)', async () => {
  for (const sd of [0.5, 1, 1.5, 2]) {
    const downs = []
    let maxHz = 0
    const pace = await replay(wobbly(60, sd, 21), 300, (loop) => loop.startAt(1), {
      dpr: 2,
      watch: (step, p, t) => {
        if (step > 1) downs.push(`${(t / 1000).toFixed(0)} s → step ${step}`)
      },
    })
    maxHz = pace.refreshHz
    assert.equal(maxHz, 60, `jitter ${sd} ms: screen reads ${maxHz} Hz`)
    assert.deepEqual(downs, [], `jitter ${sd} ms: never steps down`)
    assert.ok(pace.fps > 59 && pace.fps < 61, `${pace.fps.toFixed(1)} fps`)
    assert.ok(pace.missed < 0.01)
    // an unknown GPU starts at 1.25x, and after a long smooth stretch it may step up to 1.5x
    assert.equal(pace.step, 0, `jitter ${sd} ms: stepped up after the smooth stretch (step ${pace.step})`)
  }
})

test('a true 120 Hz screen: 120 Hz found, every other refresh drawn (60 fps), no step down', async () => {
  const pace = await replay(wobbly(120, 0.3, 4), 120, (loop) => loop.startAt(1), { dpr: 2, watch: (step) => assert.ok(step <= 1, 'no step down') })
  assert.equal(pace.refreshHz, 120)
  assert.equal(pace.divider, 2)
  assert.ok(Math.abs(pace.fps - 60) < 1, `${pace.fps.toFixed(1)} fps`)
})

test('a true 75 Hz screen: 75 Hz found, every other refresh drawn (37.5 fps, never over 60), no step down', async () => {
  const pace = await replay(wobbly(75, 0.3, 8), 120, (loop) => loop.startAt(1), { dpr: 2, watch: (step) => assert.ok(step <= 1, 'no step down') })
  assert.equal(pace.refreshHz, 75)
  assert.equal(pace.divider, 2)
  assert.ok(Math.abs(pace.fps - 37.5) < 1, `${pace.fps.toFixed(1)} fps`)
})

test('screen rates snap to real ones only', async () => {
  globalThis.document = { hidden: false, addEventListener() {} }
  const { snapRate, dividerFor } = await import(`../src/engine/loop.js?snap=${Math.random()}`)
  assert.equal(snapRate(66), 0)
  assert.equal(snapRate(59.4), 60)
  assert.equal(snapRate(143), 144)
  assert.equal(snapRate(74.2), 75)
  assert.deepEqual([60, 61, 75, 90, 100, 120, 144, 165].map((hz) => dividerFor(hz, 60)), [1, 1, 2, 2, 2, 2, 3, 3])
  for (const hz of [48, 50, 60, 72, 75, 90, 100, 120, 144, 165]) assert.ok(hz / dividerFor(hz, 60) <= 60 * 1.05, `${hz} Hz stays at or under 60 fps`)
})

// Run 5: the false step downs (60 fps, 0% missed, yet "low at 0.85x").
test('60 fps with 0% missed plus five 1000 ms stalls over 5 minutes never steps down', async () => {
  const downs = []
  const stallAt = new Set([20, 80, 140, 200, 260].map((s) => s * 60)) // frame numbers (about once a minute)
  const pace = await replay((i) => (stallAt.has(i) ? 1000 : VSYNC), 300, (loop) => loop.startAt(1), {
    dpr: 2,
    watch: (step, p, t) => step > 1 && downs.push(`${(t / 1000).toFixed(0)} s → step ${step}`),
  })
  assert.deepEqual(downs, [])
  assert.ok(pace.stalls >= 5, `the stalls were seen and left out (${pace.stalls})`)
  assert.equal(pace.lastDrop, null)
})

test('long tasks alone never step down: 180 ms ones in seconds back to back, and a loading-like burst', async () => {
  const r = seeded(5)
  const cases = {
    'two 180 ms tasks a second apart': (i) => (i === 300 || i === 360 ? 180 : VSYNC),
    'one 150 to 240 ms task every second for 20 s': (i) => (i > 300 && i < 1500 && i % 60 === 7 ? 150 + r() * 90 : VSYNC),
    'a burst of 60 to 210 ms tasks every 10 frames': (i) => (i > 300 && i < 900 && i % 10 === 0 ? 60 + r() * 150 : VSYNC),
    'a 1000 ms stall and then a 150 ms task': (i) => (i === 300 ? 1000 : i === 340 ? 150 : VSYNC),
  }
  for (const [name, next] of Object.entries(cases)) {
    const pace = await replay(next, 40, (loop) => loop.startAt(1), { dpr: 2, watch: (step) => assert.ok(step <= 1, `${name}: no step down`) })
    assert.equal(pace.step, 1, name)
  }
})

test('nothing is judged while held (loading, the map open), and a real step down says why', async () => {
  const r = seeded(7)
  const slow = () => (r() < 0.38 ? 1 : 2) * VSYNC
  // held for the whole time: never steps, however slow
  let pace = await replay(slow, 15, (loop) => loop.hold('landing'))
  assert.equal(pace.step, 0)
  assert.ok(pace.held)
  // released: the same slow frames step down, and the reason is kept for ?perf
  pace = await replay(slow, 15, (loop) => {
    loop.hold('landing')
    loop.release('landing', 1)
  })
  assert.ok(pace.step >= 1)
  assert.match(pace.lastDrop.why, /missed their beat/)
  assert.ok(pace.lastDrop.at > 0)
  assert.match(pace.lastDrop.from, /^high at /)
})
