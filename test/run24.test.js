// RUN 24's TESTS: simpler creatures, no walls. (A) the spider a harmless
// spy (it keeps 25 to 50 m, peeks from cover, tracks you, goes still in the
// middle of your view, scuttles off as you near 18 m, never in a beam, the
// Gate's area or a view north; pops in after a jump), the rabbit playing (3
// to 15 m, every play, never one twice in a row, never under the dot while
// you aim), the lives, the laser, riding and the little jesters gone; (B)
// no walls: each gate machine unlocks its lesson's hologram with a surge;
// (C) the 47 steps, save version 15. The heap check runs first (rare states
// in the other tests make V8 re-optimize late: Run 22's lesson).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

globalThis.self ??= globalThis
const config = (await import('../src/game.config.js')).default
const ROOT = path.resolve(import.meta.dirname, '..')
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8')
const exists = (p) => fs.existsSync(path.join(ROOT, p))
const DEG = Math.PI / 180

// every machine, installation and the furniture (as the critters meet them: live.blockers)
async function keepOuts() {
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  return allObstacles().filter((o) => Math.hypot(o.x, o.z) > 0.1 && o.r < 20)
}
// a long walk round the disc with stops, turns, a jog straight at the spider now and then (seconds t → you)
function walkAt(t) {
  const tt = t % 45 > 37 ? Math.floor(t / 45) * 45 + 37 : t // (an 8 s stop every 45 s)
  const a = tt * 0.017
  const r = 80 + 70 * (0.5 - 0.5 * Math.cos(tt * 0.005))
  return { x: Math.sin(a) * r, z: Math.cos(a) * r, still: tt !== t }
}

// ── THE HEAP CHECK (first) ──────────────────────────────────────────────
test('the heap check (Part A): the spy spider (creeping, watching, still, scuttling, fleeing, popping in, its gait and head) and the rabbit playing (every play, its pose)', async (t) => {
  const v8 = await import('node:v8')
  const vm = await import('node:vm')
  v8.setFlagsFromString('--expose-gc')
  const gc = vm.runInNewContext('gc')
  const { createSpider, stepSpider, spiderGait, SPOSE } = await import('../src/world/spider.js')
  const { createRabbit, stepRabbit, rabbitPose, PLAYS } = await import('../src/world/critters.js')
  const { allFootprintsOn } = await import('../src/world/drifts.js')
  allFootprintsOn(true)
  const bl = (await keepOuts()).slice(0, 220)
  const s = createSpider()
  const spose = new Float32Array(SPOSE.length)
  const r = createRabbit(80, 0)
  const piece = new Float32Array(160)
  const me = { x: 80, z: 0, yaw: 0 }
  const frame = (i) => {
    const tt = i / 60
    const still = i % 3000 > 2400
    const atIt = i % 5000 > 4400 // (walking straight at the spider)
    if (atIt) {
      const dx = s.x - me.x
      const dz = s.z - me.z
      const d = Math.sqrt(dx * dx + dz * dz) || 1
      me.x += (dx / d) * 4.8 / 60
      me.z += (dz / d) * 4.8 / 60
      me.yaw = Math.atan2(-dx, -dz)
    } else if (!still) {
      me.yaw += Math.sin(tt * 0.13) * 0.5 / 60
      me.x += -Math.sin(me.yaw) * 3.2 / 60
      me.z += -Math.cos(me.yaw) * 3.2 / 60
    }
    const rr = Math.sqrt(me.x * me.x + me.z * me.z)
    if (rr > 190 || rr < 60) {
      me.x *= rr > 190 ? 0.98 : 1.02
      me.z *= rr > 190 ? 0.98 : 1.02
      me.yaw += 2
    }
    if (i % 40000 === 39999) {
      me.x = -me.x // (a jump)
      me.z = -me.z
    }
    const look = i % 600 < 300 ? Math.atan2(-(s.x - me.x), -(s.z - me.z)) : me.yaw
    s.dt = 1 / 60
    s.now = tt
    s.px = me.x
    s.pz = me.z
    s.lx = -Math.sin(look)
    s.lz = -Math.cos(look)
    s.frozen = i % 1300 > 1290 ? 1 : 0
    s.on = 1
    stepSpider(s, bl)
    spiderGait(s, spose)
    r.dt = 1 / 60
    r.now = tt
    r.px = me.x
    r.pz = me.z
    r.pyaw = me.yaw
    r.alt = 0
    r.eyeX = me.x
    r.eyeZ = me.z
    r.lookX = me.x - Math.sin(me.yaw) * 7
    r.lookZ = me.z - Math.cos(me.yaw) * 7
    stepRabbit(r, bl)
    rabbitPose(r, piece)
  }
  const WARM = 300000 // (a long warm up: their rare branches tier up late, as the Run 18 to 23 checks found)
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
  assert.ok(PLAYS.every((_, k) => r.plays[k] > 0), `every play ran (${[...r.plays].join(', ')})`)
  assert.ok(s.flees > 0 && s.peeks > 0, 'the spider fled and peeked')
  assert.ok(best < 24 * 1024, `allocated ${(best / 1024).toFixed(1)} kB over 10,000 frames`)
  t.diagnostic(`run 24 part A frame code: ${(best / 1024).toFixed(1)} kB allocated in 10,000 frames`)
})

// ── PART A: THE SPIDER, A SPY ───────────────────────────────────────────
test('the spider keeps its look (gunmetal plates, 8 legs, the lenses\' cold blue glint, one SkinnedMesh) and its gait; no laser, no emitter, no lock, no lives, no riding, no map marker', async () => {
  const { buildSpider } = await import('../src/world/spiderParts.js')
  const parts = await import('../src/world/spiderParts.js')
  const { PART } = await import('../src/world/switchboardParts.js')
  const geo = buildSpider()
  const tags = new Set(geo.attributes.aPart.array)
  assert.ok(tags.has(PART.gunmetal) && tags.has(PART.lens), 'gunmetal plates and camera lenses')
  assert.ok(!tags.has(PART.emitter), 'no laser emitter')
  assert.equal(parts.SHADERS, undefined, 'no laser shader')
  assert.ok(!('laserGeometry' in parts) && !('spiderLaserMaterial' in parts))
  const jsx = read('src/world/Spider.jsx')
  assert.ok(jsx.includes('new SkinnedMesh(') && jsx.includes('mesh.position.set(0, -50, 0)'), 'one SkinnedMesh, drawn under the sand at the warm up')
  assert.ok(!/\b(laser|lock|lives|ride|riding|tame)\b|registerCheat|addUsable/i.test(jsx.replace(/\/\/.*$/gm, '')), 'no laser, lock, lives, riding or use')
  for (const k of ['lock', 'ride', 'tame', 'detect', 'laser', 'toMe', 'rideSpot', 'huntSpeed', 'roamSpeed', 'path', 'backOff']) assert.equal(config.spider[k], undefined, `config.spider.${k} gone`)
  assert.equal(config.lives, undefined, 'no lives')
  assert.equal(config.spider.spy.keep[0], 25)
  assert.equal(config.spider.spy.keep[1], 50)
  assert.equal(config.spider.spy.flee, 18)
  assert.equal(config.spider.spy.fleeSpeed, 6)
  assert.equal(config.spider.spy.still, 20)
  assert.equal(config.map.big.spider, undefined, 'no marker on the big map')
  assert.ok(!read('src/map/Maps.jsx').includes('spider') && !read('src/map/bigMap.js').includes('spider'), 'no marker on either map')
  assert.ok(!exists('src/codex/Lives.jsx') && !read('src/App.jsx').includes('Lives'), 'no bulbs')
  assert.ok(!exists('src/world/gridPath.js'), 'the grid path gone (the spy needs none)')
  const { live } = await import('../src/engine/live.js')
  assert.equal(live.ride, undefined)
  assert.deepEqual(Object.keys(live.spider).sort(), ['dist', 'state'])
  assert.match(read('src/engine/PerfMeter.jsx'), /`spider: \$\{live\.spider\.state\} · \$\{Math\.round\(live\.spider\.dist\)\} m from you\\n`/)
  const dp = read('src/DevPanel.jsx')
  assert.match(dp, /spider off' : 'spider on'/)
  assert.ok(!dp.includes('spider to me'))
  const snd = await import('../src/engine/sound.js')
  assert.ok(typeof snd.whir === 'function' && !('zap' in snd) && !('lockTone' in snd), 'its whir stays; no zap, no lock tone')
  assert.ok(!read('src/progress/progress.js').includes('spider'), 'never saved')
})

test('a 15 minute walk: the spider never comes within 15 m, keeps out of every keep out, beam leg, the Gate\'s area and both views north; mostly 25 to 50 m off; it peeks from cover, goes still within 20° of where you look, and scuttles off as you walk at it; it pops in after a jump', async (t) => {
  const { createSpider, stepSpider, spiderGait, SPOSE, MODE, spyLines } = await import('../src/world/spider.js')
  const { allBeamLegs, legDistance } = await import('../src/beam/legs.js')
  const { finaleGeometry } = await import('../src/levels/finale.js')
  const { inStartView } = await import('../src/sectors/start.js')
  const { inLandingView } = await import('../src/world/crystals.js')
  const { DISC } = await import('../src/sectors/geometry.js')
  const bl = await keepOuts()
  const g = finaleGeometry()
  const legs = [...allBeamLegs(), { ax: g.from.x, az: g.from.z, bx: g.crown.x, bz: g.crown.z }]
  assert.equal(spyLines().length, legs.length + 1, 'every leg of the held loop, the branch and the finale beam, and the start\'s view')
  const s = createSpider()
  const out = new Float32Array(SPOSE.length)
  const Y = config.spider.spy
  const dt = 1 / 30
  let me = { x: 0, z: 0, yaw: 0 }
  let last = walkAt(0)
  let minD = Infinity
  let frames = 0
  let inKeep = 0
  let bad = { block: 0, leg: 0, gate: 0, view: 0, moved: 0, wall: 0 }
  let stillFrames = 0
  let watchK = 0
  let lastFlees = 0
  let fledAt = []
  let jumpPop = -1
  for (let i = 0; i < 15 * 60 * 30; i++) {
    const tt = i * dt
    const w = walkAt(tt)
    // every 2 minutes for 20 s: walk (jog) straight at it, looking at it
    const atIt = tt % 120 > 100
    if (atIt) {
      const dx = s.x - me.x
      const dz = s.z - me.z
      const d = Math.hypot(dx, dz) || 1
      me.x += (dx / d) * 4.8 * dt
      me.z += (dz / d) * 4.8 * dt
    } else {
      me.x += w.x - last.x
      me.z += w.z - last.z
    }
    last = w
    // the disc's wall keeps you in
    const mr = Math.hypot(me.x, me.z)
    if (mr > 200) {
      me.x *= 200 / mr
      me.z *= 200 / mr
    }
    // a jump at 7.5 minutes: far across the disc
    if (i === 450 * 30) {
      me.x = -me.x * 0.9
      me.z = -me.z * 0.9 + 20
      jumpPop = s.pops
    }
    // where you look: wandering, now and then straight at it
    const lookAtIt = atIt || tt % 17 < 5
    const yaw = lookAtIt ? Math.atan2(-(s.x - me.x), -(s.z - me.z)) : Math.sin(tt * 0.21) * 2.5
    const x0 = s.x
    const z0 = s.z
    s.dt = dt
    s.now = tt
    s.px = me.x
    s.pz = me.z
    s.lx = -Math.sin(yaw)
    s.lz = -Math.cos(yaw)
    s.frozen = 0
    s.on = 1
    const pops = s.pops
    stepSpider(s, bl)
    spiderGait(s, out)
    if (i === 450 * 30 + 1) assert.ok(s.pops > jumpPop, 'it popped in after the jump')
    if (!s.shown) continue
    frames++
    const d = Math.hypot(s.x - me.x, s.z - me.z)
    minD = Math.min(minD, d)
    if (d >= Y.keep[0] && d <= Y.keep[1]) inKeep++
    for (const b of bl) if (Math.hypot(s.x - b.x, s.z - b.z) < b.r + config.spider.radius - 0.02) { bad.block++; break }
    if (legDistance(legs, s.x, s.z) < config.spider.radius) bad.leg++
    if (Math.hypot(s.x, s.z) < config.spider.gateKeep) bad.gate++
    if (inStartView(s.x, s.z) || inLandingView(s.x, s.z)) bad.view++
    if (Math.hypot(s.x, s.z) > DISC.edge - config.world.wallInset - config.spider.radius + 0.01) bad.wall++
    // in the middle of your view (within 20° of where you look), creeping: it stands still
    const c = ((s.x - me.x) * -Math.sin(yaw) + (s.z - me.z) * -Math.cos(yaw)) / d
    if (s.pops === pops && (s.mode === MODE.creep || s.mode === MODE.scuttle) && c > Math.cos((Y.still - 0.5) * DEG)) {
      stillFrames++
      if (Math.hypot(s.x - x0, s.z - z0) > 1e-6) bad.moved++
    }
    if (s.mode === MODE.watch) watchK = Math.max(watchK, s.watchK)
    if (s.flees > lastFlees) {
      fledAt.push(d)
      lastFlees = s.flees
    }
  }
  assert.ok(minD >= Y.never - 1e-6, `never within 15 m (nearest ${minD.toFixed(2)} m)`)
  assert.deepEqual(bad, { block: 0, leg: 0, gate: 0, view: 0, moved: 0, wall: 0 }, `out of every keep out, beam leg, the Gate's area, both views north; still in the middle of your view (${JSON.stringify(bad)})`)
  assert.ok(inKeep / frames > 0.55, `25 to 50 m off ${Math.round((inKeep / frames) * 100)}% of the time`)
  assert.ok(frames > 15 * 60 * 30 * 0.97, 'findable nearly all the time')
  assert.ok(s.peeks > 30 && s.flees > 4, `it peeked from ${s.peeks} spots and fled ${s.flees} times`)
  assert.ok(fledAt.every((d) => d < Y.flee + 0.5), 'it flees as you reach 18 m')
  assert.ok(stillFrames > 0, 'it was seen going still')
  assert.ok(watchK > 0.9 && out[SPOSE.glow] >= 1, "its lenses' glint brightens while it watches")
  t.diagnostic(`the spider over 15 minutes: nearest ${minD.toFixed(1)} m, 25 to 50 m off ${Math.round((inKeep / frames) * 100)}% of the time, ${s.peeks} spots, ${s.flees} flights (each as you reached under ${Y.flee} m), ${s.pops} pops in`)
})

test('the spider peeks from cover and tracks you: its spots beside or behind a machine, a lantern, an installation or a hill, never on a machine\'s front; its head and lenses turn to you; it ignores the rabbit and the jester; hidden in the final shot, never saved', async () => {
  const { createSpider, stepSpider, spiderGait, SPOSE, BONE, MODE } = await import('../src/world/spider.js')
  const { FOOTPRINTS } = await import('../src/world/drifts.js')
  const bl = await keepOuts()
  const s = createSpider()
  const out = new Float32Array(SPOSE.length)
  const covered = { near: 0, all: 0 }
  const machines = FOOTPRINTS.filter((f) => f.kind === 'machine' || f.kind === 'stone')
  let front = 0
  let headOk = 0
  let watched = 0
  for (let i = 0; i < 30 * 600; i++) {
    const tt = i / 30
    const w = walkAt(tt)
    s.dt = 1 / 30
    s.now = tt
    s.px = w.x
    s.pz = w.z
    const yaw = Math.sin(tt * 0.3) * 3
    s.lx = -Math.sin(yaw)
    s.lz = -Math.cos(yaw)
    s.frozen = 0
    s.on = 1
    const mode = s.mode
    const pops = s.pops
    const kind = s.kind
    stepSpider(s, bl)
    spiderGait(s, out)
    if ((mode === MODE.creep || mode === MODE.scuttle) && s.mode === MODE.watch && s.pops === pops) {
      // there (not popped in, not fled): its cover a keep out circle beside it (1) or a hill (2: the sand rising toward you)
      covered.all++
      if (kind === 1 && bl.some((b) => b.r >= config.spider.spy.coverMin && Math.hypot(b.x - s.x, b.z - s.z) < b.r + config.spider.radius + 2.5)) covered.near++
      if (kind === 2) covered.near++
      for (const m of machines) {
        const dx = s.x - m.x
        const dz = s.z - m.z
        if (Math.hypot(dx, dz) < Math.max(m.hw, m.hd) + config.spider.spy.front - 0.5 && dx * m.s + dz * m.c > 0) front++
      }
    }
    if (s.mode === MODE.watch && s.shown) {
      watched++
      let h = Math.atan2(s.px - s.x, s.pz - s.z) - s.yaw
      h -= Math.round(h / (2 * Math.PI)) * 2 * Math.PI
      if (Math.abs(h) < 1.2 && Math.abs(out[BONE.head * 3 + 1] - h) < 0.35) headOk++
    }
  }
  assert.ok(covered.all > 10 && covered.near / covered.all > 0.9, `its spots by cover (a machine, a lantern, an installation or a hill) ${covered.near} of ${covered.all}`)
  assert.equal(front, 0, "never on a machine's front")
  assert.ok(headOk / watched > 0.8, `watching, its head turned to you ${Math.round((headOk / watched) * 100)}% of the time`)
  const jsx = read('src/world/Spider.jsx')
  assert.ok(jsx.includes('m.visible = near && !shot'), 'hidden in the final shot')
  assert.ok(!read('src/world/spider.js').includes('rabbit') && !read('src/world/critters.js').includes('spider'), 'it and the critters ignore each other')
})

// ── PART A: THE RABBIT PLAYS ────────────────────────────────────────────
test('the rabbit plays: over a long walk it stays within 15 m (except right after a jump), mostly behind or beside you, out of every keep out; every play kind happens, none twice in a row; each 1 to 4 s; a dig puffs sand, a chase rides a bubble', async (t) => {
  const { createRabbit, stepRabbit, PLAYS } = await import('../src/world/critters.js')
  const { allFootprintsOn } = await import('../src/world/drifts.js')
  allFootprintsOn(true)
  const bl = await keepOuts()
  const R = config.jester.rabbit
  const r = createRabbit(0, 80)
  let frames = 0
  let far = 0
  let worst = 0
  let inside = 0
  let behind = 0
  let walking = 0
  let since = 99
  let lastPops = 0
  let seq = []
  let pk = -1
  let started = 0
  let puffs = 0
  let motes = 0
  const lengths = PLAYS.map(() => [])
  let prev = walkAt(0)
  for (let i = 0; i < 30 * 1200; i++) {
    const tt = i / 30
    // at 10 minutes a jump: the same walk turned a quarter round the disc
    const turned = (v, at) => (at > 600 ? { x: v.z, z: -v.x } : { x: v.x, z: v.z })
    const w = walkAt(tt)
    const p = turned(w, tt)
    const q = turned(prev, tt - 1 / 30)
    prev = w
    const ml = Math.hypot(p.x - q.x, p.z - q.z)
    const yaw = ml > 1e-4 ? Math.atan2(-(p.x - q.x), -(p.z - q.z)) + Math.sin(tt * 0.4) * 0.6 : r.pyaw
    r.dt = 1 / 30
    r.now = tt
    r.px = p.x
    r.pz = p.z
    r.pyaw = yaw
    r.alt = 0
    r.eyeX = p.x
    r.eyeZ = p.z
    r.lookX = p.x - Math.sin(yaw) * R.sight
    r.lookZ = p.z - Math.cos(yaw) * R.sight
    stepRabbit(r, bl)
    if (r.pops > lastPops) {
      since = 0
      lastPops = r.pops
    }
    since += 1 / 30
    if (r.pk !== pk) {
      if (pk >= 0) lengths[pk].push(tt - started)
      if (r.pk >= 0) {
        seq.push(r.pk)
        started = tt
      }
      pk = r.pk
    }
    if (r.puff === 1) puffs++
    if (r.mote === 1) motes++
    frames++
    const d = Math.hypot(r.x - p.x, r.z - p.z)
    if (since > 3) {
      worst = Math.max(worst, d)
      if (d > R.play.area[1]) far++
    }
    for (const b of bl) if (Math.hypot(r.x - b.x, r.z - b.z) < b.r + R.radius - 0.05) { inside++; break }
    if (ml > 0.03 && since > 3) {
      walking++
      const hx = (p.x - q.x) / ml
      const hz = (p.z - q.z) / ml
      if (((r.x - p.x) * hx + (r.z - p.z) * hz) / (d || 1) < 0.5) behind++
    }
  }
  allFootprintsOn(false)
  assert.equal(far, 0, `within 15 m (but right after a jump): farthest ${worst.toFixed(1)} m`)
  assert.equal(inside, 0, 'out of every keep out')
  assert.ok(behind / walking > 0.8, `mostly behind or beside you as you walk (${Math.round((behind / walking) * 100)}%)`)
  assert.ok(r.pops >= 1, 'it popped in after the jump')
  assert.ok(PLAYS.every((_, k) => r.plays[k] > 2), `every play (${PLAYS.map((n, k) => `${n} ${r.plays[k]}`).join(', ')})`)
  for (let k = 1; k < seq.length; k++) assert.notEqual(seq[k], seq[k - 1], 'never the same play twice in a row')
  assert.equal(r.repeats, 0)
  for (let k = 0; k < PLAYS.length; k++) for (const s of lengths[k]) assert.ok(s <= config.jester.rabbit.play.seconds[k][1] + 0.1, `${PLAYS[k]} ${s.toFixed(1)} s`)
  assert.ok(puffs > 0 && motes > 0, 'a dig puffs sand, a chase rides a bubble')
  const C = read('src/world/Critters.jsx')
  assert.ok(C.includes('play.puff.on = seen && r.puff === 1') && C.includes('play.bubble.on = seen && r.mote === 1'), 'its two emitters of the particle pool')
  assert.ok(C.includes('rabbit.current.rotation.set(0, r.myaw, r.mroll)'), 'rolled and twisted as one')
  t.diagnostic(`the rabbit over 20 minutes: farthest ${worst.toFixed(1)} m (but right after a jump), behind or beside ${Math.round((behind / walking) * 100)}% of the walking; plays: ${PLAYS.map((n, k) => `${n} ${r.plays[k]}`).join(', ')}`)
})

test('the rabbit: never under the center dot while you aim at a machine (playing or not); when you stop it plays on near you or sits facing you; clicked it stops playing and sits up; hidden in a close view and the final shot', async () => {
  const { createRabbit, stepRabbit, rabbitAlert } = await import('../src/world/critters.js')
  const { branchLayouts } = await import('../src/beam/branch.js')
  const { allFootprintsOn } = await import('../src/world/drifts.js')
  allFootprintsOn(true)
  const bl = await keepOuts()
  const R = config.jester.rabbit
  let underRun = 0
  let worstRun = 0
  let sat = 0
  let played = 0
  let stops = 0
  for (const lay of Object.values(branchLayouts().stops)) {
    if (!lay.blockers.length) continue
    const x = lay.center.x + Math.sin(lay.turn) * 3.2
    const z = lay.center.z + Math.cos(lay.turn) * 3.2
    const yaw0 = Math.atan2(-(lay.center.x - x), -(lay.center.z - z))
    const r = createRabbit(x + 4, z + 4)
    stops++
    let didPlay = false
    for (let i = 0; i < 30 * 40; i++) {
      const yaw = yaw0 + Math.sin(i / 50) * 0.4
      r.dt = 1 / 30
      r.now = i / 30
      r.px = x
      r.pz = z
      r.pyaw = yaw
      r.alt = 0
      r.eyeX = x
      r.eyeZ = z
      r.lookX = x - Math.sin(yaw) * R.sight
      r.lookZ = z - Math.cos(yaw) * R.sight
      stepRabbit(r, bl)
      if (r.pk >= 0) didPlay = true
      const vx = r.lookX - r.eyeX
      const vz = r.lookZ - r.eyeZ
      const u = Math.max(0, Math.min(1, ((r.x - r.eyeX) * vx + (r.z - r.eyeZ) * vz) / (vx * vx + vz * vz)))
      const under = r.aim === 1 && r.state === 0 && Math.hypot(r.x - (r.eyeX + vx * u), r.z - (r.eyeZ + vz * u)) < R.sightClear // (resting: a hop's arc may cross the line)
      underRun = under ? underRun + 1 : 0
      worstRun = Math.max(worstRun, underRun)
      if (Math.hypot(r.x - x, r.z - z) > R.play.area[1]) assert.fail('it stays near you when you stop')
    }
    if (r.mode === 2) sat++
    if (didPlay) played++
    // clicked: it stops playing and sits up
    rabbitAlert(r)
    assert.equal(r.pk, -1)
    assert.ok(r.alert > 0)
  }
  allFootprintsOn(false)
  assert.ok(worstRun <= 6, `resting under the dot while aiming for at most ${worstRun} frames in a row (then a hop out of it)`)
  assert.ok(sat > 0 && played > 0, `standing at ${stops} machines it sat at ${sat} and played at ${played}`)
  const C = read('src/world/Critters.jsx')
  assert.ok(C.includes('rabbit.current.visible = !shot && r.shown === 1 && !RD'), 'never in a close view or the final shot')
})

test('the little jesters are gone: their files, figures, hangouts, parade, idles, hints, save field and config; the big jester\'s leading and parade code; the rabbit\'s lonely and life hints', async () => {
  for (const f of ['src/world/dwarves.js', 'src/world/dwarfParts.js', 'src/world/hangouts.js']) assert.ok(!exists(f), `${f} gone`)
  assert.equal(config.dwarves, undefined)
  assert.equal(config.jester.walker.lead, undefined)
  assert.equal(config.jester.walker.parade, undefined)
  const c = read('src/world/critters.js')
  for (const gone of ['leadJester', 'presentJester', 'paradeJester', 'gridPath', 'wedgeOut', 'wedgeHas']) assert.ok(!c.includes(gone), `${gone} gone`)
  const H = await import('../src/progress/hints.js')
  for (const k of ['DWARF_HINTS', 'DWARF_HINT', 'LIFE_HINT', 'RIDE_HINT']) assert.equal(H[k], undefined, `${k} gone`)
  const P = await import('../src/progress/progress.js')
  for (const k of ['freshCrew', 'crewCount', 'collectDwarf', 'rideSpider', 'loseLife', 'refillLives']) assert.equal(P[k], undefined, `${k} gone`)
  const p = P.freshProgress()
  assert.ok(!('crew' in p) && !('lives' in p) && !('spider' in p))
  for (const f of ['src/world/Fences.jsx', 'src/dev/walkthrough.js', 'src/dev/playthrough.js', 'src/dev/playEnv.js', 'src/world/Critters.jsx', 'src/progress/codex.js', 'src/map/Maps.jsx', 'src/map/bigMap.js', 'src/engine/warmup.js']) {
    const s = read(f)
    assert.ok(!/dwarf|hangout|crew|parade/i.test(s), `${f}: no trace of them`)
  }
})

// ── PART B: NO WALLS; THE GATE MACHINES UNLOCK THEIR LESSONS ────────────
const atGate = async (k) => {
  // the progress just before gate k's step (its sector open, its gate shut), from a fresh game by the walkthrough
  const { runNextStep, nextStep } = await import('../src/dev/walkthrough.js')
  const { freshProgress } = await import('../src/progress/progress.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const obs = allObstacles()
  let p = freshProgress()
  while (nextStep(p).fence !== k) p = runNextStep(p, obs).p
  return p
}

test('the walls are gone: their plan, draws, shaders, studs, draining, keep outs, crackle, map lines, warm up entries and tools/wall-cost.mjs; the sand keeps its seams; the gate machines stand where they stood', async () => {
  for (const f of ['src/levels/gates/walls.js', 'src/world/wallParts.js', 'tools/wall-cost.mjs']) assert.ok(!exists(f), `${f} gone`)
  const F = await import('../src/levels/gates/fences.js')
  for (const k of ['fenceBlockers', 'closedFenceAt', 'outsideFences', 'riseCheck', 'fenceShut', 'fenceUp', 'wedgeOut', 'wedgeHas', 'outOfWedge', 'insideBlocker']) assert.equal(F[k], undefined, `fences.js ${k} gone`)
  for (const k of ['wall', 'studs', 'crackle', 'top', 'stand', 'riseSeconds', 'shimmer', 'fogLeft']) assert.equal(config.fences[k], undefined, `config.fences.${k} gone`)
  assert.equal(config.map.fence, undefined)
  assert.equal(config.map.big.fenceWidth, undefined)
  const strip = (s) => s.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')
  for (const f of ['src/world/Fences.jsx', 'src/engine/fly.js', 'src/sectors/jump.js', 'src/App.jsx', 'src/map/Maps.jsx', 'src/map/bigMap.js', 'src/map/BigMap.jsx', 'src/world/shaderNames.js', 'src/dev/walkthrough.js', 'src/dev/nextStep.js']) {
    assert.ok(!/blockers\.push|\bwedge\b|wallPlan|fenceBlockers|setFences|crackle/.test(strip(read(f))), `${f}: no wall or keep out left`)
  }
  assert.ok(!read('src/world/switchboardMaterials.js').includes('uStrand') && !read('src/world/switchboardMaterials.js').includes('part == 32.0'), "the fences' strand look gone from the machine family's shader")
  assert.ok(!read('src/styles.css').includes('fence-mark'), 'no wall marks on the corner map')
  // the gate machines exactly where Runs 22 and 23 had them (their plan is worked out as before: Part A's fences.js and
  // this one compared at the restart, no difference at all), facing the same way
  const at = { H: [67.478, -166.983, -1.9635], W: [165.321, 66.789, 2.7489], A: [4.987, 176.509, 0.0136], G: [111.705, 47.958, -0.3927], N: [-34.711, 87.877, 1.1781], J: [18.62, -49.03, -1.9635], Lp: [-22.183, 57.631, 1.1781] }
  for (const [k, [x, z, turn]] of Object.entries(at)) {
    const m = F.fenceAt(k).machine
    assert.ok(Math.abs(m.center.x - x) < 0.002 && Math.abs(m.center.z - z) < 0.002 && Math.abs(m.turn - turn) < 1e-3, `${k}'s gate machine at ${m.center.x.toFixed(3)}, ${m.center.z.toFixed(3)}`)
  }
})

test('a gated sector: it opens with its gate machine there, but its lesson stays a veiled hologram (it cannot turn solid, be used or be solved by walking in) until its gate is solved; then it works as any other; solve this sector does the gate first', async () => {
  const { FENCED } = await import('../src/levels/gates/fences.js')
  const { BRANCH_IDS, middleOfSector } = await import('../src/beam/branch.js')
  const { makeSolid, gateShut, openFence } = await import('../src/progress/progress.js')
  const { solveLevel } = await import('../src/levels/act2.js')
  for (const k of FENCED) {
    const p = await atGate(k)
    const id = BRANCH_IDS[k]
    assert.notEqual(p.sectors[id].state, 'locked', `${k}: its sector open`)
    assert.ok(gateShut(p, id), `${k}: its gate shut`)
    assert.equal(makeSolid(p, id), p, `${k}: walking in does nothing while its gate is shut`)
    assert.equal(p.sectors[id].solid, false)
    const q = openFence(p, k)
    assert.ok(!gateShut(q, id))
    const s = makeSolid(q, id)
    assert.ok(s.sectors[id].solid, `${k}: once its gate is solved, walking in turns it solid`)
    assert.equal(solveLevel(s, k).sectors[id].state, 'solved', `${k}: and its lesson solves`)
    assert.ok(middleOfSector(id), `${k}: its hologram's spot`)
  }
  // the 3D side: a machine is usable only once solid (BranchScene), walking in waits for the gate's surge (World.jsx), the hologram veiled (Holograms.jsx)
  assert.match(read('src/world/BranchScene.jsx'), /enabled: \(\) => solidRef\.current && f\.dissolve >= 1/)
  assert.match(read('src/world/World.jsx'), /!st\.solid && s\.ring > 0 && !waking\(id\)/)
  const H = read('src/world/Holograms.jsx')
  assert.ok(H.includes('gated={gateShut(progress, s.id)}') && H.includes('gated || waking(sector.id)'), 'veiled until its gate is solved and its surge lands')
  assert.ok(config.hologram.veiled > 0 && config.hologram.veiled < 0.5, 'faint')
  // "solve this sector" inside a gated sector: its gate first
  assert.match(read('src/DevPanel.jsx'), /if \(fk && fenceClosed\(p0, fk\) && p0\.sectors\[id\]\.state !== 'locked'\) return updateProgress\(\(p\) => openFence\(p, fk\)\)/)
})

test("the gate's surge: solved, a chime and a soft surge in the act's lamp color run along the sand from the gate machine to the lesson's hologram (about 2 s), then the hologram wakes; one ribbon a gate built at load on Act 1's surge program; none for a gate already open at load", async () => {
  const W = await import('../src/levels/gates/wake.js')
  const { FENCED, fenceAt } = await import('../src/levels/gates/fences.js')
  const { BRANCH_IDS, middleOfSector } = await import('../src/beam/branch.js')
  const { surgePath } = await import('../src/sectors/surge.js')
  const S = config.fences.surge
  assert.equal(S.seconds, 2)
  for (const k of FENCED) {
    const fc = fenceAt(k)
    const id = BRANCH_IDS[k]
    const path = surgePath(fc.machine.center, { center: middleOfSector(id) })
    const a = path.points[0]
    const b = path.points[path.points.length - 1]
    assert.ok(Math.hypot(a.x - fc.machine.center.x, a.z - fc.machine.center.z) < 1e-9 && Math.hypot(b.x - middleOfSector(id).x, b.z - middleOfSector(id).z) < 1e-9, `${k}: from its gate machine to its lesson's hologram`)
    assert.ok(path.length > 3 && path.length < 80, `${k}: ${path.length.toFixed(1)} m`)
    // waking: from the solve until it lands its lesson stays veiled
    W.wakeAll()
    assert.ok(!W.waking(id))
    W.wakeGate(k)
    assert.ok(W.waking(id), `${k}: waking`)
    let t = 0
    while (W.waking(id) && t < 10) {
      W.stepWake(1 / 60)
      t += 1 / 60
    }
    assert.ok(Math.abs(t - (S.delay + S.seconds)) < 0.05, `${k}: awake as its surge lands (${t.toFixed(2)} s)`)
  }
  const J = read('src/world/Fences.jsx')
  for (const s of ['surgeMaterial(water)', 'buildSurge(path)', 'fc.lamp', 'chime(S.chime)', 'wakeGate(FENCED[i])', 'if (was.current)', 'stepWake(dt)', "note('world: gate surges'"]) assert.ok(J.includes(s), `Fences.jsx: ${s}`)
  assert.ok(!/new (Vector3|Color)\(/.test(J.slice(J.lastIndexOf('useFrame(')))) // (nothing made per frame)
  assert.match(read('src/dev/playthrough.js'), /follow\(c\.x, 1\.5, c\.z, config\.fences\.surge\.seconds \+ 1\.5\)/, "play the whole game follows the gate's surge to the lesson's hologram")
})

test('no keep out from any gate: from outside you walk straight into every gated sector (its gate shut) to its lesson\'s hologram; jumps and flights land there too; every step reachable on foot from the start', async () => {
  const { FENCED, fenceAt } = await import('../src/levels/gates/fences.js')
  const { BRANCH_IDS, middleOfSector } = await import('../src/beam/branch.js')
  const { createWalker, stepWalker, flightTo } = await import('../src/engine/fly.js')
  const { freeSpot } = await import('../src/sectors/jump.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { makeSectors } = await import('../src/sectors/sectors.js')
  const { STEPS, runNextStep } = await import('../src/dev/walkthrough.js')
  const { freshProgress } = await import('../src/progress/progress.js')
  const { START } = await import('../src/sectors/start.js')
  const { DISC } = await import('../src/sectors/geometry.js')
  const obs = allObstacles()
  const sectors = makeSectors()
  const { wedgeZone, wedgeOf, inWedge } = await import('../src/levels/gates/fences.js')
  assert.ok(obs.every((o) => o.wedge === undefined), 'every keep out a plain circle (no wedge)')
  for (const k of FENCED) {
    const fc = fenceAt(k)
    const mid = middleOfSector(BRANCH_IDS[k])
    const zone = wedgeZone(wedgeOf(BRANCH_IDS[k]), 0, 0)
    // from in front of its gate machine (outside the seam) through its gate spot into the sector, its gate shut: nothing stops you at the seam
    const w = createWalker(fc.machine.center.x + fc.arch.nx * 3, fc.machine.center.z + fc.arch.nz * 3)
    let crossed = false
    for (let i = 0; i < 60 * 20 && !crossed; i++) {
      w.dt = 1 / 60
      const tx = i < 240 ? fc.arch.x - fc.arch.nx * 4 : mid.x
      const tz = i < 240 ? fc.arch.z - fc.arch.nz * 4 : mid.z
      w.yaw = Math.atan2(-(tx - w.x), -(tz - w.z))
      stepWalker(w, { f: true, jog: true }, obs)
      crossed = inWedge(zone, w.x, w.z, -1.5)
    }
    assert.ok(crossed, `${k}: walked in across its seam, its gate shut`)
    const j = freeSpot(mid.x, mid.z + 4, obs)
    assert.ok(Math.hypot(j.x - mid.x, j.z - mid.z - 4) < 3, `${k}: a jump lands inside`)
    const fl = flightTo(0, 10, 0, { ...sectors.find((s) => s.id === BRANCH_IDS[k]), state: 'new' }, obs)
    assert.ok(fl && Math.hypot(fl.tx - mid.x, fl.tz - mid.z) < 8, `${k}: a flight lands by its machine`)
  }
  // a grid path search on foot (no Fly) from the start round the column and every blocker (Run 22's, with no walls)
  const C = 0.5
  const N = Math.ceil((DISC.edge * 2) / C)
  const at = (i) => -DISC.edge + (i + 0.5) * C
  const cell = (x, z) => Math.floor((x + DISC.edge) / C) + Math.floor((z + DISC.edge) / C) * N
  const mask = new Uint8Array(N * N)
  const wall = DISC.edge - config.world.wallInset
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const r = Math.hypot(at(i), at(j))
    if (r > wall || r < config.world.gate.radius + config.player.gateClearance) mask[i + j * N] = 1
  }
  for (const o of obs) {
    const i0 = Math.max(0, Math.floor((o.x - o.r + DISC.edge) / C))
    const i1 = Math.min(N - 1, Math.ceil((o.x + o.r + DISC.edge) / C))
    const j0 = Math.max(0, Math.floor((o.z - o.r + DISC.edge) / C))
    const j1 = Math.min(N - 1, Math.ceil((o.z + o.r + DISC.edge) / C))
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (Math.hypot(at(i) - o.x, at(j) - o.z) < o.r) mask[i + j * N] = 1
  }
  const free = (x, z) => {
    for (let r = 0; r <= 2; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      const c = cell(x + di * C, z + dj * C)
      if (mask[c] === 0) return c
    }
    return -1
  }
  const seen = new Uint8Array(N * N)
  const queue = new Int32Array(N * N)
  let h = 0
  let t = 0
  const s0 = free(START.x, START.z)
  queue[t++] = s0
  seen[s0] = 1
  while (h < t) {
    const c = queue[h++]
    const i = c % N
    for (const n of [i + 1 < N ? c + 1 : -1, i > 0 ? c - 1 : -1, c + N < N * N ? c + N : -1, c - N >= 0 ? c - N : -1]) {
      if (n < 0 || seen[n] === 1 || mask[n] === 1) continue
      seen[n] = 1
      queue[t++] = n
    }
  }
  let p = freshProgress()
  for (let i = 0; i < STEPS.length; i++) {
    const r = runNextStep(p, obs)
    const c = free(r.stand.x, r.stand.z)
    assert.ok(c >= 0 && seen[c] === 1, `step ${i + 1} (${r.step.name}): reachable on foot from the start`)
    p = r.p
  }
})

test("the gates' hints: at a gate machine its own; inside a gated sector whose gate is not solved, the way to its gate machine; the \"this way\" hint for a gate step points at the gate machine (no wall in any of them)", async () => {
  const { FENCED, fenceAt } = await import('../src/levels/gates/fences.js')
  const { BRANCH_IDS, middleOfSector } = await import('../src/beam/branch.js')
  const { hintFor, GATE_HINTS, GATE_SLEEPS, compass, TITLES } = await import('../src/progress/hints.js')
  for (const k of FENCED) {
    const p = await atGate(k)
    const mid = middleOfSector(BRANCH_IDS[k])
    const c = fenceAt(k).machine.center
    const inside = hintFor(p, mid.x, mid.z, new Map())
    assert.equal(inside.level, 'go', `${k}: inside its sector, a way to go`)
    assert.equal(inside.text, `${GATE_SLEEPS} Head ${compass(mid.x, mid.z, c)}.`)
    // far off: this way, to its gate machine
    const far = hintFor(p, 0, 190, new Map())
    if (far.level === 'go') assert.equal(far.text, `Head ${compass(0, 190, c)}. Look for ${GATE_HINTS[k].look}.`)
    assert.ok(!/wall/i.test(GATE_HINTS[k].look + GATE_HINTS[k].nudge + GATE_HINTS[k].strong), `${k}: no wall in its hints`)
  }
  assert.ok(GATE_SLEEPS.split(/\s+/).length < 20 && TITLES.go === 'this way')
  assert.ok(read('TEST_GUIDE.md').includes(GATE_SLEEPS), 'listed in TEST_GUIDE.md 7b')
})

test('the heap check (Part B): the gates\' waking (its count down, the holograms\' and the walk in\'s check)', async (t) => {
  const v8 = await import('node:v8')
  const vm = await import('node:vm')
  v8.setFlagsFromString('--expose-gc')
  const gc = vm.runInNewContext('gc')
  const W = await import('../src/levels/gates/wake.js')
  const { FENCED, FENCE_SECTORS } = await import('../src/levels/gates/index.js')
  const ids = new Int32Array(FENCED.map((k) => FENCE_SECTORS[k]))
  const sum = { n: 0 }
  const frame = (i) => {
    if (i % 300 === 0) W.wakeGate(FENCED[(i / 300) % FENCED.length | 0])
    W.stepWake(1 / 60)
    for (let k = 0; k < ids.length; k++) if (W.waking(ids[k])) sum.n++
  }
  for (let i = 0; i < 100000; i++) frame(i)
  let best = Infinity
  for (let r = 0; r < 3; r++) {
    gc()
    let alloc = 0
    for (let c = 0; c < 10000; c += 1000) {
      gc()
      const a = process.memoryUsage().heapUsed
      for (let i = c; i < c + 1000; i++) frame(100000 + r * 10000 + i)
      alloc += process.memoryUsage().heapUsed - a
    }
    best = Math.min(best, alloc)
  }
  assert.ok(sum.n > 0)
  assert.ok(best < 12 * 1024, `allocated ${(best / 1024).toFixed(1)} kB over 10,000 frames`)
  t.diagnostic(`run 24 part B frame code: ${(best / 1024).toFixed(1)} kB allocated in 10,000 frames`)
})

// ── PART C: THE WALKTHROUGH AND THE SAVE ────────────────────────────────
test('the walkthrough: 47 steps (the gates at 7, 10, 13, 22, 26, 33 and 37, the finale at 44 and 45, the stones at 46 and 47); next step, play the whole game and the cheats use the same 47; the walkthrough leaves the spider as it is', async () => {
  const { STEPS } = await import('../src/dev/walkthrough.js')
  const { HINTS } = await import('../src/progress/hints.js')
  assert.equal(STEPS.length, 47)
  assert.equal(HINTS.length, 47)
  assert.deepEqual(STEPS.filter((s) => s.fence).map((s) => s.n), [7, 10, 13, 22, 26, 33, 37])
  assert.equal(STEPS[43].name, 'The word goes up')
  assert.equal(STEPS[44].name, 'The final shot')
  assert.equal(STEPS[45].name, 'The Run Stone')
  assert.equal(STEPS[46].name, 'The Wing Stone')
  assert.ok(!STEPS.some((s) => /jester|spider|ride/i.test(s.name)), 'no little jester or ride steps')
  for (const f of ['src/dev/walkthrough.js', 'src/dev/nextStep.js', 'src/dev/playthrough.js']) assert.ok(!/spiderOn/.test(read(f)), `${f}: the spider left as it is`)
})

test('the save: version 15 (no crew, lives, spider or rode); versions 10 to 14 carry over with their progress kept and the removed fields ignored', async () => {
  const { freshProgress, serialize, parseSave } = await import('../src/progress/progress.js')
  const { runNextStep, nextStep } = await import('../src/dev/walkthrough.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  assert.equal(config.save.version, 15)
  const obs = allObstacles()
  let q = freshProgress()
  for (let i = 0; i < 24; i++) q = runNextStep(q, obs).p
  const now = JSON.parse(serialize(q))
  assert.ok(!('crew' in now) && !('lives' in now) && !('spider' in now))
  for (const v of [12, 13, 14]) {
    const old = { ...now, v }
    // what Runs 22 and 23 saved and Run 24 removed
    old.crew = { H: { seen: true, home: false }, W: { seen: false, home: false } }
    old.lives = 2
    old.spider = { tame: v === 14, rode: v === 14, gone: v === 13 }
    const back = parseSave(JSON.stringify(old))
    assert.ok(back && back.v === 15, `a version ${v} save loads`)
    assert.ok(!('crew' in back) && !('lives' in back) && !('spider' in back), `version ${v}: the removed fields dropped`)
    assert.deepEqual(back.sectors, q.sectors, `version ${v}: its sectors kept`)
    assert.deepEqual(back.fences, q.fences, `version ${v}: its gates kept`)
    assert.equal(nextStep(back).n, nextStep(q).n, `version ${v}: it carries on at the same step`)
  }
  assert.equal(parseSave(JSON.stringify({ ...now, v: 9 })), null, 'older ones start fresh')
})
