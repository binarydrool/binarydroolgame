// RUN 25's TESTS. Part A: the walls of light back, standing from the start
// round all 7 gated sectors (on the seams, one wall where two share a seam,
// no gaps at corners or meeting points, the pinch points closed, no way
// through on foot, flying, by a jump, a flight or "next step"; the critters
// never cross; the drain), every step reachable on foot at every state the
// walkthrough passes through, the veil gone, the hints, the save; the heap
// check over the walls' frame code and the warm up.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

globalThis.self ??= globalThis
const config = (await import('../src/game.config.js')).default
const ROOT = path.resolve(import.meta.dirname, '..')
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8')
const exists = (p) => fs.existsSync(path.join(ROOT, p))

// ── PART A: THE WALLS OF LIGHT, FROM THE START ──────────────────────────
// (the heap check first: other tests put the walker and the critters through rare states, and V8 then re-optimizes late)
test('the heap check (Part A): the walls\' frame code (their looks, near flags and uniforms, the crackle\'s nearness), you walking, jogging and flying along shut walls, the rabbit and the spider beside them', async (t) => {
  const v8 = await import('node:v8')
  const vm = await import('node:vm')
  v8.setFlagsFromString('--expose-gc')
  const gc = vm.runInNewContext('gc')
  const { FENCED, fenceAt, fenceBlockers } = await import('../src/levels/gates/fences.js')
  const { createWallLook, stepWallLook, writeWalls, nearLiveRing, wallPlan } = await import('../src/levels/gates/walls.js')
  const { createWalker, stepWalker } = await import('../src/engine/fly.js')
  const { newPieces } = await import('../src/levels/pieces.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { freshProgress } = await import('../src/progress/progress.js')
  const p = freshProgress()
  const bl = [...fenceBlockers(p), ...allObstacles().filter((o) => Math.hypot(o.x, o.z) > 0.1 && o.r < 20).slice(0, 160)]
  const plan = wallPlan()
  const looks = FENCED.map(() => createWallLook(false))
  const u = new Float32Array(32)
  const piece = newPieces()
  const near = FENCED.map(() => ({ x: 0.5, z: 0.5, pad: config.fences.crackle.reach + 1, d: 0.5 }))
  const fcs = FENCED.map((k) => fenceAt(k))
  const fc = fenceAt('A')
  const w = createWalker(fc.stand.x, fc.stand.z)
  const keys = { f: true, jog: false }
  const range = config.fences.wall.range
  const frame = (i) => {
    const tt = i / 60
    for (let k = 0; k < looks.length; k++) {
      const L = looks[k]
      L.now = tt
      L.open = i % 6000 > 3000 + k * 200 ? 1 : 0
      const bd = plan.bounds[k]
      const bx = w.x - bd.x
      const bz = w.z - bd.z
      const br = range + bd.r
      L.near = bx * bx + bz * bz < br * br ? 1 : 0
      stepWallLook(L)
      near[k].x = w.x
      near[k].z = w.z
      nearLiveRing(fcs[k], L.open === 1, near[k])
    }
    writeWalls(looks, u, piece, plan.slots)
    w.dt = 1 / 60
    w.yaw = Math.atan2(-(fc.center.x - w.x), -(fc.center.z - w.z)) + Math.sin(tt) * 0.8
    keys.f = i % 600 < 450
    keys.jog = i % 2 === 0
    w.fly = i % 1200 > 900 ? 1 : 0
    w.hold = w.fly
    stepWalker(w, keys, bl)
  }
  const WARM = 120000
  for (let i = 0; i < WARM; i++) frame(i)
  let best = Infinity
  for (let r = 0; r < 3; r++) {
    gc()
    let alloc = 0
    for (let c = 0; c < 10000; c += 1000) {
      gc()
      const a = process.memoryUsage().heapUsed
      for (let i = c; i < c + 1000; i++) frame(WARM + r * 10000 + i)
      alloc += process.memoryUsage().heapUsed - a
    }
    best = Math.min(best, alloc)
  }
  assert.ok(best < 24 * 1024, `allocated ${(best / 1024).toFixed(1)} kB over 10,000 frames`)
  t.diagnostic(`run 25 part A frame code: ${(best / 1024).toFixed(1)} kB allocated in 10,000 frames`)
})

test('the walls stand from the start: a fresh game (every sector but the first still locked) has all 7 walls shut, keeping you out; on every seam of each gated sector (both slice lines and both ring edges, none along the disc\'s wall); a seam two gated sectors share is ONE wall; under the held loop and the branch with room to spare; the gate machines where they stood', async () => {
  const { FENCED, fenceAt, wedgeOf, fenceLegs, fenceBlockers, fenceShut, fenceUp } = await import('../src/levels/gates/fences.js')
  const { wallPlan } = await import('../src/levels/gates/walls.js')
  const { freshProgress, openFence } = await import('../src/progress/progress.js')
  const { DISC, ringBounds } = await import('../src/sectors/geometry.js')
  const { legDistance } = await import('../src/beam/legs.js')
  const { groundAt } = await import('../src/world/ground.js')
  const F = config.fences
  const p = freshProgress()
  assert.deepEqual(FENCED, ['H', 'W', 'A', 'G', 'N', 'J', 'Lp'], 'Honeycomb, First Words, The Abacus, Doors, One Crystal, Light Jars, Loops')
  assert.ok(FENCED.every((k) => fenceUp(p, k) && fenceShut(p, k)), 'every wall up and shut at a fresh game')
  assert.equal(fenceBlockers(p).length, 7, 'seven keep outs from the start')
  assert.equal(fenceBlockers(openFence(p, 'H')).length, 6, 'a solved gate: its keep out gone')
  assert.ok(Math.abs(F.top - 1.8) < 1e-9, 'about eye height: 1.8 m')
  const plan = wallPlan()
  const wallR = DISC.edge - config.world.wallInset - F.wallGap
  const onSeams = new Map(FENCED.map((k) => [k, { slice0: 0, slice1: 0, inner: 0, outer: 0 }]))
  for (const c of plan.cols) {
    for (const fi of c.own.filter((i) => i >= 0)) {
      const w = wedgeOf(fenceAt(FENCED[fi]).id)
      const rr = Math.hypot(c.x, c.z)
      const d0 = c.x * Math.cos(w.a0) + c.z * Math.sin(w.a0)
      const d1 = -(c.x * Math.cos(w.a1) + c.z * Math.sin(w.a1))
      const inR = rr >= w.r0 - 1e-6 && rr <= (w.wall ? wallR : w.r1) + 1e-6
      const on = onSeams.get(FENCED[fi])
      if (Math.abs(d0) < 1e-6 && inR) on.slice0++
      else if (Math.abs(d1) < 1e-6 && inR) on.slice1++
      else if (Math.abs(rr - w.r0) < 1e-6 && d0 > -1e-6 && d1 > -1e-6) on.inner++
      else if (!w.wall && Math.abs(rr - w.r1) < 1e-6 && d0 > -1e-6 && d1 > -1e-6) on.outer++
      else assert.fail(`a column of ${FENCED[fi]} off its seams`)
    }
    assert.ok(Math.abs(c.y - groundAt(c.x, c.z)) < 1e-9, 'standing on the sand')
    assert.ok(c.h > 0 && c.h <= F.top + 1e-9, `up to ${F.top} m`)
  }
  for (const k of FENCED) {
    const on = onSeams.get(k)
    const w = wedgeOf(fenceAt(k).id)
    assert.ok(on.slice0 > 10 && on.slice1 > 10 && on.inner > 10, `${k}: both slice lines and its inner ring edge`)
    if (w.wall) assert.equal(on.outer, 0, `${k}: none along the disc's wall`)
    else assert.ok(on.outer > 10, `${k}: its outer ring edge`)
  }
  // the sheet runs unbroken along every piece: neighbouring columns at most a segment apart
  for (const [a, b] of plan.quads) assert.ok(Math.hypot(plan.cols[a].x - plan.cols[b].x, plan.cols[a].z - plan.cols[b].z) <= F.wall.segment + 1e-6)
  // ONE wall where two share a seam: One Crystal's inner arc is Loops' outer arc
  const shared = plan.pieces.filter((q) => q.owners.length > 1)
  assert.deepEqual(shared.map((q) => q.owners.map((i) => FENCED[i]).sort()), [['Lp', 'N']])
  assert.ok(Math.abs(shared[0].at(0.5).x ** 2 + shared[0].at(0.5).z ** 2 - ringBounds(3).inner ** 2) < 1e-6, 'on the ring circle between them')
  const sum = FENCED.reduce((a, k) => a + fenceAt(k).line.length, 0)
  assert.ok(Math.abs(plan.length - (sum - shared[0].len)) < 2, `${plan.length.toFixed(0)} m of wall: the lines less the shared seam once`)
  // under the beams: within wall.beamReach of a held loop or branch leg, the sheet's top stays beamGap under it
  const legs = fenceLegs()
  let under = 0
  for (const l of [...legs.loop, ...legs.branch]) {
    for (const c of plan.cols) {
      if (legDistance([l], c.x, c.z) > 1) continue
      under++
      assert.ok(c.y + c.h <= l.y - F.wall.beamGap + 1e-6, `the sheet's top ${(c.y + c.h).toFixed(2)} m under a beam at ${l.y.toFixed(2)} m`)
    }
  }
  assert.ok(under > 20, `the beams cross the walls (${under} columns under them)`)
  // the studs: flush, every few meters
  assert.ok(F.studs.height <= 0.1 && F.studs.every <= 4 && plan.studs.length > plan.length / (F.studs.every + 1))
  // the gate machines exactly where Runs 22 to 24 had them, facing the same way (outside the wall where the branch comes in)
  const at = { H: [67.478, -166.983, -1.9635], W: [165.321, 66.789, 2.7489], A: [4.987, 176.509, 0.0136], G: [111.705, 47.958, -0.3927], N: [-34.711, 87.877, 1.1781], J: [18.62, -49.03, -1.9635], Lp: [-22.183, 57.631, 1.1781] }
  const { inWedge } = await import('../src/levels/gates/fences.js')
  for (const [k, [x, z, turn]] of Object.entries(at)) {
    const m = fenceAt(k).machine
    assert.ok(Math.abs(m.center.x - x) < 0.002 && Math.abs(m.center.z - z) < 0.002 && Math.abs(m.turn - turn) < 1e-3, `${k}'s gate machine at ${m.center.x.toFixed(3)}, ${m.center.z.toFixed(3)}`)
    for (const kk of FENCED) for (const b of m.blockers) assert.ok(!inWedge(fenceAt(kk).closed, b.x, b.z, b.r), `${k}'s gate machine outside ${kk}'s wall`)
  }
})

test("the walls' look: one thin continuous sheet a wall, in its act's lamp color, translucent (brightest at its foot and its top edge, faint in between), slow streaks rising through it, a soft ripple along it, a glowing line on the sand at its foot, the brass studs; ONE additive draw for every wall (a tiny shader, no textures), culled per wall past its range; never a slab up close", async () => {
  const { buildWalls, buildStuds, SHADERS, FENCES } = await import('../src/world/wallParts.js')
  const { FENCED, fenceAt } = await import('../src/levels/gates/fences.js')
  const { wallPlan } = await import('../src/levels/gates/walls.js')
  const A = config.fences.wall
  const g = buildWalls()
  const st = buildStuds()
  const plan = wallPlan()
  assert.equal(g.attributes.position.count, (plan.quads.length * 2 + plan.studs.length) * 4, 'the sheet, its line on the sand, the studs\' glow: one geometry')
  const v = g.attributes.position.count + st.attributes.position.count
  assert.ok(v < 60000, `${v} vertices for all 7 walls (Run 21: 195,100 for the 7 fences)`)
  assert.ok(FENCED.length <= FENCES)
  assert.equal(SHADERS.length, 1)
  const src = read('src/world/wallParts.js')
  assert.match(src, /blending: AdditiveBlending/)
  assert.match(src, /depthWrite: false/)
  assert.doesNotMatch(src, /sampler2D|texture2D|texture\(/, 'no textures')
  // translucent: brightest at its foot and top edge, faint between; capped
  assert.ok(A.body < 0.25 && A.foot > A.body * 2 && A.edge > A.body * 4 && A.strength <= 0.8)
  assert.ok(A.edgeWidth <= 0.05, 'a thin line along its top edge')
  assert.ok(A.streaks > 0 && A.streakRise > 0 && A.streakRise < 0.6, 'slow streaks flowing up')
  assert.ok(A.ripple > 0 && A.ripple < 0.5 && A.rippleSpeed > 0, 'a soft ripple along it')
  assert.ok(A.line > 0 && A.lineWidth < 0.2, 'a glowing line on the sand at its foot')
  assert.ok(A.near[0] < A.near[1] && A.nearDim < 0.6, 'its body dims up close: never a slab beside you')
  for (const s of ['float foot = uSheet.y', 'float edge = uSheet.w', 'float streak = uEdge.y', 'float rp = 1.0 - uFlow.y', 'a = (foot + edge + (uSheet.x + streak) * near) * rp', 'a = uNearK.w * x * x', 'W.w < 0.5']) assert.ok(src.includes(s), `wallParts.js: ${s}`)
  // the act's lamp color
  for (const k of FENCED) assert.equal(fenceAt(k).lamp, config.fences.lamp[fenceAt(k).act])
  // one mesh each in Fences.jsx, hidden until the warm up shows them; culled per wall by its bounds
  const fj = read('src/world/Fences.jsx')
  assert.equal((fj.match(/<mesh ref=\{light\}/g) ?? []).length, 1)
  assert.equal((fj.match(/<mesh ref=\{studs\}/g) ?? []).length, 1)
  assert.match(fj, /it\.look\.near = bx \* bx \+ bz \* bz < br \* br \? 1 : 0/)
  assert.equal(plan.bounds.length, 7)
  for (let i = 0; i < 7; i++) {
    const b = plan.bounds[i]
    for (const c of plan.cols) if (c.own.includes(i)) assert.ok(Math.hypot(c.x - b.x, c.z - b.z) <= b.r + 1e-6, 'every column inside its wall\'s bounds')
  }
  assert.match(read('src/world/shaderNames.js'), /SHADERS as walls/)
})

test('the drain: solved, the gate machine\'s chime, then the whole wall drains into the sand in a ripple running both ways from the gate machine (about 4 s), its studs sink after it; gone for good (saved); an already open gate loads with no wall; a reset shuts it again', async () => {
  const { FENCED, fenceAt } = await import('../src/levels/gates/fences.js')
  const { wallPlan, createWallLook, stepWallLook, sheetLevel, writeWalls } = await import('../src/levels/gates/walls.js')
  const { newPieces } = await import('../src/levels/pieces.js')
  const { freshProgress, openFence, serialize, parseSave } = await import('../src/progress/progress.js')
  const plan = wallPlan()
  const fi = FENCED.indexOf('A')
  const fc = fenceAt('A')
  const cols = plan.cols.filter((c) => c.own[0] === fi)
  const L = createWallLook(false)
  L.now = 10
  stepWallLook(L)
  assert.ok(cols.every((c) => sheetLevel(L, c.rip[0]) === 1), 'shut: all lit')
  L.open = 1
  stepWallLook(L)
  const at = (t) => {
    L.now = 10 + t
    stepWallLook(L)
    return cols.map((c) => sheetLevel(L, c.rip[0]))
  }
  const nearGate = cols.filter((c) => Math.hypot(c.x - fc.arch.x, c.z - fc.arch.z) < 4)
  assert.ok(nearGate.length > 4 && nearGate.every((c) => c.rip[0] < 0.05), 'the ripple starts at the gate machine')
  const mid = at(2)
  const drained = cols.filter((c, i) => mid[i] === 0)
  const lit = cols.filter((c, i) => mid[i] === 1)
  assert.ok(drained.length > cols.length * 0.3 && lit.length > cols.length * 0.3, 'halfway: drained near the gate, lit far off')
  assert.ok(Math.max(...drained.map((c) => c.rip[0])) < Math.min(...lit.map((c) => c.rip[0])), 'a front running out from the gate')
  const side = (c) => Math.sign((c.x - fc.arch.x) * fc.arch.tx + (c.z - fc.arch.z) * fc.arch.tz)
  assert.ok(drained.some((c) => side(c) > 0) && drained.some((c) => side(c) < 0), 'both ways from the gate machine')
  assert.ok(at(3.9).some((x) => x > 0) && at(config.fences.wall.drainSeconds * (1 + config.fences.wall.drainSoft) + 0.05).every((x) => x === 0), 'about 4 s')
  // the studs sink after the drain; a shared seam's stay while its other wall is shut
  const looks = FENCED.map(() => createWallLook(false))
  looks[fi] = L
  const u = new Float32Array(32)
  const piece = newPieces()
  for (const l of looks) if (l !== L) { l.now = 20; stepWallLook(l) }
  at(config.fences.wall.drainSeconds + config.fences.studs.sinkSeconds + 0.1)
  writeWalls(looks, u, piece, plan.slots)
  const slot = plan.slots.findIndex((o) => o.length === 1 && o[0] === fi)
  assert.ok(piece[slot * 4 + 1] < -config.fences.studs.height, 'its studs sank into the sand')
  const sharedSlot = plan.slots.findIndex((o) => o.length === 2)
  const n = createWallLook(false)
  n.now = 30
  stepWallLook(n)
  n.open = 1
  stepWallLook(n)
  n.now = 60
  stepWallLook(n)
  looks[FENCED.indexOf('N')] = n
  writeWalls(looks, u, piece, plan.slots)
  assert.equal(piece[sharedSlot * 4 + 1], 0, "the shared seam stands while Loops' wall is shut")
  // gone for good: saved open; an open gate loads with no wall at all
  const q = parseSave(serialize(openFence(freshProgress(), 'A')))
  assert.ok(q.fences.A.open, 'saved open')
  const o = createWallLook(true)
  stepWallLook(o)
  assert.ok(cols.every((c) => sheetLevel(o, c.rip[0]) === 0) && o.sunk === 1)
  const allOpen = FENCED.map(() => { const g = createWallLook(true); stepWallLook(g); return g })
  assert.equal(writeWalls(allOpen, u, piece, plan.slots), 0, 'nothing drawn')
  // a reset: shut again, lit again
  o.open = 0
  stepWallLook(o)
  assert.ok(cols.every((c) => sheetLevel(o, c.rip[0]) === 1))
  // the chime: the gate machine's own (its kit), the drain follows it; the far wall is not drawn (its near flag)
  const far = createWallLook(false)
  far.near = 0
  stepWallLook(far)
  const ul = new Float32Array(32)
  assert.equal(writeWalls([far, ...allOpen.slice(1)], ul, piece, plan.slots) & 1, 0, 'a wall wholly out of range: no light drawn')
  assert.equal(ul[3], 0)
})

// THE KEEP OUT: walkers from just outside a seam, straight and at a slant both ways, walking, jogging and flying
async function crossCheck(p, bl, pts, label) {
  const { FENCED, fenceAt, inWedge, fenceShut } = await import('../src/levels/gates/fences.js')
  const { createWalker, stepWalker } = await import('../src/engine/fly.js')
  const shut = FENCED.filter((k) => fenceShut(p, k)).map((k) => fenceAt(k).closed)
  const inside = (x, z) => shut.some((b) => inWedge(b, x, z, -config.fences.keep - 0.01))
  let tries = 0
  for (const q of pts) {
    for (const slant of [0, 0.7, -0.7]) {
      for (const mode of ['walk', 'jog', 'fly']) {
        const w0 = createWalker(q.x - q.ix * 3, q.z - q.iz * 3)
        if (inside(w0.x, w0.z)) continue // (a corner's outside is another shut wedge)
        const yaw = Math.atan2(-q.ix, -q.iz) + slant
        if (mode === 'fly') {
          w0.fly = 1
          w0.hold = 1
          w0.jump = 1
        }
        for (let i = 0; i < 240; i++) {
          w0.dt = 1 / 60
          w0.yaw = yaw
          stepWalker(w0, { f: true, jog: mode === 'jog' }, bl)
          if (inside(w0.x, w0.z)) assert.fail(`${label}: through the wall at ${q.x.toFixed(1)}, ${q.z.toFixed(1)} (${mode})`)
        }
        tries++
      }
    }
  }
  return tries
}

test('no gap anywhere: walking, jogging and flying (at every height) straight and at a slant at every 3 m of every wall and at every corner, and diagonally through every meeting point (the pinch points: Doors\' and Light Jars\' corners, The Abacus\' and One Crystal\'s, One Crystal\'s and Loops\' shared edge, all closed); an opened wall leaves no keep out', async () => {
  const { FENCED, fenceAt, fenceBlockers, inWedge, wedgeOf } = await import('../src/levels/gates/fences.js')
  const { freshProgress, openFence } = await import('../src/progress/progress.js')
  const { createWalker, stepWalker } = await import('../src/engine/fly.js')
  const { pointAt } = await import('../src/sectors/geometry.js')
  const p = freshProgress()
  const bl = fenceBlockers(p)
  const pts = []
  for (const k of FENCED) {
    const fc = fenceAt(k)
    const w = wedgeOf(fc.id)
    const mid = pointAt((w.a0 + w.a1) / 2, (w.r0 + (w.wall ? 210 : w.r1)) / 2)
    const P = fc.line.path
    const spots = P.filter((_, i) => i % 12 === 0) // (every 3 m: the line is sampled every 0.25 m)
    for (const c of fc.line.corners) spots.push(P.reduce((b, q) => (Math.abs(q.s - c) < Math.abs(b.s - c) ? q : b), P[0]))
    for (const q of spots) {
      const il = Math.hypot(mid.x - q.x, mid.z - q.z)
      pts.push({ x: q.x, z: q.z, ix: (mid.x - q.x) / il, iz: (mid.z - q.z) / il })
    }
  }
  const tries = await crossCheck(p, bl, pts, 'a fresh game')
  assert.ok(tries > 2000, `${tries} tries`)
  // the meeting points, diagonally from all round: the corners two walls share (and where the shared edge ends)
  const inside = (x, z) => bl.some((b) => inWedge(b, x, z, -config.fences.keep - 0.01))
  const corner = (k, which) => {
    const w = wedgeOf(fenceAt(k).id)
    return pointAt(which[0] === 0 ? w.a0 : w.a1, which[1] === 0 ? w.r0 : w.r1)
  }
  // the pinch points' shared corners: find each pair's nearest corners (they touch)
  const meet = []
  for (const [a, b] of [['G', 'J'], ['A', 'N'], ['N', 'Lp']]) {
    let best = null
    for (const ca of [[0, 0], [0, 1], [1, 0], [1, 1]]) for (const cb of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
      const pa = corner(a, ca)
      const pb = corner(b, cb)
      const d = Math.hypot(pa.x - pb.x, pa.z - pb.z)
      if (!best || d < best.d) best = { d, x: pa.x, z: pa.z }
    }
    assert.ok(best.d < 1e-6, `${a} and ${b} meet at a point (${best.d.toFixed(4)} m)`)
    meet.push({ a, b, ...best })
  }
  let diag = 0
  for (const m of meet) {
    for (let ang = 0; ang < 16; ang++) {
      const t = (ang / 16) * Math.PI * 2
      const w0 = createWalker(m.x + Math.sin(t) * 3, m.z + Math.cos(t) * 3)
      if (inside(w0.x, w0.z)) continue
      for (const mode of ['walk', 'jog', 'fly']) {
        w0.x = m.x + Math.sin(t) * 3
        w0.z = m.z + Math.cos(t) * 3
        w0.vx = 0
        w0.vz = 0
        w0.fly = mode === 'fly' ? 1 : 0
        w0.hold = w0.fly
        for (let i = 0; i < 240; i++) {
          w0.dt = 1 / 60
          // aimed through the point, wobbling, so it presses into the gap from every side
          w0.yaw = Math.atan2(-(m.x - w0.x) * 2 + Math.sin(t + i * 0.05), -(m.z - w0.z) * 2 + Math.cos(t + i * 0.05))
          stepWalker(w0, { f: true, jog: mode === 'jog' }, bl)
          if (inside(w0.x, w0.z)) assert.fail(`${m.a}/${m.b}: through the meeting point (${mode})`)
        }
        diag++
      }
    }
  }
  assert.ok(diag > 60, `${diag} diagonal tries`)
  // the pinch points are closed: round each meeting point (3 m) the free sand is cut by the walls' keep outs into pieces
  // that never join there (a flood fill on a 5 cm grid); along One Crystal's and Loops' shared edge there is no sand between them
  for (const m of meet) {
    const R = 3
    const C = 0.05
    const n = Math.round((2 * R) / C) + 1
    const freeAt = new Uint8Array(n * n)
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = m.x - R + i * C
      const z = m.z - R + j * C
      if (Math.hypot(x - m.x, z - m.z) <= R && !bl.some((b) => inWedge(b, x, z, 0))) freeAt[i + j * n] = 1 // (the keep outs as the walker meets them)
    }
    const comp = new Int32Array(n * n).fill(-1)
    let parts = 0
    for (let c0 = 0; c0 < n * n; c0++) {
      if (freeAt[c0] !== 1 || comp[c0] >= 0) continue
      const st = [c0]
      comp[c0] = parts
      while (st.length) {
        const c = st.pop()
        const i = c % n
        for (const d of [i + 1 < n ? c + 1 : -1, i > 0 ? c - 1 : -1, c + n < n * n ? c + n : -1, c - n]) {
          if (d < 0 || freeAt[d] !== 1 || comp[d] >= 0) continue
          comp[d] = parts
          st.push(d)
        }
      }
      parts++
    }
    if (m.a === 'N') {
      // the shared edge's end: no free sand between the two walls (all of it on the slices beside them)
      const { wedgeOf: wo } = await import('../src/levels/gates/fences.js')
      const wn = wo(fenceAt('N').id)
      for (let k = 1; k < 40; k++) {
        const q = pointAt(wn.a0 + ((wn.a1 - wn.a0) * k) / 40, wn.r0)
        assert.ok(bl.some((b) => inWedge(b, q.x, q.z, 0)), 'One Crystal\'s and Loops\' shared edge: closed all along')
      }
    } else assert.equal(parts, 2, `${m.a}/${m.b}: closed at the meeting point (${parts} pieces of free sand round it: two, never joined)`)
  }
  // opened: no keep out at all; you walk straight in anywhere
  for (const k of FENCED) {
    const q = openFence(p, k)
    assert.ok(!fenceBlockers(q).includes(fenceAt(k).closed), `${k}: open: nothing in the way`)
    const fc = fenceAt(k)
    const s = fc.line.path[Math.floor(fc.line.path.length * 0.37)]
    const w = wedgeOf(fc.id)
    const mid = pointAt((w.a0 + w.a1) / 2, (w.r0 + (w.wall ? 210 : w.r1)) / 2)
    const w0 = createWalker(s.x - (mid.x - s.x) * 0.05, s.z - (mid.z - s.z) * 0.05)
    const bq = fenceBlockers(q).filter((b) => b !== fenceAt(k).closed)
    for (let i = 0; i < 200; i++) {
      w0.dt = 1 / 60
      w0.yaw = Math.atan2(-(mid.x - w0.x), -(mid.z - w0.z))
      stepWalker(w0, { f: true }, bq)
    }
    // (the far side of a shared seam may still be another shut wall: walk in as far as this wedge's own inside)
    assert.ok(inWedge(fc.closed, w0.x, w0.z, -1) || bq.some((b) => inWedge(b, w0.x, w0.z, 0.5)), `${k}: open: walked in across its seam`)
  }
})

test('no way in by a map jump, a map flight (the arc never passes through a shut wall, at any height) or "next step": each lands you outside every shut wall; the rabbit, the jester and the spider never cross one', async () => {
  const { FENCED, fenceAt, fenceBlockers, outsideFences, inWedge, fenceShut } = await import('../src/levels/gates/fences.js')
  const { BRANCH_IDS, middleOfSector } = await import('../src/beam/branch.js')
  const { flightTo, flightPath } = await import('../src/engine/fly.js')
  const { freeSpot } = await import('../src/sectors/jump.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { makeSectors } = await import('../src/sectors/sectors.js')
  const { freshProgress, unlockAll } = await import('../src/progress/progress.js')
  const { STEPS, runNextStep } = await import('../src/dev/walkthrough.js')
  const obs = allObstacles()
  const sectors = makeSectors()
  const p = unlockAll(freshProgress())
  const bl = fenceBlockers(p)
  const shutIn = (q, x, z, pad = 0) => FENCED.some((k) => fenceShut(q, k) && inWedge(fenceAt(k).closed, x, z, pad))
  // a jump into each walled sector (App.jsx's rule): outside it, in front of its gate spot
  for (const k of FENCED) {
    const mid = middleOfSector(BRANCH_IDS[k])
    const o = outsideFences(p, mid.x, mid.z, config.dev.jumpClearance)
    const j = freeSpot(o.x, o.z, [...obs, ...bl])
    assert.ok(!shutIn(p, j.x, j.z), `${k}: a jump lands outside`)
    assert.ok(Math.hypot(j.x - fenceAt(k).stand.x, j.z - fenceAt(k).stand.z) < 4, `${k}: by its gate spot`)
  }
  // a flight to every open sector from many places: never through a shut wall on its way, never landing in one
  const froms = [{ x: -35.9, z: 203.9 }, { x: 0, z: 10 }, { x: 120, z: -120 }, { x: -150, z: -60 }, { x: 60, z: 150 }]
  let flights = 0
  let cut = 0
  for (const f0 of froms) {
    if (shutIn(p, f0.x, f0.z)) continue
    for (const s of sectors) {
      const st = { ...s, state: 'open' }
      const f = flightTo(f0.x, f0.z, 0, st, obs, p)
      if (!f) continue
      flights++
      const path = flightPath(f, 1 / 60)
      for (const q of path) if (shutIn(p, q.x, q.z, -0.05)) assert.fail(`a flight from ${f0.x}, ${f0.z} to sector ${s.id} passes through a wall`)
      if (FENCED.some((k) => BRANCH_IDS[k] === s.id) || Math.hypot(f.tx - (middleOfSector(s.id) ?? s.center).x, f.tz - (middleOfSector(s.id) ?? s.center).z) > 12) cut++
    }
  }
  assert.ok(flights > 100, `${flights} flights`)
  t0: {
    // "next step" (the walkthrough's standing spots): outside every wall shut then, at every step
    let q = freshProgress()
    for (let i = 0; i < STEPS.length; i++) {
      const r = runNextStep(q, obs)
      assert.ok(!shutIn(r.p, r.stand.x, r.stand.z, 0.05), `step ${i + 1} (${r.step.name}): you stand outside every shut wall`)
      q = r.p
    }
    break t0
  }
  // the critters: the rabbit and the jester following you along every shut wall, the spider spying, never inside one
  const C = await import('../src/world/critters.js')
  const S = await import('../src/world/spider.js')
  const near = allObstacles().filter((o) => o.r < 20)
  const all = [...bl, ...near]
  const r = C.createRabbit(0, 150)
  const j = C.createJester()
  const s = S.createSpider()
  s.on = 1
  const zones = bl
  const inAny = (x, z) => zones.some((b) => inWedge(b, x, z, -0.02))
  let frames = 0
  for (const k of FENCED) {
    const fc = fenceAt(k)
    const P = fc.line.path
    // you walk along outside the wall (2 m out), round its whole line
    const out = (i) => {
      const a = P[i % P.length]
      const b = P[(i + 1) % P.length]
      const tx = b.x - a.x
      const tz = b.z - a.z
      const tl = Math.hypot(tx, tz) || 1
      let nx = -tz / tl
      let nz = tx / tl
      if (inWedge(fc.closed, a.x + nx * 0.5, a.z + nz * 0.5, 0)) { nx = -nx; nz = -nz }
      return { x: a.x + nx * 2.5, z: a.z + nz * 2.5, yaw: Math.atan2(-tx, -tz) }
    }
    const y0 = out(0)
    r.x = y0.x
    r.z = y0.z
    j.x = y0.x + 10
    j.z = y0.z
    for (let i = 0; i < P.length; i += 2) {
      const y = out(i)
      if (inAny(y.x, y.z)) continue
      const tt = frames / 30
      for (const c of [r, j]) {
        c.dt = 1 / 30
        c.now = tt
        c.px = y.x
        c.pz = y.z
        c.pyaw = y.yaw
      }
      r.alt = 0
      r.eyeX = y.x
      r.eyeZ = y.z
      r.lookX = y.x - Math.sin(y.yaw) * 6
      r.lookZ = y.z - Math.cos(y.yaw) * 6
      C.stepRabbit(r, all)
      C.stepJester(j, all)
      s.px = y.x
      s.pz = y.z
      s.lx = -Math.sin(y.yaw)
      s.lz = -Math.cos(y.yaw)
      s.dt = 1 / 30
      s.now = tt
      s.frozen = 0
      S.stepSpider(s, all)
      frames++
      assert.ok(!inAny(r.x, r.z), `the rabbit inside ${k}'s wall`)
      assert.ok(!inAny(j.x, j.z), `the jester inside ${k}'s wall`)
      assert.ok(!inAny(s.x, s.z), `the spider inside ${k}'s wall`)
    }
  }
  assert.ok(frames > 2000, `${frames} frames along the walls`)
})

// a grid path search on foot (no Fly) from the start round every shut wall, the column and every blocker
async function footPaths() {
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { FENCED, fenceAt, inWedge, fenceShut } = await import('../src/levels/gates/fences.js')
  const { DISC } = await import('../src/sectors/geometry.js')
  const C = 0.5
  const N = Math.ceil((DISC.edge * 2) / C)
  const at = (i) => -DISC.edge + (i + 0.5) * C
  const cell = (x, z) => Math.floor((x + DISC.edge) / C) + Math.floor((z + DISC.edge) / C) * N
  const base = new Uint8Array(N * N)
  const wall = DISC.edge - config.world.wallInset
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const r = Math.hypot(at(i), at(j))
    if (r > wall || r < config.world.gate.radius + config.player.gateClearance) base[i + j * N] = 1
  }
  for (const o of allObstacles()) {
    const i0 = Math.max(0, Math.floor((o.x - o.r + DISC.edge) / C))
    const i1 = Math.min(N - 1, Math.ceil((o.x + o.r + DISC.edge) / C))
    const j0 = Math.max(0, Math.floor((o.z - o.r + DISC.edge) / C))
    const j1 = Math.min(N - 1, Math.ceil((o.z + o.r + DISC.edge) / C))
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (Math.hypot(at(i) - o.x, at(j) - o.z) < o.r) base[i + j * N] = 1
  }
  const wedges = FENCED.map((k) => {
    const m = new Uint8Array(N * N)
    const b = fenceAt(k).closed
    const i0 = Math.max(0, Math.floor((b.x - b.r + DISC.edge) / C))
    const i1 = Math.min(N - 1, Math.ceil((b.x + b.r + DISC.edge) / C))
    const j0 = Math.max(0, Math.floor((b.z - b.r + DISC.edge) / C))
    const j1 = Math.min(N - 1, Math.ceil((b.z + b.r + DISC.edge) / C))
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (inWedge(b, at(i), at(j), 0)) m[i + j * N] = 1
    return m
  })
  const seen = new Int32Array(N * N)
  const queue = new Int32Array(N * N)
  let stamp = 0
  const masks = new Map()
  const reach = (p, x0, z0, targets) => {
    const shut = FENCED.map((k) => fenceShut(p, k))
    const key = shut.map(Number).join('')
    let mask = masks.get(key)
    if (!mask) {
      mask = base.slice()
      wedges.forEach((m, i) => {
        if (shut[i]) for (let c = 0; c < m.length; c++) mask[c] |= m[c]
      })
      masks.set(key, mask)
    }
    const free = (x, z) => {
      for (let r = 0; r <= 2; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
        const c = cell(x + di * C, z + dj * C)
        if (mask[c] === 0) return c
      }
      return -1
    }
    stamp++
    const s = free(x0, z0)
    let h = 0
    let t = 0
    queue[t++] = s
    seen[s] = stamp
    while (h < t) {
      const c = queue[h++]
      const i = c % N
      const j = (c - i) / N
      if (i + 1 < N && seen[c + 1] !== stamp && mask[c + 1] === 0) { seen[c + 1] = stamp; queue[t++] = c + 1 }
      if (i > 0 && seen[c - 1] !== stamp && mask[c - 1] === 0) { seen[c - 1] = stamp; queue[t++] = c - 1 }
      if (j + 1 < N && seen[c + N] !== stamp && mask[c + N] === 0) { seen[c + N] = stamp; queue[t++] = c + N }
      if (j > 0 && seen[c - N] !== stamp && mask[c - N] === 0) { seen[c - N] = stamp; queue[t++] = c - N }
    }
    return targets.map((g) => {
      const c = free(g.x, g.z)
      return c >= 0 && seen[c] === stamp
    })
  }
  return { reach }
}

test('every one of the 47 steps reachable on foot from the start (no Fly) at every state the walkthrough passes through (a grid path search round every shut wall, the column and every blocker); the beam traces unchanged, the held loop home and locked after every step; every wall drained at the end', async () => {
  const { STEPS, runNextStep } = await import('../src/dev/walkthrough.js')
  const { freshProgress, unlockAll } = await import('../src/progress/progress.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { START } = await import('../src/sectors/start.js')
  const { FENCED, fenceShut, fenceBlockers } = await import('../src/levels/gates/fences.js')
  const { branchLegs } = await import('../src/beam/branch.js')
  const { createMachine, syncMachine, stepMachine } = await import('../src/levels/act1.js')
  const { reach } = await footPaths()
  const obs = allObstacles()
  assert.equal(STEPS.length, 47)
  assert.equal(branchLegs().length, 31, 'the branch: 31 legs, unchanged')
  const machine = createMachine()
  let p = freshProgress()
  const states = []
  for (let i = 0; i < STEPS.length; i++) {
    const r = runNextStep(p, obs)
    const [ok] = reach(p, START.x, START.z, [r.stand])
    assert.ok(ok, `step ${i + 1} (${r.step.name}): reachable on foot from the start (shut: ${FENCED.filter((k) => fenceShut(p, k)).join(' ') || 'none'})`)
    states.push(FENCED.filter((k) => fenceShut(p, k)).join(''))
    p = r.p
    syncMachine(machine, p)
    for (let f = 0; f < 3; f++) {
      machine.dt = 1 / 60
      stepMachine(machine)
    }
    if (p.act1.loop) assert.ok(machine.locked, `step ${i + 1}: the held loop home and locked`)
  }
  assert.equal(states[0], FENCED.join(''), 'all 7 walls shut at the first step')
  assert.ok(new Set(states).size === 8, 'through every count of walls shut, 7 down to 0')
  assert.ok(p.gate.won && fenceBlockers(p).length === 0, 'won, every wall drained')
  // the worst case: every sector open, every gate shut: still every gate machine reachable
  const all = unlockAll(freshProgress())
  const { standFor } = await import('../src/dev/walkthrough.js')
  const gates = STEPS.filter((s) => s.fence)
  assert.ok(reach(all, START.x, START.z, gates.map((s) => standFor(s, obs, all))).every(Boolean), 'every gate machine with every wall shut')
})

test("the veil is gone (Run 24's grey hologram, its rule and the gate's wake surge): a gated lesson's hologram is a normal one; the wall is what keeps you out; the hints: inside a walled sector impossible, outside near it the gate machine's own, the \"this way\" hint for a gate step points at its gate machine", async () => {
  assert.ok(!exists('src/levels/gates/wake.js'), 'wake.js gone')
  const P = await import('../src/progress/progress.js')
  assert.equal(P.gateShut, undefined, 'progress.js gateShut gone')
  assert.equal(config.hologram.veiled, undefined)
  assert.equal(config.hologram.veiledColor, undefined)
  assert.equal(config.fences.surge, undefined)
  for (const f of ['src/world/Holograms.jsx', 'src/world/World.jsx', 'src/world/Fences.jsx', 'src/dev/playthrough.js']) assert.ok(!/gateShut|waking|wakeGate|veiledColor|fences\.surge/.test(read(f)), `${f}: no veil`)
  const { FENCED, fenceAt, fenceShut } = await import('../src/levels/gates/fences.js')
  const { BRANCH_IDS } = await import('../src/beam/branch.js')
  const { hintFor, GATE_HINTS, compass, TITLES } = await import('../src/progress/hints.js')
  const { runNextStep, nextStep } = await import('../src/dev/walkthrough.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { sectorIdAt } = await import('../src/sectors/geometry.js')
  const obs = allObstacles()
  let p = P.freshProgress()
  for (const k of FENCED) {
    while (nextStep(p).fence !== k) p = runNextStep(p, obs).p
    const id = BRANCH_IDS[k]
    assert.ok(fenceShut(p, k) && p.sectors[id].state !== 'locked')
    // its hologram normal: walking in would turn it solid (the wall is what stops you)
    assert.ok(P.makeSolid(p, id).sectors[id].solid, `${k}: no veil rule`)
    // outside its wall by its gate machine: the gate machine's own hints (a nudge, then stronger)
    const c = fenceAt(k).machine.center
    const st = fenceAt(k).stand
    const seen = new Map()
    const h1 = hintFor(p, st.x, st.z, seen)
    assert.equal(h1.text, GATE_HINTS[k].nudge, `${k}: by its gate machine, its nudge (in sector ${sectorIdAt(st.x, st.z)})`)
    assert.equal(hintFor(p, st.x, st.z, seen).text, GATE_HINTS[k].strong)
    // far off: this way, to its gate machine
    const far = hintFor(p, -35.9, 203.9, new Map())
    if (far.n === nextStep(p).n && far.level === 'go') assert.equal(far.text, `Head ${compass(-35.9, 203.9, c)}. Look for ${GATE_HINTS[k].look}.`)
    assert.ok(/gate machine/.test(GATE_HINTS[k].look) && /wall/.test(GATE_HINTS[k].look), `${k}: its look names the gate machine by the wall`)
  }
  assert.equal(TITLES.go, 'this way')
  // the playthrough follows the wall draining
  assert.match(read('src/dev/playthrough.js'), /const c = fenceAt\(step\.fence\)\.center\n    follow\(c\.x, 1, c\.z\)/)
})

test('the save: version 16 (the walls open by their gates solved, as before; the sky\'s clock); versions 10 to 15 carry over with their progress kept', async () => {
  const { freshProgress, serialize, parseSave } = await import('../src/progress/progress.js')
  const { runNextStep, nextStep } = await import('../src/dev/walkthrough.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  assert.equal(config.save.version, 16)
  const obs = allObstacles()
  let q = freshProgress()
  for (let i = 0; i < 24; i++) q = runNextStep(q, obs).p
  const now = JSON.parse(serialize(q))
  for (const v of [12, 13, 14, 15]) {
    const old = { ...now, v }
    delete old.sky
    const back = parseSave(JSON.stringify(old))
    assert.ok(back && back.v === 16, `a version ${v} save loads`)
    assert.deepEqual(back.sectors, q.sectors, `version ${v}: its sectors kept`)
    assert.deepEqual(back.fences, q.fences, `version ${v}: its gates kept (a shut gate's wall stands)`)
    assert.equal(nextStep(back).n, nextStep(q).n, `version ${v}: it carries on at the same step`)
  }
  assert.equal(parseSave(JSON.stringify({ ...now, v: 9 })), null, 'older ones start fresh')
})

test('the warm up covers the walls and the studs: their programs built under the black, nothing late', async () => {
  const { fakeGL } = await import('./helpers/fakeGL.js')
  const THREE = await import('three')
  const { warmScene } = await import('../src/engine/warmup.js')
  const { makeWaterUniforms } = await import('../src/world/shaders.js')
  const { pieceMaterial } = await import('../src/world/switchboardMaterials.js')
  const { buildWalls, buildStuds, wallMaterial } = await import('../src/world/wallParts.js')
  const { gl } = fakeGL({ uniforms: true })
  const canvas = { width: 1, height: 1, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => gl }
  const r = new THREE.WebGLRenderer({ canvas, context: gl })
  const water = makeWaterUniforms()
  const scene = new THREE.Scene()
  const walls = new THREE.Mesh(buildWalls(), wallMaterial(water))
  walls.visible = false
  walls.frustumCulled = false
  scene.add(walls)
  const studs = new THREE.Mesh(buildStuds(), pieceMaterial(water))
  studs.visible = false
  scene.add(studs)
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 400)
  camera.position.set(0, 1.7, 10)
  camera.updateMatrixWorld()
  const w = warmScene(r, scene, camera)
  await w.promise
  w.draw()
  w.restore()
  const before = r.info.programs.length
  const tex = r.info.memory.textures
  walls.visible = studs.visible = true
  r.render(scene, camera)
  assert.equal(r.info.programs.length, before, 'nothing compiles later')
  assert.equal(r.info.memory.textures, tex, 'nothing uploads later')
  assert.ok(before >= 2, `${before} programs`)
})

// ── PART B: THE LOOK ────────────────────────────────────────────────────
test('the heap check (Part B): the fog banks\' drift and the lights with every crystal cluster\'s breathing light in the list (the nearest win the fixed slots)', async (t) => {
  const v8 = await import('node:v8')
  const vm = await import('node:vm')
  v8.setFlagsFromString('--expose-gc')
  const gc = vm.runInNewContext('gc')
  const { createFog, stepFog } = await import('../src/world/fog.js')
  const { gardenPlan, clusterLights } = await import('../src/world/crystalGarden.js')
  const { stepLights, addLights, makeLight } = await import('../src/world/lights.js')
  const L = { list: [], taken: new Uint8Array(1024), now: 0.5, camX: 0.5, camZ: 0.5 }
  addLights(clusterLights(gardenPlan()), L)
  // and the lanterns (about as many as the machines have)
  addLights(Array.from({ length: 90 }, (_, i) => makeLight({ x: Math.sin(i) * 150, y: 2, z: Math.cos(i * 1.3) * 150, on: true, phase: i })), L)
  const u = { uLightPos: { value: new Float32Array(16) }, uLightCol: { value: new Float32Array(16) } }
  const f = createFog()
  const d = new Float32Array(4)
  const frame = (i) => {
    f.dt = 1 / 60
    stepFog(f, d)
    L.now = i / 60
    L.camX = Math.sin(i * 0.0007) * 160
    L.camZ = Math.cos(i * 0.0009) * 160
    stepLights(L, u)
  }
  for (let i = 0; i < 60000; i++) frame(i)
  let best = Infinity
  for (let r = 0; r < 3; r++) {
    gc()
    let alloc = 0
    for (let c = 0; c < 10000; c += 1000) {
      gc()
      const a = process.memoryUsage().heapUsed
      for (let i = c; i < c + 1000; i++) frame(60000 + r * 10000 + i)
      alloc += process.memoryUsage().heapUsed - a
    }
    best = Math.min(best, alloc)
  }
  assert.ok(best < 16 * 1024, `allocated ${(best / 1024).toFixed(1)} kB over 10,000 frames`)
  t.diagnostic(`run 25 part B frame code: ${(best / 1024).toFixed(1)} kB allocated in 10,000 frames (${L.list.length} lights in the list)`)
})

test('the light installations are gone (their plan, shapes, lamps, draws, halos, shafts, config, keep outs, map dots, warm up, shader entries and the machine family\'s glass part)', async () => {
  for (const f of ['src/world/installs.js', 'src/world/installParts.js', 'src/world/Installs.jsx', 'src/world/installLamps.js']) assert.ok(!exists(f), `${f} gone`)
  assert.equal(config.installs, undefined)
  for (const q of Object.values(config.qualityLevels)) assert.equal(q.installs, undefined)
  assert.equal(config.map.big.installDot, undefined)
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  assert.ok(allObstacles().every((o) => o.soft !== 1), 'no soft keep outs (the installations\') left')
  const strip = (s) => s.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')
  for (const f of ['src/world/World.jsx', 'src/sectors/obstacles.js', 'src/map/bigMap.js', 'src/world/shaderNames.js', 'src/world/switchboardMaterials.js', 'tools/gate-counts.mjs']) assert.ok(!/installs|Installs|installPlan|installBlockers|INSTALL/.test(strip(read(f))), `${f}: no installation left`)
  assert.ok(!read('src/world/switchboardMaterials.js').includes('part == 33.0'), "the installations' glass part gone from the machine family's shader")
})

test('the crystal garden: the base clusters where they were (the gate machines, the props and the rabbit read only those), and 2 or 3 more in every sector, placed by the rules (inside their sector, off pads, beams and surge paths, the start\'s and the Gate spot\'s views north, machines, props, walls; apart), on the sand', async () => {
  const { gardenPlan } = await import('../src/world/crystalGarden.js')
  const { crystalPlan, inLandingView } = await import('../src/world/crystals.js')
  const { makeSectors } = await import('../src/sectors/sectors.js')
  const { allBeamLegs, legDistance } = await import('../src/beam/legs.js')
  const { sectorIdAt } = await import('../src/sectors/geometry.js')
  const { padDist, groundAt } = await import('../src/world/ground.js')
  const { inStartView } = await import('../src/sectors/start.js')
  const { keepOffLegs, propPlan } = await import('../src/world/props.js')
  const { fenceLineDistance } = await import('../src/levels/gates/fences.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const sectors = makeSectors()
  const base = crystalPlan(sectors, allBeamLegs())
  const g = gardenPlan(sectors, allBeamLegs())
  const C = config.crystals
  const X = C.extra
  assert.equal(g.base, base.clusters.length)
  assert.deepEqual(g.clusters.slice(0, g.base), base.clusters, 'the base clusters unchanged')
  const baseKeys = new Set(base.crystals.map((c) => `${c.x.toFixed(6)} ${c.z.toFixed(6)} ${c.h.toFixed(6)}`))
  assert.ok(g.crystals.filter((c) => baseKeys.has(`${c.x.toFixed(6)} ${c.z.toFixed(6)} ${c.h.toFixed(6)}`)).length === base.crystals.length, "the base clusters' crystals the same ones")
  const extra = g.clusters.slice(g.base)
  const per = new Map()
  for (const s of g.spots) per.set(s.id, (per.get(s.id) ?? 0) + 1)
  for (const s of sectors) if (s.ring > 0) assert.ok((per.get(s.id) ?? 0) >= X.perSector[0] && (per.get(s.id) ?? 0) <= X.perSector[1], `sector ${s.id}: ${per.get(s.id) ?? 0} more clusters`)
  const props = Object.values(propPlan(base.clusters).kinds).flatMap((k) => k.list)
  const obs = allObstacles()
  const keep = keepOffLegs()
  g.spots.forEach((s, i) => {
    const c = extra[i]
    assert.ok(Math.abs(c.x - s.x) < 1e-9 && Math.abs(c.y - groundAt(c.x, c.z)) < 1e-9, 'on the sand')
    assert.equal(sectorIdAt(s.x, s.z), s.id, 'inside its own sector')
    assert.ok(padDist(s.x, s.z) >= config.world.sand.padRadius + X.padClear + C.spread - 1e-6, 'off its pad')
    assert.ok(legDistance(allBeamLegs(), s.x, s.z) >= X.legClear + C.spread - 1e-6 && legDistance(keep, s.x, s.z) >= X.legClear + C.spread - 1e-6, 'off every beam leg and surge path')
    assert.ok(!inStartView(s.x, s.z) && !inLandingView(s.x, s.z), "off the start's view and the Gate spot's view north")
    assert.ok(fenceLineDistance(s.x, s.z) >= X.wallClear + C.spread - 0.15, 'off every wall of light')
    for (const o of obs) assert.ok(Math.hypot(s.x - o.x, s.z - o.z) >= o.r + X.clear + C.spread - 1e-6, 'clear of every machine')
    for (const p of props) assert.ok(Math.hypot(s.x - p.x, s.z - p.z) >= p.s * 0.6 + X.clear + C.spread - 1e-6, 'clear of every prop')
    for (const o of g.clusters) if (o !== c) assert.ok(Math.hypot(o.x - c.x, o.z - c.z) >= X.apart - 1e-6, 'apart from every other cluster')
  })
  for (const c of g.crystals) assert.ok(Math.abs(c.y - (groundAt(c.x, c.z) - C.sink)) < 1e-9 && legDistance(allBeamLegs(), c.x, c.z) >= C.beamClear + c.r - 1e-6, 'every crystal on the sand, out of the beams')
  // World.jsx draws the garden; the props and the rabbit keep the base clusters
  const W = read('src/world/World.jsx')
  assert.match(W, /gardenPlan\(sectors, allBeamLegs\(\)\)/)
  assert.match(W, /clusters=\{plan\.clusters\.slice\(0, plan\.base\)\}/)
  assert.match(read('src/world/critters.js'), /crystalPlan\(makeSectors\(\), allBeamLegs\(\)\)\.clusters/)
})

test("the crystals' light: the installations' slots go to the crystal clusters (the light slot count unchanged); each cluster one light in the lanterns' list in its act's color, breathing slowly (never a flicker or a flash), a little brighter glow; the darkness stays", async () => {
  const { LIGHT_SLOTS, lanterns } = await import('../src/world/lights.js')
  const { gardenPlan, clusterLights, breathOf } = await import('../src/world/crystalGarden.js')
  assert.equal(LIGHT_SLOTS, 4)
  assert.equal(config.lantern.slots, 4, 'the light slot count unchanged')
  assert.ok(lanterns.taken.length >= 1024, 'room in the list for every cluster')
  const plan = gardenPlan()
  const L = clusterLights(plan)
  assert.equal(L.length, plan.clusters.length, 'one light a cluster')
  const B = config.crystals.light.breath
  L.forEach((l, i) => {
    assert.ok(l.on && l.rate > 0 && l.amp <= 0.1, 'it breathes (never the lanterns\' flicker), at most ±10%')
    const per = 300 / ((2 * Math.PI) / l.rate)
    assert.ok(Math.abs(per - Math.round(per)) < 1e-6, 'a whole number of breaths per 300 s (the clock\'s wrap never shows)')
    assert.ok((2 * Math.PI) / l.rate >= B.seconds[0] - 0.6, 'slow')
    const c = plan.clusters[i].color
    const k = config.crystals.light.strength
    assert.ok(Math.abs(l.r - c[0] * k) < 0.01 && Math.abs(l.g - c[1] * k) < 0.01 && Math.abs(l.b - c[2] * k) < 0.01, "its act's color")
    void breathOf
  })
  // the darkness stays: each throws less light than an installation did (strength 1.7, reach 6)
  assert.ok(config.crystals.light.strength < 1.7 && config.crystals.light.reach < 6)
  assert.ok(config.crystals.glow > 0.62 && config.crystals.glow < 1, 'a little brighter than Run 24 (0.62)')
  assert.ok(config.crystals.pulse <= 0.15 && config.crystals.pulseSeconds >= 8, 'their inner pulse a slow breath')
  assert.match(read('src/world/World.jsx'), /addLights\(clusterLights\(plan\)\)/)
  assert.match(read('src/world/Crystals.jsx'), /exp\(-fogTau\(dist, fogB\(vWorld\), uFogLeft\)\)/, 'its glow sees the fog banks')
})

test('the fog banks: a slow drifting 3D noise density field across the whole disc, part of the world\'s one fog (applyFog), thicker low by the sand, thinning above 6 m, thinner near the Gate; a few samples (3, 2, 1 by quality: a uniform); with no banks exactly the old fog; the drift wraps with no jump', async () => {
  const { bankAt, createFog, stepFog, setFogSteps } = await import('../src/world/fog.js')
  const { makeWaterUniforms } = await import('../src/world/shaders.js')
  const B = config.world.fog.banks
  const S = read('src/world/shaders.js')
  for (const s of ['float fogBankAt(vec3 p)', 'float fogB(vec3 p)', 'float fogTau(float dist, float B, float left)', 'return mix(col, fogC, 1.0 - exp(-fogTau(dist, fogB(worldPos), 1.0)));', 'for (int i = 0; i < 3; i++)', 'if (i >= n) break;']) assert.ok(S.includes(s), `shaders.js: ${s}`)
  // no banks (strength 0): fogTau is the old (density × distance)²
  assert.match(S, /return d \* d \* \(1\.0 - uFogBank\.x \* uFogBank\.z \* \(1\.0 - B\)\) \+ uFogBank\.x \* uFogBank\.w \* B \* dist \* left;/)
  const w = makeWaterUniforms()
  assert.ok(w.uFogBank && w.uFogBank2 && w.uFogDrift, 'shared by every material that spreads the water uniforms')
  assert.deepEqual([config.qualityLevels.high.fogSteps, config.qualityLevels.medium.fogSteps, config.qualityLevels.low.fogSteps], [3, 2, 1])
  const u = new Float32Array(4)
  setFogSteps(u, 2)
  assert.equal(u[3], 2)
  // banks and gaps across the disc, low by the sand
  let lo = 0
  let hi = 0
  let n = 0
  let gate = 0
  let gaten = 0
  for (let i = 0; i < 4000; i++) {
    const x = Math.sin(i * 1.7) * 190
    const z = Math.cos(i * 2.3) * 190
    if (Math.hypot(x, z) < 70) continue
    const v = bankAt(x, 0.8, z)
    lo += v
    hi += bankAt(x, 7, z)
    n++
    if (v > 0.6) gate++
    gaten += v < 0.05 ? 1 : 0
  }
  assert.ok(lo / n > 0.12 && lo / n < 0.6, `banks cover part of the disc (${((lo / n) * 100).toFixed(0)}% on average by the sand)`)
  assert.ok(gate > n * 0.05 && gaten > n * 0.1, 'thick banks and clear gaps between')
  assert.equal(hi, 0, 'gone above 6 m')
  let near = 0
  let far = 0
  for (let i = 0; i < 600; i++) {
    const a = i * 0.37
    near += bankAt(Math.sin(a) * 15, 0.8, Math.cos(a) * 15)
    far += bankAt(Math.sin(a) * 120, 0.8, Math.cos(a) * 120)
  }
  assert.ok(near < far * 0.6, 'thinner near the Gate')
  // it drifts slowly, and wraps where the noise repeats (the same field: no jump)
  const f = createFog()
  const d = new Float32Array(4)
  f.dt = 10
  stepFog(f, d)
  assert.ok(Math.abs(d[0] - B.drift[0] * 10) < 1e-6 && Math.abs(d[1] - (B.wrap * B.size + B.drift[1] * 10)) < 1e-3, 'drifting with the current (wrapped)')
  const per = B.wrap * B.size
  for (const [x, z] of [[30, 40], [-120, 77], [5, -160]]) assert.ok(Math.abs(bankAt(x, 0.5, z, [0, 0, 0]) - bankAt(x, 0.5, z, [per, per, 0])) < 1e-6, 'the field repeats at the wrap')
  assert.ok(Math.hypot(...B.drift) < 0.6 && B.change < 0.02, 'slow')
  assert.match(read('src/world/World.jsx'), /stepFog\(fog, water\.uFogDrift\.value\)/)
  assert.match(read('src/world/World.jsx'), /setFogSteps\(water\.uFogDrift\.value, quality\.fogSteps\)/)
})

test('the laser in the fog: the held loop\'s and the branch\'s red light shows as a soft shaft only where a fog bank lies along it (its density there, soft edges, fading with distance, a little brighter looking along it); in clear water only the thin core and glow, as before; the finale beam\'s is warm', async () => {
  const L = read('src/world/Laser.jsx')
  for (const s of ['uniform vec4 uShaft;', 'float bank = fogBankAt(vAxis);', 'if (bank > 0.001) {', 'float across = exp(-a * a * 2.6)', 'float far = 1.0 - smoothstep(uShaft.z, uShaft.w, dist);', 'col += uColor * uShaft.x * bank * across * phase * far * exp(-fogTau(dist, bank * 0.5, 1.0));', 'if (uShaft.x > 0.0) hw = max(hw, 0.5 * uShaft.y);']) assert.ok(L.includes(s), `Laser.jsx: ${s}`)
  const S = config.beam.shaft
  assert.ok(S.strength > 0 && S.strength < 0.6 && S.width > 0.6 && S.width < 2.5 && S.fade[0] < S.fade[1], 'soft, never a solid tube')
  assert.ok(L.includes('uShaft: { value: new Float32Array([Bm.shaft.strength, Bm.shaft.width, Bm.shaft.fade[0], Bm.shaft.fade[1]]) }'), 'its uniform from config.beam.shaft')
  // the finale beam: the same material (warm: its own uColor), so its shaft is warm
  const F = read('src/world/Finale.jsx')
  assert.match(F, /const mat = laserMaterial\(water\)\n    mat\.uniforms\.uColor\.value\.set\(F\.beamColor\)/)
})

test("the cube's border iridescent (a thin film: the hue turning with the view angle and slowly along the edge, oil slick colors, soft), not yellow", async () => {
  const P = read('src/world/switchboardMaterials.js')
  for (const s of ['uniform vec4 uIris;', 'float hue = uIris.y * (1.0 - facing) + dot(vWorld, vec3(0.37, 0.21, 0.29)) * uIris.z + uWorldTime * uIris.w;', 'vec3 film = 0.5 + 0.5 * cos(6.2832 * (hue + vec3(0.0, 0.33, 0.67)));']) assert.ok(P.includes(s), s)
  const I = config.finale.cube.iris
  assert.ok(I.strength === 1 && I.view > 0.5 && I.along > 0 && I.drift > 0 && I.drift < 0.1, 'by the view angle, along the edge, slowly over time')
  assert.ok(Math.abs(I.drift * 300 - Math.round(I.drift * 300)) < 1e-9, 'whole turns per 300 s (the clock\'s wrap never shows)')
  assert.match(read('src/world/Finale.jsx'), /mat\.uniforms\.uIris = \{ value: new Float32Array\(\[I\.strength, I\.view, I\.along, I\.drift\]\) \}/)
})

test('the hint card in the game\'s style: dark smoked glass in a riveted brass frame, small filigree corners, a thin warm inner glow, the title in brass small caps, the text a warm gold serif (the Codex\'s), no paper; the same size, place and timing', async () => {
  const css = read('src/styles.css')
  const card = css.slice(css.indexOf('.hint-card {'), css.indexOf('@keyframes hint-card-in'))
  assert.ok(/rgba\(8, 16, 20, 0\.78\)/.test(card) && /backdrop-filter: blur/.test(card), 'smoked glass')
  assert.ok(/border: 3px solid #b98a3e/.test(card) && /radial-gradient\(circle at 10px 50%, #f0cf86/.test(card), 'a riveted brass frame')
  assert.ok(/inset 0 0 18px rgba\(255, 176, 80/.test(card), 'a thin warm inner glow')
  assert.ok(/font-variant: small-caps/.test(card) && /var\(--serif/.test(card) && /color: #f3d79a/.test(card), 'brass small caps, a warm gold serif')
  assert.ok(!/#e9d9b0|Caveat/.test(card), 'no paper, no handwriting')
  assert.ok(/width: min\(440px, 80vw\)/.test(card) && /bottom: 74px/.test(card), 'the same size and place')
  assert.ok((read('src/codex/HintCard.jsx').match(/hint-corner/g) ?? []).length >= 1 && /\.hint-corner\.is-br/.test(css), 'its filigree corners')
  // the same timing: the rabbit's card seconds and move unchanged
  assert.ok(config.jester.rabbit.cardSeconds > 0)
})

test('the map marker: on the corner map and the big map you are a bright pulsing gold dot with a ring pulsing out from it and your heading arrow, drawn on top of everything', async () => {
  const M = read('src/map/Maps.jsx')
  assert.match(M, /export function YouMark/)
  for (const c of ['you-ring', 'you-halo', 'you-arrow', 'you-dot']) assert.ok(M.includes(`className="${c}"`), c)
  // the corner map: the marker the svg's last child (on top)
  const disc = M.slice(M.indexOf('function Disc('))
  assert.ok(disc.indexOf('<g ref={marker} className="you">') > disc.lastIndexOf('jar-mark') && /<YouMark k=\{1\} \/>\n      <\/g>\n    <\/svg>/.test(disc), 'drawn last: on top of everything')
  const B = read('src/map/BigMap.jsx')
  assert.match(B, /<svg className="big-map-you" aria-hidden="true">/)
  assert.match(B, /toScreen\(st\.view, live\.x, live\.z, p\)/)
  assert.ok(B.indexOf('<svg className="big-map-you"') > B.indexOf('<canvas'), 'over the canvas')
  assert.ok(!read('src/map/bigMap.js').includes('function drawYou'), 'not under the canvas\' own layers any more')
  const css = read('src/styles.css')
  assert.match(css, /@keyframes you-pulse/)
  assert.match(css, /@keyframes you-ring/)
  assert.match(css, /animation: you-ring var\(--you-ring/)
  const Y = config.map.you
  assert.ok(Y.dot >= 2 && Y.ringGrow > 2 && Y.pulseSeconds > 0.5 && Y.pulseSeconds < 3)
})

test('the jar\'s note reads only "♥" (a heart drawn by hand, no words)', async () => {
  const N = read('src/world/note.js')
  const strip = N.replace(/\/\/.*$/gm, '')
  assert.ok(!/fillText|you won|Caveat/.test(strip), 'no words')
  assert.match(N, /g\.bezierCurveTo\(-hs \* 1\.25/)
  assert.ok(config.finale.note.heart.size > 0.15 && config.finale.note.heart.size < 0.45)
})

test('play the whole game: the jar\'s note opens, is held 4 s, then closes by itself and it goes on to the final shot; only the pause button or Esc pause it (no other key)', async () => {
  assert.equal(config.dev.play.noteHold, 4)
  const P = read('src/dev/playthrough.js')
  assert.match(P, /\{ k: 'do', fn: \(\) => P\.env\.openNote\(\) \}, \{ k: 'hold', s: C\.noteHold, real: 1 \}, \{ k: 'close' \}/)
  const D = read('src/DevPanel.jsx')
  assert.match(D, /if \(playing\(\) && e\.key === 'Escape'\) pausePlay\(true\)/)
  assert.ok(!/!e\.metaKey && !e\.ctrlKey && !e\.altKey\) pausePlay/.test(D), 'no other key pauses it')
  // in Node: from the state just before the final shot, it plays on past the note with no fallback
  const { createPlayEnv } = await import('./helpers/playEnv.js')
  const { createPlay, startPlay, stepPlay } = await import('../src/dev/playthrough.js')
  const { STEPS, runNextStep } = await import('../src/dev/walkthrough.js')
  const { freshProgress } = await import('../src/progress/progress.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { live } = await import('../src/engine/live.js')
  const { JAR_OWNER } = await import('../src/levels/finale.js')
  let q = freshProgress()
  const obs = allObstacles()
  while (STEPS.findIndex((s) => !s.done(q)) < 44) q = runNextStep(q, obs).p
  const env = createPlayEnv(q)
  const play = createPlay(env)
  startPlay(play)
  assert.equal(play.step.name, 'The final shot')
  let t = 0
  let opened = -1
  let closed = -1
  while (play.step && play.step.name === 'The final shot' && t < 200) {
    env.tick(1 / 30)
    stepPlay(play, 1 / 30)
    t += 1 / 30
    if (opened < 0 && live.reading?.owner === JAR_OWNER) opened = t
    if (opened >= 0 && closed < 0 && live.reading?.owner !== JAR_OWNER) closed = t
  }
  assert.equal(play.misses, 0, 'no fallback')
  assert.ok(play.step?.name !== 'The final shot', 'it went on')
  assert.ok(opened >= 0 && closed >= 0 && Math.abs(closed - opened - 4) < 0.2, `the note opened, held ${(closed - opened).toFixed(2)} s and closed by itself`)
})

// ── PART C: THE SUN AND THE MOON ────────────────────────────────────────
test('the heap check (Part C): the sun\'s and the moon\'s frame (their clock, places, phase, dimming and their two light slots)', async (t) => {
  const v8 = await import('node:v8')
  const vm = await import('node:vm')
  v8.setFlagsFromString('--expose-gc')
  const gc = vm.runInNewContext('gc')
  const { createSky, stepSky } = await import('../src/world/sky.js')
  const { LIGHT_UNIFORMS } = await import('../src/world/lights.js')
  const s = createSky(1234.5)
  const orb = new Float32Array(12)
  const frame = (i) => {
    s.dt = i % 977 === 0 ? 0.9 : 1 / 60
    s.shot = i % 20000 > 18000 ? 1 : 0
    stepSky(s, orb, LIGHT_UNIFORMS)
  }
  for (let i = 0; i < 60000; i++) frame(i)
  let best = Infinity
  for (let r = 0; r < 3; r++) {
    gc()
    let alloc = 0
    for (let c = 0; c < 10000; c += 1000) {
      gc()
      const a = process.memoryUsage().heapUsed
      for (let i = c; i < c + 1000; i++) frame(60000 + r * 10000 + i)
      alloc += process.memoryUsage().heapUsed - a
    }
    best = Math.min(best, alloc)
  }
  assert.ok(best < 12 * 1024, `allocated ${(best / 1024).toFixed(1)} kB over 10,000 frames`)
  t.diagnostic(`run 25 part C frame code: ${(best / 1024).toFixed(1)} kB allocated in 10,000 frames`)
})

test('the sun and the moon: small glowing orbs (the sun warm yellow, about 3 m across; the moon pale blue white, about 2.5 m), 18 m up over the middle of Ring 2; at a fresh game the sun straight ahead of you to the south (between you and the Gate), the moon across the Gate to the north', async () => {
  const { skyAt } = await import('../src/world/sky.js')
  const { ringBounds } = await import('../src/sectors/geometry.js')
  const { START } = await import('../src/sectors/start.js')
  const S = config.sky
  assert.equal(S.height, 18)
  assert.equal(S.sun.size, 3)
  assert.equal(S.moon.size, 2.5)
  const r2 = ringBounds(2)
  assert.ok(Math.abs(S.radius - (r2.inner + r2.outer) / 2) < 1e-9, 'over the middle of Ring 2 (the third ring out from the Gate)')
  const a = skyAt(0)
  const deg = (b) => ((((b * 180) / Math.PI) % 360) + 360) % 360
  assert.ok(Math.abs(deg(a.sun.b) - 180) < 1e-9 && Math.abs(a.sun.x) < 1e-9 && Math.abs(a.sun.z - S.radius) < 1e-9, 'the sun at bearing 180° (south)')
  assert.ok(Math.abs(deg(a.moon.b)) < 1e-9 && Math.abs(a.moon.x) < 1e-9 && Math.abs(a.moon.z + S.radius) < 1e-9, 'the moon at bearing 0° (north)')
  // straight ahead of you: you stand at the start facing the Gate; the sun is between you and it, within a few degrees of your view's middle
  const toGate = Math.atan2(-START.x, -START.z)
  const toSun = Math.atan2(a.sun.x - START.x, a.sun.z - START.z)
  const off = Math.abs(Math.atan2(Math.sin(toSun - toGate), Math.cos(toSun - toGate))) * (180 / Math.PI)
  // (bearing 180° exactly, as asked: from the start, 36 m west of due south, that is 25° right of the line to the Gate: well inside your view)
  const up = Math.atan2(S.height - config.player.eyeHeight, Math.hypot(a.sun.x - START.x, a.sun.z - START.z)) * (180 / Math.PI)
  assert.ok(off < 30 && up < config.player.fov / 2 - 2, `ahead of you, in view (${off.toFixed(1)}° right of the way to the Gate, ${up.toFixed(1)}° up)`)
  assert.ok(Math.hypot(a.sun.x - START.x, a.sun.z - START.z) < Math.hypot(START.x, START.z), 'between you and the Gate')
  assert.ok(Math.hypot(a.moon.x - START.x, a.moon.z - START.z) > Math.hypot(START.x, START.z), 'the moon across the Gate')
  assert.ok(new (await import('three')).Color(S.sun.color).r > 0.9 && new (await import('three')).Color(S.moon.color).b > 0.9, 'warm yellow; pale blue white')
})

test('both go round counterclockwise as seen from the dome, the sun once every 60 minutes, the moon once every 62.1 (it falls behind: a whole cycle of phases in about 29.5 hours of play), on the game clock (play time, saved: they carry on where they were)', async () => {
  const { skyAt, cycleSeconds, createSky, stepSky } = await import('../src/world/sky.js')
  const { LIGHT_UNIFORMS } = await import('../src/world/lights.js')
  const { freshProgress, setSky, serialize, parseSave } = await import('../src/progress/progress.js')
  const S = config.sky
  assert.equal(S.sun.minutes, 60)
  assert.equal(S.moon.minutes, 62.1)
  // counterclockwise from above (the map: x east to the right, north up): the turn of (x, north) is positive
  for (const t of [0, 500, 1800, 5000, 77777]) {
    for (const k of ['sun', 'moon']) {
      const p = skyAt(t)[k]
      const q = skyAt(t + 1)[k]
      const cross = p.x * -q.z - -p.z * q.x
      assert.ok(cross > 0, `${k} counterclockwise at ${t} s`)
    }
  }
  // periods
  const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) < 1e-6
  assert.ok(near(skyAt(3600).sun, skyAt(0).sun) && !near(skyAt(1800).sun, skyAt(0).sun), 'the sun: once round in 60 minutes')
  assert.ok(near(skyAt(62.1 * 60).moon, skyAt(0).moon) && !near(skyAt(3600).moon, skyAt(0).moon), 'the moon: once in 62.1 minutes')
  const cyc = cycleSeconds() / 3600
  assert.ok(cyc > 29.3 && cyc < 29.7, `a whole cycle of phases in ${cyc.toFixed(2)} hours of play`)
  assert.ok(Math.abs(skyAt(cycleSeconds()).elong - Math.PI) < 1e-6, 'opposite again after a whole cycle')
  // the game clock: play time (it moves only by the frames drawn, a stall counts little), saved, carried on
  const s = createSky(100)
  const orb = new Float32Array(12)
  s.dt = 1 / 60
  stepSky(s, orb, LIGHT_UNIFORMS)
  assert.ok(Math.abs(s.t - (100 + 1 / 60)) < 1e-9)
  s.dt = 30
  stepSky(s, orb, LIGHT_UNIFORMS)
  assert.ok(Math.abs(s.t - (100 + 1 / 60 + S.maxStep)) < 1e-9, 'a stall adds only maxStep')
  const p = setSky(freshProgress(), 4321.5)
  assert.equal(parseSave(serialize(p)).sky.t, 4321.5, 'saved')
  assert.equal(createSky(parseSave(serialize(p)).sky.t).t, 4321.5, 'carried on where it was')
  assert.equal(freshProgress().sky.t, 0, 'a fresh game: where the start has them')
  const old = JSON.parse(serialize(p))
  old.v = 15
  delete old.sky
  assert.equal(parseSave(JSON.stringify(old)).sky.t, 0, 'a version 15 save: a fresh sky')
  const J = read('src/world/Sky.jsx')
  assert.match(J, /updateProgress\(\(p\) => setSky\(p, sky\.t\), true\)/, 'saved quietly (no redraw)')
  assert.match(J, /window\.addEventListener\('pagehide', save\)/)
  assert.match(J, /if \(sky\.t - kept\.current\.at >= config\.sky\.saveEvery\)/)
})

test("the moon's phase from the angle between them (opposite at the start: full; together: new, fully dark, no glow, no light); its lit side faces the sun; each its own soft light (the sun warm yellow, the moon pale blue × its phase), reaching about 90 m, through two fixed light slots of their own (the slot count fixed); dimmed in the final shot; their glow sees the fog", async () => {
  const { skyAt, phaseAt, cycleSeconds, createSky, stepSky } = await import('../src/world/sky.js')
  const { LIGHT_UNIFORMS, LIGHT_SLOTS, SKY_SLOTS } = await import('../src/world/lights.js')
  const S = config.sky
  assert.equal(phaseAt(0), 1, 'full at the start (opposite)')
  const half = cycleSeconds() / 2
  assert.ok(phaseAt(half) < 1e-9, 'new half a cycle on (together)')
  assert.ok(Math.abs(phaseAt(half / 2) - 0.5) < 1e-6, 'half lit at a quarter')
  // the light by phase
  const orb = new Float32Array(12)
  const at = (t) => {
    const s = createSky(t)
    s.dt = 0
    stepSky(s, orb, LIGHT_UNIFORMS)
    return { pos: [...LIGHT_UNIFORMS.uSkyPos.value], col: [...LIGHT_UNIFORMS.uSkyCol.value], orb: [...orb] }
  }
  const full = at(0)
  const neu = at(half)
  const q = at(half / 2)
  assert.ok(Math.abs(full.pos[3] - 90) < 1e-9 && Math.abs(full.pos[7] - 90) < 1e-9, 'both reach about 90 m (two sector lengths)')
  assert.ok(full.col[0] > full.col[2], 'the sun warm yellow')
  assert.ok(full.col[6] > full.col[4], 'the moon pale blue')
  assert.ok(neu.pos[7] === 0 && neu.col[4] === 0 && neu.col[5] === 0 && neu.col[6] === 0 && neu.orb[7] < 1e-9, 'new moon: no light, no glow')
  assert.ok(Math.abs(q.col[6] / full.col[6] - 0.5) < 1e-3, 'its light × its phase')
  assert.ok(S.sun.light.strength <= 0.3 && S.moon.light.strength <= 0.2, 'not bright')
  assert.equal(LIGHT_SLOTS, 4, 'the lanterns\' slots unchanged')
  assert.equal(SKY_SLOTS, 2, 'two fixed slots of their own')
  assert.equal(LIGHT_UNIFORMS.uSkyPos.value.length, 8)
  const L = read('src/world/lights.js')
  assert.ok(L.includes('uniform vec4 uSkyPos[2];') && L.includes('for (int i = 0; i < 2; i++) {\n    vec4 sp = uSkyPos[i];'), 'the sand, machines and props see them (lanternLight)')
  // its lit side faces the sun: the light turned from you toward the sun by the angle between them
  const P = read('src/world/skyParts.js')
  assert.ok(P.includes('vec3 L = -uOrb[2].x * Vm + uOrb[2].y * side;'), 'its light: from you at full, from beside you toward the sun at a quarter, from behind at new')
  for (let t = 0; t < cycleSeconds(); t += cycleSeconds() / 37) {
    const k = skyAt(t)
    // seen from anywhere, the lit limb is on the sun's side: L's part toward the sun (across the view) is never negative
    const ce = Math.cos(k.sun.b - k.moon.b)
    const se = Math.abs(Math.sin(k.sun.b - k.moon.b))
    assert.ok(se >= 0 && Math.abs(1 - (1 - ce) / 2 - (1 - k.lit)) < 1e-9)
  }
  // dimmed to nothing in the final shot, back after it
  const s = createSky(0)
  s.shot = 1
  for (let i = 0; i < 120; i++) {
    s.dt = 1 / 60
    stepSky(s, orb, LIGHT_UNIFORMS)
  }
  assert.ok(s.dim === 0 && orb[3] === 0 && orb[10] === 0 && LIGHT_UNIFORMS.uSkyCol.value[0] === 0, 'gone in the final shot (never in the way of LOVE)')
  s.shot = 0
  for (let i = 0; i < 120; i++) {
    s.dt = 1 / 60
    stepSky(s, orb, LIGHT_UNIFORMS)
  }
  assert.equal(s.dim, 1)
  assert.ok(P.includes('exp(-fogTau(dist, fogB(vWorld), uFogLeft))') && S.fogLeft > 0 && S.fogLeft < 0.5, 'their glow sees the fog')
  assert.ok(/blending: AdditiveBlending/.test(P) && /depthWrite: false/.test(P), 'one soft additive draw')
})

test('the warm up covers the new draws: the walls, the orbs, every material with the fog banks and the shafts (built under the black, nothing late); the hint card is HTML (no 3D)', async () => {
  const { fakeGL } = await import('./helpers/fakeGL.js')
  const THREE = await import('three')
  const { warmScene } = await import('../src/engine/warmup.js')
  const { makeWaterUniforms } = await import('../src/world/shaders.js')
  const { buildWalls, wallMaterial } = await import('../src/world/wallParts.js')
  const { buildSky, skyMaterial } = await import('../src/world/skyParts.js')
  const { gl } = fakeGL({ uniforms: true })
  const canvas = { width: 1, height: 1, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => gl }
  const r = new THREE.WebGLRenderer({ canvas, context: gl })
  const water = makeWaterUniforms()
  const scene = new THREE.Scene()
  const walls = new THREE.Mesh(buildWalls(), wallMaterial(water))
  walls.visible = false
  walls.frustumCulled = false
  scene.add(walls)
  const sky = new THREE.Mesh(buildSky(), skyMaterial(water))
  sky.frustumCulled = false
  scene.add(sky)
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 400)
  camera.position.set(0, 1.7, 10)
  camera.updateMatrixWorld()
  const w = warmScene(r, scene, camera)
  await w.promise
  w.draw()
  w.restore()
  const before = r.info.programs.length
  const tex = r.info.memory.textures
  walls.visible = true
  r.render(scene, camera)
  assert.equal(r.info.programs.length, before, 'nothing compiles later')
  assert.equal(r.info.memory.textures, tex, 'nothing uploads later')
  assert.ok(before >= 2, `${before} programs`)
  assert.match(read('src/world/World.jsx'), /<Sky water=\{water\} \/>/)
  assert.match(read('src/world/shaderNames.js'), /SHADERS as sky/)
})

test('play the whole game at 1x from a fresh game to won through the walls: every one of the 47 steps with no fallback, you never inside a shut wall, the held loop home and locked throughout, every wall drained at the end', async () => {
  const { createPlayEnv } = await import('./helpers/playEnv.js')
  const { createPlay, startPlay, stepPlay } = await import('../src/dev/playthrough.js')
  const { STEPS } = await import('../src/dev/walkthrough.js')
  const { FENCED, fenceAt, fenceShut, fenceBlockers, inWedge } = await import('../src/levels/gates/fences.js')
  const { live } = await import('../src/engine/live.js')
  const env = createPlayEnv()
  const P = createPlay(env)
  P.speed = 1
  startPlay(P)
  const dt = 1 / 30
  let time = 0
  let inside = 0
  let last = null
  const seen = []
  while (!P.done && time < 3600) {
    env.tick(dt)
    stepPlay(P, dt)
    time += dt
    const p = env.progress()
    if (FENCED.some((k) => fenceShut(p, k) && inWedge(fenceAt(k).closed, live.x, live.z, -0.05))) inside++
    if (P.step !== last) {
      last = P.step
      if (P.step) seen.push(P.step.n)
    }
  }
  const p = env.progress()
  assert.ok(P.done && p.gate.won && p.gate.shot, 'won')
  assert.equal(P.misses, 0, `no fallback (${P.log.join('; ')})`)
  assert.deepEqual(seen, STEPS.map((s) => s.n), 'every step, in order')
  assert.equal(inside, 0, 'never inside a shut wall')
  assert.equal(env.W.lockedBad, 0, 'the held loop home and locked throughout')
  assert.equal(fenceBlockers(p).length, 0, 'every wall drained at the end')
})
