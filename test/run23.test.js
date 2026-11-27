// RUN 23's TESTS: (A) the spider's sensors (the detection table), its
// laser lock and its drain, the lives, the freeze rules, the Gate kept out,
// its way round long walls, a long walk out of every keep out, tame and
// riding with no foot sliding, the maps' marker, save version 14; (B) the
// little jesters' hangouts and the big jester leading you and joining the
// parade; (C) every machine's cheat through its real click handler and the
// whole game played start to end, 55 steps. The heap checks run first (rare
// states in the other tests make V8 re-optimize late: Run 22's lesson).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

globalThis.self ??= globalThis
const config = (await import('../src/game.config.js')).default
const ROOT = path.resolve(import.meta.dirname, '..')
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8')
const S = config.spider

// the shut walls and every machine (as the long walks of Run 22 have them)
async function keepOuts() {
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { fenceBlockers } = await import('../src/levels/gates/fences.js')
  const { freshProgress, unlockAll } = await import('../src/progress/progress.js')
  return [...allObstacles(), ...fenceBlockers(unlockAll(freshProgress()))].filter((o) => Math.hypot(o.x, o.z) > 0.1 && (o.wedge === 1 || o.r < 20))
}
// one spider frame (you at x, z facing yaw)
function spiderFrame(stepSpider, s, bl, t, x, z, yaw, dw, dt = 1 / 60) {
  s.dt = dt
  s.now = t
  s.px = x
  s.pz = z
  s.py = 0
  s.pyaw = yaw
  s.dwarfs = dw
  s.frozen = 0
  stepSpider(s, bl)
}

// ── THE HEAP CHECK (first) ──────────────────────────────────────────────
test('the heap check (Part A): the spider at every jester count (hunting, searching, aiming, its lock, its grid path round a wall), tame and ridden at both speeds with its gait, the big map\'s redraw check with the spider on it', async (t) => {
  const v8 = await import('node:v8')
  const vm = await import('node:vm')
  v8.setFlagsFromString('--expose-gc')
  const gc = vm.runInNewContext('gc')
  const { createSpider, stepSpider, spiderGait, SPOSE, warmSpider } = await import('../src/world/spider.js')
  const { createMapState, tickMap } = await import('../src/map/bigMap.js')
  const { live } = await import('../src/engine/live.js')
  const bl = (await keepOuts()).slice(0, 200)
  warmSpider(bl)
  const sp = createSpider()
  const rd = createSpider()
  const out = new Float32Array(SPOSE.length)
  const map = createMapState(600)
  const frame = (i) => {
    const tt = i / 60
    // you walk a long loop; it hunts you by every row of its table
    const a = tt * 0.02
    const x = Math.sin(a) * 120
    const z = Math.cos(a) * 120
    sp.dt = 1 / 60
    sp.now = tt
    sp.px = x
    sp.pz = z
    sp.py = 0
    sp.pyaw = -a
    sp.dwarfs = (i >> 11) % 7
    sp.frozen = i % 1500 > 1480 ? 1 : 0
    stepSpider(sp, bl)
    spiderGait(sp, out)
    // the tame one ridden in circles, both speeds
    rd.dt = 1 / 60
    rd.now = tt
    rd.dwarfs = 7
    rd.ridden = 1
    rd.inF = i % 400 < 300 ? 1 : 0
    rd.inL = i % 240 < 80 ? 1 : 0
    rd.inFast = i % 1000 < 500 ? 1 : 0
    rd.pyaw = tt * 0.3
    stepSpider(rd, bl)
    spiderGait(rd, out)
    live.spider.x = sp.x
    live.spider.z = sp.z
    live.spider.yaw = sp.yaw
    live.spider.shown = 1
    map.now = i * 16.7
    tickMap(map)
  }
  const WARM = 150000
  for (let i = 0; i < WARM; i++) frame(i)
  let best = Infinity
  for (let r = 0; r < 3; r++) {
    gc()
    let alloc = 0
    for (let c = 0; c < 10000; c += 1000) {
      gc()
      const a0 = process.memoryUsage().heapUsed
      for (let i = c; i < c + 1000; i++) frame(WARM + r * 10000 + i)
      alloc += process.memoryUsage().heapUsed - a0
    }
    best = Math.min(best, alloc)
  }
  assert.ok(sp.hunts > 0 && sp.aims > 0 && sp.paths > 0, `it hunted (${sp.hunts}), aimed (${sp.aims}) and found its way round (${sp.paths} paths)`)
  assert.ok(best < 24 * 1024, `allocated ${(best / 1024).toFixed(1)} kB over 10,000 frames`)
  t.diagnostic(`run 23 part A frame code: ${(best / 1024).toFixed(1)} kB allocated in 10,000 frames`)
})

// ── PART A: THE SPIDER ──────────────────────────────────────────────────
test('the detection table: with no jester it finds you from across the whole disc (no line of sight) and walks straight at you; from 1 to 6 only within its range (140, 100, 70, 50, 35, 22 m) and a clear line, rescanning every 2 to 4.5 s, its guess off by up to its error; at 7 never (tame, aimless); the same speed at every count', async () => {
  const { createSpider, stepSpider } = await import('../src/world/spider.js')
  const D = S.detect
  assert.deepEqual(D.range.slice(1), [140, 100, 70, 50, 35, 22, 0])
  assert.ok(D.range[0] >= 2 * 220, 'the whole disc')
  assert.deepEqual(D.rescan, [0, 2, 2.5, 3, 3.5, 4, 4.5, 0])
  assert.deepEqual(D.error, [0, 1.5, 3, 4.5, 6, 8, 10, 0])
  assert.deepEqual(D.wobble, [0, 0.02, 0.04, 0.06, 0.09, 0.12, 0.16, 0])
  assert.equal(S.huntSpeed, 4.1)
  assert.equal(S.roamSpeed, 2.3)
  // 0: across the disc, a machine in the way: it knows at once and heads at you
  const s = createSpider()
  s.x = 0
  s.z = -190
  const wall = [{ x: 0, z: -150, r: 3 }]
  spiderFrame(stepSpider, s, wall, 0, 10, 195, 0, 0)
  assert.equal(s.known, 1)
  assert.equal(s.mode, 1)
  assert.ok(Math.abs(s.gx - 10) < 1e-9 && Math.abs(s.gz - 195) < 1e-9, 'exactly where you are')
  // 1..6: inside its range with a clear line it finds you (guess within its error), outside it never
  for (let k = 1; k <= 6; k++) {
    for (const inside of [true, false]) {
      const q = createSpider()
      q.x = -110
      q.z = 150
      const d = inside ? D.range[k] * 0.8 : D.range[k] * 1.15
      let found = false
      let worst = 0
      for (let i = 0; i < 60 * (D.rescan[k] + 0.5); i++) {
        spiderFrame(stepSpider, q, [], i / 60, -110 + d, 150, 0, k)
        if (q.seen === 1) {
          found = true
          worst = Math.max(worst, Math.hypot(q.gx - q.px, q.gz - q.pz))
        }
        q.x = -110 // (held still: the distance is the test; you stay out of the Gate's area)
        q.z = 150
      }
      assert.equal(found, inside, `${k} jesters, ${d.toFixed(0)} m: ${found ? 'found' : 'not found'}`)
      if (inside) assert.ok(worst <= D.error[k] + 1e-9, `its guess off by ${worst.toFixed(2)} m (at most ${D.error[k]})`)
    }
    // behind a machine (from 1 on): not found
    const q = createSpider()
    q.x = -110
    q.z = 150
    for (let i = 0; i < 60 * (D.rescan[k] + 0.5); i++) {
      spiderFrame(stepSpider, q, [{ x: -110 + Math.min(10, D.range[k] * 0.25), z: 150, r: 2 }], i / 60, -110 + D.range[k] * 0.5, 150, 0, k)
      q.x = -110
      q.z = 150
      assert.equal(q.seen, 0, `${k}: hidden behind a machine`)
    }
  }
  // 7: tame, never finds you, roams aimlessly, never locks
  const tm = createSpider()
  tm.x = 0
  tm.z = -150
  for (let i = 0; i < 60 * 60; i++) {
    spiderFrame(stepSpider, tm, [], i / 60, tm.x + 6, tm.z + 6, 0, 7)
    assert.ok(tm.mode === 4 && tm.known === 0 && tm.lk[0] === 0 && tm.caught === 0)
  }
  assert.ok(Math.hypot(tm.x, tm.z + 150) > 10, 'it roams')
  // searching: it found you (2 jesters), heads for its guess; you are gone from there: it searches round it, then roams
  const sr = createSpider()
  sr.x = -110
  sr.z = 150
  let searched = 0
  for (let i = 0; i < 60 * 40; i++) {
    const gone = i > 30
    spiderFrame(stepSpider, sr, [], i / 60, gone ? 150 : -50, gone ? -120 : 150, 0, 2)
    if (sr.mode === 2) searched++
  }
  assert.ok(searched > 60, `it searched round its guess (${searched} frames)`)
})

test('the laser lock: within 18 m with a clear line it stops about 8 m off and aims; only while its dot is on you the lock builds, 3 s takes a life (it backs off 130 to 175 m, out of your view, for 5 s); off you it drains over 1 s; behind a machine, out of range or in the Gate\'s area it drains; with more jesters its dot wobbles more', async () => {
  const { createSpider, stepSpider } = await import('../src/world/spider.js')
  const K = S.lock
  assert.equal(K.range, 18)
  assert.equal(K.stand, 8)
  assert.equal(K.seconds, 3)
  assert.equal(K.drainSeconds, 1)
  assert.equal(K.on, 0.5)
  // 0 jesters, you standing on open sand 14 m off: it closes to about 8 m, aims, and the lock fills in 3 s of the dot on you
  const s = createSpider()
  s.x = 0
  s.z = 100
  let onTime = 0
  let caughtAt = -1
  let stoodAt = 0
  for (let i = 0; i < 60 * 12 && caughtAt < 0; i++) {
    spiderFrame(stepSpider, s, [], i / 60, 0, 114, Math.PI, 0)
    if (s.onYou === 1) onTime += 1 / 60
    if (s.mode === 3) stoodAt = s.pd
    if (s.caught === 1) caughtAt = i / 60
  }
  assert.ok(caughtAt > 0, 'a life taken')
  assert.ok(Math.abs(onTime - 3) < 0.05, `the dot on you ${onTime.toFixed(2)} s in all`)
  assert.ok(stoodAt > K.stand - 1.5 && stoodAt < K.stand + 1.5, `it stood ${stoodAt.toFixed(1)} m off`)
  const d = Math.hypot(s.x, s.z - 114)
  assert.ok(d >= S.backOff[0] - 1e-6 && d <= S.backOff[1] + 1e-6, `backed off ${d.toFixed(0)} m`)
  assert.ok(s.calm > 4.9, 'leaves you alone 5 s')
  // the drain: 1.5 s of lock, then you step behind a machine: it is gone within 0.5 s (a full lock in 1 s)
  const q = createSpider()
  q.x = 0
  q.z = 100
  let i = 0
  for (; i < 60 * 12; i++) {
    spiderFrame(stepSpider, q, [], i / 60, 0, 110, Math.PI, 0)
    if (q.lk[0] >= 1.5) break
  }
  assert.ok(q.lk[0] >= 1.5)
  const block = [{ x: 0, z: (q.z + 110) / 2, r: 1.2 }]
  let drained = -1
  for (let k = 0; k < 120; k++) {
    spiderFrame(stepSpider, q, block, (i + k) / 60, 0, 110, Math.PI, 0)
    if (q.lk[0] === 0 && drained < 0) drained = k / 60
  }
  assert.ok(drained > 0 && drained <= 0.5 + S.sightCheck + 0.05, `drained in ${drained.toFixed(2)} s once hidden`)
  // the Gate's area: you inside it, it waits outside its edge and never locks
  const g = createSpider()
  g.x = 0
  g.z = 60
  for (let k = 0; k < 60 * 30; k++) {
    spiderFrame(stepSpider, g, [], k / 60, 0, 30, Math.PI, 0)
    assert.ok(Math.hypot(g.x, g.z) >= S.gateKeep + S.radius - 1e-6 && g.lk[0] === 0)
  }
  assert.ok(Math.hypot(g.x, g.z) < S.gateKeep + S.radius + 3, 'it waits at the edge')
  // the wobble: with 6 its dot is on you far less of the time than with 0 or 3
  const share = (k) => {
    const w = createSpider()
    w.x = 0
    w.z = 100
    let on = 0
    let aimed = 0
    for (let n = 0; n < 60 * 20; n++) {
      spiderFrame(stepSpider, w, [], n / 60, 0, 108, Math.PI, k)
      w.lk[0] = 0 // (no life taken: only where the dot is)
      if (w.mode === 3 && w.pd < K.stand + 0.6) {
        aimed++
        on += w.onYou
      }
    }
    return aimed ? on / aimed : 0
  }
  const s0 = share(0)
  const s3 = share(3)
  const s6 = share(6)
  assert.ok(s0 > 0.85 && s3 > 0.6 && s6 < s3, `the dot on you ${Math.round(s0 * 100)}% (0), ${Math.round(s3 * 100)}% (3), ${Math.round(s6 * 100)}% (6) of the time`)
  // the glow and tone over the screen (and a close view): a fixed table of strings, the tone set only on a step's change
  const lv = read('src/codex/Lives.jsx')
  assert.match(lv, /const LEVELS = Array\.from/)
  assert.match(lv, /className="lock-glow"/)
  assert.match(read('src/world/Spider.jsx'), /if \(step !== st\.lockStep\) \{\n\s+st\.lockStep = step\n\s+lockTone/)
  assert.match(read('src/styles.css'), /\.lock-glow \{[^}]*z-index: 7/)
})

test('the freeze: it keeps hunting in a close view and with a hint card up; it pauses (laser and all) only for the big map and the Codex; hidden in the final shot; the lives as before (3, back at the start once all are lost)', async () => {
  const sj = read('src/world/Spider.jsx')
  assert.match(sj, /s\.frozen = live\.mapOpen \|\| live\.codexOpen \|\| shot \|\| st\.resetT > 0 \? 1 : 0/)
  assert.doesNotMatch(sj, /live\.reading \|\| live\.mapOpen/)
  assert.doesNotMatch(sj, /getCard/)
  assert.match(sj, /m\.visible = near && !shot/)
  assert.match(sj, /updateProgress\(loseLife\)/)
  assert.match(sj, /live\.teleport = \{ x: START\.x, z: START\.z, yaw: START\.yaw \}\n\s+updateProgress\(refillLives\)/)
  // the rabbit's new hint, after each life lost (title "psst…"), never saying an answer
  const { LIFE_HINT, TITLES } = await import('../src/progress/hints.js')
  assert.equal(LIFE_HINT, "The spider's eyes get muddled by company. The big jester knows where the little ones hide.")
  assert.equal(TITLES.nudge, 'psst…')
  assert.match(read('src/world/Critters.jsx'), /kind === 'hit' \|\| kind === 'back'/)
})

test('its way round a long wall of light: with no jester it reaches you on the far side of a shut sector\'s wall about as fast as the shortest way round allows (a grid path, never stuck behind it)', async () => {
  const { createSpider, stepSpider } = await import('../src/world/spider.js')
  const { createGrid, buildGrid, fieldTo, fieldDistance } = await import('../src/world/gridPath.js')
  const { fenceBlockers } = await import('../src/levels/gates/fences.js')
  const { freshProgress, unlockAll } = await import('../src/progress/progress.js')
  const bl = fenceBlockers(unlockAll(freshProgress()))
  // you inside Ring 2 under The Abacus' wall (Ring 3, south), it outside in Ring 4: the straight line runs through the wall
  for (const [from, to] of [
    [{ x: 0, z: 198 }, { x: 0, z: 108 }],
    [{ x: -60, z: 185 }, { x: 30, z: 112 }],
  ]) {
    const g = createGrid(S.path.cell, S.gateKeep, S.radius + 0.4)
    buildGrid(g, bl)
    g.gx = to.x
    g.gz = to.z
    fieldTo(g)
    g.qx = from.x
    g.qz = from.z
    fieldDistance(g)
    const way = g.wx
    const straight = Math.hypot(to.x - from.x, to.z - from.z)
    assert.ok(way > straight + 20 && way < 1000, `the way round ${way.toFixed(0)} m (straight ${straight.toFixed(0)} m)`)
    const s = createSpider()
    s.x = from.x
    s.z = from.z
    let reached = -1
    for (let i = 0; i < 60 * 300 && reached < 0; i++) {
      spiderFrame(stepSpider, s, bl, i / 60, to.x, to.z, 0, 0)
      s.lk[0] = 0
      if (s.pd < S.lock.range && s.clear === 1) reached = i / 60
    }
    assert.ok(reached > 0, 'it got to you')
    const best = (way - S.lock.range) / S.huntSpeed
    assert.ok(reached < best * 1.3 + 5, `in ${reached.toFixed(0)} s (the shortest way round takes ${best.toFixed(0)} s)`)
    assert.ok(s.paths > 0, 'by its grid path')
  }
})

test('a 15 minute walk (3 jesters collected): it stays out of the column and the Gate\'s area, every machine, every shut wall and installation, and inside the wall; it hunts and aims', async () => {
  const { createSpider, stepSpider, spiderGait, SPOSE } = await import('../src/world/spider.js')
  const { inWedge } = await import('../src/levels/gates/fences.js')
  const bl = await keepOuts()
  const s = createSpider()
  const out = new Float32Array(SPOSE.length)
  const seen = [0, 0, 0, 0]
  for (let i = 0; i < 60 * 900; i++) {
    const t = i / 60
    const a = t * 0.017
    const r = 80 + 55 * (0.5 - 0.5 * Math.cos(t * 0.007))
    spiderFrame(stepSpider, s, bl, t, Math.sin(a) * r, Math.cos(a) * r, -a, 3)
    if (s.pd < S.drawRange) spiderGait(s, out)
    else s.feetOk = 0
    seen[s.mode]++
    assert.ok(Math.hypot(s.x, s.z) >= S.gateKeep + S.radius - 1e-6, "never in the Gate's area")
    if (i % 4 === 0)
      for (const b of bl) {
        if (b.wedge === 1) assert.ok(!inWedge(b, s.x, s.z, -0.01), 'never inside a shut wall')
        else assert.ok(Math.hypot(s.x - b.x, s.z - b.z) >= b.r + S.radius - 1e-6, 'never through a machine or an installation')
      }
    assert.ok(Math.hypot(s.x, s.z) <= 220 - config.world.wallInset - S.radius + 1e-6, 'inside the wall')
  }
  assert.ok(seen[1] > 0 && seen[3] > 0, `hunting ${seen[1]}, searching ${seen[2]}, aiming ${seen[3]} frames`)
})

test('tame at 7 and ridden: it turns and walks the way you look at 15 m/s (Shift 22), keeping out of the column and every machine (the Gate\'s area allowed); at 22 m/s its standing feet stay planted and in its legs\' reach (no sliding); E sets you down beside it; never saved; no Fly, no close views, a map jump gets you off first', async () => {
  const { createSpider, stepSpider, spiderGait, SPOSE, LEGS, legRest } = await import('../src/world/spider.js')
  const bl = (await keepOuts()).filter((b) => b.wedge !== 1)
  const s = createSpider()
  s.x = 0
  s.z = 120
  const out = new Float32Array(SPOSE.length)
  const R = S.ride
  const G = S.gait
  let top = 0
  let inGate = 0
  let slid = 0
  let worstReach = 0
  const prev = new Float64Array(LEGS * 2)
  const prevSwing = new Uint8Array(LEGS)
  for (let i = 0; i < 60 * 180; i++) {
    const t = i / 60
    s.dt = 1 / 60
    s.now = t
    s.dwarfs = 7
    s.frozen = 0
    s.ridden = 1
    s.inF = 1
    s.inFast = t > 20 ? 1 : 0
    s.inL = 0
    s.inR = 0
    s.inB = 0
    s.pyaw = Math.atan2(s.x, s.z) + (t < 140 ? Math.PI * 0.62 : 0.15) // (round the column, then in toward it)
    stepSpider(s, bl)
    spiderGait(s, out)
    top = Math.max(top, s.v[0])
    if (Math.hypot(s.x, s.z) < S.gateKeep) inGate++
    assert.ok(Math.hypot(s.x, s.z) >= config.world.gate.radius + config.player.gateClearance + S.radius - 1e-6, 'never in the column')
    if (i % 3 === 0) for (const b of bl) assert.ok(Math.hypot(s.x - b.x, s.z - b.z) >= b.r + S.radius - 0.01, 'never through a machine') // (1 cm: squeezed between the Gate's packed furniture)
    // the standing feet: planted (never moved while standing), and within its legs' reach of their hips
    const c = Math.cos(s.yaw)
    const sn = Math.sin(s.yaw)
    for (let k = 0; k < LEGS; k++) {
      if (s.swing[k] === 0 && prevSwing[k] === 0 && i > 0 && s.v[0] > R.speed - 0.5) {
        const m = Math.hypot(s.fx[k] - prev[k * 2], s.fz[k] - prev[k * 2 + 1])
        if (m > 1e-9) slid++
      }
      prev[k * 2] = s.fx[k]
      prev[k * 2 + 1] = s.fz[k]
      prevSwing[k] = s.swing[k]
      const r = legRest(k)
      const hx = s.x + r.hx * c + r.hz * sn
      const hz = s.z - r.hx * sn + r.hz * c
      const reach = Math.hypot(Math.hypot(s.fx[k] - hx, s.fz[k] - hz) - S.coxa, S.bodyHeight) // (its reach along the sand, as on flat sand: on a hill's slope a downhill foot reaches a little farther, the IK straightens the leg)
      if (s.swing[k] === 0 && s.v[0] > R.speed - 0.5) worstReach = Math.max(worstReach, reach)
    }
  }
  assert.ok(Math.abs(top - R.fast) < 0.3, `top speed ${top.toFixed(1)} m/s`)
  assert.equal(slid, 0, 'no standing foot ever slid')
  assert.ok(worstReach <= S.femur + S.tibia + 1e-3, `its standing feet within reach on flat sand (${worstReach.toFixed(2)} of ${(S.femur + S.tibia).toFixed(2)} m)`)
  assert.ok(G.strideMax * G.rateMax >= R.fast, 'the stride rate capped, its feet still plant at 22 m/s')
  assert.ok(inGate > 0, "ridden, it may enter the Gate's area")
  // riding: no Fly, no close views, a map jump first gets you off, never saved
  assert.match(read('src/world/Player.jsx'), /live\.ride\.on \|\| e\.repeat\) return \/\/ \(Run 23: riding the spider: no Fly\)/)
  assert.match(read('src/world/Interact.jsx'), /if \(live\.ride\.on\) \{\n\s+live\.ride\.off = true/)
  assert.match(read('src/App.jsx'), /if \(live\.ride\.on\) live\.ride\.on = false \/\/ \(Run 23\) a map jump gets you off/)
  assert.match(read('src/App.jsx'), /live\.ride\.on\) return false/)
  assert.doesNotMatch(read('src/progress/progress.js'), /\bride\b|riding|ridden/)
  assert.equal(R.eye, 2.3)
  assert.equal(R.speed, 15)
  assert.equal(R.fast, 22)
})

test('the maps: the spider a small red marker with its heading on the corner map and the big map while it is on, grey once tame, none when switched off; the dev panel\'s "spider to me" (40 m off, out of view, hunting); ?perf\'s spider line (its mode, its range, its lock); save version 14 (version 13\'s "gone" is "tame")', async () => {
  const mp = read('src/map/Maps.jsx')
  assert.match(mp, /className="spider-mark"/)
  assert.match(mp, /const look = sp\.shown \? \(sp\.tame \? 'tame' : 'on'\) : 'off'/)
  const css = read('src/styles.css')
  assert.match(css, /\.spider-mark\[data-look='off'\] \{\n\s+display: none;/)
  assert.match(css, /\.spider-mark\[data-look='tame'\] \.spider-body/)
  const bm = read('src/map/bigMap.js')
  assert.match(bm, /drawSpider\(ctx, st\)\n\s+drawYou\(ctx, st\)/)
  assert.match(bm, /if \(\(st\.spLook & 1\) === 0\) return/)
  // the big map's redraw notices it moving
  const { createMapState, tickMap } = await import('../src/map/bigMap.js')
  const { live } = await import('../src/engine/live.js')
  const m = createMapState(600)
  m.now = 0
  tickMap(m)
  m.now = 1000
  assert.equal(tickMap(m), false)
  live.spider.x += 5
  m.now = 2000
  assert.equal(tickMap(m), true, 'it redraws when the spider moves')
  // "spider to me": 40 m from you, behind you, hunting
  const { createSpider, spiderToYou } = await import('../src/world/spider.js')
  const s = createSpider()
  s.px = 60
  s.pz = 120
  s.pyaw = 0
  spiderToYou(s, [])
  const d = Math.hypot(s.x - 60, s.z - 120)
  assert.ok(Math.abs(d - S.toMe) < 1e-6 && s.mode === 1, `${d.toFixed(1)} m off, hunting`)
  assert.ok(s.z - 120 > 0, 'out of your view (behind you: you face north)')
  assert.match(read('src/DevPanel.jsx'), /spider to me/)
  const pm = read('src/engine/PerfMeter.jsx')
  assert.match(pm, /finds you within/)
  assert.match(pm, /lock \$\{live\.spider\.lockSeconds\.toFixed\(1\)\} s/)
  assert.match(read('src/world/Spider.jsx'), /const MODES = \['roaming', 'hunting', 'searching', 'aiming', 'tame', 'ridden'\]/)
  // the save
  const { freshProgress, serialize, parseSave } = await import('../src/progress/progress.js')
  assert.equal(config.save.version, 14)
  const p = freshProgress()
  assert.deepEqual(p.spider, { tame: false })
  const v13 = JSON.parse(serialize(p))
  v13.v = 13
  v13.spider = { gone: true }
  assert.ok(parseSave(JSON.stringify(v13)).spider.tame, "version 13's gone is tame")
  v13.spider = { gone: false }
  assert.equal(parseSave(JSON.stringify(v13)).spider.tame, false)
})

test('the warm up covers the new spider code: every table row, aiming and its lock to a life, its grid path, "spider to me", tame and ridden at both speeds (no new program: the ride camera, the lock glow and the map markers are no 3D draw)', async () => {
  const sp = read('src/world/spider.js')
  const warm = sp.slice(sp.indexOf('export function warmSpider'))
  for (const want of ['spiderToYou(s, blockers)', 's.ridden = ph >= 10', 's.inFast', 's.dwarfs = ph < 9 ? ph % 7 : 7', 's.frozen']) assert.ok(warm.includes(want), want)
  assert.match(read('src/world/Spider.jsx'), /warmSpider\(live\.blockers\)/)
  // no new shader file: the lock glow is HTML, the markers SVG and canvas, the ride the same camera
  assert.doesNotMatch(read('src/codex/Lives.jsx'), /from 'three'/)
})
