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

test('the heap check (Part B): the little jesters idling at their hangouts, the big jester chased and leading (his grid path), pointing and juggling by a little one, and walking in the parade', async (t) => {
  const v8 = await import('node:v8')
  const vm = await import('node:vm')
  v8.setFlagsFromString('--expose-gc')
  const gc = vm.runInNewContext('gc')
  const { FENCED } = await import('../src/levels/gates/fences.js')
  const { hangoutPlan } = await import('../src/world/hangouts.js')
  const { createDwarf, stepDwarf, dwarfPose } = await import('../src/world/dwarves.js')
  const { POSE, createJester, stepJester, jesterPose, warmCritters } = await import('../src/world/critters.js')
  const bl = (await keepOuts()).slice(0, 200)
  warmCritters(bl)
  const H = hangoutPlan()
  const ds = FENCED.map((k, i) => createDwarf(H[i], config.dwarves.styles[k]))
  const pose = new Float32Array(POSE.length)
  const lead = createJester()
  const par = createJester()
  for (let i = 0; i < 7; i++) {
    lead.lon[i] = 1
    lead.lx[i] = H[i].x
    lead.lz[i] = H[i].z
  }
  par.all = 1
  const me = { x: H[0].x + 40, z: H[0].z + 20 }
  const frame = (i) => {
    const tt = i / 60
    for (const d of ds) {
      d.px = d.sx + Math.sin(tt * 0.2) * 9
      d.pz = d.sz + Math.cos(tt * 0.2) * 9
      d.now = tt
      d.dt = 1 / 60
      stepDwarf(d)
      dwarfPose(d, pose)
    }
    // you chase the leading jester, keeping about 11 m behind him; every 40 s you start again 40 m off
    if (i % 2400 === 0 && lead.state !== 0 && i > 0) {
      me.x = lead.x + 20
      me.z = lead.z + 10
    }
    const dx = lead.x - me.x
    const dz = lead.z - me.z
    const d = Math.sqrt(dx * dx + dz * dz) || 1
    if (d > 11) {
      me.x += (dx / d) * 4.8 / 60
      me.z += (dz / d) * 4.8 / 60
    }
    lead.dt = 1 / 60
    lead.now = tt
    lead.px = me.x
    lead.pz = me.z
    lead.pyaw = Math.atan2(-dx, -dz)
    stepJester(lead, bl)
    jesterPose(lead, pose)
    par.dt = 1 / 60
    par.now = tt
    const a = tt * 0.03
    par.px = Math.sin(a) * 120
    par.pz = Math.cos(a) * 120
    par.pyaw = -a + Math.PI / 2
    par.eyeX = par.px
    par.eyeZ = par.pz
    par.lookX = par.px - Math.sin(par.pyaw) * 7
    par.lookZ = par.pz - Math.cos(par.pyaw) * 7
    stepJester(par, bl)
    jesterPose(par, pose)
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
  assert.ok(lead.leads > 0 && lead.shows > 0 && par.state === 6, `he led (${lead.leads}), showed a little one (${lead.shows}), walked in the parade`)
  assert.ok(best < 24 * 1024, `allocated ${(best / 1024).toFixed(1)} kB over 10,000 frames`)
  t.diagnostic(`run 23 part B frame code: ${(best / 1024).toFixed(1)} kB allocated in 10,000 frames`)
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
  assert.doesNotMatch(read('src/progress/progress.js'), /riding|ridden|ride\.on/) // (only whether you once rode it: the walkthrough's last step)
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
  assert.deepEqual(p.spider, { tame: false, rode: false })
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

// ── PART B: THE HANGOUTS AND THE BIG JESTER ─────────────────────────────
test('the hangouts: 7 spots on open sand spread round the disc, at least 60 m apart and 80 m from the start, never inside a gated sector\'s wedge, off every pad, beam leg, surge path, installation and machine and the start\'s and the Gate spot\'s views, on the sand; every one reachable on foot from the start at every walkthrough state', async () => {
  const { hangoutPlan } = await import('../src/world/hangouts.js')
  const { FENCED, fenceBlockers, inWedge, nearFenceLine } = await import('../src/levels/gates/fences.js')
  const { keepOffLegs } = await import('../src/world/props.js')
  const { legDistance } = await import('../src/beam/legs.js')
  const { padDist, groundAt } = await import('../src/world/ground.js')
  const { START, inStartView } = await import('../src/sectors/start.js')
  const { inLandingView } = await import('../src/world/crystals.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { freshProgress, unlockAll } = await import('../src/progress/progress.js')
  const { STEPS, runNextStep } = await import('../src/dev/walkthrough.js')
  const { createGrid, buildGrid, fieldTo, fieldDistance } = await import('../src/world/gridPath.js')
  const H = config.dwarves.hangouts
  const plan = hangoutPlan()
  assert.deepEqual(plan.map((h) => h.key), FENCED)
  const legs = keepOffLegs()
  const wedges = fenceBlockers(unlockAll(freshProgress()))
  const obs = allObstacles().filter((o) => o.r !== H.keep)
  for (const h of plan) {
    for (const q of plan) if (q !== h) assert.ok(Math.hypot(h.x - q.x, h.z - q.z) >= H.apart, `${h.key} and ${q.key} at least ${H.apart} m apart`)
    assert.ok(Math.hypot(h.x - START.x, h.z - START.z) >= 80, `${h.key}: 80 m from the start`)
    for (const w of wedges) assert.ok(!inWedge(w, h.x, h.z, 0), `${h.key}: in no gated sector`)
    assert.ok(!nearFenceLine(h.x, h.z, 3), `${h.key}: off every wall's seam`)
    assert.ok(padDist(h.x, h.z) > config.world.sand.padRadius + 3, `${h.key}: off every pad`)
    assert.ok(legDistance(legs, h.x, h.z) > 3, `${h.key}: off every beam leg and surge path`)
    assert.ok(!inStartView(h.x, h.z) && !inLandingView(h.x, h.z), `${h.key}: out of the start's and the Gate spot's views`)
    for (const o of obs) assert.ok(Math.hypot(h.x - o.x, h.z - o.z) > o.r + 2, `${h.key}: off every machine and installation`)
    assert.ok(Math.abs(groundAt(h.x, h.z) - h.y) < 1e-9)
  }
  // spread round the disc: no gap between neighbours' bearings over 120°
  const bearings = plan.map((h) => (Math.atan2(h.x, -h.z) + Math.PI * 2) % (Math.PI * 2)).sort((a, b) => a - b)
  const gaps = bearings.map((b, i) => ((bearings[(i + 1) % 7] - b + Math.PI * 2) % (Math.PI * 2)) * (180 / Math.PI))
  assert.ok(Math.max(...gaps) < 120, `spread round (largest gap ${Math.max(...gaps).toFixed(0)}°)`)
  // reachable on foot from the start at every walkthrough state (a grid search round the shut walls, the column and every machine)
  const machines = obs.filter((o) => Math.hypot(o.x, o.z) > 0.1)
  let p = freshProgress()
  let states = 0
  let last = ''
  for (let i = 0; i <= STEPS.length; i++) {
    const shut = fenceBlockers(p)
    const key = shut.map((b) => b.x.toFixed(1)).join()
    if (key !== last) {
      last = key
      states++
      const g = createGrid(1, config.world.gate.radius + config.player.gateClearance, 0.35)
      buildGrid(g, [...machines, ...shut])
      g.gx = START.x
      g.gz = START.z
      fieldTo(g)
      for (const h of plan) {
        g.qx = h.x
        g.qz = h.z
        fieldDistance(g)
        assert.ok(Number.isFinite(g.wx), `${h.key} reachable from the start (state ${states})`)
      }
    }
    if (i < STEPS.length) p = runNextStep(p, allObstacles()).p
  }
  assert.ok(states >= 8, `${states} gate states`)
})

test('each little jester plays his own idle at his hangout (the drummer drums, the lute player plays, the bell ringer rings, the key keeper jingles, the juggler juggles, the napper naps and wakes as you come near, the reader reads), taps and waves as you come near; collectable any time; solving a gate only drains its wall', async () => {
  const { FENCED } = await import('../src/levels/gates/fences.js')
  const { hangoutOf } = await import('../src/world/hangouts.js')
  const { PROPS, createDwarf, stepDwarf, dwarfPose, collectLook } = await import('../src/world/dwarves.js')
  const { POSE, JB } = await import('../src/world/critters.js')
  const want = { H: 'drum', W: 'lute', A: 'bell', G: 'keys', N: 'juggle', J: 'nap', Lp: 'book' }
  for (const k of FENCED) {
    assert.equal(config.dwarves.styles[k].prop, want[k])
    const d = createDwarf(hangoutOf(k), config.dwarves.styles[k])
    assert.equal(PROPS[d.prop], want[k])
    const pose = new Float32Array(POSE.length)
    let lo = Infinity
    let hi = -Infinity
    let waved = false
    let woke = d.awake
    for (let i = 0; i < 60 * 20; i++) {
      const far = i < 60 * 10
      d.px = d.sx + (far ? 25 : 3)
      d.pz = d.sz
      d.now = i / 60
      d.dt = 1 / 60
      stepDwarf(d)
      dwarfPose(d, pose)
      if (!far) waved ||= d.wave > 0
      woke = Math.max(woke, d.awake)
      const arm = pose[JB.elbowR * 3] + pose[JB.shoulderR * 3] + pose[JB.elbowL * 3] + (pose[POSE.ballsOn] > 0 ? pose[POSE.balls + 1] : 0)
      if (far) {
        lo = Math.min(lo, arm)
        hi = Math.max(hi, arm)
      }
    }
    assert.equal(d.state, 0, `${k}: idling, never bowing or sitting by a gate`)
    assert.ok(waved, `${k}: waves as you come near`)
    if (want[k] === 'nap') assert.ok(woke > 0.9, 'the napper wakes as you come near')
    else if (want[k] !== 'book') assert.ok(hi - lo > 0.05, `${k}: his hands busy with his ${want[k]} (${(hi - lo).toFixed(3)})`)
    collectLook(d, 0)
    assert.equal(d.state, 4, 'collectable any time: he hops up')
  }
  const dw = read('src/world/dwarves.js')
  assert.doesNotMatch(dw, /export function seatDwarf/)
  assert.doesNotMatch(dw, /d\.open/)
  assert.match(read('src/world/Fences.jsx'), /createDwarf\(hangoutOf\(key\), style\)/)
  const { freshProgress, openFence, collectDwarf } = await import('../src/progress/progress.js')
  const q = openFence(freshProgress(), 'H')
  assert.ok(q.fences.H.open && !q.crew.H, 'solving a gate drains its wall, its little jester is not collected by it')
  assert.ok(collectDwarf(freshProgress(), 'J').crew.J, 'collected any time')
})

test('the big jester: chased while little ones are left he leads you to the nearest one round the keep outs, 9 to 16 m ahead, glancing back, waiting if you fall 25 m behind; by him he points and juggles, then skips off before you get within 8 m; you never get within 8 m', async () => {
  const { hangoutPlan } = await import('../src/world/hangouts.js')
  const { createJester, stepJester, jesterPose, POSE } = await import('../src/world/critters.js')
  const bl = await keepOuts()
  const H = hangoutPlan()
  const L = config.jester.walker.lead
  assert.deepEqual([L.chaseRange, L.chaseSeconds, L.ahead[0], L.ahead[1], L.wait, L.there], [30, 1.5, 9, 16, 25, 10])
  const pose = new Float32Array(POSE.length)
  for (const start of [0, 3, 5]) {
    const j = createJester()
    for (let i = 0; i < 7; i++) {
      j.lon[i] = 1
      j.lx[i] = H[i].x
      j.lz[i] = H[i].z
    }
    // you start 26 m off him somewhere 70 to 90 m from the start's little one
    const h0 = H[start]
    const me = { x: h0.x * 0.55, z: h0.z * 0.55 }
    let minD = Infinity
    let ledTo = -1
    let pointed = 0
    let glanced = 0
    let waited = false
    let fled = false
    let leadAt = -1
    for (let i = 0; i < 60 * 300; i++) {
      const t = i / 60
      j.dt = 1 / 60
      j.now = t
      j.px = me.x
      j.pz = me.z
      const dx = j.x - me.x
      const dz = j.z - me.z
      const d = Math.hypot(dx, dz)
      j.pyaw = Math.atan2(-dx, -dz)
      stepJester(j, bl)
      jesterPose(j, pose)
      if (j.shown === 1) minD = Math.min(minD, Math.hypot(j.x - me.x, j.z - me.z))
      if (j.state === 4 && ledTo < 0) {
        ledTo = j.ti
        leadAt = t
        const best = H.map((h, k) => [Math.hypot(h.x - j.x, h.z - j.z), k]).sort((a, b) => a[0] - b[0])[0][1]
        assert.equal(ledTo, best, `(${start}) toward the nearest little one`)
      }
      if (j.state === 5) pointed++
      if (j.look > 0.5) glanced++
      // you: after his lead begins, a pause of 12 s mid way (you fall behind), then you follow him at a jog, keeping about 11 m
      const pause = leadAt >= 0 && t > leadAt + 2 && t < leadAt + 12
      if (j.state === 4 && pause && Math.hypot(j.x - me.x, j.z - me.z) > L.wait && j.speed < 0.2) waited = true
      if (j.state === 3 && pointed > 0) {
        fled = true
        break
      }
      // by the little one: you walk up to him (not to the big jester), then on toward the big jester
      if (j.state === 5 || pointed > 0) {
        const tx = pointed > 60 && Math.hypot(H[ledTo].x - me.x, H[ledTo].z - me.z) < 3 ? j.x : H[ledTo].x
        const tz = pointed > 60 && Math.hypot(H[ledTo].x - me.x, H[ledTo].z - me.z) < 3 ? j.z : H[ledTo].z
        const gx = tx - me.x
        const gz = tz - me.z
        const g = Math.hypot(gx, gz) || 1
        if (g > 2.5 || tx === j.x) {
          me.x += (gx / g) * 4.8 / 60
          me.z += (gz / g) * 4.8 / 60
        }
      } else if (!pause && (d > 11 || j.state !== 4)) {
        const step = 4.8 / 60
        me.x += (dx / (d || 1)) * step
        me.z += (dz / (d || 1)) * step
      }
    }
    // the nearest little one to where he was when the chase began
    assert.ok(ledTo >= 0, `(${start}) chased, he led`)
    assert.ok(pointed > 60, `(${start}) by him he pointed and juggled (${pointed} frames)`)
    assert.ok(fled, `(${start}) and skipped off as you came on`)
    assert.ok(glanced > 0, `(${start}) he glanced back`)
    assert.ok(waited, `(${start}) he waited when you fell behind`)
    assert.ok(minD > config.jester.walker.flee - 1e-6, `(${start}) never within 8 m: ${minD.toFixed(2)} m`)
  }
  // with none left he just roams (no lead)
  const j = createJester()
  for (let i = 0; i < 60 * 30; i++) {
    j.dt = 1 / 60
    j.now = i / 60
    j.px = 100 + (i / 60) * 4.8 * 0.2
    j.pz = 60
    j.pyaw = 0
    stepJester(j, [])
    assert.notEqual(j.state, 4)
  }
})

test('at all 7 the big jester walks in the parade beside the rabbit: keeping up, out of every keep out, never under the center dot, never fleeing, hidden in a close view; popping in after a jump', async () => {
  const { createJester, stepJester, jesterPose, POSE } = await import('../src/world/critters.js')
  const { inWedge } = await import('../src/levels/gates/fences.js')
  const { createWalker, stepWalker } = await import('../src/engine/fly.js')
  const bl = (await keepOuts()).filter((o) => o.r !== config.dwarves.hangouts.keep)
  const j = createJester()
  j.all = 1
  const pose = new Float32Array(POSE.length)
  // you walk for real (the walker: never through a shut wall), round the disc with stops, and jump across it once
  const walk = (t) => {
    const tt = t % 40 > 33 ? Math.floor(t / 40) * 40 + 33 : t
    const a = tt * 0.03
    return { x: Math.sin(a) * 110, z: Math.cos(a) * 110, still: tt !== t }
  }
  const me = createWalker(walk(0).x, walk(0).z)
  const keys = { f: false, jog: false }
  let underDot = 0
  let n = 0
  const far = []
  let pops = 0
  for (let i = 0; i < 60 * 240; i++) {
    const t = i / 60
    const w = walk(t)
    me.dt = 1 / 60
    const gx = t >= 120 ? -w.x : w.x
    const gz = t >= 120 ? -w.z : w.z
    if (i === 60 * 120) {
      pops = j.pops
      me.x = gx
      me.z = gz
    }
    me.yaw = Math.atan2(-(gx - me.x), -(gz - me.z))
    keys.f = !w.still && Math.hypot(gx - me.x, gz - me.z) > 0.5
    stepWalker(me, keys, bl)
    j.dt = 1 / 60
    j.now = t
    j.px = me.x
    j.pz = me.z
    j.pyaw = me.yaw
    j.eyeX = me.x
    j.eyeZ = me.z
    j.lookX = me.x - Math.sin(me.yaw) * 7
    j.lookZ = me.z - Math.cos(me.yaw) * 7
    stepJester(j, bl)
    jesterPose(j, pose)
    assert.equal(j.state, 6, 'in the parade (never fleeing)')
    if (i % 10) continue
    for (const b of bl) {
      if (b.wedge === 1) assert.ok(!inWedge(b, j.x, j.z, -0.01), 'never in a shut wall')
      else assert.ok(Math.hypot(j.x - b.x, j.z - b.z) >= b.r - 0.02, 'never through a machine')
    }
    const vx = j.lookX - j.eyeX
    const vz = j.lookZ - j.eyeZ
    const q = Math.max(0, Math.min(1, ((j.x - j.eyeX) * vx + (j.z - j.eyeZ) * vz) / (vx * vx + vz * vz)))
    n++
    if (Math.hypot(j.x - (j.eyeX + vx * q), j.z - (j.eyeZ + vz * q)) < 0.4) underDot++
    if (Math.abs(t - 120) > 2) far.push(Math.hypot(j.x - me.x, j.z - me.z))
  }
  far.sort((a, b) => a - b)
  assert.ok(far[Math.floor(far.length * 0.95)] < 8, `he keeps up (95% within ${far[Math.floor(far.length * 0.95)].toFixed(1)} m)`)
  assert.ok(underDot / n < 0.01, `under the dot ${((underDot / n) * 100).toFixed(2)}%`)
  assert.ok(j.pops > pops, 'after a jump he pops in')
  assert.match(read('src/world/Critters.jsx'), /m\.visible = !shot && j\.shown === 1 && !\(j\.state === 6 && RD\)/)
  assert.match(read('src/world/Critters.jsx'), /j\.all = left === 0 \? 1 : 0/)
})

test('save version 14: collected little jesters carry over from version 13 (only by an open gate there) and stay collected anywhere in 14; uncollected ones at their hangouts; versions 10 to 13 load; the rabbit\'s lonely hint near a hangout', async () => {
  const { freshProgress, serialize, parseSave, collectDwarf, crewCount, openFence } = await import('../src/progress/progress.js')
  const { hintFor, DWARF_HINT } = await import('../src/progress/hints.js')
  const { hangoutOf } = await import('../src/world/hangouts.js')
  let p = collectDwarf(collectDwarf(openFence(freshProgress(), 'H'), 'H'), 'A') // (A's gate still shut)
  const v14 = parseSave(serialize(p))
  assert.ok(v14.crew.H && v14.crew.A && crewCount(v14) === 2, 'version 14 keeps both')
  const old = JSON.parse(serialize(p))
  old.v = 13
  old.spider = { gone: false }
  const v13 = parseSave(JSON.stringify(old))
  assert.ok(v13 && v13.v === 14 && v13.crew.H && !v13.crew.A, 'version 13: only by an open gate')
  for (const v of [10, 11, 12]) {
    const o = JSON.parse(serialize(freshProgress()))
    o.v = v
    delete o.crew
    delete o.lives
    delete o.spider
    if (v === 10) delete o.fences
    const b = parseSave(JSON.stringify(o))
    assert.ok(b && b.v === 14 && crewCount(b) === 0 && b.spider.tame === false, `version ${v} loads`)
  }
  assert.equal(parseSave(JSON.stringify({ ...old, v: 9 })), null)
  const h = hangoutOf('N')
  assert.equal(hintFor(freshProgress(), h.x + 3, h.z, new Map()).text, DWARF_HINT, 'lonely, near his hangout')
  assert.notEqual(hintFor(collectDwarf(freshProgress(), 'N'), h.x + 3, h.z, new Map()).text, DWARF_HINT)
})

// ── PART C: THE CHEATS AND THE WHOLE WALKTHROUGH ────────────────────────
test('every branch machine\'s cheat solves it through its real click handler (kit.click, then its solve), from the walkthrough\'s state before its lesson and from scrambled states', async (t) => {
  const { MIRRORS } = await import('../src/beam/branch.js')
  const { runKitCheat } = await import('./helpers/kitCheat.js')
  let worst = 0
  for (const key of MIRRORS) {
    for (const [scramble, seed] of [[0, 1], [3, 2], [9, 3]]) {
      const r = runKitCheat(key, { scramble, seed })
      assert.ok(r.ok, `${key} (scramble ${scramble}): solved by its cheat`)
      if (r.kit) assert.equal(typeof r.kit.cheat, 'function', `${key} has its cheat`)
      worst = Math.max(worst, r.seconds)
    }
  }
  t.diagnostic(`28 branch machines, 3 states each: the slowest cheat ${worst.toFixed(1)} s of game time`)
})

test('every gate machine\'s cheat reaches its answer from every one of its settings by its own click rule, never through a setting that burns its fuse; Act 1\'s, the cradle\'s, the processor\'s, the stones\', the jar\'s and each little jester\'s cheats solve them through their real handlers from the walkthrough\'s states', async () => {
  const { PUZZLES, clickGate, settingsCount } = await import('../src/levels/gates/index.js')
  const { gatePlan } = await import('../src/world/fenceKits.js')
  for (const k of Object.keys(PUZZLES)) {
    const P = PUZZLES[k]
    for (let v = 0; v < settingsCount(k); v++) {
      if (P.read(v).burn) continue
      let x = v
      for (const st of gatePlan(k, v)) {
        x = clickGate(k, x, st.pick, st.dir)
        assert.ok(!P.read(x).burn, `${k} from ${v}: never burns`)
      }
      assert.equal(x, P.ANSWER, `${k} from ${v}`)
    }
  }
  // the rest, each from the walkthrough's state just before its step, through the Node world's real handlers
  const { createPlayEnv } = await import('./helpers/playEnv.js')
  const { createCheatRun, stepCheatRun } = await import('../src/dev/cheats.js')
  const { STEPS, runNextStep } = await import('../src/dev/walkthrough.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { freshProgress } = await import('../src/progress/progress.js')
  const OWNER = { 1: 'switchboard', 2: 'pulley', 3: 'turntable B', 4: 'turntable C', 5: 'switchboard' }
  const obs = allObstacles()
  let p = freshProgress()
  for (const step of STEPS) {
    const owner = OWNER[step.n] ?? (step.fence ? `gate ${step.fence}` : step.name === 'The gem cradle' ? 'gate cradle' : step.name === 'The processor' ? 'gate processor' : step.name === 'The Wing Stone' ? 'wing stone' : step.name === 'The Run Stone' ? 'run stone' : null)
    if (owner) {
      const env = createPlayEnv(p)
      for (let i = 0; i < 90; i++) env.tick(1 / 30) // (the surges land, the Switchboard wakes)
      if (owner === 'run stone') {
        const { live } = await import('../src/engine/live.js')
        live.yaw = 0
      }
      const run = createCheatRun(owner, env.cheat(owner))
      for (let i = 0; i < 30 * 120 && !run.done; i++) {
        env.tick(1 / 30)
        stepCheatRun(run, 1 / 30, 1, (r) => env.turn(r))
      }
      for (let i = 0; i < 30 * 5; i++) env.tick(1 / 30)
      assert.ok(step.done(env.progress()), `step ${step.n} (${step.name}): solved by its cheat (${run.clicks} clicks)`)
    }
    p = runNextStep(p, obs).p
  }
  // a little jester's and the spider's: their scenes register their own use (a click on them)
  assert.match(read('src/world/Fences.jsx'), /registerCheat\(`dwarf \$\{it\.key\}`/)
  assert.match(read('src/world/Spider.jsx'), /registerCheat\('spider'/)
  assert.match(read('src/world/Finale.jsx'), /registerCheat\(JAR_OWNER/)
  // the cheats click through the same handlers the mouse uses (the scenes' own use)
  assert.match(read('src/world/BranchScene.jsx'), /registerCheat\(kit\.owner, \{ \.\.\.kitCheat\(kit, use,/)
  assert.match(read('src/world/FinaleScene.jsx'), /\.\.\.kitCheat\(kit, use,/)
  assert.match(read('src/world/SwitchboardScene.jsx'), /const flipLever = \(k\) => switchboardClick\(c, k\)/)
  assert.match(read('src/world/PulleyScene.jsx'), /const hangOrLift = \(i\) => pulleyWeight\(c, i\)/)
  assert.match(read('src/world/TurntableScene.jsx'), /const flipLever = \(i\) => turntableLever\(c, i\)/)
  assert.equal(config.dev.cheat.every, 0.45)
})

test('play the whole game (fake time, from a fresh game): every one of the 55 steps done by its glide, close view, cheat and completion with no fallback, to won, all 7 collected, the spider tame and ridden; the held loop home and locked after every step; how long it takes at 1x, 2x and 4x', async (t) => {
  const { createPlayEnv } = await import('./helpers/playEnv.js')
  const { createPlay, startPlay, stepPlay } = await import('../src/dev/playthrough.js')
  const { STEPS } = await import('../src/dev/walkthrough.js')
  const { machine } = await import('../src/levels/act1.js')
  const { endsIn } = await import('../src/beam/beam.js')
  const { crewCount } = await import('../src/progress/progress.js')
  assert.equal(STEPS.length, 55)
  const times = {}
  for (const speed of [4, 2, 1]) {
    const env = createPlayEnv()
    const P = createPlay(env)
    P.speed = speed
    startPlay(P)
    const dt = 1 / 30
    let time = 0
    let last = null
    const seen = []
    while (!P.done && time < 3600) {
      env.tick(dt)
      stepPlay(P, dt)
      time += dt
      if (P.step !== last) {
        if (last) {
          assert.ok(last.done(env.progress()), `step ${last.n} done before the next`)
          if (env.progress().act1.loop) assert.ok(machine.locked && endsIn(machine.trace, 'switchboard'), `after step ${last.n}: the loop home and locked`)
        }
        last = P.step
        if (P.step) seen.push(P.step.n)
      }
    }
    const p = env.progress()
    assert.ok(P.done, `${speed}x: played to the end`)
    assert.equal(P.misses, 0, `${speed}x: no step fell back to its own solve (${P.log.join('; ')})`)
    assert.deepEqual(seen, STEPS.map((s) => s.n), 'every step, in order')
    assert.ok(STEPS.every((s) => s.done(p)), 'every step done')
    assert.ok(p.gate.won && p.gate.shot && crewCount(p) === 7 && p.spider.tame && p.spider.rode, 'won, all 7 collected, the spider tame and ridden')
    assert.equal(env.W.lockedBad, 0, 'the held loop locked throughout')
    assert.ok(env.W.glides >= 55, 'a glide to every step')
    times[speed] = time
  }
  t.diagnostic(`play the whole game: ${(times[1] / 60).toFixed(1)} min at 1x, ${(times[2] / 60).toFixed(1)} min at 2x, ${(times[4] / 60).toFixed(1)} min at 4x (the finale and the note always at real speed)`)
})

test('the dev tools: the close views\' brass cheat button, the panel\'s play the whole game (pause / resume, next, 1x 2x 4x, stop; any key pauses), the spider off during it until the ride, the glides as flight arcs (never a jump), 55 steps for next step too', async () => {
  const app = read('src/App.jsx')
  assert.match(app, /className="cheat-button"/)
  assert.match(app, /DEV && inWorld && closeView/)
  assert.match(read('src/styles.css'), /\.cheat-button \{[^}]*right: 22px;[^}]*bottom: 22px;/)
  const dp = read('src/DevPanel.jsx')
  for (const want of ["'play the whole game'", "'resume'", "'pause'", 'nextPlay', 'speedPlay(s)', 'endPlay', "window.addEventListener('keydown', key)"]) assert.ok(dp.includes(want), want)
  assert.deepEqual(config.dev.play.speeds, [1, 2, 4])
  assert.match(read('src/world/Spider.jsx'), /s\.on = live\.spiderOn && !live\.walkthrough \? 1 : 0/)
  const pe = read('src/dev/playEnv.js')
  assert.match(pe, /createFlight\(live\.x, live\.z, live\.alt, s\.x, s\.z\)/)
  assert.match(pe, /f\.peak = C\.rise/)
  assert.equal(config.dev.play.rise, 6)
  assert.deepEqual(config.dev.play.glide, [2, 4])
  const { STEPS, stepLabel } = await import('../src/dev/walkthrough.js')
  assert.equal(stepLabel(STEPS[54]), 'step 55 of 55: Ride the spider')
})
