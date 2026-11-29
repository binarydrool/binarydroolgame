// Run 31 on THE TOUCH PATH: the real World mounted in Node as a phone (its own test process: the touch switch,
// engine/touch.js TOUCH, is decided at load). Every gate machine: before its turn a tap on it shows the "not yet" card;
// at its turn a tap opens its close view and taps on its parts (closeView.js bindPicking's touch path: a tap, a long
// press turning a drum back) solve it; the whole game to won; nothing built, released or uploaded late.
import { test } from 'node:test'
import assert from 'node:assert/strict'

globalThis.window ??= globalThis
globalThis.matchMedia = (q) => ({ matches: q === '(pointer: coarse)', addEventListener() {}, removeEventListener() {} })
Object.defineProperty(globalThis, 'navigator', { value: { maxTouchPoints: 5, userAgent: 'a phone', hardwareConcurrency: 4 }, configurable: true, writable: true })

test('Run 31 (touch): a tap on a gate machine before its turn shows "not yet" (never its close view); at its turn a tap opens it and taps solve it; the whole game to won; nothing late', async () => {
  const config = (await import('../src/game.config.js')).default
  const { mountWorld } = await import('./helpers/worldMount.js')
  const { STEPS, nextStep, standFor } = await import('../src/dev/walkthrough.js')
  const { FENCED, fenceAt } = await import('../src/levels/gates/fences.js')
  const { gatePlan } = await import('../src/world/fenceKits.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const H = await import('../src/progress/hints.js')
  const W = await mountWorld({ level: 'medium', touch: true })
  assert.equal(W.mods.touch.TOUCH, true, 'the touch path')
  const live = W.mods.live.live
  const S = W.mods.store
  const { getCard } = W.mods.hintCard
  const THREE = W.THREE
  const progs = () => W.renderer.info.programs
  const max0 = Math.max(...progs().map((p) => p.id))
  const tex0 = W.renderer.info.memory.textures
  await W.act(() => (live.started = true))
  await W.frames(10)
  assert.equal(typeof live.tapUse, 'function')
  // stand in front of gate k's machine, looking at it (as a drag turns you), then a tap in the middle of the screen
  const tapGate = async (k) => {
    await W.act(() => W.mods.live.setReading(null))
    await W.frames(60)
    const fc = fenceAt(k)
    const c = fc.machine.center
    const s = standFor({ machine: () => fc.machine }, allObstacles(), S.getProgress())
    const yaw = Math.atan2(-(c.x - s.x), -(c.z - s.z))
    live.teleport = { x: s.x, z: s.z, yaw, pitch: 0 }
    await W.frames(2)
    const cam = W.state().camera
    const d = Math.hypot(c.x - cam.position.x, c.z - cam.position.z)
    live.teleport = { x: live.x, z: live.z, yaw, pitch: (Math.atan2(c.y + 0.8 - cam.position.y, d) * 180) / Math.PI }
    await W.frames(4)
    await W.act(() => live.tapUse(640 + 9, 360 - 7)) // (a finger is never exact)
  }
  const notYet = async (k, next) => {
    await tapGate(k)
    assert.equal(live.reading, null, `${k}: no close view before its turn`)
    const card = getCard()
    assert.equal(card?.title, 'not yet', `${k}: the "not yet" card on a tap`)
    assert.ok(card.text.includes(`First: ${H.stepWhat(next)}`), card.text)
    assert.ok(!/\d|Ring Lock/.test(card.text), card.text)
  }
  await W.act(() => S.updateProgress(() => W.mods.progress.freshProgress()))
  await W.frames(5)
  for (const k of FENCED) await notYet(k, STEPS[0])
  let gates = 0
  for (let i = 0; i < 80; i++) {
    const step = nextStep(S.getProgress())
    if (!step) break
    if (!step.fence) {
      if (STEPS[step.n]?.fence) await notYet(STEPS[step.n].fence, step)
      await W.act(() => S.updateProgress((q) => step.solve(q)))
      await W.frames(3)
      continue
    }
    const k = step.fence
    await tapGate(k)
    assert.equal(live.reading?.owner, `gate ${k}`, `${k}: a tap opens its close view at its turn`)
    await W.frames(60)
    live.reading.since -= 2000
    const c = fenceAt(k).machine.center
    const parts = []
    W.state().scene.traverse((o) => {
      if (!o.isMesh || o.userData.pick === undefined) return
      const wp = new THREE.Vector3()
      o.getWorldPosition(wp)
      if (Math.hypot(wp.x - c.x, wp.z - c.z) < 2) parts.push({ o, wp })
    })
    let id = 100
    for (const st of gatePlan(k, S.getProgress().fences[k].set)) {
      const m = parts.find((q) => q.o.userData.pick === st.pick)
      const cam = W.state().camera
      cam.updateMatrixWorld()
      const v = m.wp.clone().project(cam)
      const e = { clientX: ((v.x + 1) / 2) * 1280 + 4, clientY: ((1 - v.y) / 2) * 720 - 3, pointerType: 'touch', pointerId: ++id, button: 0 }
      await W.fire('canvas', 'pointerdown', e)
      if (st.dir < 0) await new Promise((r) => setTimeout(r, config.touch.longMs + 40)) // (a long press turns a drum back)
      await W.fire('canvas', 'pointerup', e)
      await W.frames(8)
    }
    for (let j = 0; j < 900 && !S.getProgress().fences[k].open; j++) await W.frames(1, 1 / 30)
    assert.equal(S.getProgress().fences[k].open, true, `${k}: taps solved it`)
    gates++
  }
  assert.equal(gates, 7)
  assert.equal(nextStep(S.getProgress()), null)
  assert.equal(S.getProgress().gate.won, true, 'won')
  await W.frames(20)
  assert.deepEqual(progs().filter((p) => p.id > max0).map((p) => p.name || 'unnamed'), [], 'no program built late on the touch path')
  assert.ok(W.renderer.info.memory.textures <= tex0, 'nothing uploaded late')
  await W.unmount()
})
