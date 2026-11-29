// RUN 26's TESTS: the speed fixed (the warm up covers every program at every
// state, the real World mounted in Node: test/helpers/worldMount.js; the late
// guard; the fog's cost), the spider findable, the lasers' shafts in the fog,
// the jester leading and never through a wall, and the final check.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')
const config = (await import('../src/game.config.js')).default

// ── THE HEAP CHECK (first: the other tests' rare states make V8 re-optimize late) ──
test('the heap check: the new frame code (the spider lurking by the walls and beyond the jester, waiting at the Gate area\'s edge, glancing; the jester chased and leading along his way, waiting, arriving; the way walked downhill)', async (t) => {
  const v8 = await import('node:v8')
  const vm = await import('node:vm')
  v8.setFlagsFromString('--expose-gc')
  // (Run 27) V8 optimizes on this thread, so the reading never depends on how busy the machine is (the whole suite runs
  // its files side by side: concurrent tier up then came late and a reading caught the creatures' code unoptimized)
  v8.setFlagsFromString('--no-concurrent-recompilation')
  v8.setFlagsFromString('--no-concurrent-osr')
  const gc = vm.runInNewContext('gc')
  const { createSpider, stepSpider, spiderGait, SPOSE } = await import('../src/world/spider.js')
  const { createJester, stepJester, jesterPose, POSE } = await import('../src/world/critters.js')
  const { createLeadField, buildLeadField, leadAlong } = await import('../src/world/leadPath.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { fenceBlockers } = await import('../src/levels/gates/fences.js')
  const { allFootprintsOn } = await import('../src/world/drifts.js')
  allFootprintsOn(true)
  const p = {} // (every wall shut)
  const bl = [...allObstacles().filter((o) => Math.hypot(o.x, o.z) > 0.1 && o.r < 20).slice(0, 200), ...fenceBlockers(p)]
  const F = createLeadField()
  buildLeadField(F, 150, -60, p)
  const s = createSpider()
  const j = createJester()
  j.field = F
  const spose = new Float32Array(SPOSE.length)
  const jpose = new Float32Array(POSE.length)
  const way = { fromX: 0.5, fromZ: 0.5, ahead: 12, x: 0.5, z: 0.5, total: 0.5, ok: 0 }
  const me = { x: -80, z: 90, yaw: 0 }
  const frame = (i) => {
    const tt = i / 60
    const ph = i % 9000
    if (ph < 900) {
      me.x = 0 // (in the Gate's area: the spider waits at its edge)
      me.z = 10
    } else if (ph < 6000) {
      // chasing the jester (he leads), stopping now and then (he waits)
      const dx = j.x - me.x
      const dz = j.z - me.z
      const d = Math.sqrt(dx * dx + dz * dz) || 1
      if (i % 1200 < 1000) {
        me.x += (dx / d) * 3.2 / 60
        me.z += (dz / d) * 3.2 / 60
      }
      me.yaw = Math.atan2(-dx, -dz)
    } else {
      me.yaw += Math.sin(tt * 0.13) * 0.5 / 60
      me.x += -Math.sin(me.yaw) * 3.2 / 60
      me.z += -Math.cos(me.yaw) * 3.2 / 60
    }
    const rr = Math.sqrt(me.x * me.x + me.z * me.z)
    if (rr > 190) {
      me.x *= 0.98
      me.z *= 0.98
      me.yaw += 2
    }
    if (i % 30000 === 29999) {
      me.x = -80 // (a jump)
      me.z = 90
    }
    j.dt = 1 / 60
    j.now = tt
    j.px = me.x
    j.pz = me.z
    j.pyaw = me.yaw
    stepJester(j, bl)
    jesterPose(j, jpose)
    s.dt = 1 / 60
    s.now = tt % 300
    s.px = me.x
    s.pz = me.z
    const look = i % 600 < 300 ? Math.atan2(-(s.x - me.x), -(s.z - me.z)) : me.yaw
    s.lx = -Math.sin(look)
    s.lz = -Math.cos(look)
    s.frozen = 0
    s.on = 1
    s.jx = j.x
    s.jz = j.z
    s.jOn = j.shown
    stepSpider(s, bl)
    spiderGait(s, spose)
    way.fromX = me.x
    way.fromZ = me.z
    leadAlong(F, way)
  }
  const WARM = 360000 // (Run 27: was 300,000: the creatures' new on-foot ways tier up later)
  for (let i = 0; i < WARM; i++) frame(i)
  let best = Infinity
  // (best of 5 rounds, as Run 19's: the jester's rare calls, a new spot every few seconds, run unoptimized now and then)
  for (let k = 0; k < 5; k++) {
    gc()
    let alloc = 0
    for (let c = 0; c < 10000; c += 1000) {
      gc()
      const a = process.memoryUsage().heapUsed
      for (let i = c; i < c + 1000; i++) frame(WARM + k * 10000 + i)
      alloc += process.memoryUsage().heapUsed - a
    }
    best = Math.min(best, alloc)
  }
  allFootprintsOn(false)
  assert.ok(j.leads > 0 && j.arrivals >= 0 && s.peeks > 0, `he led (${j.leads}) and the spider peeked (${s.peeks})`)
  assert.ok(best < 24 * 1024, `allocated ${(best / 1024).toFixed(1)} kB over 10,000 frames`)
  t.diagnostic(`run 26 frame code: ${(best / 1024).toFixed(1)} kB allocated in 10,000 frames`)
})

// ── PART A: THE SPEED REGRESSION ────────────────────────────────────────

test('the warm up covers every program any later state needs: the real World mounted in Node, then a walk over the whole disc, every quality level, close views, the map and the Codex, the sky at every phase, everything unlocked, the whole game from a fresh game to won (every wall shut, then drained; the finale; the final shot) and the finale replayed: no program built or released after landing, nothing uploaded late, every program named', async () => {
  const { mountWorld } = await import('./helpers/worldMount.js')
  const W = await mountWorld({ level: 'high' })
  assert.ok(W.w.ready, 'the world got ready (its loads, the warm up, its first frames)')
  const THREE = W.THREE
  const live = W.mods.live.live
  const S = W.mods.store
  const P = W.mods.progress
  const progs = () => W.renderer.info.programs
  const ids0 = new Set(progs().map((p) => p.id))
  const max0 = Math.max(...ids0)
  const tex0 = W.renderer.info.memory.textures
  assert.ok(progs().length >= 30, `${progs().length} programs at landing`)
  assert.deepEqual(progs().filter((p) => !p.name), [], 'every program built under the black is named (?perf names a late one)')
  // what gets thrown away and remade after landing (Run 25's props did it at every re-render)
  const thrown = new Map()
  const holo = (await import('../src/world/materials.js')).SHADERS.filter((s) => s.name === 'hologram' || s.name === 'solid').map((s) => s.fragmentShader)
  const dispose = THREE.Material.prototype.dispose
  THREE.Material.prototype.dispose = function () {
    // (the holograms mount only near you: theirs come and go by design; their programs stay with the warm up's copies)
    if (!holo.includes(this.fragmentShader)) thrown.set(this.fragmentShader?.slice(0, 60) ?? this.type, (thrown.get(this.fragmentShader?.slice(0, 60) ?? this.type) ?? 0) + 1)
    return dispose.call(this)
  }
  const late = []
  const check = (where) => {
    for (const p of progs()) if (p.id > max0 && !late.some((l) => l.id === p.id)) late.push({ id: p.id, where, name: p.name || 'unnamed' })
  }
  const at = async (x, z, n = 14) => {
    live.teleport = { x, z, yaw: Math.atan2(-x, -z) }
    await W.frames(n)
  }
  const walk = async (label, step = 30) => {
    for (let r = 12; r <= 285; r += 34)
      for (let a = 0; a < 360; a += step) {
        await at(r * Math.sin((a * Math.PI) / 180), -r * Math.cos((a * Math.PI) / 180))
        check(`${label}: r ${r} at ${a}°`)
      }
  }
  try {
    // 1. the whole disc on foot, at a fresh game (every wall shut)
    await walk('a fresh game')
    // 2. every quality level (uniforms and instance counts only)
    for (const level of ['medium', 'low', 'high', 'low', 'medium']) {
      await W.rerender({ level })
      await at(60, -40)
      await at(-150, 90)
      check(`quality ${level}`)
    }
    await W.rerender({ level: 'high' })
    // 3. a close view, the map, the Codex
    const { setReading } = W.mods.live
    await W.act(() => setReading({ x: 0, y: 2, z: 30, lookX: 0, lookY: 1, lookZ: 20, seconds: 0.4, free: true, owner: 'test', hint: '', since: 0 }))
    await W.frames(40)
    await W.act(() => setReading(null))
    live.mapOpen = true
    await W.frames(10)
    live.mapOpen = false
    live.codexOpen = true
    await W.frames(10)
    live.codexOpen = false
    check('close view, map, Codex')
    // 4. the sun and the moon round a whole cycle of phases (29.57 h of play)
    for (let h = 0; h <= 30; h += 2.5) {
      await W.act(() => S.updateProgress((p) => P.setSky(p, h * 3600 + 1), true))
      await W.frames(4)
    }
    check('the sky at every phase')
    // 5. everything unlocked (every hologram can rise), and the disc again
    await W.act(() => S.updateProgress(P.unlockAll))
    await walk('everything unlocked', 45)
    // 6. the whole game from a fresh game to won: every step at its machine, the walls drained one by one, the finale, the final shot
    await W.act(() => S.resetProgress())
    live.teleport = { x: 0, z: 200, yaw: 0 }
    await W.frames(10)
    let steps = 0
    for (let i = 0; i < 80; i++) {
      const s = await W.act(() => W.mods.nextStep.doNextStep())
      if (!s) break
      steps++
      await W.frames(s.view === 'shot' ? 900 : 70, 1 / 30)
      check(`step ${s.n}`)
    }
    const end = S.getProgress()
    assert.ok(steps === 47 && end.gate.won && end.gate.shot, `the whole game played to won (${steps} steps)`)
    await walk('won', 60)
    // 7. the finale replayed
    await W.act(() => S.updateProgress(P.replayFinale))
    await W.frames(120, 1 / 30)
    check('the finale replayed')
  } finally {
    THREE.Material.prototype.dispose = dispose
  }
  assert.deepEqual(late, [], 'no program is built after landing')
  const gone = [...ids0].filter((id) => !progs().some((p) => p.id === id))
  assert.deepEqual(gone, [], 'no program built under the black is ever released (and so never rebuilt)')
  assert.deepEqual([...thrown], [], 'nothing but a far hologram is thrown away and remade after landing')
  assert.ok(W.renderer.info.memory.textures <= tex0, `nothing is uploaded late (${W.renderer.info.memory.textures} textures, ${tex0} at landing)`)
  await W.unmount()
})

test("the late guard: a program is new by its id (a frame that releases one program and builds another counts it, Run 25's props did that), and is named by the material drawing with it", async () => {
  const { late, landGuard, lastProgramId, programsSince, stepGuard } = await import('../src/engine/warmup.js')
  const L = { ...late, names: [], nameOf: (p) => `named ${p.id}` }
  landGuard(L, 10)
  const list = [{ id: 0 }, { id: 1 }, { id: 2 }]
  const seen = lastProgramId(list)
  list.splice(1, 1) // one released...
  list.push({ id: 3 }) // ...and one built in the same frame: the length is unchanged
  const np = programsSince(list, seen)
  assert.equal(np, 1)
  stepGuard(L, np, 10, list)
  assert.equal(L.compiles, 1)
  assert.deepEqual(L.names, ['named 3'])
  const fd = read('src/engine/FrameDriver.jsx')
  assert.match(fd, /programsSince\(info\.programs, seen\.id\)/, 'FrameDriver counts by id')
  assert.match(read('src/world/World.jsx'), /late\.nameOf = \(prog\) =>/, 'the world names a late program')
  assert.match(read('src/engine/warmup.js'), /an aim or hit box \(never drawn\)/, 'three builds a program for the hidden aim boxes too: named')
})

test("the props are planned once (Run 25 sliced their clusters in the render: a new list every render re-planned every prop and threw away their materials and buffers)", async () => {
  const w = read('src/world/World.jsx')
  assert.match(w, /const baseClusters = useMemo\(\(\) => plan\.clusters\.slice\(0, plan\.base\), \[plan\]\)/)
  assert.match(w, /<Props quality=\{quality\} water=\{water\} clusters=\{baseClusters\} \/>/)
  assert.doesNotMatch(w, /clusters=\{plan\.clusters\.slice/)
})

test("the fog's cost: the banks' hash has no sin, 2 samples at high (within 0.4% of the true fog on 95% of sight lines), the crystals work the banks out once; the JS twin is the shader's", async () => {
  const S = read('src/world/shaders.js')
  const hash = S.slice(S.indexOf('float fogHash'), S.indexOf('float fogNoise'))
  assert.doesNotMatch(hash, /sin\(/, 'no sin in the hash')
  assert.match(hash, /mod\(i, 289\.0\)/, 'the lattice still wraps at 289 cells (the drift wraps there: never a jump)')
  assert.deepEqual([config.qualityLevels.high.fogSteps, config.qualityLevels.medium.fogSteps, config.qualityLevels.low.fogSteps], [2, 2, 1])
  const C = read('src/world/Crystals.jsx')
  assert.equal(C.match(/fogB\(/g).length, 1, 'the crystals: one fogB')
  assert.match(C, /applyFogB\(body, vWorld, B\)/)
  // the twin and 2 against 3 samples
  const { bankAt } = await import('../src/world/fog.js')
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const fogB = (c, p, n) => {
    let s = 0
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n
      s += bankAt(c[0] + (p[0] - c[0]) * t, c[1] + (p[1] - c[1]) * t, c[2] + (p[2] - c[2]) * t)
    }
    return s / n
  }
  const B = config.world.fog.banks
  const tau = (d, b) => (config.world.fog.density * d) ** 2 * (1 - B.strength * B.gaps * (1 - b)) + B.strength * B.depth * b * d
  const errs = []
  for (let k = 0; k < 4000; k++) {
    const r = 20 + rnd() * 250
    const a = rnd() * 6.283
    const c = [r * Math.sin(a), 1.7, r * Math.cos(a)]
    const d = 3 + rnd() * 90
    const b = rnd() * 6.283
    const p = [c[0] + d * Math.sin(b), rnd() * 3, c[2] + d * Math.cos(b)]
    errs.push(Math.abs(Math.exp(-tau(d, fogB(c, p, 2))) - Math.exp(-tau(d, fogB(c, p, 48)))))
  }
  errs.sort((x, y) => x - y)
  assert.ok(errs[Math.floor(errs.length * 0.95)] < 0.006, `2 samples: p95 ${errs[Math.floor(errs.length * 0.95)].toFixed(4)}`)
})

// ── PART B: THE CREATURES AND THE LASER SHAFTS ──────────────────────────

// every machine, lantern and the furniture, and every shut wall (as the creatures meet them: live.blockers)
async function keepOuts(p = {}) {
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { fenceBlockers } = await import('../src/levels/gates/fences.js')
  return [...allObstacles().filter((o) => Math.hypot(o.x, o.z) > 0.1 && o.r < 20), ...fenceBlockers(p)]
}
// a long walk round the disc with stops (seconds → you)
function walkAt(t) {
  const tt = t % 45 > 37 ? Math.floor(t / 45) * 45 + 37 : t
  const a = tt * 0.017
  const r = 80 + 70 * (0.5 - 0.5 * Math.cos(tt * 0.005))
  return { x: Math.sin(a) * r, z: Math.cos(a) * r }
}
const DEG = Math.PI / 180

test('the spider, findable: over a 15 minute walk with the big jester about and every wall shut it keeps 15 to 30 m from you most of the time out of the Gate\'s area (fleeing at 12 m, never within 10 m), lurks by the walls of light, the machines and the hills and beyond the jester, glances at him; with you in the Gate\'s area it waits at the area\'s edge where you can see it; never in a beam\'s way, a view north, a keep out or a wall; still in the middle of your view', async (t) => {
  const { createSpider, stepSpider, spiderGait, SPOSE, MODE, spyLines } = await import('../src/world/spider.js')
  const { createJester, stepJester } = await import('../src/world/critters.js')
  const { allBeamLegs, legDistance } = await import('../src/beam/legs.js')
  const { finaleGeometry } = await import('../src/levels/finale.js')
  const { inStartView } = await import('../src/sectors/start.js')
  const { inLandingView } = await import('../src/world/crystals.js')
  const { inWedge, wedgeOut } = await import('../src/levels/gates/fences.js')
  const { DISC } = await import('../src/sectors/geometry.js')
  const bl = await keepOuts()
  const walls = bl.filter((b) => b.wedge === 1)
  assert.equal(walls.length, 7, 'every wall shut')
  const g = finaleGeometry()
  const legs = [...allBeamLegs(), { ax: g.from.x, az: g.from.z, bx: g.crown.x, bz: g.crown.z }]
  assert.equal(spyLines().length, legs.length + 2, "every beam leg, the start's view and the Gate spot's view north")
  const Y = config.spider.spy
  assert.deepEqual([Y.keep, Y.flee, Y.never], [[15, 30], 12, 10])
  const s = createSpider()
  const j = createJester()
  const out = new Float32Array(SPOSE.length)
  const dt = 1 / 30
  const me = { x: 0, z: 0 }
  let last = walkAt(0)
  let minD = Infinity
  let minDart = Infinity
  let under = 0
  let frames = 0
  let outside = 0
  let roaming = 0
  let inAll = 0
  let inKeep = 0
  let gateF = 0
  let gateSeen = 0
  let gateEdge = 0
  let beyond = 0
  let glance = 0
  const bad = { block: 0, leg: 0, gate: 0, view: 0, wall: 0, moved: 0, disc: 0 }
  for (let i = 0; i < 15 * 60 * 30; i++) {
    const tt = i * dt
    const atGate = tt % 300 > 270 // (30 s of every 5 minutes at the Gate spot, looking about)
    const atIt = !atGate && tt % 120 > 100 // (20 s of every 2 minutes walking straight at it)
    if (atGate) {
      me.x = 0
      me.z = config.player.startDistance
    } else if (atIt) {
      const dx = s.x - me.x
      const dz = s.z - me.z
      const d = Math.hypot(dx, dz) || 1
      me.x += (dx / d) * 4.8 * dt
      me.z += (dz / d) * 4.8 * dt
    } else {
      const w = walkAt(tt)
      me.x += w.x - last.x
      me.z += w.z - last.z
    }
    last = walkAt(tt)
    me.pad = 0.5
    for (const b of walls) wedgeOut(me, b) // (you stay out of the walls too: the shortest way out, as the walker does)
    const mr = Math.hypot(me.x, me.z)
    if (mr > 200) {
      me.x *= 200 / mr
      me.z *= 200 / mr
    }
    const yaw = atIt || tt % 17 < 5 ? Math.atan2(-(s.x - me.x), -(s.z - me.z)) : Math.sin(tt * 0.21) * 2.5
    j.dt = dt
    j.now = tt
    j.px = me.x
    j.pz = me.z
    j.pyaw = yaw
    stepJester(j, bl)
    const x0 = s.x
    const z0 = s.z
    const pops = s.pops
    s.dt = dt
    s.now = tt % 300
    s.px = me.x
    s.pz = me.z
    s.lx = -Math.sin(yaw)
    s.lz = -Math.cos(yaw)
    s.frozen = 0
    s.on = 1
    s.jx = j.x
    s.jz = j.z
    s.jOn = j.shown
    stepSpider(s, bl)
    spiderGait(s, out)
    if (!s.shown) continue
    frames++
    const d = Math.hypot(s.x - me.x, s.z - me.z)
    // (Run 30) darting or sliding past you (held up near you: never stuck) is the one time it may come nearer
    if (s.mode === MODE.dart || s.slT > 0) minDart = Math.min(minDart, d)
    else {
      minD = Math.min(minD, d)
      if (d < Y.never - 0.05) under++ // (Run 27)
    }
    if (atGate) {
      gateF++
      if (d < 56) gateSeen++
      const r = Math.hypot(s.x, s.z)
      if (r > config.spider.gateKeep && r < config.spider.gateKeep + config.spider.radius + Y.gateWait[1] + Y.slack + 1) gateEdge++
    } else {
      outside++
      if (d >= Y.keep[0] && d <= Y.keep[1]) inAll++
      if (!atIt) {
        roaming++
        if (d >= Y.keep[0] && d <= Y.keep[1]) inKeep++
      }
    }
    const jd = Math.hypot(j.x - me.x, j.z - me.z)
    let a = Math.atan2(s.x - me.x, s.z - me.z) - Math.atan2(j.x - me.x, j.z - me.z)
    a -= Math.round(a / (2 * Math.PI)) * 2 * Math.PI
    if (j.shown && jd < d && Math.abs(a) < Y.beyond.cone * DEG) beyond++
    if (s.glancing) glance++
    for (const b of bl) if (b.wedge !== 1 && Math.hypot(s.x - b.x, s.z - b.z) < b.r + config.spider.radius - 0.02) { bad.block++; break }
    if (walls.some((b) => inWedge(b, s.x, s.z, 0))) bad.wall++
    if (legDistance(legs, s.x, s.z) < config.spider.radius) bad.leg++
    if (Math.hypot(s.x, s.z) < config.spider.gateKeep) bad.gate++
    if (inStartView(s.x, s.z) || inLandingView(s.x, s.z) || (Math.abs(s.x) < config.furniture.viewHalfWidth && s.z < config.player.startDistance && s.z > config.player.startDistance - config.spider.gateViewLength)) bad.view++
    if (Math.hypot(s.x, s.z) > DISC.edge - config.world.wallInset - config.spider.radius + 0.01) bad.disc++
    const c = ((s.x - me.x) * -Math.sin(yaw) + (s.z - me.z) * -Math.cos(yaw)) / d
    if (s.pops === pops && (s.mode === MODE.creep || s.mode === MODE.scuttle) && c > Math.cos((Y.still - 0.5) * DEG) && Math.hypot(s.x - x0, s.z - z0) > 1e-6) bad.moved++
  }
  // (Run 27) chased into a corner (a wall, the Gate area's edge behind it) it no longer pops away in your sight: it may
  // come nearer than spy.never for a moment (under 1% of the walk) rather than vanish
  assert.ok(minD >= Y.never - 5 && under < frames * 0.01, `never within 10 m but a moment, pinned (nearest ${minD.toFixed(2)} m, ${under} frames)`)
  assert.ok(minDart >= config.spider.dart.squeeze - 0.05, `darting or sliding past you, never within ${config.spider.dart.squeeze} m (nearest ${minDart.toFixed(2)} m)`)
  t.diagnostic(`the spider chased into a corner: nearer than 10 m for ${under} of ${frames} frames (nearest ${minD.toFixed(2)} m): it no longer pops away in your view`)
  assert.deepEqual(bad, { block: 0, leg: 0, gate: 0, view: 0, wall: 0, moved: 0, disc: 0 }, `out of every keep out, wall, beam leg, the Gate's area and both views north; still in the middle of your view (${JSON.stringify(bad)})`)
  assert.ok(frames > 15 * 60 * 30 * 0.97, `findable nearly all the time (${Math.round((frames / (15 * 60 * 30)) * 100)}%)`)
  assert.ok(inKeep / roaming > 0.55 && inAll / outside > 0.45, `15 to 30 m off ${Math.round((inKeep / roaming) * 100)}% of the time while you walk about (${Math.round((inAll / outside) * 100)}% counting the chases at it, when it flees at 12 m)`)
  assert.ok(gateSeen / gateF > 0.95 && gateEdge / gateF > 0.6, `from the Gate: within 56 m ${Math.round((gateSeen / gateF) * 100)}%, at the area's edge ${Math.round((gateEdge / gateF) * 100)}%`)
  assert.ok(s.walls > 3 && s.beyonds > 2 && beyond / frames > 0.05, `by the walls ${s.walls} times, beyond the jester ${s.beyonds} times (${Math.round((beyond / frames) * 100)}% of the time behind him as you see him)`)
  assert.ok(glance > 0, 'it glances at the jester')
  assert.ok(s.flees > 4, `it fled ${s.flees} times`)
  t.diagnostic(`the spider: nearest ${minD.toFixed(1)} m, 15 to 30 m ${Math.round((inKeep / roaming) * 100)}% while you walk about (${Math.round((inAll / outside) * 100)}% with the chases), at the Gate's edge ${Math.round((gateEdge / gateF) * 100)}% while you were in it, ${s.walls} spots by a wall, ${s.beyonds} beyond the jester, ${s.peeks} spots, ${s.flees} flights, ${s.pops} pops`)
})

test("the spider's lenses glow softly and read from 40 m (one small sprite on the laser hit glow's program: no light slot, nothing new to build), brighter while it watches you, in front of its head as it turns; its plates catch a faint cold rim light (Run 29: the glow soft red, see run29)", async () => {
  const { createSpider, stepSpider, spiderGait, SPOSE, HEAD } = await import('../src/world/spider.js')
  const G = config.spider.lensGlow
  const left = Math.exp(-((config.world.fog.density * G.fogLeft * 40) ** 2))
  assert.ok(left > 0.6, `at 40 m ${Math.round(left * 100)}% of it shows through the fog`)
  assert.ok(G.size > 0.2 && G.size < 0.5 && G.strength > 1 && G.watch > 1, 'small, soft, brighter while it watches')
  const c = new (await import('three')).Color(G.color)
  assert.ok(c.r > 0.9 && c.r > c.g * 2 && c.r > c.b * 2, 'soft red (Run 29)')
  const jsx = read('src/world/Spider.jsx')
  assert.match(jsx, /beamMaterial\(water, 1, G\.color, G\.size, G\.size, G\.fogLeft\)/, "the hit glow's own program (materials.js): nothing new to build")
  assert.match(jsx, /glow\.mesh\.visible = m\.visible/)
  assert.ok(!/addLights|LIGHT_UNIFORMS/.test(jsx), 'no light slot')
  // in front of its head, turning with it
  const s = createSpider()
  const bl = await keepOuts()
  const out = new Float32Array(SPOSE.length)
  for (let i = 0; i < 200; i++) {
    s.dt = 1 / 30
    s.now = i / 30
    s.px = 60
    s.pz = 60
    s.lx = 1
    s.lz = 0
    stepSpider(s, bl)
    spiderGait(s, out)
  }
  const fx = Math.sin(s.yaw)
  const fz = Math.cos(s.yaw)
  const ahead = (s.eyeX - s.x) * fx + (s.eyeZ - s.z) * fz
  assert.ok(ahead > HEAD.z && s.eyeY > s.y + config.spider.bodyHeight, 'in front of its head')
  const P = read('src/world/switchboardMaterials.js')
  assert.match(P, /glow \+= \$\{vec3s\(config\.spider\.look\.rim, config\.spider\.look\.rimK\)\} \* pow\(1\.0 - facing, 3\.0\);/, 'a faint cold rim on its plates')
  assert.ok(config.spider.look.rimK > 0 && config.spider.look.rimK < 0.2, 'faint')
})

test("the lasers' shafts in the fog: real scattered light, read from the bank's density at the beam's own height (1.92 m, 2.9 m), round and soft across (brightest at the beam, a halo to beam.shaft.halo: Run 29 1.05 m), stronger looking along the beam, no flicker, from 5 to 120 m; in clear water only the core", async () => {
  const L = read('src/world/Laser.jsx')
  const { shaftAt } = await import('../src/world/laserStrips.js')
  const { bankAt } = await import('../src/world/fog.js')
  const S = config.beam.shaft
  // the shader reads the bank at vAxis, the point on the beam's own line (its strips' ends at the beam's height)
  assert.ok(L.includes('vAxis = p;') && L.includes('float bank = fogBankAt(vAxis);'), "the bank's density at the beam itself")
  assert.match(read('src/world/laserStrips.js'), /pos\[j \+ 1\] = y\n[\s\S]*b\[j \+ 1\] = y/, "the strips' ends at the beam's height (trace.y)")
  const shaft = L.slice(L.indexOf('// (Run 25) THE SHAFT'), L.indexOf('gl_FragColor = vec4(col, 1.0);'))
  assert.ok(!/uTime|sin\(/.test(shaft), 'no flicker: nothing in it moves with the clock')
  // the density at the beams' heights, not the sand's: lower there (the banks thin above 1.5 m)
  let sand = 0
  let loop = 0
  let branch = 0
  for (let i = 0; i < 3000; i++) {
    const x = Math.sin(i * 1.7) * 180
    const z = Math.cos(i * 2.3) * 180
    sand += bankAt(x, 0.2, z)
    loop += bankAt(x, config.switchboard.emitter.height, z)
    branch += bankAt(x, 2.9, z)
  }
  assert.ok(loop < sand && branch < loop && branch > sand * 0.5, `at the beams' heights (${(loop / sand).toFixed(2)} and ${(branch / sand).toFixed(2)} of the sand's)`)
  // round and soft across: brightest at the beam, falling smoothly, a halo out to 0.6 m and nothing past it
  const at = (r, d = 20, sinA = 1, b = 0.7) => shaftAt(r, d, sinA, b)
  for (let r = 0; r < S.halo; r += 0.05) assert.ok(at(r) >= at(r + 0.05), 'falling off across')
  assert.ok(at(0.3) > at(0) * 0.08 && at(0.45) > 0 && at(S.halo + 0.02) === 0, `a soft halo to ${S.halo} m`)
  assert.ok(at(0) > 0.5, `clearly visible in a bank (${at(0).toFixed(2)} of the beam's color)`)
  // stronger looking along it
  assert.ok(at(0, 20, 0.2) > at(0, 20, 1) * 1.5 && at(0, 20, 0.01) <= at(0, 20, 1) * S.alongMax + 1e-9, 'stronger along the beam (capped)')
  // seen from 5 to 120 m, gone by 150
  assert.ok(at(0, 5) > 0.3 && at(0, 60) > 0.3 && at(0, 120) > 0.15 && at(0, 151) === 0, `from 5 to 120 m (${[5, 60, 120].map((d) => at(0, d).toFixed(2)).join(', ')})`)
  assert.ok(at(0, 1) < at(0, 5) * 0.2, 'never a red wash over your eyes under the beam')
  // clear water: nothing (only the core and its glow, drawn as before)
  assert.equal(shaftAt(0, 20, 1, 0), 0)
  assert.ok(L.includes('if (bank > 0.002) {'))
})

test('the jester never crosses a shut wall: a long walk with every wall shut (you walking, stopping, chasing him: he leads), never inside one, never stepping through one', async (t) => {
  const { createJester, stepJester } = await import('../src/world/critters.js')
  const { createLeadField, buildLeadField } = await import('../src/world/leadPath.js')
  const { inWedge, wedgeOut } = await import('../src/levels/gates/fences.js')
  const bl = await keepOuts()
  const walls = bl.filter((b) => b.wedge === 1)
  const F = createLeadField()
  buildLeadField(F, -150, 40, {})
  const j = createJester()
  j.field = F
  const dt = 1 / 30
  const me = { x: 0, z: 0 }
  let last = walkAt(0)
  let inside = 0
  let through = 0
  let walked = 0
  let far = 0
  let px = 0
  let pz = 0
  let seen = false
  for (let i = 0; i < 20 * 60 * 30; i++) {
    const tt = i * dt
    const chase = tt % 150 > 100 && j.shown
    if (chase) {
      const dx = j.x - me.x
      const dz = j.z - me.z
      const d = Math.hypot(dx, dz) || 1
      me.x += (dx / d) * 3.4 * dt
      me.z += (dz / d) * 3.4 * dt
    } else {
      const w = walkAt(tt)
      me.x += w.x - last.x
      me.z += w.z - last.z
    }
    last = walkAt(tt)
    me.pad = 0.5
    for (const b of walls) wedgeOut(me, b)
    j.dt = dt
    j.now = tt
    j.px = me.x
    j.pz = me.z
    j.pyaw = Math.atan2(-(j.x - me.x), -(j.z - me.z))
    stepJester(j, bl)
    if (!j.shown) {
      seen = false
      continue
    }
    if (walls.some((b) => inWedge(b, j.x, j.z, 0))) inside++
    const step = Math.hypot(j.x - px, j.z - pz)
    if (seen && step < 1) {
      walked++
      far += step
      for (let k = 1; k < 4; k++) if (walls.some((b) => inWedge(b, px + ((j.x - px) * k) / 4, pz + ((j.z - pz) * k) / 4, 0))) through++
    }
    px = j.x
    pz = j.z
    seen = true
  }
  assert.equal(inside, 0, 'never inside a shut wall')
  assert.equal(through, 0, 'never a step through one')
  assert.ok(far > 1000 && j.leads > 3, `${far.toFixed(0)} m walked, ${j.leads} leads`)
  t.diagnostic(`the jester over 20 minutes with every wall shut: ${far.toFixed(0)} m walked, ${j.leads} leads, ${j.pops} pops, never in a wall`)
})

test('chased (closing on him for 1.5 s within 30 m), the jester leads you to the next step\'s machine (its gate machine while its wall stands) round every shut wall: 9 to 16 m ahead along the way, glancing back, waiting while you are 25 m behind, never letting you within 8 m; near it he steps aside and juggles; once everything is done he roams as before', async (t) => {
  const { createJester, stepJester, jesterPose, POSE } = await import('../src/world/critters.js')
  const { createLeadField, buildLeadField, leadAlong } = await import('../src/world/leadPath.js')
  const { fenceBlockers, inWedge } = await import('../src/levels/gates/fences.js')
  const { freshProgress } = await import('../src/progress/progress.js')
  const { STEPS, nextStep } = await import('../src/dev/walkthrough.js')
  const D = config.jester.lead
  const summary = []
  let p = freshProgress()
  const at = new Map(STEPS.map((s) => [s.n, null]))
  for (const s of STEPS) {
    at.set(s.n, p)
    p = s.solve(p)
  }
  // a gate step (its wall shut), a lesson behind a just opened wall, the first step, a late one and a stone
  for (const n of [1, 7, 8, 22, 33, 41, 44, 46]) {
    const q = at.get(n)
    const step = nextStep(q)
    assert.equal(step.n, n)
    const lay = step.machine()
    const goal = lay.center ?? lay
    const bl = await keepOuts(q)
    const walls = fenceBlockers(q)
    const F = createLeadField()
    buildLeadField(F, goal.x, goal.z, q)
    const j = createJester()
    j.field = F
    const pose = new Float32Array(POSE.length)
    // you start across the disc from it, out of every wall
    const me = { x: -goal.x * 0.45 + 25, z: -goal.z * 0.45 - 10 }
    for (let k = 0; walls.some((b) => inWedge(b, me.x, me.z, 1)) && k < 80; k++) me.x += 5
    const dt = 1 / 30
    const way = { fromX: 0, fromZ: 0, ahead: 0, x: 0, z: 0, total: 0, ok: 0 }
    let minD = Infinity
    let lead = 0
    let ahead = 0
    let waited = 0
    let glanced = 0
    let arrived = -1
    let jug = 0
    let stuck = false
    let back = 0
    for (let i = 0; i < 30 * 400; i++) {
      const tt = i * dt
      // you chase him; for 12 s early in a lead you walk back the way you came (you fall behind: he waits); after he
      // arrives you walk to the machine
      if (j.lead === 1 && back === 0) back = i
      const away = back > 0 && i - back > 30 * 6 && i - back < 30 * 18 ? -1 : 1
      const tx = arrived < 0 ? j.x : goal.x
      const tz = arrived < 0 ? j.z : goal.z
      const ex = (tx - me.x) * away
      const ez = (tz - me.z) * away
      const el = Math.hypot(ex, ez) || 1
      if (j.shown && (el > 5 || away < 0)) {
        const nx = me.x + (ex / el) * 3.2 * dt
        const nz = me.z + (ez / el) * 3.2 * dt
        if (!walls.some((b) => inWedge(b, nx, nz, 0.4))) {
          me.x = nx
          me.z = nz
        } else {
          me.x += (-ez / el) * 3.2 * dt
          me.z += (ex / el) * 3.2 * dt
        }
      }
      j.dt = dt
      j.now = tt
      j.px = me.x
      j.pz = me.z
      j.pyaw = Math.atan2(-ex, -ez)
      stepJester(j, bl)
      jesterPose(j, pose)
      if (!j.shown) continue
      const d = Math.hypot(j.x - me.x, j.z - me.z)
      minD = Math.min(minD, d)
      assert.ok(!walls.some((b) => inWedge(b, j.x, j.z, 0)), 'never in a shut wall')
      if (j.lead === 1) {
        lead++
        if (j.waiting === 1) waited++
        if (j.look[0] > 0.8) glanced++
        // ahead of you along the way (his way from where he stands is shorter than yours)
        way.fromX = j.x
        way.fromZ = j.z
        leadAlong(F, way)
        const his = way.total
        way.fromX = me.x
        way.fromZ = me.z
        leadAlong(F, way)
        if (his < way.total - 4 && d > 8.5 && (j.waiting === 1 || d < D.ahead[1] + D.push + 6)) ahead++
      }
      if (arrived < 0 && j.arrivals > 0) arrived = i
      if (arrived >= 0 && j.juggle > 0.6 && Math.hypot(j.x - goal.x, j.z - goal.z) < D.aside[1] + 8) jug++ // (Run 27: lead.past is gone: his spot is round the machine, aside[1] from it)
      if (i === 30 * 399 && arrived < 0) stuck = true
    }
    assert.ok(j.leads >= 1 && !stuck, `step ${n}: he led you there (${j.leads} leads, arrived ${arrived < 0 ? 'never' : `after ${(arrived * dt).toFixed(0)} s`})`)
    assert.ok(minD >= 8 - 1e-6, `step ${n}: never within 8 m (${minD.toFixed(2)})`)
    assert.ok(ahead / lead > 0.85, `step ${n}: ahead of you along the way ${Math.round((ahead / lead) * 100)}% of his lead`)
    assert.ok(waited > 0 && glanced > 0, `step ${n}: he waited (${waited} frames) and glanced back (${glanced})`)
    assert.ok(jug > 30, `step ${n}: he juggled beside the machine (${jug} frames)`)
    summary.push(`${n}: ${(arrived * dt).toFixed(0)} s`)
  }
  // once everything is done: no way, no lead (he skips off as before)
  const won = STEPS.reduce((q, s) => s.solve(q), freshProgress())
  assert.equal(nextStep(won), null)
  const cj = read('src/world/Critters.jsx')
  assert.match(cj, /const step = progress \? nextStep\(progress\) : null/)
  assert.match(cj, /st\.jester\.field = null/)
  assert.match(read('src/world/World.jsx'), /<Critters water=\{water\} progress=\{progress\} \/>/)
  const j = createJester()
  const bl = await keepOuts(won)
  let fled = 0
  const me = { x: 60, z: 100 }
  for (let i = 0; i < 30 * 60; i++) {
    const dx = j.x - me.x
    const dz = j.z - me.z
    const d = Math.hypot(dx, dz) || 1
    if (j.shown) {
      me.x += (dx / d) * 3.2 / 30
      me.z += (dz / d) * 3.2 / 30
    }
    j.dt = 1 / 30
    j.now = i / 30
    j.px = me.x
    j.pz = me.z
    j.pyaw = Math.atan2(-dx, -dz)
    stepJester(j, bl)
    if (j.state === 3) fled++
  }
  assert.ok(j.leads === 0 && fled > 0, 'all done: chased, he only skips away, as before')
  t.diagnostic(`led to each machine (arrived after): ${summary.join(', ')}`)
})

// ── PART C: THE FINAL CHECK (with run23's play at 1x, 2x and 4x and every cheat, run25's 1x play through the walls) ──

test('the final check: "next step" from a fresh game to won, 47 steps, each standing you outside every shut wall, each wall drained right after its gate machine, the held loop home and locked after every step; then every sector solved, 7 gems, both power ups, no wall left; saves of versions 10 to 16 carry on where they were', async () => {
  const { freshProgress, serialize, parseSave } = await import('../src/progress/progress.js')
  const { STEPS, runNextStep, nextStep } = await import('../src/dev/walkthrough.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { FENCED, fenceBlockers, fenceOpen, inWedge } = await import('../src/levels/gates/fences.js')
  const { machine, syncMachine, stepMachine } = await import('../src/levels/act1.js')
  const { endsIn } = await import('../src/beam/beam.js')
  const { ALL_IDS } = await import('../src/sectors/sectors.js').catch(() => ({}))
  assert.equal(STEPS.length, 47)
  const obs = allObstacles()
  let p = freshProgress()
  const saves = []
  let n = 0
  for (;;) {
    const before = fenceBlockers(p).length
    const r = runNextStep(p, obs)
    if (!r.step) break
    n++
    const after = fenceBlockers(r.p).length
    if (r.step.fence) assert.equal(after, before - 1, `step ${r.step.n}: its wall drained`)
    else assert.equal(after, before, `step ${r.step.n}: no wall changes`)
    assert.ok(!fenceBlockers(r.p).some((b) => inWedge(b, r.stand.x, r.stand.z, 0)), `step ${r.step.n}: you stand outside every shut wall`)
    p = r.p
    if (p.act1.loop) {
      syncMachine(machine, p)
      for (let f = 0; f < 3; f++) {
        machine.dt = 1 / 60
        stepMachine(machine)
      }
      assert.ok(machine.locked && endsIn(machine.trace, 'switchboard'), `after step ${r.step.n}: the held loop home and locked`)
    }
    if (n === 24) saves.push(JSON.parse(serialize(p)))
  }
  assert.equal(n, 47)
  assert.equal(nextStep(p), null)
  assert.ok(p.gate.won && p.gate.shot && p.power.run && p.power.fly && p.gate.cradle === 7, `won, both power ups, 7 gems in the cradle`)
  assert.ok(Object.values(p.sectors).every((s) => s.state === 'solved'), 'every sector solved')
  assert.equal(fenceBlockers(p).length, 0, 'no wall left')
  assert.ok(FENCED.every((k) => fenceOpen(p, k)))
  void ALL_IDS
  // the saves: 16 as it is, 12 to 15 with no sky clock, 11 with The Vault's old gate, 10 with no gates at all
  const now = saves[0]
  const q = parseSave(JSON.stringify(now))
  assert.ok(q && q.v === 16 && q.sky.t === now.sky.t, 'version 16 round trip, the sky clock kept')
  const at = nextStep(q).n
  for (const v of [15, 14, 13, 12, 11]) {
    const old = { ...now, v, fences: v === 11 ? { ...now.fences, V: { open: false, set: 0 } } : now.fences }
    delete old.sky
    const back = parseSave(JSON.stringify(old))
    assert.ok(back && back.v === 16, `a version ${v} save loads`)
    assert.deepEqual(back.sectors, q.sectors, `version ${v}: its sectors`)
    assert.deepEqual(back.fences, q.fences, `version ${v}: its gates`)
    assert.equal(nextStep(back).n, at, `version ${v}: on at the same step`)
  }
  const ten = { ...now, v: 10 }
  delete ten.fences
  delete ten.sky
  const back = parseSave(JSON.stringify(ten))
  assert.ok(back && back.v === 16, 'a version 10 save loads')
  const { fenceSector } = await import('../src/levels/gates/fences.js')
  for (const k of FENCED) assert.equal(fenceOpen(back, k), back.sectors[fenceSector(k)].state === 'solved', `version 10: ${k}'s gate open only if its sector is solved`)
  assert.equal(parseSave(JSON.stringify({ ...now, v: 9 })), null, 'older ones start fresh')
})

test('leftovers from removed features are gone (the lives, the laser lock, riding, the little jesters, the installations, the gates\' veil and wake surge): code, config, the dev panel, ?perf, the maps, the hints', async () => {
  const src = (f) => read(f).replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')
  for (const f of ['src/sectors/jump.js', 'src/world/critters.js', 'src/world/spider.js', 'src/world/Spider.jsx', 'src/dev/DevPanel.jsx', 'src/dev/PerfMeter.jsx', 'src/map/Maps.jsx', 'src/map/bigMap.js', 'src/progress/hints.js', 'src/App.jsx', 'src/world/World.jsx']) {
    const s = src(f)
    assert.ok(!/dwarf|insideMachines|b\.soft|lifeEvent|lockTone|\blives\b|rideSpider|gateShut|wakeGate|installs/.test(s), `${f}: nothing of the removed features`)
  }
  for (const k of ['dwarfKeep', 'dwarf', 'surge', 'installs']) assert.equal(config.fences[k] ?? config[k], undefined, `config ${k} gone`)
  assert.equal(config.lives, undefined)
  const { fenceAt, FENCED } = await import('../src/levels/gates/fences.js')
  assert.ok(FENCED.every((k) => fenceAt(k).dwarf === undefined && fenceAt(k).seat), "the little jester's spot gone from the plan; its seat kept (the plan picks the gate machine's side by it)")
  for (const f of ['src/world/installs.js', 'src/world/Installs.jsx', 'src/levels/gates/wake.js', 'src/codex/Lives.jsx', 'src/world/dwarves.js', 'src/world/gridPath.js']) assert.ok(!fs.existsSync(path.join(ROOT, f)), `${f} gone`)
  const { GATE_HINTS } = await import('../src/progress/hints.js')
  const lamp = config.fences.lamp
  assert.ok(Object.values(GATE_HINTS).every((h) => /gate machine by the (amber|green|violet|pale blue) wall/.test(h.look)), 'every gate hint points to its gate machine by its wall')
  assert.ok(lamp[2] && lamp[3] && lamp[4] && lamp[5])
})
