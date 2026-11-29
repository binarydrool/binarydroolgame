import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import config from '../src/game.config.js'

// Run 30: THE SPIDER, CHASED, LEADS YOU INTO A DEAD END AND WATCHES (the jester's opposite); never stuck, never gone in
// view. The dead end pockets (world/pockets.js), the lead, the watch at the end spot and the dart past you, the never
// stuck rule, the pop rule; the heap check first (its frame code with every new turn).
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8')
const DEG = Math.PI / 180

async function keepOuts(p = {}) {
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { fenceBlockers } = await import('../src/levels/gates/fences.js')
  return [...allObstacles().filter((o) => Math.hypot(o.x, o.z) > 0.1 && o.r < 20), ...fenceBlockers(p)]
}
// a spider with its plan for p's walls (as Spider.jsx makes it)
async function spiderFor(p = {}) {
  const { createSpider, createSpiderPlan, buildSpiderPlan } = await import('../src/world/spider.js')
  const { createWay } = await import('../src/world/pockets.js')
  const { fenceBlockers } = await import('../src/levels/gates/fences.js')
  const s = createSpider()
  s.plan = createSpiderPlan()
  buildSpiderPlan(s.plan, fenceBlockers(p))
  s.way = createWay(s.plan)
  return s
}
// it stands at (x, z), watching (as if it had walked there)
function placeAt(s, x, z) {
  s.x = x
  s.z = z
  s.ox = x
  s.oz = z
  s.tx = x
  s.tz = z
  s.shown = 1
  s.mode = 1
  s.watchT = 99
  s.hx = x
  s.hz = z
}
const drained = (keys) => ({ fences: Object.fromEntries(keys.map((k) => [k, { open: true }])) })

// ── THE HEAP CHECK (first: the rare turns tier up late) ─────────────────
test('Run 30: the heap check over the spider\'s new frame code (chased, working out its way, leading, waiting, at the end spot, darting past you, its stop, held up and sliding)', async (t) => {
  const v8 = await import('node:v8')
  const vm = await import('node:vm')
  v8.setFlagsFromString('--expose-gc')
  v8.setFlagsFromString('--no-concurrent-recompilation')
  v8.setFlagsFromString('--no-concurrent-osr')
  const gc = vm.runInNewContext('gc')
  const { stepSpider, spiderGait, spiderBeam, createBeam, SPOSE } = await import('../src/world/spider.js')
  const { allFootprintsOn } = await import('../src/world/drifts.js')
  allFootprintsOn(true)
  const bl = await keepOuts()
  const s = await spiderFor()
  const P = s.plan
  const out = new Float32Array(SPOSE.length)
  const d = createBeam()
  const me = { x: 0, z: 0 }
  // every 60 s a new chase: it 30 m past a pocket's mouth, you 22 m farther out walking at it and after it (a stop now
  // and then: it waits), into the pocket after it (it darts past you), then at it again (held up near you, it slides or darts)
  const frame = (i) => {
    const k = Math.floor(i / 3600)
    const f = i % 3600
    const pk = k % P.count
    if (f === 0) {
      placeAt(s, P.mx[pk] + P.ux[pk] * 30, P.mz[pk] + P.uz[pk] * 30)
      s.cool = 0
      me.x = P.mx[pk] + P.ux[pk] * 52
      me.z = P.mz[pk] + P.uz[pk] * 52
    }
    const dx = s.x - me.x
    const dz = s.z - me.z
    const dd = Math.sqrt(dx * dx + dz * dz) || 1
    if (f % 900 < 760 && dd > 3) {
      me.x += (dx / dd) * 3.4 / 60
      me.z += (dz / dd) * 3.4 / 60
    }
    s.dt = 1 / 60
    s.now = (i / 60) % 300
    s.px = me.x
    s.pz = me.z
    s.lx = dx / dd
    s.lz = dz / dd
    s.frozen = 0
    s.on = 1
    stepSpider(s, bl)
    spiderGait(s, out)
    d.px = me.x
    d.pz = me.z
    d.alt = 0
    d.dt = 1 / 60
    spiderBeam(s, d, bl)
  }
  const WARM = 300000
  for (let i = 0; i < WARM; i++) frame(i)
  let best = Infinity
  // (best of 5 rounds, as run26's: every window here has a way worked out, a pocket picked and darts planned, a few times
  // a minute, and those rare calls run unoptimized now and then)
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
  assert.ok(s.dd.leads > 10 && s.dd.ends > 5 && s.dd.darts > 5, `it led ${s.dd.leads} times, reached the end spot ${s.dd.ends} times, darted ${s.dd.darts} times`)
  assert.ok(best < 24 * 1024, `allocated ${(best / 1024).toFixed(1)} kB over 10,000 frames`)
  t.diagnostic(`run 30 frame code: ${(best / 1024).toFixed(1)} kB allocated in 10,000 frames (${s.dd.leads} leads, ${s.dd.darts} darts, ${s.dd.slides} slides)`)
})

// ── THE POCKETS ─────────────────────────────────────────────────────────
// the exact rays round (x, z) (every 0.25 m, the wedge zones, the machines' circles, the column's keep, the disc's wall,
// grown by the spider's radius and the grid's own growth; out to reach and the grid's one cell of rounding): for each of
// 32 rays whether it meets something, and which wall (or −1)
function exactRays(x, z, walls, circles) {
  const C = config.spider.pockets
  const pad = config.spider.radius + C.cell * C.grow
  const rim = 220 - config.world.wallInset - pad
  const hits = []
  for (let j = 0; j < 32; j++) {
    const ax = Math.sin((j * 2 * Math.PI) / 32)
    const az = Math.cos((j * 2 * Math.PI) / 32)
    let hit = null
    for (let t = 0.25; t <= C.reach + C.cell && hit === null; t += 0.25) {
      const px = x + ax * t
      const pz = z + az * t
      const r = Math.hypot(px, pz)
      if (r < config.spider.gateKeep + pad || r > rim) hit = -1
      for (let w = 0; w < walls.length && hit === null; w++) if (walls[w].inWedge(px, pz, pad)) hit = w
      for (const b of circles) if (hit === null && Math.hypot(px - b.x, pz - b.z) < b.r + pad) hit = -1
    }
    hits.push(hit)
  }
  return hits
}
test('Run 30: the dead end pockets, worked out once (a seeded plan: the same walls, the same pockets): each closed on three sides (behind, left, right) with a shut wall among them, open at its mouth; its end spot free, 4 m off every side, reachable on foot, off every beam leg and machine front; gone when its wall drains; built again in under 20 ms', async (t) => {
  const { createSpiderPlan, buildSpiderPlan, spyLines } = await import('../src/world/spider.js')
  const { FENCED, fenceBlockers, inWedge } = await import('../src/levels/gates/fences.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { FOOTPRINTS } = await import('../src/world/drifts.js')
  const C = config.spider.pockets
  const circles = allObstacles().filter((o) => o.wedge !== 1 && o.r > 0 && o.r < 20 && Math.hypot(o.x, o.z) > 0.1)
  const P = createSpiderPlan()
  const times = []
  const cpu = []
  // (Run 31: 24 builds, not 8: the suite now mounts two more Worlds side by side with this file, and on a busy machine
  // the thread's CPU time inflates too; the best of more warm builds finds a quiet moment, the bound unchanged)
  for (let k = 0; k < 24; k++) {
    const c0 = process.threadCpuUsage()
    buildSpiderPlan(P, fenceBlockers({}))
    const c = process.threadCpuUsage(c0)
    times.push(P.ms)
    cpu.push((c.user + c.system) / 1000)
  }
  const n = P.count
  const cands = P.cands
  assert.ok(n >= 10 && n <= 48, `${n} pockets with every wall shut`)
  const ends = Array.from({ length: n }, (_, i) => [P.ex[i], P.ez[i], P.mx[i], P.mz[i]])
  // the same walls, the same pockets
  buildSpiderPlan(P, fenceBlockers({}))
  assert.deepEqual(Array.from({ length: P.count }, (_, i) => [P.ex[i], P.ez[i], P.mx[i], P.mz[i]]), ends)
  const zones = fenceBlockers({})
  const walls = zones.map((b) => ({ inWedge: (x, z, pad) => inWedge(b, x, z, pad) }))
  const L = spyLines()
  const fronts = FOOTPRINTS.filter((f) => f.kind === 'machine' || f.kind === 'stone')
  const wallsOf = []
  for (let i = 0; i < n; i++) {
    const [x, z, mx, mz] = ends[i]
    // 4 m off every side
    for (const b of zones) assert.ok(!inWedge(b, x, z, C.clear - 1e-6), `pocket ${i}: ${C.clear} m off every wall`)
    for (const b of circles) assert.ok(Math.hypot(x - b.x, z - b.z) >= b.r + C.clear - 1e-6, `pocket ${i}: ${C.clear} m off every machine`)
    const r = Math.hypot(x, z)
    assert.ok(r >= config.spider.gateKeep + C.clear && r <= 220 - config.world.wallInset - C.clear, `pocket ${i}: off the column's keep and the disc's wall`)
    // off every beam leg and view north (its spots' berth), never on a machine's front
    for (const b of L) {
      const vx = b.bx - b.ax
      const vz = b.bz - b.az
      const u = Math.max(0, Math.min(1, ((x - b.ax) * vx + (z - b.az) * vz) / (vx * vx + vz * vz || 1)))
      assert.ok(Math.hypot(x - b.ax - vx * u, z - b.az - vz * u) >= b.r + config.spider.spy.legClear - config.spider.spy.legPad - 1e-6, `pocket ${i}: off the beam legs`)
    }
    for (const m of fronts) {
      const dx = x - m.x
      const dz = z - m.z
      if (Math.hypot(dx, dz) < Math.max(m.hw, m.hd) + config.spider.spy.front) assert.ok(dx * m.s + dz * m.c <= 0, `pocket ${i}: never on a machine's front`)
    }
    // reachable on foot (from the start, round every shut wall and machine)
    const q = Math.floor((z + P.half) / P.cell) * P.n + Math.floor((x + P.half) / P.cell)
    assert.equal(P.flood[q], 1, `pocket ${i}: reachable on foot`)
    // closed on three sides, open at its mouth (the exact rays; a quarter each, the way out its front)
    const hits = exactRays(x, z, walls, circles)
    const ux = (mx - x) / (Math.hypot(mx - x, mz - z) || 1)
    const uz = (mz - z) / (Math.hypot(mx - x, mz - z) || 1)
    const q4 = [0, 0, 0, 0]
    for (let j = 0; j < 32; j++) {
      const a = Math.atan2(Math.sin((j * 2 * Math.PI) / 32) * uz - Math.cos((j * 2 * Math.PI) / 32) * ux, Math.sin((j * 2 * Math.PI) / 32) * ux + Math.cos((j * 2 * Math.PI) / 32) * uz)
      const quarter = Math.abs(a) < Math.PI / 4 ? 0 : Math.abs(a) > (3 * Math.PI) / 4 ? 2 : a > 0 ? 1 : 3
      if (hits[j] !== null) q4[quarter]++
    }
    assert.ok(q4[0] <= 4, `pocket ${i}: open at its mouth (${q4[0]} of 8 closed ahead)`)
    for (const k of [1, 2, 3]) assert.ok(q4[k] >= 4, `pocket ${i}: closed behind and both sides (${q4.join(' ')})`)
    const ws = new Set(hits.filter((h) => h !== null && h >= 0))
    assert.ok(ws.size >= 1, `pocket ${i}: a shut wall among its sides`)
    wallsOf.push(ws)
    assert.ok(Math.hypot(mx - x, mz - z) >= C.minDepth - 1e-6, `pocket ${i}: its mouth ${C.minDepth} m or more out`)
  }
  // gone when its wall drains: a pocket closed only by one wall is gone with it; with every wall drained there is none
  const keys = FENCED.slice()
  let gone = 0
  for (let w = 0; w < keys.length; w++) {
    buildSpiderPlan(P, fenceBlockers(drained([keys[w]])))
    const left = Array.from({ length: P.count }, (_, i) => [P.ex[i], P.ez[i]])
    for (let i = 0; i < n; i++) {
      if (wallsOf[i].size !== 1 || !wallsOf[i].has(w)) continue
      const still = left.some(([x, z]) => Math.hypot(x - ends[i][0], z - ends[i][1]) < 8)
      assert.ok(!still, `pocket ${i} (closed by ${keys[w]}'s wall only) is gone when it drains`)
      gone++
    }
    // ...and no pocket is closed by a drained wall: every one left still meets a shut wall
    for (const [x, z] of left) {
      const shut = fenceBlockers(drained([keys[w]]))
      assert.ok(exactRays(x, z, shut.map((b) => ({ inWedge: (px, pz, pad) => inWedge(b, px, pz, pad) })), circles).some((h) => h !== null && h >= 0), 'every pocket left meets a shut wall')
    }
  }
  assert.ok(gone > 0, `${gone} pockets went with their wall`)
  buildSpiderPlan(P, fenceBlockers(drained(keys)))
  assert.equal(P.count, 0, 'every wall drained: no pocket left')
  // (this thread's own CPU time, the best of a few warm builds: the suite runs its files side by side, and a wall clock
  // reading there counts the waiting too; alone the wall clock reads about 8 to 12 ms)
  const warm = Math.min(...times.slice(2))
  const warmCpu = Math.min(...cpu.slice(2))
  assert.ok(warmCpu < 20, `a warm rebuild ${warmCpu.toFixed(1)} ms of CPU (${warm.toFixed(1)} ms by the wall clock)`)
  t.diagnostic(`${n} pockets with every wall shut (from ${cands} candidates); a cold build ${times[0].toFixed(1)} ms, warm ${warm.toFixed(1)} ms (${warmCpu.toFixed(1)} ms of CPU); ${gone} went with their wall; every wall drained, none`)
})

// ── THE LEAD, THE WATCH, THE DART ───────────────────────────────────────
// you (the real walker) chase it from past a pocket's mouth and follow it; at its end spot you walk on toward it; after its
// dart you chase it again for 20 s (it never leads again in that time)
async function leadInto(s, bl, pk, check) {
  const { createWalker, stepWalker } = await import('../src/engine/fly.js')
  const { MODE, createBeam, spiderBeam, spiderGait, stepSpider, SPOSE } = await import('../src/world/spider.js')
  const P = s.plan
  placeAt(s, P.mx[pk] + P.ux[pk] * 30, P.mz[pk] + P.uz[pk] * 30)
  const w = createWalker(P.mx[pk] + P.ux[pk] * 52, P.mz[pk] + P.uz[pk] * 52)
  const keys = { f: true, b: false, l: false, r: false, jog: false, fly: false }
  const d = createBeam()
  const out = new Float32Array(SPOSE.length)
  const dt = 1 / 30
  let dartAt = -1
  for (let i = 0; i < 30 * 120; i++) {
    // at it and after it; at the end spot, on toward the end spot (not at it: it darts past you)
    const ex = s.mode === MODE.dart || s.mode === MODE.end ? P.ex[s.pk >= 0 ? s.pk : pk] : s.x
    const ez = s.mode === MODE.dart || s.mode === MODE.end ? P.ez[s.pk >= 0 ? s.pk : pk] : s.z
    if (s.mode === MODE.dart && dartAt < 0) dartAt = i
    const tx = dartAt >= 0 && s.mode !== MODE.dart && i - dartAt > 60 ? s.x : ex
    const tz = dartAt >= 0 && s.mode !== MODE.dart && i - dartAt > 60 ? s.z : ez
    w.yaw = Math.atan2(-(tx - w.x), -(tz - w.z))
    keys.f = Math.hypot(tx - w.x, tz - w.z) > 3
    w.dt = dt
    stepWalker(w, keys, bl)
    s.dt = dt
    s.now = i * dt
    s.px = w.x
    s.pz = w.z
    s.lx = -Math.sin(w.yaw)
    s.lz = -Math.cos(w.yaw)
    s.frozen = 0
    s.on = 1
    const before = { x: s.x, z: s.z, mode: s.mode, leads: s.dd.leads, pk: s.pk }
    stepSpider(s, bl)
    spiderGait(s, out)
    d.px = w.x
    d.pz = w.z
    d.alt = 0
    d.dt = dt
    spiderBeam(s, d, bl)
    check({ i, w, s, d, before })
  }
}
test('Run 30: chased (closing on it for 1.5 s within 30 m), it leads you to a pocket ahead (never one behind you) 10 to 18 m in front of you along the way, never across a wall; at the end spot it turns and watches you come, its beam on you; within 14 m it darts past you, never within 4 m, to a stop outside the mouth, and watches you from there; no lead again for 20 s', async (t) => {
  const { MODE } = await import('../src/world/spider.js')
  const { WALL, wallsCrossed } = await import('../src/levels/gates/wallRule.js')
  const { inWedge } = await import('../src/levels/gates/fences.js')
  const bl = await keepOuts()
  const zones = bl.filter((b) => b.wedge === 1)
  const L = config.spider.lead
  const D = config.spider.dart
  const s0 = await spiderFor()
  const P = s0.plan
  let tried = 0
  let full = 0
  const gaps = []
  const report = []
  for (let pk = 0; pk < P.count; pk++) {
    const s = await spiderFor()
    const sx = P.mx[pk] + P.ux[pk] * 30
    const sz = P.mz[pk] + P.uz[pk] * 30
    if (bl.some((b) => (b.wedge === 1 ? inWedge(b, sx, sz, 2) : Math.hypot(sx - b.x, sz - b.z) < b.r + 2))) continue
    tried++
    const r = { lead: 0, ahead: 1, across: 0, inWall: 0, endWatch: 0, endBeam: 0, dartMin: Infinity, dart: 0, stop: null, stopWatch: 0, relead: 0, leadFrames: 0, gapIn: 0 }
    let leadStart = -1
    let endAt = -1
    let stopAt = -1
    await leadInto(s, bl, pk, ({ i, w, s, d, before }) => {
      WALL.ox = before.x
      WALL.oz = before.z
      WALL.x = s.x
      WALL.z = s.z
      if (wallsCrossed(zones) === 1) r.across++
      if (zones.some((b) => inWedge(b, s.x, s.z, 0))) r.inWall++
      if (s.dd.leads > before.leads) {
        r.lead++
        leadStart = i
        // its pocket ahead: on its side of you, farther from you than it is
        const ex = P.ex[s.pk] - w.x
        const ez = P.ez[s.pk] - w.z
        if (ex * (s.x - w.x) + ez * (s.z - w.z) <= 0 || Math.hypot(ex, ez) <= Math.hypot(s.x - w.x, s.z - w.z)) r.ahead = 0
      }
      // (its pace while it leads: past its first 3 s, not waiting for you, not on its last stretch, where it sprints ahead)
      if (s.mode === MODE.lead && s.waiting === 0 && i - leadStart > 90 && stopAt < 0 && s.way.len - s.ws > L.sprint) {
        r.leadFrames++
        const g = s.ws - s.ys
        gaps.push(g)
        if (g >= L.ahead[0] - 1 && g <= L.ahead[1] + 1) r.gapIn++
      }
      if (s.mode === MODE.end) {
        if (endAt < 0) endAt = i
        if (i - endAt > 60) {
          if (s.watchK > 0.9) r.endWatch = 1
          if (d.k > 0.5) r.endBeam = 1
        }
      }
      if (s.mode === MODE.dart && s.dk === 1) {
        r.dart = 1
        r.dartMin = Math.min(r.dartMin, Math.hypot(s.x - w.x, s.z - w.z))
      }
      if (before.mode === MODE.dart && s.mode === MODE.watch && r.stop === null && r.dart === 1) {
        stopAt = i
        const kk = before.pk >= 0 ? before.pk : pk
        const mx = P.mx[kk]
        const mz = P.mz[kk]
        r.stop = [s.x - mx, s.z - mz]
        r.stopOut = (s.x - mx) * P.ux[kk] + (s.z - mz) * P.uz[kk]
        r.stopFrom = Math.hypot(s.x - mx, s.z - mz)
        r.cool = s.cool
      }
      if (stopAt >= 0 && i - stopAt > 45 && i - stopAt < 75 && s.mode === MODE.watch && s.watchK > 0.8 && d.k > 0.3) r.stopWatch = 1
      if (stopAt >= 0 && i - stopAt < 30 * L.cool && s.dd.leads > before.leads) r.relead++
    })
    if (r.lead === 0 || endAt < 0 || r.dart === 0) {
      report.push(`${pk}: ${r.lead ? 'led' : 'no lead'}${endAt >= 0 ? ', reached the end' : ''}${r.dart ? ', darted' : ''}`)
      assert.equal(r.across + r.inWall, 0, `pocket ${pk}: never across a wall`)
      continue
    }
    full++
    assert.equal(r.ahead, 1, `pocket ${pk}: its pocket ahead of you, never behind`)
    assert.equal(r.across + r.inWall, 0, `pocket ${pk}: never across or inside a wall`)
    assert.ok(r.leadFrames === 0 || r.gapIn / r.leadFrames > 0.85, `pocket ${pk}: ${L.ahead[0]} to ${L.ahead[1]} m ahead of you along the way ${Math.round((r.gapIn / r.leadFrames) * 100)}% of the lead`)
    assert.ok(r.endWatch && r.endBeam, `pocket ${pk}: at the end spot it watches you come, its beam on you`)
    assert.ok(r.dartMin >= D.near, `pocket ${pk}: its dart never within ${D.near} m of you (${r.dartMin.toFixed(2)})`)
    assert.ok(r.stop !== null && r.stopOut > 5 && r.stopFrom < D.out[1] + D.find, `pocket ${pk}: it stops outside the mouth (${r.stopOut?.toFixed(1)} m out, ${r.stopFrom?.toFixed(1)} m from it)`)
    assert.ok(r.stopWatch, `pocket ${pk}: from its stop it watches you, its beam on you`)
    assert.ok(r.cool > L.cool - 1 && r.relead === 0, `pocket ${pk}: no lead again for ${L.cool} s`)
    report.push(`${pk}: led, watched, darted (nearest ${r.dartMin.toFixed(1)} m), stopped ${r.stopFrom.toFixed(1)} m from the mouth`)
  }
  assert.ok(tried >= 10 && full / tried >= 0.7, `${full} of ${tried} chases led into a pocket, watched and darted out`)
  const inBand = gaps.filter((g) => g >= L.ahead[0] - 1 && g <= L.ahead[1] + 1).length / gaps.length
  t.diagnostic(`${full} of ${tried} chases: led, watched at the end, darted out past you; ${Math.round(inBand * 100)}% of the lead 10 to 18 m ahead along the way; ${report.join('; ')}`)
})

test('Run 30: you fall behind: it waits (still, facing you, its beam on you) until you come on; with no pocket left (every wall drained) a chase makes it flee as before', async () => {
  const { MODE, createBeam, spiderBeam, spiderGait, stepSpider, SPOSE } = await import('../src/world/spider.js')
  const { FENCED } = await import('../src/levels/gates/fences.js')
  const bl = await keepOuts()
  const s = await spiderFor()
  const P = s.plan
  // chase from past pocket 0's mouth, then stand still (it waits, watching you), then come on
  placeAt(s, P.mx[0] + P.ux[0] * 30, P.mz[0] + P.uz[0] * 30)
  const me = { x: P.mx[0] + P.ux[0] * 52, z: P.mz[0] + P.uz[0] * 52 }
  const d = createBeam()
  const out = new Float32Array(SPOSE.length)
  let waited = 0
  let beamOn = 0
  let stillWaiting = 0
  for (let i = 0; i < 30 * 40; i++) {
    const dx = s.x - me.x
    const dz = s.z - me.z
    const dd = Math.hypot(dx, dz) || 1
    const stop = i > 30 * 6 && i < 30 * 20
    if (!stop && dd > 3) {
      me.x += (dx / dd) * 3.4 / 30
      me.z += (dz / dd) * 3.4 / 30
    }
    s.dt = 1 / 30
    s.now = i / 30
    s.px = me.x
    s.pz = me.z
    s.lx = dx / dd
    s.lz = dz / dd
    s.frozen = 0
    s.on = 1
    const x0 = s.x
    const z0 = s.z
    stepSpider(s, bl)
    spiderGait(s, out)
    d.px = me.x
    d.pz = me.z
    d.alt = 0
    d.dt = 1 / 30
    spiderBeam(s, d, bl)
    if (s.mode === MODE.lead && s.waiting === 1) {
      waited++
      if (d.k > 0.5) beamOn++
      if (Math.hypot(s.x - x0, s.z - z0) < 0.02) stillWaiting++
    }
  }
  assert.ok(s.dd.leads >= 1 && waited > 30 && beamOn > 0 && stillWaiting > waited * 0.8, `it led (${s.dd.leads}), waited ${waited} frames (beam on ${beamOn}, still ${stillWaiting})`)
  // every wall drained: no pocket, and a chase is the old flight
  const q = await spiderFor(drained(FENCED))
  assert.equal(q.plan.count, 0)
  const bl2 = await keepOuts(drained(FENCED))
  placeAt(q, 0, -150)
  const m = { x: 0, z: -125 }
  for (let i = 0; i < 30 * 20; i++) {
    const dx = q.x - m.x
    const dz = q.z - m.z
    const dd = Math.hypot(dx, dz) || 1
    m.x += (dx / dd) * 4.8 / 30
    m.z += (dz / dd) * 4.8 / 30
    q.dt = 1 / 30
    q.now = i / 30
    q.px = m.x
    q.pz = m.z
    q.lx = dx / dd
    q.lz = dz / dd
    q.frozen = 0
    q.on = 1
    stepSpider(q, bl2)
    assert.ok(q.mode !== MODE.lead && q.mode !== MODE.end, 'no lead with no pocket')
  }
  assert.ok(q.flees > 0 && q.dd.leads === 0, `it fled (${q.flees}) and never led`)
})

// ── NEVER STUCK, NEVER GONE IN VIEW ─────────────────────────────────────
// chased by the real walker jogging straight at it, glancing aside now and then once it is near; every frame: stuck (you
// within 12 m and it has moved under 0.3 m in the last second) for how long, every pop seen, every step across a wall
async function chaseFrom(s, bl, zones, sx, sz, px, pz, seconds) {
  const { createWalker, stepWalker } = await import('../src/engine/fly.js')
  const { viewHalf, fogGone, MODE, stepSpider } = await import('../src/world/spider.js')
  const { WALL, wallsCrossed } = await import('../src/levels/gates/wallRule.js')
  const { inWedge } = await import('../src/levels/gates/fences.js')
  const { allBeamLegs, legDistance } = await import('../src/beam/legs.js')
  const legs = allBeamLegs()
  placeAt(s, sx, sz)
  const w = createWalker(px, pz)
  const keys = { f: true, b: false, l: false, r: false, jog: true, fly: false }
  const vh = viewHalf(config.player.fov, 16 / 9)
  const margin = config.spider.spy.pop.margin * DEG
  const fg = fogGone()
  const dt = 1 / 30
  const hist = []
  const r = { stuck: 0, popSeen: 0, popNear: 0, across: 0, inWall: 0, legOut: 0, under: 0 }
  let still = 0
  let lastUnder = -1e9
  for (let i = 0; i < 30 * seconds; i++) {
    w.yaw = Math.atan2(-(s.x - w.x), -(s.z - w.z))
    keys.f = s.pd > 3
    w.dt = dt
    stepWalker(w, keys, bl)
    const glance = s.pd < 12 && i % 60 > 45 ? (i % 120 > 60 ? 1 : -1) * 72 * DEG : 0
    s.dt = dt
    s.now = i * dt
    s.px = w.x
    s.pz = w.z
    s.lx = -Math.sin(w.yaw + glance)
    s.lz = -Math.cos(w.yaw + glance)
    s.frozen = 0
    s.on = 1
    const bx = s.x
    const bz = s.z
    const pops = s.pops
    stepSpider(s, bl)
    if (s.pops > pops) {
      const d = Math.hypot(bx - w.x, bz - w.z)
      const off = Math.acos(Math.max(-1, Math.min(1, ((bx - w.x) * s.lx + (bz - w.z) * s.lz) / (d || 1))))
      if (off < vh + margin && d < fg) r.popSeen++
      if (d < config.spider.spy.pop.near) r.popNear++
    } else {
      WALL.ox = bx
      WALL.oz = bz
      WALL.x = s.x
      WALL.z = s.z
      if (wallsCrossed(zones) === 1) r.across++
    }
    if (zones.some((b) => inWedge(b, s.x, s.z, 0))) r.inWall++
    // (under a beam leg only darting, walled in, and the moment after, pushed back out)
    if (s.mode === MODE.dart && s.xl === 1) lastUnder = i
    if (legDistance(legs, s.x, s.z) < config.spider.radius - 0.05) {
      if (i - lastUnder < 30) r.under++
      else r.legOut++
    }
    hist.push(s.x, s.z)
    if (hist.length > 60) hist.splice(0, 2)
    if (s.pd < 12 && hist.length === 60 && Math.hypot(s.x - hist[0], s.z - hist[1]) < 0.3) still += dt
    else still = 0
    if (still > r.stuck) r.stuck = still
  }
  return r
}
test('Run 30: chased into every pocket, every corner of every wall and the disc\'s wall (every wall shut, and at mid game with some drained), it is never stuck more than 1 s, never pops in your view (nor within 16 m of you), never crosses or enters a wall, never stands on a beam leg (but darting under one, walled in)', async (t) => {
  const { FENCED, fenceAt, inWedge } = await import('../src/levels/gates/fences.js')
  const { DISC, pointAt } = await import('../src/sectors/geometry.js')
  const tot = { cases: 0, stuck: 0, popSeen: 0, popNear: 0, across: 0, inWall: 0, legOut: 0, under: 0, darts: 0, slides: 0 }
  for (const [label, p] of [['every wall shut', {}], ['mid game', drained(['H', 'W', 'A'])]]) {
    const bl = await keepOuts(p)
    const zones = bl.filter((b) => b.wedge === 1)
    const free = (x, z, pad) => Math.hypot(x, z) > 46 && Math.hypot(x, z) < DISC.edge - 3 && !bl.some((b) => (b.wedge === 1 ? inWedge(b, x, z, pad) : Math.hypot(x - b.x, z - b.z) < b.r + pad))
    const starts = []
    // every corner of every wall (its four, each of 8 ways out from it)
    for (const key of FENCED) {
      const wd = fenceAt(key).wedge
      const R1 = wd.wall ? DISC.edge - 2 : wd.r1
      for (const c of [pointAt(wd.a0, wd.r0), pointAt(wd.a1, wd.r0), pointAt(wd.a0, R1), pointAt(wd.a1, R1)])
        for (let k = 0; k < 8; k++) {
          const a = k * 45 * DEG + 0.2
          starts.push([c.x + Math.sin(a) * 7, c.z + Math.cos(a) * 7, c.x + Math.sin(a) * 26, c.z + Math.cos(a) * 26])
        }
    }
    // the disc's wall all round
    for (let k = 0; k < 16; k++) {
      const a = k * 22.5 * DEG + 0.1
      starts.push([Math.sin(a) * 213, Math.cos(a) * 213, Math.sin(a) * 192, Math.cos(a) * 192])
    }
    const s0 = await spiderFor(p)
    // every pocket: it at the end spot, you coming in from past the mouth
    for (let i = 0; i < s0.plan.count; i++) starts.push([s0.plan.ex[i], s0.plan.ez[i], s0.plan.mx[i] + s0.plan.ux[i] * 12, s0.plan.mz[i] + s0.plan.uz[i] * 12])
    for (const [sx, sz, px, pz] of starts) {
      if (!free(sx, sz, 2) || !free(px, pz, 2)) continue
      const s = await spiderFor(p)
      const r = await chaseFrom(s, bl, zones, sx, sz, px, pz, 20)
      tot.cases++
      if (r.stuck > 1) tot.stuck++
      for (const k of ['popSeen', 'popNear', 'across', 'inWall', 'legOut', 'under']) tot[k] += r[k]
      tot.darts += s.dd.darts
      tot.slides += s.dd.slides
      assert.ok(r.stuck <= 1, `${label}: chased from (${sx.toFixed(0)}, ${sz.toFixed(0)}) it was stuck ${r.stuck.toFixed(2)} s`)
      assert.deepEqual([r.popSeen, r.popNear, r.across, r.inWall, r.legOut], [0, 0, 0, 0, 0], `${label}: chased from (${sx.toFixed(0)}, ${sz.toFixed(0)}): pops seen, near, steps across a wall, frames in one, on a beam leg ${JSON.stringify(r)}`)
    }
  }
  assert.ok(tot.cases > 150, `${tot.cases} chases`)
  t.diagnostic(`${tot.cases} chases into corners, the disc's wall and every pocket: never stuck over 1 s, no pop seen; ${tot.darts} darts and ${tot.slides} slides past you to get free (${tot.under} frames darting under a beam leg, walled in)`)
})

test('Run 30: the pop rule counts its size and you: hidden only with its whole body 20° past your view\'s edge (its legs reach 1.9 m round its middle) or lost in the fog, and never within 16 m of you', async () => {
  const { createSpider, spiderHidden, viewHalf } = await import('../src/world/spider.js')
  const s = createSpider()
  s.vh = viewHalf(config.player.fov, 16 / 9)
  s.px = 0
  s.pz = 0
  s.lx = 0
  s.lz = 1
  const at = (deg, d) => {
    s.qx = Math.sin(deg * DEG) * d
    s.qz = Math.cos(deg * DEG) * d
    return spiderHidden(s)
  }
  const edge = s.vh / DEG + config.spider.spy.pop.margin
  // Run 29's corner: 10 m off, its middle just past the margin: no longer hidden (too near, its legs in the margin)
  assert.equal(at(edge + 2, 10), false)
  assert.equal(at(179, 12), false, 'never within 16 m, even behind you')
  // farther: its body's reach counts
  assert.equal(at(edge + 2, 25), false, 'at 25 m its legs reach 4° nearer your view')
  assert.equal(at(edge + 6, 25), true)
  assert.equal(at(5, s.fogGone + 1), true, 'lost in the fog')
  assert.equal(at(5, 30), false)
})

test('Run 30: a 20 minute walk with chases (every wall shut): it leads you into dead ends and darts out, never crosses or enters a wall, never pops in view, never stuck over 1 s; the plan built again when a wall drains; the warm up runs its rare turns; the spider stays one fast object', async (t) => {
  const { createWalker, stepWalker } = await import('../src/engine/fly.js')
  const { createSpider, viewHalf, fogGone, MODE, warmSpider, createSpiderPlan, buildSpiderPlan, resetLead, stepSpider } = await import('../src/world/spider.js')
  const { createWay } = await import('../src/world/pockets.js')
  const { WALL, wallsCrossed } = await import('../src/levels/gates/wallRule.js')
  const { inWedge, fenceBlockers } = await import('../src/levels/gates/fences.js')
  const { outsideFences } = await import('../src/levels/gates/fences.js')
  const { freeSpot } = await import('../src/sectors/jump.js')
  const bl = await keepOuts()
  const zones = bl.filter((b) => b.wedge === 1)
  const s = await spiderFor()
  const w = createWalker()
  w.run = 1
  const keys = { f: true, b: false, l: false, r: false, jog: false, fly: false }
  const vh = viewHalf(config.player.fov, 16 / 9)
  const margin = config.spider.spy.pop.margin * DEG
  const fg = fogGone()
  const dt = 1 / 30
  const bad = { across: 0, inWall: 0, popSeen: 0, popNear: 0 }
  const hist = []
  let still = 0
  let worst = 0
  const jumps = [[120, -40], [-90, 150], [30, 60], [-160, -60], [150, 90]]
  for (let i = 0; i < 20 * 60 * 30; i++) {
    const tt = i * dt
    const ph = tt % 120
    // 0..40 walk about, 40..100 chase it and follow it (into its dead end), 100..120 walk on
    let want = w.yaw + Math.sin(tt * 0.11) * 0.02
    keys.jog = ph > 40 && ph < 60
    if (ph > 40 && ph < 100 && s.shown) want = Math.atan2(-(s.x - w.x), -(s.z - w.z))
    let da = want - w.yaw
    da -= Math.round(da / (2 * Math.PI)) * 2 * Math.PI
    w.yaw += Math.max(-0.08, Math.min(0.08, da))
    keys.f = !(ph > 40 && ph < 100 && s.pd < 3)
    const rr = Math.hypot(w.x, w.z)
    if (rr > 205 || rr < 46) w.yaw += 0.15
    if (i > 0 && i % (30 * 240) === 0) {
      const [jx, jz] = jumps[(i / (30 * 240)) % jumps.length]
      const o = outsideFences({}, jx, jz, 0.5)
      const q = freeSpot(o.x, o.z, bl)
      w.x = q.x
      w.z = q.z
    }
    w.dt = dt
    stepWalker(w, keys, bl)
    s.dt = dt
    s.now = tt % 300
    s.px = w.x
    s.pz = w.z
    s.lx = -Math.sin(w.yaw)
    s.lz = -Math.cos(w.yaw)
    s.frozen = 0
    s.on = 1
    const bx = s.x
    const bz = s.z
    const was = s.shown
    const pops = s.pops
    stepSpider(s, bl)
    if (!s.shown) continue
    if (s.pops > pops) {
      if (was) {
        const d = Math.hypot(bx - w.x, bz - w.z)
        const off = Math.acos(Math.max(-1, Math.min(1, ((bx - w.x) * s.lx + (bz - w.z) * s.lz) / (d || 1))))
        if (off < vh + margin && d < fg) bad.popSeen++
        if (d < config.spider.spy.pop.near) bad.popNear++
      }
    } else if (was) {
      WALL.ox = bx
      WALL.oz = bz
      WALL.x = s.x
      WALL.z = s.z
      if (wallsCrossed(zones) === 1) bad.across++
    }
    if (zones.some((b) => inWedge(b, s.x, s.z, 0))) bad.inWall++
    hist.push(s.x, s.z)
    if (hist.length > 60) hist.splice(0, 2)
    if (s.pd < 12 && hist.length === 60 && Math.hypot(s.x - hist[0], s.z - hist[1]) < 0.3 && s.mode !== MODE.end) still += dt
    else still = 0
    worst = Math.max(worst, still)
  }
  assert.deepEqual(bad, { across: 0, inWall: 0, popSeen: 0, popNear: 0 }, JSON.stringify(bad))
  assert.ok(worst <= 1, `never stuck over 1 s (${worst.toFixed(2)} s)`)
  assert.ok(s.dd.leads >= 3 && s.dd.ends >= 1 && s.dd.darts >= 1, `it led you ${s.dd.leads} times (${s.dd.ends} to the end spot, ${s.dd.darts} darts)`)
  t.diagnostic(`20 minutes: ${s.dd.leads} leads, ${s.dd.ends} to the end spot, ${s.dd.darts} darts, ${s.dd.slides} slides, ${s.pops} pops (none seen), never stuck over ${worst.toFixed(2)} s`)
  // a wall drains: the plan is built again for the walls left (Spider.jsx: on the walls' key), a lead in hand ends
  const P = createSpiderPlan()
  buildSpiderPlan(P, fenceBlockers({}))
  const all = P.count
  buildSpiderPlan(P, fenceBlockers(drained(['A'])))
  assert.ok(P.count < all, `A drained: ${all} → ${P.count} pockets`)
  s.mode = MODE.lead
  resetLead(s)
  assert.equal(s.mode, MODE.watch)
  const jsx = read('src/world/Spider.jsx')
  assert.match(jsx, /buildSpiderPlan\(st\.s\.plan, fenceBlockers\(p\)\)/, 'Spider.jsx builds it for the walls as they stand')
  assert.match(jsx, /\}, \[shut, st\]\)/, '...again only when the walls change')
  assert.match(jsx, /warmSpider\(live\.blockers, s\.plan, s\.way\)/, 'the warm up gets the plan and the way')
  assert.match(read('src/world/World.jsx'), /<Spider water=\{water\} progress=\{progress\} \/>/)
  // the warm up: the plan built twice more (warm), and the stand-in led, darted and slid (its rare turns, under the black)
  const W = createSpiderPlan()
  buildSpiderPlan(W, fenceBlockers({}))
  warmSpider(bl, W, createWay(W))
  assert.ok(W.builds >= 3, `the warm up built the plan ${W.builds} times`)
  // the spider stays a fast object: at most 128 fields in its literal (more and V8 makes it a dictionary: every number
  // read and write a heap number)
  assert.ok(Object.keys(createSpider()).length <= 128, `${Object.keys(createSpider()).length} fields`)
})
