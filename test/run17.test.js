// RUN 17: the two testing tools. The "next step" button's walkthrough (all
// 40 steps from a fresh game, each standing spot free and in front of its
// machine, the branch open to the next stop, nothing done twice), the big
// map's view math (a map point to a world point and back, exact at every
// zoom with a pan), and the heap check over the big map's frame code.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import v8 from 'node:v8'
import vm from 'node:vm'
import config from '../src/game.config.js'
import { DISC, GATE_ID } from '../src/sectors/geometry.js'
import { groundAt } from '../src/world/ground.js'
import { STOPS } from '../src/beam/branch.js'
import { createBranchMachine, finishBranch, skipToAct4, syncBranch } from '../src/levels/act2.js'
import { skipToLaser } from '../src/levels/act1.js'
import { ALL_IDS, freshProgress } from '../src/progress/progress.js'
import { allObstacles } from '../src/sectors/obstacles.js'
import { STEPS, bodyOf, nextStep, runNextStep, stepLabel, toLocal } from '../src/dev/walkthrough.js'

const obstacles = allObstacles()
const TAU = Math.PI * 2
const angleGap = (a, b) => Math.abs((((a - b) % TAU) + TAU + Math.PI) % TAU - Math.PI)

// the pieces of a machine on the sand: its footprints' points and its circles' nearest edges
function nearestPiece(lay, x, z) {
  const foot = lay.foot ?? [...(lay.panel?.foot ?? []), ...(lay.plinth?.foot ?? []), ...(lay.drum?.foot ?? [])]
  let best = Infinity
  for (const q of foot) best = Math.min(best, Math.hypot(q.x - x, q.z - z))
  for (const b of bodyOf(lay)) best = Math.min(best, Math.hypot(b.x - x, b.z - z) - b.r)
  return best
}

// ── PART 1: THE "NEXT STEP" BUTTON ──────────────────────────────────────
test('the walkthrough: 40 steps in TEST_GUIDE.md section 3\'s order (38), then the Run Stone and the Wing Stone, each labelled', () => {
  // (Run 20: 48 steps: each sector gate just before its lesson; Run 21: 47, 7 gates, test/run21.test.js; Run 23: 55, each gate's little jester just after it and the ride last, test/run23.test.js)
  assert.equal(STEPS.length, 55)
  assert.deepEqual(STEPS.map((s) => s.n), Array.from({ length: 55 }, (_, i) => i + 1))
  assert.equal(STEPS[0].name, 'The Switchboard')
  assert.equal(STEPS[5].name, 'Aim the laser and hold the loop')
  assert.equal(STEPS[6].name, "Honeycomb's gate")
  assert.equal(STEPS[7].name, 'The drummer (a little jester)')
  assert.equal(STEPS[8].name, 'Honeycomb')
  assert.deepEqual(STEPS.filter((s) => s.key).map((s) => s.key), STOPS.slice(0, -1), 'the lessons in the branch\'s order')
  assert.equal(STEPS[47].name, 'Ring Lock E')
  assert.deepEqual(STEPS.slice(48).map((s) => s.name), ['The gem cradle', 'The processor', 'The word goes up', 'The final shot', 'The Run Stone', 'The Wing Stone', 'Ride the spider'])
  assert.equal(stepLabel(STEPS[8]), 'step 9 of 55: Honeycomb')
  assert.equal(stepLabel(null), 'all done')
})

test('the walkthrough from a fresh game: every step solved through the real paths, each spot free, on the sand and facing its machine within reach, the branch open to the next stop; the end won with every sector solved, 7 gems in the cradle and both power ups; a second run does nothing', () => {
  const W = config.dev.walk
  const wall = DISC.edge - config.world.wallInset
  const bm = createBranchMachine()
  let p = freshProgress()
  for (let i = 0; i < STEPS.length; i++) {
    const r = runNextStep(p, obstacles)
    assert.ok(r.step, `step ${i + 1} is there`)
    assert.equal(r.step.n, i + 1, 'in order, none skipped')
    // done now, and every one before it still done (none undone, none repeated)
    for (let j = 0; j <= i; j++) assert.ok(STEPS[j].done(r.p), `after step ${i + 1}, step ${j + 1} is done`)
    for (let j = i + 1; j < STEPS.length; j++) assert.ok(!STEPS[j].done(r.p), `after step ${i + 1}, step ${j + 1} is not done yet`)
    // the standing spot: free (the column, every machine, the furniture), inside the wall, on the sand
    const s = r.stand
    assert.ok(Math.hypot(s.x, s.z) <= wall - config.dev.jumpClearance + 1e-9, `step ${i + 1}: inside the wall`)
    for (const o of obstacles) assert.ok(Math.hypot(s.x - o.x, s.z - o.z) >= o.r + config.dev.jumpClearance - 1e-6, `step ${i + 1} (${r.step.name}): free of every obstacle`)
    assert.ok(Number.isFinite(groundAt(s.x, s.z)) && Math.abs(groundAt(s.x, s.z)) < 5, 'on the sand')
    // in front of its machine (its front side), facing its middle, within use reach
    const lay = r.step.machine()
    const l = toLocal(lay, s.x, s.z)
    assert.ok(l.lz > 0.5, `step ${i + 1} (${r.step.name}): on its front side`)
    const fromMid = Math.hypot(s.x - lay.center.x, s.z - lay.center.z)
    assert.ok(fromMid >= W.standOut - 1e-6 && fromMid < 6, `step ${i + 1}: ${fromMid.toFixed(2)} m out`)
    const face = Math.atan2(-(lay.center.x - s.x), -(lay.center.z - s.z))
    assert.ok(angleGap(s.yaw, face) < 1e-6, 'facing its middle')
    const near = nearestPiece(lay, s.x, s.z)
    assert.ok(near > 0.3 && near <= config.interact.reach - 0.35, `step ${i + 1} (${r.step.name}): its nearest piece ${near.toFixed(2)} m ahead`)
    assert.ok(s.pitch < 0 && s.pitch > -30, 'looking a little down at it')
    // the branch: after the loop locks, it reaches the next stop's receiver (finished growing at once)
    syncBranch(bm, r.p)
    finishBranch(bm)
    const lessons = STEPS.slice(0, i + 1).filter((q) => q.key).length // (Run 20: the gates' steps grow no branch)
    if (i + 1 < 6) assert.equal(bm.lit, false, 'no branch before the loop locks')
    else if (lessons < STOPS.length - 1 || STEPS[i].key) {
      const nextKey = STOPS[lessons]
      assert.equal(STOPS[bm.endStop], nextKey, `after step ${i + 1} the branch ends in ${nextKey}'s receiver`)
      assert.equal(bm.prism, 1)
      assert.equal(bm.shown, bm.total, 'grown all the way')
    }
    p = r.p
  }
  assert.equal(nextStep(p), null, 'all done')
  assert.equal(p.gate.won, true, 'won')
  assert.equal(p.gate.shot, true)
  for (const id of ALL_IDS) assert.equal(p.sectors[id].state, 'solved', `sector ${id} solved`)
  assert.equal(ALL_IDS.length, 33)
  assert.equal(p.gate.cradle, 7, 'all 7 gems set in the cradle')
  assert.equal(p.gems, 0, 'every gem spent on it')
  assert.equal(p.gate.ran, true)
  assert.deepEqual([p.power.run, p.power.fly], [true, true], 'both power ups')
  assert.equal(p.act1.loop, true)
  assert.equal(p.v, config.save.version, 'the save format unchanged')
  // a second run over the finished game does nothing
  const again = runNextStep(p, obstacles)
  assert.equal(again.step, null)
  assert.equal(again.p, p, 'the very same progress')
})

test('the walkthrough picks up from the real progress: after a skip it does the first step not done, and the stones done early are skipped', () => {
  assert.equal(nextStep(skipToLaser(freshProgress())).n, 6, 'skip to the laser: aim it')
  assert.equal(nextStep(skipToAct4(freshProgress())).name, 'The drummer (a little jester)') // (Run 20: its sector gate first; Run 23: the skips collect no little jester: the first not collected comes first)
  let p = skipToAct4(freshProgress())
  for (let i = 0; i < 31; i++) p = runNextStep(p, obstacles).p // (Run 23) the drummer, the lute player, the bell ringer, then Doors' gate .. the final shot (Run 21: one gate fewer before them; Run 23: 4 more little jesters among them)
  assert.equal(nextStep(p).name, 'The Run Stone')
  assert.equal(p.sectors[GATE_ID].state, 'solved')
})

// ── PART 2: THE BIG MAP ─────────────────────────────────────────────────
import { createMapState, createView, drawMap, mapPlan, panBy, setMouse, setSectors, tickMap, toScreen, toWorld, zoomAt } from '../src/map/bigMap.js'
import { BRANCH_IDS, branchLayouts } from '../src/beam/branch.js'
import { makeSectors } from '../src/sectors/sectors.js'
import { applyProgress } from '../src/progress/progress.js'
import { freeSpot } from '../src/sectors/jump.js'
import { live } from '../src/engine/live.js'
import { AIMED, createMachine, setLaser, setSettings } from '../src/levels/act1.js'

test('the big map: a map point to a world point and back is exact at zoom 1, 4 and 8 with a pan; a zoom keeps the point under the mouse; a click on free sand jumps to exactly that spot', () => {
  const v = createView(700)
  const s = { x: 0, y: 0 }
  const w = { x: 0, z: 0 }
  const points = [{ x: 0, z: 0 }, { x: 0, z: -198 }, { x: 151.3, z: 62.7 }, { x: -87.25, z: -40.05 }, { x: 12.34, z: 205.6 }]
  for (const zoom of [1, 4, 8]) {
    zoomAt(v, 350, 350, zoom)
    if (zoom > 1) panBy(v, zoom === 4 ? 137 : -260, zoom === 4 ? -61 : 95) // a pan
    assert.equal(v.zoom, zoom)
    for (const p of points) {
      toScreen(v, p.x, p.z, s)
      toWorld(v, s.x, s.y, w)
      assert.ok(Math.abs(w.x - p.x) < 1e-9 && Math.abs(w.z - p.z) < 1e-9, `zoom ${zoom}: world → map → world`)
    }
    for (const [sx, sy] of [[0, 0], [350, 350], [699, 12], [123.5, 456.25]]) {
      toWorld(v, sx, sy, w)
      toScreen(v, w.x, w.z, s)
      assert.ok(Math.abs(s.x - sx) < 1e-9 && Math.abs(s.y - sy) < 1e-9, `zoom ${zoom}: map → world → map`)
    }
    // north up, east right, at the zoom's scale
    toScreen(v, 10, 0, s)
    const ex = s.x
    toScreen(v, 0, 0, s)
    assert.ok(Math.abs(ex - s.x - 10 * v.k) < 1e-9)
    toScreen(v, 0, -10, w)
  }
  // a zoom round the mouse: the world point under it stays under it
  const v2 = createView(700)
  zoomAt(v2, 400, 300, 2.5)
  toWorld(v2, 520, 210, w)
  const before = { ...w }
  zoomAt(v2, 520, 210, 6.2)
  toWorld(v2, 520, 210, w)
  assert.ok(Math.hypot(w.x - before.x, w.z - before.z) < 1e-9, 'the point under the mouse stays put')
  zoomAt(v2, 0, 0, 99)
  assert.equal(v2.zoom, config.map.big.zoomMax, 'never past 8x')
  zoomAt(v2, 0, 0, 0.1)
  assert.equal(v2.zoom, 1, 'never out past the whole disc')
  assert.ok(Math.abs(v2.cx) < 1e-9 && Math.abs(v2.cz) < 1e-9, 'at zoom 1 the whole disc, centred')
  // a dev click on open sand: the jump lands exactly there (freeSpot leaves a free spot alone)
  zoomAt(v2, 350, 350, 8)
  panBy(v2, -300, 120)
  toScreen(v2, 60.15, -20.35, s)
  toWorld(v2, s.x, s.y, w)
  const j = freeSpot(w.x, w.z, obstacles)
  assert.ok(Math.abs(j.x - 60.15) < 1e-9 && Math.abs(j.z + 20.35) < 1e-9, 'exactly where it was clicked')
  // the readout: the world x and z under the mouse to 0.1 m
  const st = createMapState(700)
  st.dev = true
  toScreen(st.view, 12.34, -56.78, s)
  setMouse(st, true, s.x, s.y)
  assert.equal(st.readout, 'x 12.3   z -56.8')
})

test('the big map\'s plan: every machine\'s footprint at its real spot and turn (the shifted ones too), the Gate\'s pieces, both relays, both stones and the prism', () => {
  const plan = mapPlan()
  const lays = branchLayouts()
  const names = plan.items.map((i) => i.name)
  for (const n of ['The Switchboard', 'The Pulley', 'The West Mirror', 'The East Mirror', 'the prism', 'Q relay', 'I relay', 'the processor', 'the gem cradle', 'the Workbench', 'the Run Stone', 'the Wing Stone']) assert.ok(names.includes(n), n)
  assert.equal(plan.items.filter((i) => i.kind === 'machine').length, 4 + 28, 'Act 1\'s four and the branch\'s 28')
  const sectors = makeSectors()
  for (const k of Object.keys(lays.stops).filter((k) => k !== 'Z')) {
    const it = plan.items.find((i) => i.name === sectors.find((s) => s.id === BRANCH_IDS[k]).name && i.kind === 'machine' && Math.hypot(i.front[0] - lays.stops[k].center.x, i.front[1] - lays.stops[k].center.z) < 8)
    assert.ok(it, `${k}'s footprint`)
    // its outline round its own middle (a shifted machine's too), a few meters across
    let cx = 0
    let cz = 0
    const n = it.hull.length / 2
    for (let i = 0; i < n; i++) (cx += it.hull[i * 2] / n), (cz += it.hull[i * 2 + 1] / n)
    assert.ok(Math.hypot(cx - lays.stops[k].center.x, cz - lays.stops[k].center.z) < 2.5, `${k}'s outline is round its middle`)
    assert.ok(n >= 3)
  }
  // the shifted ones stand off their sectors' middles, and so do their outlines
  for (const k of ['T', 'U', 'B', 'Bp', 'E']) {
    const mid = sectors.find((s) => s.id === BRANCH_IDS[k]).center
    const c = lays.stops[k].center
    assert.ok(Math.hypot(c.x - mid.x, c.z - mid.z) > 2, `${k} stands off its sector's middle`)
  }
})

// ── PART 3: THE HEAP CHECK ──────────────────────────────────────────────
v8.setFlagsFromString('--expose-gc')
const gc = vm.runInNewContext('gc')
function measure(frame, n = 10000) {
  for (let i = 0; i < 3 * n; i++) frame(i)
  let best = { alloc: Infinity, kept: Infinity }
  for (let w = 0; w < 3; w++) {
    gc()
    gc()
    const h0 = process.memoryUsage().heapUsed
    let alloc = 0
    for (let c = 0; c < n; c += 1000) {
      gc()
      const a = process.memoryUsage().heapUsed
      for (let i = c; i < c + 1000; i++) frame(i)
      alloc += process.memoryUsage().heapUsed - a
    }
    gc()
    gc()
    const h2 = process.memoryUsage().heapUsed
    best = { alloc: Math.min(best.alloc, alloc), kept: Math.min(best.kept, h2 - h0) }
  }
  return best
}

// a 2D context that draws nothing (the canvas's own work is the browser's; this measures the map's)
function stubContext() {
  const no = () => {}
  const grad = { addColorStop: no }
  return {
    setTransform: no, clearRect: no, beginPath: no, closePath: no, moveTo: no, lineTo: no, arc: no, fill: no, stroke: no, fillText: no, strokeText: no,
    createRadialGradient: () => grad,
    fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1, font: '', textAlign: '', textBaseline: '', lineJoin: '', lineCap: '',
  }
}

test("Run 17's frame code makes no garbage (10,000 frames): the big map's redraw check and its whole redraw (sectors, footprints, the live loop and branch, names, your dot, the crosshair)", (t) => {
  const st = createMapState(700)
  st.dev = true
  st.dpr = 2
  const p = skipToAct4(freshProgress())
  setSectors(st, applyProgress(makeSectors(), p)) // (Doors new: the pulse redraws every tick)
  const loop = createMachine()
  setSettings(loop, AIMED, true)
  setLaser(loop, true)
  loop.dt = 1 / 60
  stepMachineOnce(loop)
  const bm = createBranchMachine()
  syncBranch(bm, p)
  finishBranch(bm)
  st.loop = loop
  st.branch = bm
  zoomAt(st.view, 300, 420, 3.5)
  setMouse(st, true, 333, 222)
  const ctx = stubContext()
  let drawn = 0
  const clock = { now: 0 } // (always forward: the windows replay the frame numbers, never the time)
  const frame = (i) => {
    clock.now += 1000 / 60
    live.x = 20 + (i & 255) * 0.37
    live.z = -40 + (i & 127) * 0.21
    live.yaw = (i & 511) * 0.012
    bm.shown = bm.total - (i & 7) * 0.5 // (the branch as if growing: its tip moves)
    st.now = clock.now
    if (tickMap(st)) {
      drawMap(ctx, st)
      drawn++
    }
  }
  const r = measure(frame)
  assert.ok(drawn > 10000, `it redrew (${drawn} times)`)
  assert.ok(r.alloc < 24 * 1024, `allocated ${(r.alloc / 1024).toFixed(1)} kB over 10,000 frames`)
  assert.ok(r.kept < 16 * 1024, `kept ${(r.kept / 1024).toFixed(1)} kB`)
  t.diagnostic(`run 17 frame code: ${(r.alloc / 1024).toFixed(1)} kB allocated in 10,000 frames; ${(r.kept / 1024).toFixed(1)} kB kept (${drawn} redraws)`)
})
import { stepMachine } from '../src/levels/act1.js'
function stepMachineOnce(m) {
  stepMachine(m)
}
