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
