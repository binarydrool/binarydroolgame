// RUN 20'S TESTS: the pointer (a longer use reach and the hover ring's
// size), the sector gates (their puzzles, fences, keep outs, jesters,
// hints, the walkthrough's 48 steps and the save's carry over) and the
// light installations (their places, pools and light slots), and the
// heap check over the new frame code.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import config from '../src/game.config.js'

const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')

// ── PART A: THE POINTER ─────────────────────────────────────────────────
test('the use reach is 4.5 m from your eyes for every usable thing (the rabbit keeps its 6 m); the nearest hit wins, and a thing in front (even out of reach) hides what is behind it', async () => {
  const { nearestUsable } = await import('../src/engine/hoverRing.js')
  assert.equal(config.interact.reach, 4.5)
  assert.equal(config.jester.rabbit.useReach, 6)
  const D = new Float64Array(4)
  const R = new Float64Array(4)
  const pick = (ds, rs) => {
    ds.forEach((d, i) => (D[i] = d))
    rs.forEach((r, i) => (R[i] = r))
    return nearestUsable(D, R, ds.length)
  }
  assert.equal(pick([4.4], [NaN]), 0, 'a machine at 4.4 m is in reach')
  assert.equal(pick([4.6], [NaN]), -1, '...at 4.6 m it is not')
  assert.equal(pick([3.0, 2.0], [NaN, NaN]), 1, 'the nearer of two along the dot wins')
  assert.equal(pick([4.2, 2.6], [NaN, NaN]), 1, 'a part behind another is never picked')
  assert.equal(pick([5.5], [6]), 0, 'the rabbit at 5.5 m')
  assert.equal(pick([4.8, 5.5], [NaN, 6]), -1, 'a machine out of reach in front hides the rabbit behind it')
  assert.equal(pick([Infinity, Infinity], [NaN, NaN]), -1)
  // the use check uses it, and sets the ring's width from the hit's distance
  const it = src('world/Interact.jsx')
  assert.ok(it.includes('nearestUsable(') && it.includes("setProperty('--ring'"))
  // every close view still starts from 4.5 m: a close view glides from wherever you stand (enterView / kit.pose: a fixed pose, not a distance)
  assert.ok(!/reach/.test(src('world/closeView.js')), 'a close view never reads the reach')
})

test('the hover ring: small at 4.5 m, growing smoothly as you come closer, about 3 times the far size at 1 m and capped there; a fixed table of widths (no garbage)', async () => {
  const { ringSize, RING_WIDTHS, ringWidthString } = await import('../src/engine/hoverRing.js')
  const K = config.interact.ring
  const far = ringSize(4.5)
  assert.ok(Math.abs(far - K.farSize) < 1e-9, 'its far size at the reach')
  assert.ok(Math.abs(ringSize(1) - 3 * K.farSize) < 1e-9 && K.nearK === 3, 'three times that at 1 m')
  assert.equal(ringSize(0.4), ringSize(1), 'capped nearer than 1 m')
  assert.equal(ringSize(6), far, 'never smaller than its far size')
  let last = ringSize(4.5)
  let jump = 0
  for (let d = 4.5; d >= 1; d -= 0.01) {
    const s = ringSize(d)
    assert.ok(s >= last - 1e-9, `it grows as you come in (${d.toFixed(2)} m)`)
    jump = Math.max(jump, s - last)
    last = s
  }
  assert.ok(jump < 0.2, `smoothly: never more than ${jump.toFixed(3)} px for 1 cm`)
  // the rabbit, at its own 6 m reach, starts at the same small size
  assert.ok(Math.abs(ringSize(6, 6) - K.farSize) < 1e-9)
  assert.ok(RING_WIDTHS.includes(ringWidthString(2.2)), 'its widths come from a table made once')
  // its look: CSS only (no 3D cost), breathing and a shimmer round its rim, timings from config
  const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
  assert.ok(css.includes('@keyframes ring-breath') && css.includes('@keyframes ring-shimmer') && css.includes('var(--ring'))
  assert.ok(src('App.jsx').includes("'--breath'") && src('App.jsx').includes("'--shimmer'"))
})

// a progress with every fenced sector open (new) and its gate still shut
async function shutGates() {
  const { freshProgress, unlockAll } = await import('../src/progress/progress.js')
  return unlockAll(freshProgress())
}
// (Run 21) the fences' geometry, keep outs, walkthrough, hints and heap check are rebuilt for the wedge fences in test/run21.test.js
// ── PART B: THE SECTOR GATES ────────────────────────────────────────────
import v8 from 'node:v8'
import vm from 'node:vm'

test('every gate puzzle: exactly one answer of all its settings (brute force), its answer the one it names, no setting starts right, whole numbers only', async () => {
  const { PUZZLES, FENCED, FENCE_SECTORS, settingsCount } = await import('../src/levels/gates/index.js')
  const { BRANCH_IDS } = await import('../src/beam/branch.js')
  assert.deepEqual(FENCED, ['H', 'W', 'A', 'G', 'N', 'J', 'Lp'], 'Honeycomb, First Words, The Abacus, Doors, One Crystal, Light Jars, Loops (Run 21: 7, The Vault\'s removed)')
  for (const k of FENCED) assert.equal(FENCE_SECTORS[k], BRANCH_IDS[k], `${k}'s sector`)
  for (const k of FENCED) {
    const P = PUZZLES[k]
    const n = settingsCount(k)
    const right = []
    for (let v = 0; v < n; v++) if (P.read(v).right) right.push(v)
    assert.deepEqual(right, [P.ANSWER], `${k} (${P.NAME}): one answer of ${n}`)
    assert.ok(!P.read(P.START).right, `${k}: its start is not right`)
    assert.ok(P.CONTROLS.every((c) => Number.isInteger(c) && c >= 2) && P.KINDS.length === P.CONTROLS.length)
    for (const name of ['VOLTS', 'LAMP', 'TARGET', 'LIMIT', 'SCALE', 'AMP_SCALE', 'STRENGTH', 'BEAT']) if (P[name] != null) assert.ok(Number.isInteger(P[name]), `${k}.${name} is a whole number`)
    for (const arr of [P.COILS, P.TURNS]) if (arr) assert.ok(arr.every(Number.isInteger))
    assert.ok(P.NAME && P.REAL && P.CODEX && P.CODEX_ID)
  }
  // what each teaches, at its answer
  const r = (k, v) => PUZZLES[k].read(v)
  assert.ok(r('H', 0b1111).hot && r('H', 0b1111).lamps[0] < 0.01, 'the closed loop: the switch across the lamp shorts it (dark, the wire hot)')
  assert.ok(r('W', 0b001).lamps.every((l) => l > 0.2 && l < 0.3), 'in series both lamps glow dim')
  assert.ok(r('W', 0b111).hot, 'all three plugs short the battery')
  assert.equal(r('A', PUZZLES.A.ANSWER).amps, 2, "Ohm's law: 12 V over 6 ohms is 2 A")
  assert.ok(r('A', 0).hot, 'every coil bypassed: a short')
  assert.equal(PUZZLES.V, undefined, '(Run 21) The Vault\'s Divider is gone')
  assert.equal(r('N', PUZZLES.N.ANSWER).pull, 22)
  assert.ok(r('N', 0b11111).jam, '15 turns × 2 cells jams the latch')
  assert.ok(r('J', 1 + 2 * 2 + 6).burn, 'the big current into the base burns the fuse')
  assert.equal(r('Lp', PUZZLES.Lp.ANSWER).period, 9)
})

test('the Codex: an entry for each gate on its act\'s page just after its lesson ("???" until solved), with its circuit drawing; the cheat sheet gains one circuits table and stays one page', async () => {
  const { GATE_ENTRIES, codexPages } = await import('../src/progress/codex.js')
  const { TABLES, cheatSheet } = await import('../src/progress/cheatSheet.js')
  const { openFence, freshProgress } = await import('../src/progress/progress.js')
  assert.equal(GATE_ENTRIES.length, 7) // (Run 21: 7 gates)
  for (const e of GATE_ENTRIES) {
    assert.ok(e.figure?.kind === 'circuit' && e.figure.items.length > 4, `${e.name}: a circuit drawing`)
    assert.ok(e.lesson > Math.floor(e.lesson) && e.page >= 1 && e.page <= 4)
  }
  let p = await shutGates()
  assert.ok(codexPages(p).flatMap((g) => g.entries).filter((e) => e.gate).every((e) => !e.earned), '??? until solved')
  assert.ok(!TABLES.find((t) => t.key === 'circuits').when(p))
  p = openFence(p, 'A')
  assert.ok(codexPages(p).flatMap((g) => g.entries).find((e) => e.gate === 'A').earned)
  const t = TABLES.find((x) => x.key === 'circuits')
  assert.ok(t.when(p) && t.rows().join(' ').includes('V = I × R'))
  assert.ok(t.rows().some((r) => r.startsWith('series')) && t.rows().some((r) => r.startsWith('parallel')))
  assert.ok(cheatSheet(freshProgress()).fits)
})

// ── THE HEAP CHECK OVER THE NEW FRAME CODE ──────────────────────────────
v8.setFlagsFromString('--expose-gc')
const gc = vm.runInNewContext('gc')
// the lowest of 3 windows of n frames, each read in chunks of 1,000 with a collection before each (Run 12's lesson)
function measure(frame, n = 10000, warm = 3 * n) {
  for (let i = 0; i < warm; i++) frame(i)
  let best = Infinity
  for (let w = 0; w < 3; w++) {
    gc()
    gc()
    let alloc = 0
    for (let c = 0; c < n; c += 1000) {
      gc()
      const a = process.memoryUsage().heapUsed
      for (let i = c; i < c + 1000; i++) frame(warm + w * n + i)
      alloc += process.memoryUsage().heapUsed - a
    }
    best = Math.min(best, alloc)
  }
  return best
}

test('the light installations: 1 or 2 by every sector\'s pad, 3 or 4 round the Gate, all 12 kinds, no two neighbors alike; their light the act\'s, their dressing the ring\'s element', async () => {
  const { KINDS, installPlan } = await import('../src/world/installs.js')
  const { sectorIdAt } = await import('../src/sectors/geometry.js')
  const { installGeometry } = await import('../src/world/installParts.js')
  const C = config.installs
  const list = installPlan().list
  assert.equal(KINDS.length, 12)
  const per = {}
  for (const q of list) {
    const id = sectorIdAt(q.x, q.z)
    per[id] = (per[id] ?? 0) + 1
  }
  for (let id = 1; id <= 32; id++) assert.ok(per[id] >= C.perSector[0] && per[id] <= C.perSector[1], `sector ${id}: ${per[id]}`)
  assert.ok(per[33] >= C.gate[0] && per[33] <= C.gate[1], `the Gate: ${per[33]}`)
  for (const k of KINDS) assert.ok(list.some((q) => q.kind === k), `${k} is used`)
  for (const a of list) for (const b of list) if (a !== b && a.kind === b.kind) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= C.neighbor, `two ${a.kind}s ${Math.hypot(a.x - b.x, a.z - b.z).toFixed(1)} m apart`)
  for (const q of list) {
    assert.ok(q.tint >= 0 && q.tint < C.tints.length)
    if (q.ring > 0) assert.equal(q.elem, config.elements.rings.indexOf(config.elements.rings[q.ring - 1]), 'its ring\'s element')
    else assert.equal(q.elem, -1, 'none at the Gate')
  }
  // every kind carries the four element dressings and a glowing glass
  for (const k of KINDS) {
    const g = installGeometry(k)
    const e = new Set(g.attributes.aElem.array)
    for (const v of [-1, 0, 1, 2, 3]) assert.ok(e.has(v), `${k}: dressing ${v}`)
    assert.ok([...g.attributes.aPart.array].includes(33), `${k}: its glass glows`)
  }
  // some move (the lens, the cage, the buoys, the dancer), in the vertex shader
  for (const [k, ch] of [['lighthouse', 0], ['birdcage', 1], ['buoys', 2], ['musicBox', 3]]) {
    const s = installGeometry(k).attributes.aSpin.array
    let found = false
    for (let i = 3; i < s.length; i += 4) if (s[i] === ch) found = true
    assert.ok(found, `${k} moves`)
  }
})

test('every installation: 3 m off every beam leg and surge path, 2 m outside every fence, clear of the machines, lanterns, relays, stones, crystals, props, the Workbench, the processor and the jar; never in the landing view; on the sand', async () => {
  const { installPlan } = await import('../src/world/installs.js')
  const { keepOffLegs, propPlan } = await import('../src/world/props.js')
  const { legDistance, allBeamLegs } = await import('../src/beam/legs.js')
  const { FENCED, nearFenceLine } = await import('../src/levels/gates/fences.js')
  const { jumpObstacles } = await import('../src/sectors/jump.js')
  const { FURNITURE_BLOCKERS } = await import('../src/world/furniture.js')
  const { crystalPlan, inLandingView } = await import('../src/world/crystals.js')
  const { makeSectors } = await import('../src/sectors/sectors.js')
  const { groundAt, padDist } = await import('../src/world/ground.js')
  const { inGateKeep } = await import('../src/levels/gateLayout.js')
  const { DRIFT_MAX } = await import('../src/world/drifts.js')
  const C = config.installs
  const legs = keepOffLegs()
  const obs = jumpObstacles(makeSectors(), FURNITURE_BLOCKERS)
  const clusters = crystalPlan(makeSectors(), allBeamLegs()).clusters
  const props = Object.values(propPlan(clusters).kinds).flatMap((k) => k.list)
  for (const q of installPlan().list) {
    const at = `${q.kind} at ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`
    assert.ok(legDistance(legs, q.x, q.z) >= C.legClear + q.foot, `${at}: off the beams and surges`)
    for (const k of FENCED) {
      assert.ok(!nearFenceLine(q.x, q.z, C.fenceClear + q.foot - 0.01), `${at}: 2 m off ${k}'s fence line (Run 21: the wedge fences)`)
    }
    for (const o of obs) assert.ok(Math.hypot(q.x - o.x, q.z - o.z) >= o.r + q.foot + C.clear - 1e-6, `${at}: clear of every machine, lantern, stone and relay`)
    for (const c of clusters) assert.ok(Math.hypot(q.x - c.x, q.z - c.z) >= config.crystals.spread + q.foot, `${at}: clear of the crystals`)
    for (const p of props) assert.ok(Math.hypot(q.x - p.x, q.z - p.z) >= p.s * 0.6 + q.foot, `${at}: clear of the props`)
    assert.ok(!inLandingView(q.x, q.z) && !inGateKeep(q.x, q.z, q.foot), `${at}: off the landing view, the Gate's machines and the jar`)
    assert.ok(padDist(q.x, q.z) > config.world.sand.padRadius + q.foot, `${at}: off its pad`)
    assert.ok(Math.abs(q.y - groundAt(q.x, q.z)) < 1e-6 && C.sink > 0 && C.sink <= DRIFT_MAX, `${at}: on the sand, its foot sunk a little`)
  }
})

test('the installations are keep outs: you, the rabbit, the big jester, map jumps and the walkthrough never stand in one', async () => {
  const { installBlockers, installPlan } = await import('../src/world/installs.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { freeSpot } = await import('../src/sectors/jump.js')
  const { createWalker, stepWalker } = await import('../src/engine/fly.js')
  const { STEPS, runNextStep } = await import('../src/dev/walkthrough.js')
  const { freshProgress } = await import('../src/progress/progress.js')
  const obs = allObstacles()
  const ib = installBlockers()
  assert.ok(ib.every((b) => obs.some((o) => o.x === b.x && o.z === b.z && o.r === b.r)), 'in the one obstacle list')
  for (const q of installPlan().list) {
    const j = freeSpot(q.x, q.z, obs)
    assert.ok(Math.hypot(j.x - q.x, j.z - q.z) >= q.foot, `a jump onto a ${q.kind} lands beside it`)
    const w = createWalker(q.x + 4, q.z)
    w.yaw = Math.PI / 2 // (facing west, at it)
    for (let i = 0; i < 300; i++) {
      w.dt = 1 / 60
      stepWalker(w, { f: true }, obs)
      assert.ok(Math.hypot(w.x - q.x, w.z - q.z) >= q.foot - 1e-6, `you walk round a ${q.kind}`)
    }
  }
  let p = freshProgress()
  for (let i = 0; i < STEPS.length; i++) {
    const r = runNextStep(p, obs)
    for (const b of ib) assert.ok(Math.hypot(r.stand.x - b.x, r.stand.z - b.z) >= b.r, `step ${i + 1}: not in an installation`)
    p = r.p
  }
  // (the rabbit and the jester keep to the same list: Critters.jsx steps them with live.blockers, which Installs.jsx fills)
  assert.ok(src('world/Installs.jsx').includes('live.blockers.push(...bs)'))
})

// (Run 21) the installations' pools on the sand were dropped (the sand's cost): only the light slots are checked here
test("(Run 21: no sand pools) the light slots unchanged (the nearest win), each installation one light in the lanterns' list", async () => {
  const { LIGHT_SLOTS, lanterns } = await import('../src/world/lights.js')
  assert.equal(LIGHT_SLOTS, config.lantern.slots, 'the light slot count unchanged')
  assert.ok(src('world/Installs.jsx').includes('addLights(installLights('), 'each installation one light in the lanterns\' list')
  assert.ok(lanterns.taken.length >= 256)
  assert.ok(!src('world/Sand.jsx').includes('uPool'))
})
test('the installations\' draws: one instanced draw a kind, only those within 70 m (re-sent after a 6 m walk), thinned by quality; a warm point each, far or near; in the final shot they step back; the big map shows small warm dots', async () => {
  const { createInstalls, stepInstalls, installPlan } = await import('../src/world/installs.js')
  const st = createInstalls()
  assert.equal(st.packs.length, 12)
  st.camX = 0
  st.camZ = 150
  st.share = 1
  assert.equal(stepInstalls(st), 1)
  const near = installPlan().list.filter((q) => Math.hypot(q.x, q.z - 150) <= config.installs.range).length
  assert.equal(st.packs.reduce((a, p) => a + p.count, 0), near, 'every one within 70 m')
  st.camZ = 153
  assert.equal(stepInstalls(st), 0, 'not re-sent within a 6 m walk')
  st.share = config.qualityLevels.low.installs
  stepInstalls(st)
  assert.ok(st.packs.reduce((a, p) => a + p.count, 0) < near || near < 3, 'fewer at low quality')
  const I = src('world/Installs.jsx')
  assert.ok(I.includes('g.instanceCount = list.length') && I.includes('AdditiveBlending'), 'a warm point for every one (one draw)')
  assert.ok(I.includes('uShotK') && config.installs.sprite.shotKeep < 1, 'stepped back in the final shot')
  assert.ok(src('map/bigMap.js').includes('drawInstalls(ctx, st)'))
  assert.ok(src('world/World.jsx').includes('installsWarmUp(water)'), 'compiled under the black')
})

test('the heap check: the installations\' frame code (their choice, the sand\'s pools, the lights with them)', async (t) => {
  const { createInstalls, createPools, stepInstalls, stepPools, installLights, POOL_UNIFORMS } = await import('../src/world/installs.js')
  const { stepLights } = await import('../src/world/lights.js')
  const st = createInstalls()
  const pools = createPools()
  const L = { list: installLights(), taken: new Uint8Array(256), now: 0.5, camX: 0.5, camZ: 0.5 }
  const P = { x: 0.5, z: 0.5 } // (numbers in an object's fields, never a closure's variables: those would be boxed)
  const alloc = measure((i) => {
    const tt = i / 60
    const a = tt * 0.05
    const r = 30 + 150 * (0.5 - 0.5 * Math.cos(tt * 0.01))
    P.x = Math.sin(a) * r
    P.z = Math.cos(a) * r
    st.camX = P.x
    st.camZ = P.z
    pools.camX = P.x
    pools.camZ = P.z
    L.camX = P.x
    L.camZ = P.z
    L.now = tt
    stepInstalls(st)
    stepPools(pools, POOL_UNIFORMS)
    stepLights(L)
  }, 10000, 60000)
  assert.ok(alloc < 24 * 1024, `allocated ${(alloc / 1024).toFixed(1)} kB over 10,000 frames`)
  t.diagnostic(`run 20 part C frame code: ${(alloc / 1024).toFixed(1)} kB allocated in 10,000 frames`)
})

test('?perf: Brave\'s hidden renderer string reads as hidden, not as a GPU named "Brave"', async () => {
  const { rendererOf } = await import('../src/engine/gpu.js')
  const fake = (name) => ({ getExtension: () => ({ UNMASKED_RENDERER_WEBGL: 1 }), getParameter: (k) => (k === 1 ? name : 'WebKit WebGL'), RENDERER: 2 })
  assert.ok(rendererOf(fake('Brave')).startsWith('hidden by Brave'))
  assert.equal(rendererOf(fake('ANGLE (Intel, Intel(R) Iris(TM) Plus Graphics 655)')), 'ANGLE (Intel, Intel(R) Iris(TM) Plus Graphics 655)')
})
