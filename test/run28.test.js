// Run 28's tests: the spider silent, flying through the sun and the moon, the music as early as the browser allows,
// backing straight out of a close view.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

globalThis.self ??= globalThis
const config = (await import('../src/game.config.js')).default
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')
const code = (f) => read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')

test('Run 28: the spider makes no sound (its whir, its config and its code gone; nothing of it calls the sound code)', async () => {
  for (const f of ['src/world/spider.js', 'src/world/Spider.jsx', 'src/world/spiderParts.js']) {
    assert.ok(!/engine\/sound\.js|whir|chime|click\(|buzz|ring\(/.test(code(f)), `${f}: no sound`)
  }
  assert.equal(config.spider.whir, undefined, 'config.spider.whir gone')
  const snd = await import('../src/engine/sound.js')
  assert.ok(!('whir' in snd), 'sound.js has no whir')
  assert.ok(!/whir/i.test(code('src/engine/sound.js')))
})

test('Run 28: the sun and the moon never stop you: nothing that moves you reads them; flying at the ceiling straight through both orbs\' spots (at many hours) is never slowed; the ceiling there is the same as anywhere', async () => {
  for (const f of ['src/engine/fly.js', 'src/world/Player.jsx', 'src/sectors/obstacles.js', 'src/sectors/jump.js', 'src/levels/finale.js', 'src/engine/backOut.js', 'src/world/useBlockers.js']) {
    assert.ok(!/sky\.js|Sky\.jsx|config\.sky/.test(code(f)), `${f}: never reads the sun or the moon`)
  }
  const { createWalker, stepWalker, ceilingAt } = await import('../src/engine/fly.js')
  const { skyAt } = await import('../src/world/sky.js')
  const F = config.player.fly
  let passes = 0
  for (const hours of [0, 0.25, 0.5, 3, 7.5, 15]) {
    const sky = skyAt(hours * 3600)
    for (const orb of [sky.sun, sky.moon]) {
      // the ceiling over its spot: as anywhere else at that distance (nothing lowers it under an orb)
      assert.equal(ceilingAt(orb.x, orb.z), ceilingAt(orb.z, -orb.x), 'the same ceiling under the orb')
      // fly at the ceiling from 30 m short of its spot straight through and 30 m past it
      const ux = -orb.z / Math.hypot(orb.x, orb.z)
      const uz = orb.x / Math.hypot(orb.x, orb.z)
      const w = createWalker(orb.x - ux * 30, orb.z - uz * 30)
      w.fly = 1
      w.run = 1
      w.alt = ceilingAt(w.x, w.z)
      w.hold = 1
      w.yaw = Math.atan2(-ux, -uz)
      const keys = { f: true, b: false, l: false, r: false, jog: true, fly: true }
      for (let i = 0; i < 30; i++) {
        w.dt = 1 / 30
        stepWalker(w, keys, [])
      }
      let slow = 0
      let nearest = Infinity
      for (let i = 0; i < 30 * 7; i++) {
        const x0 = w.x
        const z0 = w.z
        w.dt = 1 / 30
        stepWalker(w, keys, [])
        const v = Math.hypot(w.x - x0, w.z - z0) * 30
        if (v < config.player.runSpeed * 0.98) slow++
        nearest = Math.min(nearest, Math.hypot(w.x - orb.x, w.z - orb.z))
      }
      assert.equal(slow, 0, `never slowed passing the orb (${hours} h)`)
      assert.ok(nearest < 1, `straight through its spot (${nearest.toFixed(2)} m)`)
      assert.ok(w.alt >= Math.min(F.ceiling, ceilingAt(w.x, w.z)) - 1e-6, 'still at the ceiling')
      passes++
    }
  }
  assert.equal(passes, 12)
})

// a stand-in browser for the music: an AudioContext that starts suspended, an audio element whose play() a blocking
// browser refuses until a gesture, a page that hears gestures
function fakeAudio() {
  const made = []
  class Node {
    constructor() {
      this.outs = []
      this.gain = { value: 1, setValueAtTime() {}, linearRampToValueAtTime: (v, t) => (this.ramp = [v, t]), cancelScheduledValues() {}, exponentialRampToValueAtTime() {} }
    }
    connect(n) {
      this.outs.push(n)
      return n
    }
    disconnect() {}
  }
  class Ctx {
    constructor() {
      this.state = 'suspended'
      this.currentTime = 0
      this.destination = new Node()
      Ctx.last = this
    }
    resume() {
      if (env.activated) this.state = 'running'
    }
    createGain() {
      const n = new Node()
      made.push(n)
      return n
    }
    createMediaElementSource() {
      return new Node()
    }
  }
  const env = { activated: false, plays: 0, refused: 0, audios: [], hidden: false }
  class FakeAudioEl {
    constructor() {
      this.paused = true
      this.on = {}
      env.audios.push(this)
    }
    addEventListener(k, f) {
      ;(this.on[k] ??= []).push(f)
    }
    play() {
      env.plays++
      if (!env.activated) {
        env.refused++
        return Promise.reject(new Error('NotAllowedError'))
      }
      this.paused = false
      for (const f of this.on.playing ?? []) f()
      this.on.playing = []
      return Promise.resolve()
    }
    pause() {
      this.paused = true
    }
  }
  const page = { on: {}, addEventListener: (k, f) => ((page.on[k] ??= []).push(f)), removeEventListener: (k, f) => (page.on[k] = (page.on[k] ?? []).filter((g) => g !== f)) }
  const fire = (k) => {
    env.activated = env.activated || ['pointerdown', 'pointerup', 'mousedown', 'keydown', 'touchend'].includes(k)
    for (const f of page.on[k] ?? []) f({ type: k })
  }
  globalThis.window = globalThis
  globalThis.AudioContext = Ctx
  globalThis.Audio = FakeAudioEl
  globalThis.document = { hidden: false, addEventListener: () => {}, removeEventListener: () => {} }
  const store = new Map()
  globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) }
  return { env, page, fire, made, store }
}

test('Run 28: the music starts the moment the black lifts when the browser allows it, else at the first gesture of any kind (a walking key too), once only; muted, nothing starts', async () => {
  const { live } = await import('../src/engine/live.js')
  // (the stand-ins go again at the end: the World mount below sets up its own browser)
  const keep = ['window', 'AudioContext', 'Audio', 'document', 'localStorage'].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)])
  const restore = () => {
    for (const [k, d] of keep) {
      if (d) Object.defineProperty(globalThis, k, d)
      else delete globalThis[k]
    }
    live.started = false
  }
  try {
  // 1. a browser that allows sound at landing (a gesture already given: it lets the page play)
  {
    const f = fakeAudio()
    f.env.activated = true
    live.started = false
    const snd = await import('../src/engine/sound.js?allowed')
    const off = snd.listenForMusic(f.page)
    snd.startMusic() // (under the black: nothing)
    assert.equal(f.env.audios.length, 0, 'nothing under the black')
    live.started = true
    snd.startMusic() // App.jsx onWorldReady: the black lifts
    assert.equal(f.env.audios.length, 1)
    assert.equal(f.env.audios[0].paused, false, 'playing at landing')
    assert.deepEqual(snd.music.gain.ramp, [config.sound.music.volume, config.sound.music.fadeSeconds], 'the same soft fade')
    const plays = f.env.plays
    f.fire('keydown')
    f.fire('pointerdown')
    assert.equal(f.env.audios.length, 1, 'never a second copy')
    assert.equal(f.env.plays, plays, 'a playing one is left alone')
    off()
  }
  // 2. a browser that blocks sound until a gesture: the try at landing is refused, the first key (W, walking) starts it
  {
    const f = fakeAudio()
    live.started = false
    const snd = await import('../src/engine/sound.js?blocked')
    const off = snd.listenForMusic(f.page)
    for (const k of snd.MUSIC_GESTURES) assert.ok(f.page.on[k]?.length === 1, `listens for ${k} on the whole page`)
    live.started = true
    snd.startMusic()
    assert.equal(f.env.refused, 1, 'the try at landing refused')
    assert.equal(f.env.audios[0].paused, true)
    f.fire('wheel') // (not leave to play in a browser: it tries, refused again)
    f.fire('keydown') // a walking key
    assert.equal(f.env.audios[0].paused, false, 'the first key started it')
    assert.equal(f.env.audios.length, 1, 'one element only')
    f.fire('pointerdown')
    f.fire('keydown')
    assert.equal(f.env.audios.length, 1)
    off()
    for (const k of snd.MUSIC_GESTURES) assert.equal(f.page.on[k].length, 0)
  }
  // 3. muted: nothing starts, not at landing and not at a gesture
  {
    const f = fakeAudio()
    f.store.set(config.sound.mute.key, '1')
    f.env.activated = true
    live.started = true
    const snd = await import('../src/engine/sound.js?muted')
    const off = snd.listenForMusic(f.page)
    snd.startMusic()
    f.fire('keydown')
    f.fire('pointerdown')
    assert.equal(f.env.audios.length, 0, 'muted: no music, nothing downloads')
    off()
  }
  } finally {
    restore()
  }
  // App.jsx: the try at landing, the listeners from the start
  const app = read('src/App.jsx')
  assert.match(app, /setPhase\('world'\)\n\s+startMusic\(\)/)
  assert.match(app, /useEffect\(\(\) => listenForMusic\(window\), \[\]\)/)
})

test('Run 28: every close view (every puzzle, every gate machine, the cradle, the processor, the stones, the Workbench, the jar\'s note) backs straight out along its line to free sand about 2.6 m in front of its machine, facing it; the real Player puts you there; the glide in unchanged', async () => {
  const { mountWorld } = await import('./helpers/worldMount.js')
  const { backOutSpot } = await import('../src/engine/backOut.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { fenceBlockers, insideBlocker } = await import('../src/levels/gates/fences.js')
  const { jarReading } = await import('../src/levels/finale.js')
  const B = config.player.backOut
  const W = await mountWorld({ level: 'high' })
  const live = W.mods.live.live
  const { setReading } = W.mods.live
  const S = W.mods.store
  const P = W.mods.progress
  // everything open, every wall drained (a walled lesson's close view is reached only once its wall is gone)
  const { FENCED } = await import('../src/levels/gates/fences.js')
  await W.act(() => S.updateProgress((p) => FENCED.reduce((q, k) => P.openFence(q, k), P.unlockAll(p))))
  await W.frames(20)
  const views = []
  for (const owner of W.mods.cheats.cheatOwners()) {
    const e = W.mods.cheats.cheatOf(owner)
    await W.act(() => setReading(null))
    await W.act(() => e.open?.())
    if (live.reading) views.push({ owner, r: { ...live.reading } })
  }
  views.push({ owner: 'the jar\'s note', r: jarReading(0) })
  await W.act(() => setReading(null))
  await W.frames(40)
  assert.ok(views.length >= 40, `${views.length} close views`)
  const col = { x: 0, z: 0, r: config.world.gate.radius + config.player.gateClearance }
  const obs = [col, ...allObstacles(), ...fenceBlockers(S.getProgress())]
  const bad = []
  for (const { owner, r } of views) {
    const s = backOutSpot(r, obs)
    const free = !obs.some((o) => insideBlocker(o, s.x, s.z, B.clear - 1e-6))
    // facing it (its look point straight ahead), on its line (out past the look point toward where the view's camera stood)
    const want = Math.atan2(-(r.lookX - s.x), -(r.lookZ - s.z))
    let da = want - s.yaw
    da -= Math.round(da / (2 * Math.PI)) * 2 * Math.PI
    const lx = r.x - r.lookX
    const lz = r.z - r.lookZ
    const ll = Math.hypot(lx, lz) || 1
    const off = Math.abs(((s.x - r.lookX) * lz - (s.z - r.lookZ) * lx) / ll)
    const d = Math.hypot(s.x - r.lookX, s.z - r.lookZ)
    if (!free || Math.abs(da) > 1e-6 || off > 0.05 || d < B.distance - 1e-6 || d > B.far + 0.3) bad.push({ owner, free, da, off: off.toFixed(2), d: d.toFixed(2) })
  }
  assert.deepEqual(bad, [], 'every close view backs out to free sand on its own line, facing its machine')
  // the real Player: in, out, and you stand there facing it (a dozen views, the jar's note among them)
  const pick = views.filter((_, i) => i % Math.ceil(views.length / 12) === 0)
  let checked = 0
  for (const { owner, r } of pick) {
    live.teleport = { x: r.x + 3, z: r.z + 3, yaw: 0 }
    await W.frames(3)
    await W.act(() => setReading({ ...r, since: 0 }))
    await W.frames(50)
    await W.act(() => setReading(null))
    await W.frames(60)
    const s = backOutSpot(r, live.blockers)
    assert.ok(Math.hypot(live.x - s.x, live.z - s.z) < 1e-6, `${owner}: you stand where it backs out to`)
    const want = Math.atan2(-(r.lookX - live.x), -(r.lookZ - live.z))
    let da = want - live.yaw
    da -= Math.round(da / (2 * Math.PI)) * 2 * Math.PI
    assert.ok(Math.abs(da) < 1e-6, `${owner}: facing its machine`)
    assert.ok(!obs.some((o) => insideBlocker(o, live.x, live.z, 0.1)), `${owner}: on free sand`)
    checked++
  }
  assert.ok(checked >= 10)
  // a jump during a close view (the dev tools' next step) wins: you stand where it put you
  const r = views[0].r
  await W.act(() => setReading({ ...r, since: 0 }))
  await W.frames(30)
  await W.act(() => {
    setReading(null)
    live.teleport = { x: 10, z: 190, yaw: 0 }
  })
  await W.frames(5)
  assert.ok(Math.hypot(live.x - 10, live.z - 190) < 1e-6, 'a jump is never overridden')
  // the glide in: unchanged (the camera still eases to the view's pose)
  assert.match(read('src/world/Player.jsx'), /cam\.position\.lerp\(v\.tmp, rd\)/)
  await W.unmount()
})
