// Run 31's tests: THE GATE MACHINES UNLOCK IN ORDER, AND SAY WHEN THEY'RE NOT READY. The "not yet" texts (plain JS);
// then the real World mounted in Node (test/helpers/worldMount.js), the whole game played from a fresh game by the
// player's path: every gate machine aimed at by the real center dot (Interact.jsx) from several approaches, E pressed
// (the real key handler), before its turn the "not yet" card, at its turn its close view and its real clicks (pointer
// events on the canvas, closeView.js bindPicking) until its wall drains; every other step through its own solve (as
// "next step" does). Nothing built, released or uploaded late; the heap check over the new aim check.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

globalThis.self ??= globalThis
const config = (await import('../src/game.config.js')).default
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')

// never an answer: no number of any kind (the gates' settings, bytes, turns), no Ring Lock's name (its letter)
const ANSWERISH = /\d|Ring Lock|\b[01]{4,}\b/

test('Run 31: the "not yet" texts: a gate names where its beam goes, what comes first (the walkthrough\'s next step) and which way; never an answer', async () => {
  const H = await import('../src/progress/hints.js')
  const { STEPS, nextStep } = await import('../src/dev/walkthrough.js')
  const { freshProgress } = await import('../src/progress/progress.js')
  const { FENCED, fenceAt } = await import('../src/levels/gates/fences.js')
  for (const s of STEPS) assert.ok(!ANSWERISH.test(H.stepWhat(s)), `${s.name}: its plain name has no answer (${H.stepWhat(s)})`)
  // at every state the walkthrough passes through, every gate whose turn has not come
  let p = freshProgress()
  let checked = 0
  for (let i = 0; i < 80; i++) {
    const next = nextStep(p)
    if (!next) break
    for (const k of FENCED) {
      const fc = fenceAt(k)
      if (p.sectors[fc.id].state !== 'locked' || p.fences[k].open) continue
      const at = fc.machine.center
      const c = H.notYetFor(p, at.x + 2, at.z + 2, { gate: k })
      assert.equal(c.title, 'not yet')
      assert.equal(c.title, H.NOT_YET)
      assert.ok(c.text.startsWith(`This gate wakes when the beam reaches ${H.GATE_PLACES[k]}. First: ${H.stepWhat(next)}`), c.text)
      assert.match(c.text, /(Head (north|northeast|east|southeast|south|southwest|west|northwest)\.|right here\.)$/)
      assert.ok(!ANSWERISH.test(c.text), `never an answer: ${c.text}`)
      assert.ok(c.text.split(' ').length <= 26, `one plain line: ${c.text}`)
      checked++
    }
    p = next.solve(p)
  }
  assert.ok(checked > 100, `${checked} gate cards checked`)
  // the fresh game's, as the brief has it
  const f = freshProgress()
  const fc = fenceAt('H')
  const sw = STEPS[0].machine().center
  assert.match(H.notYetFor(f, sw.x, sw.z - 40, { gate: 'H' }).text, /^This gate wakes when the beam reaches the honeycomb\. First: the Switchboard\. Head south\.$/)
  assert.match(H.notYetFor(f, sw.x + 1, sw.z, { gate: 'H' }).text, /First: the Switchboard, right here\.$/)
  assert.ok(fc)
  // a hologram, a machine that wakes later
  assert.equal(H.notYetFor(f, 0, 0, H.ASLEEP).text, 'This machine is still asleep. Walk into its light to wake it.')
  assert.match(H.notYetFor(STEPS[0].solve(f), 0, 0, H.LATER).text, /^This machine wakes again later\. First: the Pulley\. Head \w+\.$/)
  // the card's numbers in the config
  const N = config.interact.notYet
  assert.equal(N.seconds, 8)
  assert.ok(N.move > 0 && N.tick > 0 && N.tick <= 0.2 && N.here > 0)
  // the one aim check and the one use: E, a click and a tap all go through them
  const I = read('src/world/Interact.jsx')
  assert.match(I, /if \(!u\.object \|\| !aimable\(u\)\) continue/)
  assert.equal((I.match(/actOn\(/g) ?? []).length, 3, 'the key, the click and the tap: one use')
  assert.match(I, /click\(N\.tick\)/, 'a soft dull tick')
})

// ── THE REAL WORLD, THE PLAYER'S PATH ───────────────────────────────────
async function playerWorld(touch = false) {
  const { mountWorld } = await import('./helpers/worldMount.js')
  const W = await mountWorld({ level: touch ? 'medium' : 'high', touch })
  const live = W.mods.live.live
  const S = W.mods.store
  const usables = W.mods.usables.usables
  const { fenceAt } = await import('../src/levels/gates/fences.js')
  const THREE = W.THREE
  const ray = new THREE.Raycaster()
  // which usable the real dot is on (Interact.jsx calls hover(true) on it, hover(false) when it leaves)
  const H = { cur: null }
  const wrap = () => {
    for (const u of usables) {
      if (u.__w) continue
      u.__w = 1
      const h = u.hover
      u.hover = (on) => {
        if (on) H.cur = u
        else if (H.cur === u) H.cur = null
        h?.(on)
      }
    }
  }
  wrap()
  await W.act(() => (live.started = true))
  const machineUsable = (c) => usables.find((u) => u.object?.parent && Math.hypot(u.object.parent.position.x - c.x, u.object.parent.position.z - c.z) < 0.01)
  const gateUsable = (k) => machineUsable(fenceAt(k).machine.center)
  // stand at (x, z) looking at (tx, ty, tz) (as a player turns to it), a few use checks later
  const aim = async (x, z, tx, ty, tz) => {
    wrap()
    const yaw = Math.atan2(-(tx - x), -(tz - z))
    live.teleport = { x, z, yaw, pitch: 0 }
    await W.frames(2)
    const cam = W.state().camera
    const d = Math.hypot(tx - cam.position.x, tz - cam.position.z)
    live.teleport = { x: live.x, z: live.z, yaw, pitch: (Math.atan2(ty - cam.position.y, d) * 180) / Math.PI }
    await W.frames(8)
  }
  // the dot's line right now hits u's aim within reach?
  const dotHits = (u) => {
    const cam = W.state().camera
    cam.updateMatrixWorld()
    ray.setFromCamera(new THREE.Vector2(0, 0), cam)
    ray.far = config.interact.reach
    const hits = []
    ray.intersectObject(u.object, false, hits)
    return hits.length > 0
  }
  const press = () => W.fire('window', 'keydown', { key: 'e', code: 'KeyE' })
  // out of a close view, the camera eased back (Player.jsx)
  const close = async () => {
    await W.act(() => W.mods.live.setReading(null))
    await W.frames(60)
  }
  return { W, live, S, usables, H, aim, dotHits, press, close, gateUsable, machineUsable, THREE }
}

// a gate machine's close view: its real clicks (pointer events on the canvas at its parts on the screen) by the fewest
// clicks to its answer (its own plan), the mouse's or a finger's; then its jar's beat (Loops' gate)
async function clickGate(E, k, touch) {
  const { W, S } = E
  const { fenceAt } = await import('../src/levels/gates/fences.js')
  const { gatePlan } = await import('../src/world/fenceKits.js')
  const c = fenceAt(k).machine.center
  E.live.reading.since -= 2000 // (the click that brought you in: long past)
  const parts = []
  W.state().scene.traverse((o) => {
    if (!o.isMesh || o.userData.pick === undefined) return
    const wp = new E.THREE.Vector3()
    o.getWorldPosition(wp)
    if (Math.hypot(wp.x - c.x, wp.z - c.z) < 2) parts.push({ o, wp })
  })
  const plan = gatePlan(k, S.getProgress().fences[k].set)
  assert.ok(plan.length > 0, `${k}: a plan`)
  const cam = W.state().camera
  let id = 10
  for (const st of plan) {
    const m = parts.find((q) => q.o.userData.pick === st.pick)
    assert.ok(m, `${k}: its part ${st.pick} under the pointer`)
    cam.updateMatrixWorld()
    const v = m.wp.clone().project(cam)
    const x = ((v.x + 1) / 2) * 1280
    const y = ((1 - v.y) / 2) * 720
    if (touch) {
      const e = { clientX: x, clientY: y, pointerType: 'touch', pointerId: ++id, button: 0 }
      await W.fire('canvas', 'pointerdown', e)
      if (st.dir < 0) await new Promise((r) => setTimeout(r, config.touch.longMs + 30)) // (a long press: a wheel turned back)
      await W.fire('canvas', 'pointerup', e)
    } else await W.fire('canvas', 'pointerdown', { clientX: x, clientY: y, pointerType: 'mouse', pointerId: 1, button: st.dir < 0 ? 2 : 0 })
    await W.frames(8)
  }
  for (let i = 0; i < 900 && !S.getProgress().fences[k].open; i++) await W.frames(1, 1 / 30)
  return plan.length
}

// a gate machine at its turn, by the player's path: approached from several sides, the dot on it first; E; its close
// view; its clicks; its wall drains (its keep out gone)
async function gateAtTurn(E, k, step) {
  const { fenceAt, fenceBlockers } = await import('../src/levels/gates/fences.js')
  const { standFor } = await import('../src/dev/walkthrough.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { live, S, H, W } = E
  await E.close()
  const fc = fenceAt(k)
  const lay = fc.machine
  const c = lay.center
  const u = E.gateUsable(k)
  assert.ok(u, `${k}: its usable`)
  assert.ok(u.enabled() && !u.waiting(), `${k}: usable at its turn`)
  // the approaches: the walkthrough's stand (the branch's side: it faces out of the gate spot) and round its front
  const sf = standFor(step, allObstacles(), S.getProgress())
  const spots = [{ x: sf.x, z: sf.z }]
  for (const a of [-80, -40, 0, 40, 80]) {
    const t = lay.turn + (a * Math.PI) / 180
    spots.push({ x: c.x + Math.sin(t) * 3, z: c.z + Math.cos(t) * 3 })
  }
  let found = 0
  for (const s of spots) {
    await E.aim(s.x, s.z, c.x, c.y + 0.8, c.z)
    if (!E.dotHits(u)) continue
    assert.equal(H.cur, u, `${k}: the dot finds its gate machine first (from ${s.x.toFixed(1)}, ${s.z.toFixed(1)})`)
    found++
  }
  assert.ok(found >= 5, `${k}: found from ${found} of ${spots.length} approaches`)
  // E: its close view, as every machine's
  await E.aim(sf.x, sf.z, c.x, c.y + 0.8, c.z)
  assert.equal(H.cur, u)
  await E.press()
  assert.equal(live.reading?.owner, `gate ${k}`, `${k}: E opens its close view`)
  await W.frames(60)
  await clickGate(E, k, false)
  assert.equal(S.getProgress().fences[k].open, true, `${k}: its real clicks solved it`)
  await W.frames(10)
  const zone = fc.closed
  assert.ok(!fenceBlockers(S.getProgress()).includes(zone), `${k}: its wall is gone from the keep outs`)
  assert.ok(!live.blockers.some((b) => b.wedge === 1 && Math.abs(b.x - zone.x) < 1e-9 && Math.abs(b.z - zone.z) < 1e-9), `${k}: its keep out gone from the world`)
  assert.equal(u.enabled() || u.waiting(), false, `${k}: solved, nothing more to aim at`)
  await E.close()
}

// before its turn: the dot and the ring on it (it is a thing), E shows the "not yet" card (never its close view)
async function gateNotYet(E, k, next) {
  const { fenceAt } = await import('../src/levels/gates/fences.js')
  const { standFor } = await import('../src/dev/walkthrough.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const H = await import('../src/progress/hints.js')
  const { live, S } = E
  const { getCard } = E.W.mods.hintCard
  await E.close()
  const fc = fenceAt(k)
  const c = fc.machine.center
  const u = E.gateUsable(k)
  assert.ok(!u.enabled() && u.waiting(), `${k}: not its turn yet`)
  const sf = standFor({ machine: () => fc.machine }, allObstacles(), S.getProgress())
  await E.aim(sf.x, sf.z, c.x, c.y + 0.8, c.z)
  assert.equal(E.H.cur, u, `${k}: the dot and the ring on it before its turn`)
  await E.press()
  assert.equal(live.reading, null, `${k}: no close view before its turn`)
  const card = getCard()
  assert.ok(card, `${k}: the "not yet" card`)
  assert.equal(card.title, 'not yet')
  assert.equal(card.owner, H.NOT_YET)
  assert.ok(card.text.includes(`the beam reaches ${H.GATE_PLACES[k]}`) && card.text.includes(`First: ${H.stepWhat(next)}`), `${k}: ${card.text}`)
  assert.ok(!ANSWERISH.test(card.text), `${k}: never an answer: ${card.text}`)
  return card
}

test('Run 31: the whole game by the player\'s path in the real World: every gate machine before its turn shows "not yet" (what comes first, which way), at its turn the dot finds it first from every side, E opens its close view, its real clicks solve it and its wall drains; won; nothing built, released or uploaded late', async () => {
  const E = await playerWorld(false)
  const { W, live, S } = E
  const { STEPS, nextStep, standFor } = await import('../src/dev/walkthrough.js')
  const { FENCED } = await import('../src/levels/gates/fences.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { processorLayout } = await import('../src/levels/gateLayout.js')
  const { getCard } = W.mods.hintCard
  const progs = () => W.renderer.info.programs
  const ids0 = new Set(progs().map((p) => p.id))
  const max0 = Math.max(...ids0)
  const tex0 = W.renderer.info.memory.textures
  // a fresh game: every gate machine says "not yet", the Switchboard first
  await W.act(() => S.updateProgress(() => W.mods.progress.freshProgress()))
  await W.frames(5)
  for (const k of FENCED) await gateNotYet(E, k, STEPS[0])
  // the card goes away: after 8 s, or as soon as you move, or at the next E or click
  {
    const card = await gateNotYet(E, 'H', STEPS[0])
    await W.frames(Math.ceil((config.interact.notYet.seconds - 1) * 30), 1 / 30)
    assert.equal(getCard(), card, 'still up after 7 s')
    await W.frames(70, 1 / 30)
    assert.equal(getCard(), null, 'gone after 8 s')
    await gateNotYet(E, 'H', STEPS[0])
    live.teleport = { x: live.x + 1, z: live.z, yaw: live.yaw }
    await W.frames(3)
    assert.equal(getCard(), null, 'gone once you move')
    await gateNotYet(E, 'H', STEPS[0])
    await W.act(() => (globalThis.document.pointerLockElement = {})) // (looking round: a click uses, as Interact.jsx's)
    await E.aim(live.x, live.z, live.x, 0, live.z - 30) // (looking at the open sand)
    await W.fire('document', 'mousedown', { button: 0 })
    await W.act(() => (globalThis.document.pointerLockElement = undefined))
    assert.equal(getCard(), null, 'gone at the next click')
  }
  // the whole game: every step from a fresh game; a gate by the player's path, every other step by its own solve
  let gates = 0
  let other = 0
  for (let i = 0; i < 80; i++) {
    const step = nextStep(S.getProgress())
    if (!step) break
    if (step.fence) {
      await gateAtTurn(E, step.fence, step)
      gates++
      continue
    }
    // the step whose solve gives the next gate its turn: that gate still says "not yet", naming this step
    const after = STEPS[step.n]
    if (after?.fence) await gateNotYet(E, after.fence, step)
    // (Run 31) other machines before their turn: the Switchboard waiting for its second byte, the processor's hologram
    if (step.name === 'The Pulley') {
      const sw = STEPS[0].machine() // (its middle is its panel's)
      const u = E.usables.find((q) => {
        if (!q.notYet || !q.object) return false
        const wp = q.object.getWorldPosition(new E.THREE.Vector3())
        return Math.hypot(wp.x - sw.panel.x, wp.z - sw.panel.z) < 2
      })
      assert.ok(u && !u.enabled() && u.waiting(), 'the Switchboard waits for its second byte')
      const s = standFor(STEPS[0], allObstacles(), S.getProgress())
      await E.close()
      await E.aim(s.x, s.z, sw.panel.x, sw.panel.y + 1.2, sw.panel.z)
      assert.equal(E.H.cur, u, 'the dot on the waiting Switchboard')
      await E.press()
      assert.equal(live.reading, null)
      assert.match(getCard()?.text ?? '', /^This machine wakes again later\. First: the Pulley\. Head \w+\.$/)
    }
    if (step.name === 'The processor') {
      const lay = processorLayout()
      const u = E.machineUsable(lay.center)
      assert.ok(u && !u.enabled() && u.waiting(), 'the processor\'s hologram, not yet walked into')
      await E.close()
      await E.aim(lay.center.x + Math.sin(lay.turn) * 4, lay.center.z + Math.cos(lay.turn) * 4, lay.center.x, lay.center.y + 1, lay.center.z)
      assert.ok(E.dotHits(u) && !S.getProgress().sectors[33].solid, 'the dot on the processor\'s hologram, 4 m off (not walked into)')
      assert.equal(E.H.cur, u)
      await E.press()
      assert.equal(live.reading, null)
      assert.equal(getCard()?.text, 'This machine is still asleep. Walk into its light to wake it.')
    }
    await W.act(() => S.updateProgress((q) => step.solve(q)))
    await W.frames(3)
    other++
  }
  const p = S.getProgress()
  assert.equal(gates, 7, 'all 7 gates by the player\'s path')
  assert.equal(nextStep(p), null, 'every step done')
  assert.equal(p.gate.won, true, 'won')
  assert.ok(FENCED.every((k) => p.fences[k].open), 'every wall drained')
  assert.ok(other >= 40)
  await W.frames(30)
  const late = progs().filter((q) => q.id > max0).map((q) => q.name || 'unnamed')
  assert.deepEqual(late, [], 'no program built after landing')
  assert.deepEqual([...ids0].filter((id) => !progs().some((q) => q.id === id)), [], 'none released')
  assert.ok(W.renderer.info.memory.textures <= tex0, 'nothing uploaded late')
  // the heap check over the new aim check (every usable, 10,000 checks, as Interact.jsx runs it)
  {
    const v8 = await import('node:v8')
    const vm = await import('node:vm')
    v8.setFlagsFromString('--expose-gc')
    v8.setFlagsFromString('--no-concurrent-recompilation') // (as run30's: V8 optimizing on its own thread never skews a reading)
    v8.setFlagsFromString('--no-concurrent-osr')
    const gc = vm.runInNewContext('gc')
    const { aimable } = W.mods.usables
    await W.act(() => S.updateProgress(() => W.mods.progress.freshProgress()))
    await W.frames(5)
    const U = E.usables
    const n = new Int32Array(1)
    const check = () => {
      for (let j = 0; j < U.length; j++) if (aimable(U[j])) n[0]++
    }
    for (let i = 0; i < 50000; i++) check()
    let best = Infinity
    for (let r = 0; r < 5; r++) {
      let alloc = 0
      for (let c = 0; c < 10000; c += 1000) {
        gc()
        const a = process.memoryUsage().heapUsed
        for (let i = 0; i < 1000; i++) check()
        alloc += Math.max(0, process.memoryUsage().heapUsed - a)
      }
      best = Math.min(best, alloc)
    }
    assert.ok(n[0] > 0)
    // (8 kB: the ten readings' own cost, about 0.4 kB each; a single 16 byte number boxed a check would be 160 kB)
    assert.ok(best < 8 * 1024, `the aim check (every usable, ${U.length}) allocates nothing per frame (${(best / 1024).toFixed(1)} kB over 10,000 checks)`)
  }
  await W.unmount()
})
