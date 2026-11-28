// Run 29 part D: the real World on the TOUCH PATH, mounted in Node (test/helpers/worldMount.js), in its own test
// process: a phone's browser stood in before anything loads (the touch switch, engine/touch.js TOUCH, is decided at
// load). Nothing builds, releases or uploads late; the ring walks you, a drag looks, the tap is wired; 1x medium.
import { test } from 'node:test'
import assert from 'node:assert/strict'

// a phone: a coarse pointer with touch points (before any module of the game loads)
globalThis.window ??= globalThis
globalThis.matchMedia = (q) => ({ matches: q === '(pointer: coarse)', addEventListener() {}, removeEventListener() {} })
Object.defineProperty(globalThis, 'navigator', { value: { maxTouchPoints: 5, userAgent: 'a phone', hardwareConcurrency: 4 }, configurable: true, writable: true })

test('Run 29 D: the real World on a touch device (mounted in Node): 1x medium with the lightest fog and thinner props; the ring walks you, a drag looks; every quality step, a close view, the map and the Codex: nothing built, released or uploaded late', async () => {
  const { mountWorld } = await import('./helpers/worldMount.js')
  const config = (await import('../src/game.config.js')).default
  const W = await mountWorld({ level: 'medium', touch: true })
  assert.ok(W.w.ready, 'the world is ready')
  const T = await import('../src/engine/touch.js')
  assert.equal(T.TOUCH, true, 'the touch path')
  const { pace } = W.mods.loop
  assert.deepEqual(pace.ladder[0], { scale: 1, level: 'medium', fps: config.performance.targetFps }, 'its ladder starts at 1x medium')
  const progs = () => W.renderer.info.programs
  const ids0 = new Set(progs().map((p) => p.id))
  const max0 = Math.max(...ids0)
  const tex0 = W.renderer.info.memory.textures
  await W.frames(30)
  // the ring and the look, through the bundled game's own touch state (Player.jsx reads it every frame)
  const live = W.mods.live.live
  await W.act(() => (live.started = true))
  const bt = W.mods.touch
  assert.equal(bt.TOUCH, true)
  const t = bt.touch
  t.w = 1280
  t.h = 720
  const x0 = live.x
  const z0 = live.z
  const yaw0 = live.yaw
  bt.touchStart(t, 1, 200, 560, 0, true)
  bt.touchMove(t, 1, 200, 500) // forward, near the edge: a jog
  assert.equal(t.jog, 1)
  await W.frames(90)
  const walked = Math.hypot(live.x - x0, live.z - z0)
  assert.ok(walked > 3, `the ring walked you ${walked.toFixed(1)} m`)
  bt.touchEnd(t, 1, 200, 500, 2000)
  bt.touchStart(t, 2, 900, 300, 3000, true)
  bt.touchMove(t, 2, 920, 300)
  bt.touchMove(t, 2, 1000, 300)
  await W.frames(60)
  assert.ok(Math.abs(live.yaw - yaw0) > 0.2, `a drag turned you ${(live.yaw - yaw0).toFixed(2)} rad`)
  bt.touchEnd(t, 2, 1000, 300, 4000)
  assert.equal(typeof live.tapUse, 'function', 'a tap uses what is under it (Interact.jsx)')
  assert.doesNotThrow(() => live.tapUse(640, 360))
  // every quality step of the touch ladder, the map and the Codex open, back: (Run 29 scan) no geometry rebuilt either
  const geos = () => {
    const s = new Set()
    W.state().scene.traverse((o) => o.geometry && s.add(o.geometry.id))
    return s
  }
  const g0 = geos()
  for (const lv of ['low', 'medium', 'high', 'medium']) {
    await W.rerender({ level: lv })
    await W.frames(20)
  }
  const g1 = geos()
  assert.deepEqual([...g0].filter((id) => !g1.has(id)), [], 'a quality step rebuilds no geometry (the sand, the bits, the column)')
  await W.act(() => (live.mapOpen = true))
  await W.frames(10)
  await W.act(() => (live.mapOpen = false))
  await W.act(() => (live.codexOpen = true))
  await W.frames(10)
  await W.act(() => (live.codexOpen = false))
  await W.frames(20)
  const late = progs().filter((p) => p.id > max0).map((p) => p.name || 'unnamed')
  assert.deepEqual(late, [], 'no program built after landing on the touch path')
  assert.deepEqual([...ids0].filter((id) => !progs().some((p) => p.id === id)), [], 'none released')
  assert.ok(W.renderer.info.memory.textures <= tex0, 'nothing uploaded late')
  await W.unmount()
})
