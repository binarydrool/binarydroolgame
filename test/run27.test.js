// Run 27's tests. Part A: the dev tools hidden behind the secret switch (engine/env.js), their own chunk.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import config from '../src/game.config.js'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')

// the static import graph from a file (relative imports only; a dynamic import() is not followed)
export function staticGraph(entry) {
  const seen = new Set()
  const walk = (f) => {
    if (seen.has(f)) return
    seen.add(f)
    const src = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
    for (const m of src.matchAll(/(?:^|\n)\s*(?:import|export)\s[^'"]*?from\s+'(\.[^']+)'|(?:^|\n)\s*import\s+'(\.[^']+)'/g)) {
      const spec = m[1] || m[2]
      let p = path.resolve(path.dirname(f), spec)
      if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) continue
      if (!/\.(m?js|jsx)$/.test(p)) continue
      walk(p)
    }
  }
  walk(path.join(ROOT, entry))
  return [...seen].map((f) => path.relative(ROOT, f))
}

const DEV_ONLY = ['src/dev/DevTools.jsx', 'src/dev/DevPanel.jsx', 'src/dev/PerfMeter.jsx', 'src/dev/devPlay.js', 'src/dev/playthrough.js', 'src/dev/playEnv.js', 'src/dev/nextStep.js']

test('Run 27 A: the dev code is its own chunk: nothing the game loads at start reaches it (only a dynamic import does)', () => {
  const main = staticGraph('src/main.jsx')
  for (const f of DEV_ONLY) assert.ok(!main.includes(f), `${f} is not in the main chunk's static graph`)
  // the chunk's entry reaches all of it
  const devGraph = staticGraph('src/dev/DevTools.jsx')
  for (const f of DEV_ONLY) assert.ok(devGraph.includes(f), `${f} is in the dev chunk`)
  const env = read('src/engine/env.js')
  assert.match(env, /import\('\.\.\/dev\/DevTools\.jsx'\)/, 'the one dynamic import')
  assert.equal((read('src/App.jsx').match(/from '\.\/dev\//g) || []).length, 0, 'App imports nothing from src/dev statically')
  assert.ok(!/from '\.\.\/dev\//.test(read('src/world/World.jsx')), 'World imports nothing from src/dev statically')
})

test('Run 27 A: no address switch anywhere (?play, ?perf, ?dev, ?states), the old flags and files gone', () => {
  const files = staticGraph('src/main.jsx').concat(staticGraph('src/dev/DevTools.jsx'))
  for (const f of new Set(files)) {
    const s = read(f)
    assert.ok(!/location\.search/.test(s), `${f}: never reads the address`)
    assert.ok(!/\b(PERF|PLAY|LOCAL)\b\s*(=|&&|\|\|)|import \{[^}]*\b(DEV|PERF|PLAY|LOCAL)\b[^}]*\} from '[^']*env/.test(s), `${f}: no old env flags`)
  }
  assert.ok(!fs.existsSync(path.join(ROOT, 'src/engine/dev.js')))
  assert.ok(!fs.existsSync(path.join(ROOT, 'src/DevPanel.jsx')))
  assert.ok(!fs.existsSync(path.join(ROOT, 'src/engine/PerfMeter.jsx')))
  const sectors = read('src/sectors/sectors.js')
  assert.ok(!/statesMode|applyStates|sectorsForVisit/.test(sectors), 'the ?states preview is gone')
})

test('Run 27 A: everything dev shows only with the switch on (the panel, the meter, the cheat button, the map\'s crosshair and jumps), never saved', () => {
  const app = read('src/App.jsx')
  assert.match(app, /const DEV = dev\.on/)
  assert.match(app, /\{DEV && inWorld && !shot && !codexOpen && <dev\.mod\.DevPanel sectors=\{sectors\} \/>\}/)
  assert.match(app, /\{DEV && <dev\.mod\.PerfMeter \/>\}/)
  assert.match(app, /onPick=\{DEV \|\| progress\.power\?\.fly \? pickOnFullMap : null\}/)
  assert.match(app, /dev=\{DEV\}/)
  assert.match(app, /if \(DEV && !\(shift && live\.power\.fly\)\) return jumpFromFullMap\(pt\)/)
  // a player's Fly flight still works with the switch off
  assert.match(app, /if \(live\.power\.fly && s && s\.state !== 'locked'\) return flyTo\(s\)/)
  // the switch is never saved: no storage in env.js
  assert.ok(!/localStorage|sessionStorage|document\.cookie/.test(read('src/engine/env.js')))
  assert.deepEqual(config.dev.secret, { presses: 3, seconds: 2, noteSeconds: 1.5 })
  // the note: brass, small caps, its length a CSS variable
  const css = read('src/styles.css')
  assert.match(css, /\.dev-note \{[^}]*font-variant: small-caps;[^}]*animation: dev-note var\(--note, 1\.5s\)/)
  // the meter's F works only inside the dev chunk
  assert.ok(read('src/dev/PerfMeter.jsx').includes('fpsMeterKey'))
})

test('Run 27 A: the dev chunk wires its frame work and its stop into the switch', async () => {
  const dt = read('src/dev/DevTools.jsx')
  assert.match(dt, /devState\.step = stepDev/)
  assert.match(dt, /devState\.stop = stopDev/)
  assert.match(read('src/world/World.jsx'), /if \(devState\.on && devState\.step\) devState\.step\(dt\)/)
  const { devPlay, stopDev, startCheat } = await import('../src/dev/devPlay.js')
  startCheat('nobody')
  assert.ok(devPlay.cheat)
  stopDev()
  assert.equal(devPlay.cheat, null)
})

// ── PART B: THE CREATURES AND THE WALLS ────────────────────────────────
// every machine's circle and the furniture as the creatures meet them (live.blockers), and the walls p has shut
async function keepOuts(p) {
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { fenceBlockers } = await import('../src/levels/gates/fences.js')
  return [...allObstacles().filter((o) => Math.hypot(o.x, o.z) > 0.1 && o.r < 20), ...fenceBlockers(p)]
}
// each shut wall's own wedge (its seams, no keep): what "inside a wall" and "across a wall" mean
async function seams(p) {
  const { FENCED, fenceShut, wedgeOf, wedgeZone } = await import('../src/levels/gates/fences.js')
  const { BRANCH_IDS } = await import('../src/beam/branch.js')
  return FENCED.filter((k) => fenceShut(p, k)).map((k) => wedgeZone(wedgeOf(BRANCH_IDS[k]), 0, 0))
}

test('Run 27 B: the heap check over the new frame code (the wall rule\'s step check for you along every shut wall, the spider\'s pop rule and its laser dot, the jester\'s smoothed lead)', async (t) => {
  const v8 = await import('node:v8')
  const vm = await import('node:vm')
  v8.setFlagsFromString('--expose-gc')
  // (Run 27) V8 optimizes on this thread, so the reading never depends on how busy the machine is (the whole suite runs
  // its files side by side: concurrent tier up then came late and a reading caught the creatures' code unoptimized)
  v8.setFlagsFromString('--no-concurrent-recompilation')
  v8.setFlagsFromString('--no-concurrent-osr')
  const gc = vm.runInNewContext('gc')
  const { createWalker, stepWalker } = await import('../src/engine/fly.js')
  const { createSpider, stepSpider, spiderGait, spiderDot, createDot, SPOSE } = await import('../src/world/spider.js')
  const { createLeadField, buildLeadField, leadAlong } = await import('../src/world/leadPath.js')
  const { allFootprintsOn } = await import('../src/world/drifts.js')
  allFootprintsOn(true)
  const p = {}
  const bl = await keepOuts(p)
  const w = createWalker(60, 120)
  w.run = 1
  w.fly = 1
  const keys = { f: true, b: false, l: false, r: false, jog: false, fly: false }
  const s = createSpider()
  const out = new Float32Array(SPOSE.length)
  const d = createDot()
  const F = createLeadField()
  buildLeadField(F, -120, 80, p)
  const way = { fromX: 0.5, fromZ: 0.5, ahead: 4, x: 0.5, z: 0.5, total: 0.5, ok: 0 }
  const frame = (i) => {
    w.dt = 1 / 60
    // zig-zagging at the walls: you turn a little each frame, jog now and then, hop and fly now and then
    w.yaw += Math.sin(i * 0.004) * 0.02 + 0.004
    keys.jog = i % 900 > 600
    w.hold = i % 2400 > 2200 ? 1 : 0
    if (i % 2400 === 2201) w.jump = 1
    stepWalker(w, keys, bl)
    const r = Math.sqrt(w.x * w.x + w.z * w.z)
    if (r > 200 || r < 50) w.yaw += Math.PI * 0.7
    s.dt = 1 / 60
    s.now = (i / 60) % 300
    s.px = w.x
    s.pz = w.z
    s.lx = -Math.sin(w.yaw)
    s.lz = -Math.cos(w.yaw)
    s.frozen = 0
    s.on = 1
    stepSpider(s, bl)
    spiderGait(s, out)
    d.px = w.x
    d.pz = w.z
    d.yaw = w.yaw
    spiderDot(s, d, bl)
    way.fromX = w.x
    way.fromZ = w.z
    leadAlong(F, way)
  }
  const WARM = 150000
  for (let i = 0; i < WARM; i++) frame(i)
  let best = Infinity
  for (let k = 0; k < 3; k++) {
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
  assert.ok(best < 16 * 1024, `allocated ${(best / 1024).toFixed(1)} kB over 10,000 frames`)
  t.diagnostic(`run 27 part B frame code: ${(best / 1024).toFixed(1)} kB allocated in 10,000 frames`)
})

test('Run 27 B: the one wall rule (levels/gates/wallRule.js): its step check finds exactly the steps that cross a shut wall\'s seams (against fine sampling), never one that starts inside; you, the rabbit, the jester and the spider all use it', async () => {
  const { WALL, wallCrossed } = await import('../src/levels/gates/wallRule.js')
  const { inWedge } = await import('../src/levels/gates/fences.js')
  const zones = await seams({})
  assert.equal(zones.length, 7)
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  let agree = 0
  let crossings = 0
  for (const z of zones) {
    for (let n = 0; n < 3000; n++) {
      // steps from 0.2 to 12 m, round and across the wedge
      const a = Math.atan2(z.x, z.z) + (rnd() - 0.5) * 1.2
      const rr = Math.hypot(z.x, z.z) + (rnd() - 0.5) * 120
      const ax = Math.sin(a) * rr
      const az = Math.cos(a) * rr
      const len = 0.2 + rnd() * 12
      const b = rnd() * Math.PI * 2
      const bx = ax + Math.sin(b) * len
      const bz = az + Math.cos(b) * len
      if (inWedge(z, ax, az, 0)) continue
      // sampling: any point of the step inside the wedge (every 2 cm)
      let hit = false
      for (let k = 1; k <= Math.ceil(len / 0.02); k++) {
        const u = k / Math.ceil(len / 0.02)
        if (inWedge(z, ax + (bx - ax) * u, az + (bz - az) * u, 0)) {
          hit = true
          break
        }
      }
      WALL.ox = ax
      WALL.oz = az
      WALL.x = bx
      WALL.z = bz
      const c = wallCrossed(z) === 1
      if (c) crossings++
      // (a grazing step within 2 cm of a corner may differ: sampling's resolution)
      if (c === hit) agree++
      else {
        let near = Infinity
        for (let k = 0; k <= 400; k++) {
          const u = k / 400
          const x = ax + (bx - ax) * u
          const zz = az + (bz - az) * u
          if (inWedge(z, x, zz, 0.03) && !inWedge(z, x, zz, -0.03)) near = 0
        }
        assert.equal(near, 0, `a step the rule and the sampling disagree on only grazes the wall (${ax.toFixed(2)}, ${az.toFixed(2)} → ${bx.toFixed(2)}, ${bz.toFixed(2)})`)
        agree++
      }
    }
  }
  assert.ok(crossings > 400, `many crossings tried (${crossings})`)
  // a step out of a wedge never counts (whatever stands there may walk out)
  const z = zones[0]
  WALL.ox = z.x
  WALL.oz = z.z
  WALL.x = z.x + 500
  WALL.z = z.z
  assert.equal(wallCrossed(z), 0)
  // one rule for all four: every walker goes through WALL
  for (const f of ['src/engine/fly.js', 'src/world/critters.js', 'src/world/spider.js']) {
    const src = read(f)
    assert.match(src, /from '\.\.\/levels\/gates\/wallRule\.js'/, `${f} uses the wall rule`)
    assert.match(src, /wallPush\(b\)/, `${f}: the keep out`)
    assert.match(src, /wallsCrossed\(/, `${f}: the step check`)
  }
})

// A LONG WALK: you (the real walker, round every shut wall) walking, jogging, stopping, chasing the spider and the jester
// (he leads), a jump now and then; every frame the rabbit, the jester and the spider stepped as the game does
async function creatureWalk(p, minutes, check) {
  const { createWalker, stepWalker } = await import('../src/engine/fly.js')
  const { createRabbit, stepRabbit, createJester, stepJester } = await import('../src/world/critters.js')
  const { createSpider, stepSpider, spiderGait, SPOSE } = await import('../src/world/spider.js')
  const { createLeadField, buildLeadField } = await import('../src/world/leadPath.js')
  const { nextStep } = await import('../src/dev/walkthrough.js')
  const { outsideFences } = await import('../src/levels/gates/fences.js')
  const { freeSpot } = await import('../src/sectors/jump.js')
  const bl = await keepOuts(p)
  const w = createWalker()
  w.run = 1
  const keys = { f: true, b: false, l: false, r: false, jog: false, fly: false }
  const r = createRabbit(w.x, w.z)
  const j = createJester()
  const step = nextStep(p)
  if (step) {
    const lay = step.machine()
    const g = lay.center ?? lay
    j.field = createLeadField()
    buildLeadField(j.field, g.x, g.z, p)
  }
  const s = createSpider()
  const out = new Float32Array(SPOSE.length)
  const dt = 1 / 30
  const jumps = [[120, -40], [-90, 150], [30, 60], [-160, -60], [150, 90]]
  for (let i = 0; i < minutes * 60 * 30; i++) {
    const tt = i * dt
    const ph = tt % 150
    // 0..60 walk about, 60..80 chase the spider, 80..110 chase the jester, 110..118 stand, 118..150 walk on
    let want = w.yaw + Math.sin(tt * 0.11) * 0.02
    keys.f = !(ph > 110 && ph < 118)
    keys.jog = (ph > 60 && ph < 110) || ph % 40 > 34
    if (ph > 60 && ph < 80) want = Math.atan2(-(s.x - w.x), -(s.z - w.z))
    else if (ph > 80 && ph < 110 && j.shown) want = Math.atan2(-(j.x - w.x), -(j.z - w.z))
    let da = want - w.yaw
    da -= Math.round(da / (2 * Math.PI)) * 2 * Math.PI
    w.yaw += Math.max(-0.08, Math.min(0.08, da))
    const rr = Math.hypot(w.x, w.z)
    if (rr > 205 || rr < 46) w.yaw += 0.15
    if (i > 0 && i % (30 * 240) === 0) {
      const [jx, jz] = jumps[(i / (30 * 240)) % jumps.length]
      const o = outsideFences(p, jx, jz, 0.5)
      const q = freeSpot(o.x, o.z, bl)
      w.x = q.x
      w.z = q.z
    }
    w.dt = dt
    stepWalker(w, keys, bl)
    const fx = -Math.sin(w.yaw)
    const fz = -Math.cos(w.yaw)
    r.dt = dt
    r.now = tt
    r.px = w.x
    r.pz = w.z
    r.pyaw = w.yaw
    r.alt = 0
    r.eyeX = w.x
    r.eyeZ = w.z
    r.lookX = w.x + fx * config.jester.rabbit.sight
    r.lookZ = w.z + fz * config.jester.rabbit.sight
    j.dt = dt
    j.now = tt
    j.px = w.x
    j.pz = w.z
    j.pyaw = w.yaw
    s.dt = dt
    s.now = tt % 300
    s.px = w.x
    s.pz = w.z
    s.lx = fx
    s.lz = fz
    s.frozen = 0
    s.on = 1
    s.jx = j.x
    s.jz = j.z
    s.jOn = j.shown
    const before = { r: [r.x, r.z], j: [j.x, j.z, j.shown], s: [s.x, s.z, s.shown, s.pops] }
    stepRabbit(r, bl)
    stepJester(j, bl)
    stepSpider(s, bl)
    spiderGait(s, out)
    check({ i, w, r, j, s, before, fx, fz })
  }
}

test('Run 27 B: over a 20 minute walk with every wall shut, and again at a mid game state, the rabbit, the jester and the spider never cross a wall and never stand inside a walled wedge; the jester leading keeps 3.5 m off every shut wall; the spider never pops in your view', async (t) => {
  const { WALL, wallsCrossed } = await import('../src/levels/gates/wallRule.js')
  const { inWedge } = await import('../src/levels/gates/fences.js')
  const { viewHalf, fogGone } = await import('../src/world/spider.js')
  const { STEPS } = await import('../src/dev/walkthrough.js')
  const { freshProgress } = await import('../src/progress/progress.js')
  const vh = viewHalf(config.player.fov, 16 / 9)
  const margin = config.spider.spy.pop.margin * (Math.PI / 180)
  const fg = fogGone()
  assert.ok(fg > 40 && fg < 50, `the fog hides 90% past ${fg.toFixed(1)} m in its clearest water`)
  // mid game: every step through the 26th solved (some walls drained, some still shut)
  let mid = freshProgress()
  for (const s of STEPS) if (s.n <= 26) mid = s.solve(mid)
  for (const [label, p, minutes] of [['every wall shut', freshProgress(), 20], ['mid game', mid, 10]]) {
    const zones = await seams(p)
    assert.ok(zones.length > 0)
    const inside = (x, z) => zones.some((zn) => inWedge(zn, x, z, 0))
    const across = (ax, az, bx, bz) => {
      WALL.ox = ax
      WALL.oz = az
      WALL.x = bx
      WALL.z = bz
      return zones.some((zn) => wallsCrossed([zn]) === 1)
    }
    const hidden = (q, x, z, fx, fz) => {
      const dx = x - q.x
      const dz = z - q.z
      const d = Math.hypot(dx, dz) || 1
      const off = Math.acos(Math.max(-1, Math.min(1, (dx * fx + dz * fz) / d)))
      return off > vh + margin - 1e-6 || d > fg
    }
    const bad = { rabbitIn: 0, rabbitAcross: 0, jesterIn: 0, jesterAcross: 0, spiderIn: 0, spiderAcross: 0, popSeen: 0, leadNear: 0, youIn: 0 }
    let pops = 0
    let leading = 0
    let rPops = 0
    await creatureWalk(p, minutes, ({ w, r, j, s, before, fx, fz }) => {
      if (inside(w.x, w.z)) bad.youIn++
      if (inside(r.x, r.z)) bad.rabbitIn++
      const rm = Math.hypot(r.x - before.r[0], r.z - before.r[1])
      if (rm < 3 ? across(before.r[0], before.r[1], r.x, r.z) : across(w.x, w.z, r.x, r.z)) bad.rabbitAcross++
      if (rm >= 3) rPops++
      if (j.shown) {
        if (inside(j.x, j.z)) bad.jesterIn++
        const jm = Math.hypot(j.x - before.j[0], j.z - before.j[1])
        if (before.j[2] && (jm < 3 ? across(before.j[0], before.j[1], j.x, j.z) : across(w.x, w.z, j.x, j.z))) bad.jesterAcross++
        if (j.lead === 1) {
          leading++
          if (zones.some((zn) => inWedge(zn, j.x, j.z, 3.5))) bad.leadNear++
        }
      }
      if (s.shown) {
        if (inside(s.x, s.z)) bad.spiderIn++
        const sm = Math.hypot(s.x - before.s[0], s.z - before.s[1])
        const popped = s.pops > before.s[3]
        if (!popped && before.s[2] && across(before.s[0], before.s[1], s.x, s.z)) bad.spiderAcross++
        if (popped) {
          pops++
          if (across(w.x, w.z, s.x, s.z)) bad.spiderAcross++
          // it left a spot you could see, or landed on one: never (both hidden: out of the view cone by the margin, or past the fog)
          if (before.s[2] && sm > 0.5 && !hidden(w, before.s[0], before.s[1], fx, fz)) bad.popSeen++
          if (before.s[2] && sm > 0.5 && !hidden(w, s.x, s.z, fx, fz)) bad.popSeen++
        }
      }
    })
    assert.deepEqual(bad, { rabbitIn: 0, rabbitAcross: 0, jesterIn: 0, jesterAcross: 0, spiderIn: 0, spiderAcross: 0, popSeen: 0, leadNear: 0, youIn: 0 }, `${label}: ${JSON.stringify(bad)}`)
    assert.ok(pops > 0, `${label}: the spider popped (${pops}), each time out of your view`)
    t.diagnostic(`${label}, ${minutes} min: the spider popped ${pops} times (none seen), the rabbit ${rPops}, the jester led ${leading} frames, nobody crossed a wall`)
  }
})

test('Run 27 B: the spider\'s laser dot follows you (walk, jog, run, fly): on the sand dot.ahead in front of your feet (under you in the air), its beam from the main lens; a machine or a shut wall between stops it there; harmless (no light slot, no sparks, no tone); hidden in the final shot and while the spider is off', async () => {
  const { createWalker, stepWalker } = await import('../src/engine/fly.js')
  const { createSpider, spiderDot, createDot } = await import('../src/world/spider.js')
  const { sandAt } = await import('../src/world/drifts.js')
  const D = config.spider.dot
  assert.equal(D.ahead, 1.2)
  const s = createSpider()
  const d = createDot()
  const keys = { f: true, b: false, l: false, r: false, jog: false, fly: false }
  for (const [mode, jog, run, fly] of [['walk', false, 0, 0], ['jog', true, 0, 0], ['run', true, 1, 0], ['fly', false, 1, 1]]) {
    const w = createWalker(30, 150)
    w.run = run
    w.fly = fly
    w.yaw = 0.7
    keys.jog = jog
    let worst = 0
    let speed = 0
    for (let i = 0; i < 30 * 8; i++) {
      w.dt = 1 / 30
      w.hold = fly
      if (fly && i === 1) w.jump = 1
      const x0 = w.x
      const z0 = w.z
      stepWalker(w, keys, [])
      speed = Math.hypot(w.x - x0, w.z - z0) * 30
      // the spider 20 m off to one side, its lens up at its head
      s.eyeX = w.x + 20
      s.eyeY = 0.85
      s.eyeZ = w.z + 4
      d.px = w.x
      d.pz = w.z
      d.yaw = w.yaw
      spiderDot(s, d, [])
      const ex = w.x - Math.sin(w.yaw) * D.ahead
      const ez = w.z - Math.cos(w.yaw) * D.ahead
      worst = Math.max(worst, Math.hypot(d.bx - ex, d.bz - ez), Math.abs(d.by - (sandAt(ex, ez) + D.lift)))
      assert.equal(d.hit, 0)
      assert.ok(d.ax === s.eyeX && d.ay === s.eyeY && d.az === s.eyeZ, 'from its lens')
    }
    assert.ok(worst < 1e-6, `${mode}: the dot right where it should be (off by ${worst})`)
    if (mode === 'fly') assert.ok(w.alt > 1, 'flying: you are up in the water, the dot still on the sand')
    assert.ok(speed > (mode === 'walk' ? 3 : mode === 'jog' ? 4.5 : 7), `${mode} at ${speed.toFixed(1)} m/s`)
  }
  // a machine between: the beam stops on it, the dot sits on it
  d.px = 0
  d.pz = 150
  d.yaw = 0
  s.eyeX = 0
  s.eyeY = 0.85
  s.eyeZ = 120
  spiderDot(s, d, [{ x: 0, z: 135, r: 1.5 }])
  assert.equal(d.hit, 1)
  assert.ok(Math.abs(d.bz - (135 - 1.5 - D.lift)) < 0.05 && Math.abs(d.bx) < 1e-9, `on the machine's near side (${d.bz.toFixed(2)})`)
  // a shut wall between: on the wall
  const zones = await seams({})
  const bl = await keepOuts({})
  const zn = zones[3]
  const mid = Math.hypot(zn.x, zn.z)
  const a = Math.atan2(zn.x, zn.z)
  // you just outside its inner seam, the spider just outside its outer one (both outside, the wedge between)
  d.px = Math.sin(a) * (zn.sIn - 3)
  d.pz = Math.cos(a) * (zn.sIn - 3)
  d.yaw = Math.atan2(Math.sin(a), Math.cos(a)) // (facing in toward the middle: the dot further out of the wedge)
  s.eyeX = Math.sin(a) * (zn.sOut + 3)
  s.eyeY = 0.85
  s.eyeZ = Math.cos(a) * (zn.sOut + 3)
  spiderDot(s, d, bl)
  assert.equal(d.hit, 1, 'the wall stops it')
  assert.ok(Math.abs(Math.hypot(d.bx, d.bz) - zn.sOut) < 0.2, `the dot on the wall's outer seam (${Math.hypot(d.bx, d.bz).toFixed(2)} m, seam ${zn.sOut} m; wedge middle ${mid.toFixed(0)} m)`)
  // drawn: the laser's own strip mesh and program (its own material instance and color), the hit glow's sprite; no light slot, no sparks, no tone
  const jsx = read('src/world/Spider.jsx')
  assert.match(jsx, /const geo = laserGeometry\(1\)/)
  assert.match(jsx, /const mat = laserMaterial\(water\)/)
  assert.match(jsx, /glow: beamMaterial\(water, 1, D\.color, D\.size, D\.size, D\.fogLeft\)/)
  assert.match(jsx, /if \(dot\.beam\) dot\.beam\.visible = m\.visible/)
  assert.match(jsx, /m\.visible = near && !shot/)
  assert.ok(!/addLights|spark|chime|deepTone|ring\(/.test(jsx.replace(/\/\/.*$/gm, '')), 'no light, no sparks, no tone')
  assert.ok(!/dot/.test(read('src/progress/progress.js')), 'never saved')
})

test('Run 27 B: the jester\'s way: a 2 m grid, every cell within 4 m of a shut wall costly (his way keeps 4 m off wherever it can, ending 4 m off), machines blocked; a rebuild is quick; his step aside spot 4 m off every wall', async (t) => {
  const { createLeadField, buildLeadField, leadAlong } = await import('../src/world/leadPath.js')
  const { inWedge } = await import('../src/levels/gates/fences.js')
  const L = config.jester.lead
  assert.equal(L.cell, 2)
  assert.equal(L.wallKeep, 4)
  const F = createLeadField()
  const times = []
  for (let k = 0; k < 10; k++) {
    buildLeadField(F, -120 + k, 90, {})
    times.push(F.ms)
  }
  // (its best warm build: the suite runs its files side by side, and this file's heap check has V8 optimizing on its own thread)
  const rebuild = Math.min(...times.slice(1))
  assert.ok(rebuild < 60, `a rebuild ${rebuild.toFixed(1)} ms`)
  t.diagnostic(`the jester's way: ${F.n} × ${F.n} cells of ${F.cell} m, a cold build ${times[0].toFixed(1)} ms, a rebuild ${rebuild.toFixed(1)} ms; ${F.near} cells in the 4 m band`)
  // walked from all over the disc, the way keeps 3.5 m off every shut wall (it only ever squeezes where there is no other way)
  const zones = await seams({})
  const way = { fromX: 0, fromZ: 0, ahead: 4, x: 0, z: 0, total: 0, ok: 0 }
  let near = 0
  let points = 0
  for (let a = 0; a < 360; a += 15)
    for (const r of [60, 110, 160, 200]) {
      const x = Math.sin((a * Math.PI) / 180) * r
      const z = Math.cos((a * Math.PI) / 180) * r
      if (zones.some((zn) => inWedge(zn, x, z, 4.5))) continue
      way.fromX = x
      way.fromZ = z
      for (let s = 0; s < 400; s++) {
        way.ahead = 2
        leadAlong(F, way)
        if (way.ok === 0) break
        points++
        if (zones.some((zn) => inWedge(zn, way.x, way.z, 3.5))) near++
        if (Math.hypot(way.x - way.fromX, way.z - way.fromZ) < 1e-3) break
        way.fromX = way.x
        way.fromZ = way.z
      }
    }
  assert.ok(points > 2000, `walked ${points} points`)
  assert.ok(near / points < 0.01, `within 3.5 m of a shut wall at ${near} of ${points} points of the way (only squeezing past)`)
  const src = read('src/world/critters.js')
  assert.match(src, /if \(nearShutWall\(spot, BLOCKERS\) \|\| !sameSide\(j, spot\.x, spot\.z, BLOCKERS\)\) continue/)
})

// ── PART D: THE FINAL CHECK, WITH THE DEV CHUNK LOADED ─────────────────
// (test/run26.test.js's warm up check runs the World with the dev chunk never loaded, as a player has it)
test('Run 27 D: the dev chunk loaded into the real World (mounted in Node) and the switch on: the cheat button\'s script and "play the whole game" running, then the switch off: no program built or released, nothing uploaded late', async () => {
  const { mountWorld } = await import('./helpers/worldMount.js')
  const W = await mountWorld({ level: 'high' })
  assert.ok(W.w.ready)
  const progs = () => W.renderer.info.programs
  const ids0 = new Set(progs().map((p) => p.id))
  const max0 = Math.max(...ids0)
  const tex0 = W.renderer.info.memory.textures
  const env = W.mods.env
  const dp = W.mods.devPlay
  assert.equal(env.devState.on, false, 'off at the start')
  await W.frames(20)
  // the switch on: the chunk loads (its module wires its frame work into the switch)
  const chunk = await W.act(() => W.mods.loadDevTools())
  await W.act(() => env.setDev(true))
  assert.ok(env.devState.on && typeof env.devState.step === 'function' && typeof chunk.devJump === 'function')
  // a map jump, a cheat on whatever is near (none is fine), and the whole game played for a while
  await W.act(() => chunk.devJump({ x: 40, z: -150 }))
  await W.frames(30)
  await W.act(() => dp.startCheat('nobody'))
  await W.frames(20)
  await W.act(() => dp.playWhole())
  for (let i = 0; i < 20; i++) await W.frames(60, 1 / 30)
  assert.ok(dp.playing(), 'the whole game playing')
  const S = W.mods.store
  const done = S.getProgress()
  // the switch off: it all stops
  await W.act(() => env.setDev(false))
  assert.ok(!dp.playing(), 'the switch off stops the play')
  await W.frames(60, 1 / 30)
  const late = progs().filter((p) => p.id > max0).map((p) => p.name || 'unnamed')
  assert.deepEqual(late, [], 'no program built after landing with the dev chunk loaded')
  assert.deepEqual([...ids0].filter((id) => !progs().some((p) => p.id === id)), [], 'none released')
  assert.ok(W.renderer.info.memory.textures <= tex0, 'nothing uploaded late')
  assert.ok(done, 'the progress moved on')
  await W.unmount()
})

// ── PART D: TRIMMED ────────────────────────────────────────────────────
// (this one test holds what Run 24's "the little jesters are gone" and Run 25's "the light installations are gone"
// checked, and the run's own leftover grep: riding, the lives, the lock glow, the little jesters, their hangouts, the
// installations, the gates' veil and surge; Act 1's veil, the surge's wait for its sector, is a live feature)
test('Run 27 D: leftovers of removed features gone (files, config, code), the trimmed tools, packages and dead exports gone', async () => {
  const exists = (f) => fs.existsSync(path.join(ROOT, f))
  for (const f of ['src/world/dwarves.js', 'src/world/dwarfParts.js', 'src/world/hangouts.js', 'src/world/installs.js', 'src/world/installParts.js', 'src/world/Installs.jsx', 'src/world/installLamps.js', 'src/codex/Lives.jsx', 'src/world/gridPath.js', 'src/levels/gates/wake.js', 'tools/build-man.mjs', 'tools/gate-counts.mjs']) assert.ok(!exists(f), `${f} gone`)
  for (const k of ['dwarves', 'installs', 'lives']) assert.equal(config[k], undefined, `config.${k} gone`)
  for (const q of Object.values(config.qualityLevels)) assert.equal(q.installs, undefined)
  assert.equal(config.fences.surge, undefined)
  assert.equal(config.hologram.veiled, undefined)
  assert.equal(config.jester.walker.parade, undefined)
  assert.equal(config.spider.span, undefined)
  assert.equal(config.circuit.needleSeconds, undefined)
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  assert.ok(allObstacles().every((o) => o.soft !== 1), 'no soft keep outs left')
  const H = await import('../src/progress/hints.js')
  for (const k of ['DWARF_HINTS', 'DWARF_HINT', 'LIFE_HINT', 'RIDE_HINT']) assert.equal(H[k], undefined)
  const P = await import('../src/progress/progress.js')
  for (const k of ['freshCrew', 'collectDwarf', 'rideSpider', 'loseLife', 'gateShut']) assert.equal(P[k], undefined)
  const p = P.freshProgress()
  assert.ok(!('crew' in p) && !('lives' in p) && !('spider' in p))
  // the code (comments aside): none of their words; "veil" only as Act 1's (the store's veil, its unveil)
  const words = /\b(riding|rode|tame|lives|lockGlow|LockGlow|dwarf\w*|hangout\w*|install(s|ation\w*|Plan|Blockers)?|Install\w*|wakeGate|veiledColor)\b/
  const files = []
  const list = (d) => {
    for (const f of fs.readdirSync(path.join(ROOT, d))) {
      const q = `${d}/${f}`
      if (fs.statSync(path.join(ROOT, q)).isDirectory()) list(q)
      else if (/\.(m?js|jsx|css)$/.test(f)) files.push(q)
    }
  }
  list('src')
  for (const f of files) {
    const code = read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
    assert.ok(!words.test(code), `${f}: ${code.match(words)?.[0]}`)
  }
  const pkg = JSON.parse(read('package.json'))
  assert.equal({ ...pkg.dependencies, ...pkg.devDependencies }.gltfpack, undefined, 'gltfpack gone (only build-man.mjs used it)')
  // the dead exports nothing used
  for (const [f, n] of [['src/dev/cheats.js', 'runCheatNow'], ['src/world/act2Parts.js', 'buildReceiver'], ['src/levels/gates/fences.js', 'loopClearance'], ['src/levels/act2Layout.js', 'receiverLayout'], ['src/beam/branch.js', 'GATED']]) assert.ok(!new RegExp(`export (const|function) ${n}\\b`).test(read(f)), `${f}: ${n} gone`)
  // the reference shelf out of git (on disk only)
  assert.match(read('.gitignore'), /^artifacts\/$/m)
})
