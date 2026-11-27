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

// ── PART B: THE SECTOR GATES ────────────────────────────────────────────
import v8 from 'node:v8'
import vm from 'node:vm'

test('every gate puzzle: exactly one answer of all its settings (brute force), its answer the one it names, no setting starts right, whole numbers only', async () => {
  const { PUZZLES, FENCED, FENCE_SECTORS, settingsCount } = await import('../src/levels/gates/index.js')
  const { BRANCH_IDS } = await import('../src/beam/branch.js')
  assert.deepEqual(FENCED, ['H', 'W', 'A', 'V', 'G', 'N', 'J', 'Lp'], 'Honeycomb, First Words, The Abacus, The Vault, Doors, One Crystal, Light Jars, Loops: two an act from Act 2')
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
  const vd = r('V', PUZZLES.V.ANSWER)
  assert.ok(vd.volts === 8 && vd.amps === 1 && vd.r1 === 4 && vd.r2 === 8, 'the divider: 4 and 8 ohms')
  assert.ok(r('V', 1 + 8 * 3).volts === 8 && !r('V', 1 + 8 * 3).right, '2 and 4 ohms give 8 V too, but over the current limit')
  assert.equal(r('N', PUZZLES.N.ANSWER).pull, 22)
  assert.ok(r('N', 0b11111).jam, '15 turns × 2 cells jams the latch')
  assert.ok(r('J', 1 + 2 * 2 + 6).burn, 'the big current into the base burns the fuse')
  assert.equal(r('Lp', PUZZLES.Lp.ANSWER).period, 9)
})

test("every fence and gate machine: 3 m off every held loop leg, under or off the branch at every leg, clear of the receivers, mirrors, relays, crystals and lanterns; the posts on the sand; both stones inside a fence (reachable once open); never in a beam", async () => {
  const { FENCED, fenceAt, loopClearance } = await import('../src/levels/gates/fences.js')
  const { buildFence, fenceTop } = await import('../src/world/fenceParts.js')
  const { branchLayouts, branchLegs } = await import('../src/beam/branch.js')
  const { legDistance, allBeamLegs, beamLegs } = await import('../src/beam/legs.js')
  const { crystalPlan } = await import('../src/world/crystals.js')
  const { makeSectors } = await import('../src/sectors/sectors.js')
  const { groundAt } = await import('../src/world/ground.js')
  const { runStoneLayout, wingStoneLayout } = await import('../src/levels/powerLayout.js')
  const { DRIFT_MAX } = await import('../src/world/drifts.js')
  const lays = branchLayouts()
  const branch = branchLegs()
  const clusters = crystalPlan(makeSectors(), allBeamLegs()).clusters
  const F = config.fences
  for (const k of FENCED) {
    const fc = fenceAt(k)
    assert.ok(loopClearance(k) >= F.clearLoop, `${k}: ${loopClearance(k).toFixed(1)} m off the held loop`)
    // the fence's top is well under the branch everywhere (it flies over)
    const top = fenceTop(buildFence(fc))
    assert.ok(top <= F.top + 1e-6 && top < config.branch.height - 0.5, `${k}: its top ${top.toFixed(2)} m`)
    // the machine's mirror (its receiver) inside the ring, clear of every post
    const m = lays.stops[k].mirror
    assert.ok(Math.hypot(m.x - fc.center.x, m.z - fc.center.z) < F.radius - 1, `${k}: its receiver inside`)
    for (const p of fc.posts) {
      assert.ok(Math.hypot(p.x - m.x, p.z - m.z) > 2, `${k}: a post clear of its mirror`)
      for (const c of clusters) assert.ok(Math.hypot(c.x - p.x, c.z - p.z) > config.crystals.spread + 0.6, `${k}: a post clear of the crystals`)
      for (const l of lays.stops[k].lanterns) assert.ok(Math.hypot(l.x - p.x, l.z - p.z) > 1.5, `${k}: a post clear of its lanterns`)
      for (const r of Object.values(lays.relays)) assert.ok(Math.hypot(r.center.x - p.x, r.center.z - p.z) > 10)
      // on the sand: its foot sunk a few centimeters, never more than a drift, never floating
      const g = groundAt(p.x, p.z)
      assert.ok(Math.abs(p.y - g) < 0.02 && F.post.sink > 0 && F.post.sink <= DRIFT_MAX, `${k}: a post on the sand`)
      // any branch leg over a post passes high over it
      assert.ok(legDistance(branch, p.x, p.z) > 0.5 || top < config.branch.height - 0.5)
    }
    // the gate machine and its jester: outside the ring, clear of the crystals, off every beam
    const gm = fc.machine
    for (const b of gm.blockers) {
      assert.ok(Math.hypot(b.x - fc.center.x, b.z - fc.center.z) - b.r > F.radius + F.keep - 0.05, `${k}: its gate machine outside the fence`)
      for (const c of clusters) assert.ok(Math.hypot(c.x - b.x, c.z - b.z) > config.crystals.spread + b.r + 0.3, `${k}: its gate machine clear of the crystals`)
    }
    assert.ok(legDistance(beamLegs(), fc.dwarf.x, fc.dwarf.z) > F.clearLoop && legDistance(beamLegs(), fc.stool.x, fc.stool.z) > F.clearLoop, `${k}: the little jester never in the held loop`)
    assert.ok(Math.hypot(fc.dwarf.x - fc.center.x, fc.dwarf.z - fc.center.z) > F.radius + 0.3, `${k}: he stands outside`)
  }
  // the stones: the Run Stone inside First Words' fence, the Wing Stone inside The Vault's (reachable once open: through the arch)
  const rs = runStoneLayout(lays)
  const ws = wingStoneLayout(lays)
  assert.ok(Math.hypot(rs.plate.x - fenceAt('W').center.x, rs.plate.z - fenceAt('W').center.z) < F.radius - 1.5, 'the Run Stone and its plate inside First Words\' fence')
  assert.ok(Math.hypot(ws.center.x - fenceAt('V').center.x, ws.center.z - fenceAt('V').center.z) < F.radius - 1.5, "the Wing Stone inside The Vault's fence")
  assert.ok(F.arch.width >= 1.5, 'the arch wide enough to walk through')
  // Light Jars: the glass rods to Addresses pass between its fence's posts, under its strands
  const rods = lays.stops.Y.rodPath
  for (const p of fenceAt('J').posts) for (let i = 0; i + 1 < rods.length; i++) assert.ok(legDistance([{ ax: rods[i].x, az: rods[i].z, bx: rods[i + 1].x, bz: rods[i + 1].z }], p.x, p.z) > 0.5)
  assert.ok(config.addresses.rodY < F.strands[0] - 0.15, 'the rods run under the lowest strand')
})

// a progress with every fenced sector open (new) and its gate still shut
async function shutGates() {
  const { freshProgress, unlockAll } = await import('../src/progress/progress.js')
  return unlockAll(freshProgress())
}

test('the keep outs: you (walking and flying), the rabbit, the big jester, map jumps, map flights and the walkthrough never end inside a shut fence; once open, all can go in', async () => {
  const { FENCED, fenceAt, fenceBlockers, outsideFences } = await import('../src/levels/gates/fences.js')
  const { openFence } = await import('../src/progress/progress.js')
  const { createWalker, stepWalker, flightTo } = await import('../src/engine/fly.js')
  const { freeSpot } = await import('../src/sectors/jump.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { makeSectors } = await import('../src/sectors/sectors.js')
  const { createRabbit, createJester, stepRabbit, stepJester } = await import('../src/world/critters.js')
  const F = config.fences
  const p = await shutGates()
  const obs = allObstacles()
  const sectors = makeSectors()
  const ringOf = (k) => fenceAt(k).closed
  const inside = (k, x, z) => Math.hypot(x - ringOf(k).x, z - ringOf(k).z) < ringOf(k).r - 1e-6
  for (const k of FENCED) {
    const fc = fenceAt(k)
    const bl = [...fenceBlockers(p), ...obs]
    // you walk straight at its middle from outside the arch, then fly at it: pushed round the ring every frame
    for (const fly of [0, 1]) {
      const w = createWalker(fc.stand.x, fc.stand.z)
      w.yaw = Math.atan2(-(fc.center.x - w.x), -(fc.center.z - w.z))
      w.fly = fly
      w.hold = fly
      w.jump = fly
      for (let i = 0; i < 600; i++) {
        w.dt = 1 / 60
        stepWalker(w, { f: true }, bl)
        assert.ok(!inside(k, w.x, w.z), `${k}: ${fly ? 'flying' : 'walking'} you stay out (frame ${i})`)
      }
      if (fly) assert.ok(w.alt > 1, 'flying, high over the sand')
    }
    // a map jump at its middle lands outside its arch (and free); a flight to its sector too
    const o = outsideFences(p, fc.center.x, fc.center.z, config.dev.jumpClearance)
    const j = freeSpot(o.x, o.z, [...obs, ...fenceBlockers(p)])
    assert.ok(!inside(k, j.x, j.z) && Math.hypot(j.x - fc.stand.x, j.z - fc.stand.z) < 1.5, `${k}: a jump lands outside the arch`)
    const s = { ...sectors.find((x) => x.id === fc.id), state: 'new' }
    const fl = flightTo(0, 10, 0, s, obs, p)
    assert.ok(fl && !inside(k, fl.tx, fl.tz), `${k}: a flight lands outside`)
    // open: a jump to its middle stays inside, a flight lands by its machine
    const q = openFence(p, k)
    const o2 = outsideFences(q, fc.center.x + 3, fc.center.z, 0)
    assert.ok(Math.hypot(o2.x - fc.center.x - 3, o2.z - fc.center.z) < 1e-9, `${k}: once open, a jump goes in`)
    const fl2 = flightTo(0, 10, 0, s, obs, q)
    assert.ok(Math.hypot(fl2.tx - fc.center.x, fl2.tz - fc.center.z) < F.radius, `${k}: once open, a flight lands inside`)
    // ...and you can walk in through the arch
    const w = createWalker(fc.stand.x, fc.stand.z)
    w.yaw = Math.atan2(-(fc.center.x - w.x), -(fc.center.z - w.z))
    const bq = [...fenceBlockers(q), ...obs]
    for (let i = 0; i < 240; i++) {
      w.dt = 1 / 60
      stepWalker(w, { f: true }, bq)
    }
    assert.ok(Math.hypot(w.x - fc.center.x, w.z - fc.center.z) < F.radius - 1, `${k}: once open you walk in through its arch`)
  }
  // the rabbit and the big jester, you walking round a shut fence: never inside it
  const fc = fenceAt('H')
  const bl = [...fenceBlockers(p), ...obs]
  const r = createRabbit(fc.stand.x, fc.stand.z)
  const jj = createJester()
  for (let i = 0; i < 60 * 90; i++) {
    const t = i / 60
    const a = t * 0.25
    const px = fc.center.x + Math.sin(a) * 11
    const pz = fc.center.z + Math.cos(a) * 11
    for (const c of [r, jj]) {
      c.dt = 1 / 60
      c.now = t
      c.px = px
      c.pz = pz
      c.pyaw = -a
    }
    r.alt = 0
    r.eyeX = px
    r.eyeZ = pz
    r.lookX = px + Math.cos(a) * 7
    r.lookZ = pz - Math.sin(a) * 7
    stepRabbit(r, bl)
    stepJester(jj, bl)
    if (r.shown === 1) assert.ok(!inside('H', r.x, r.z), `the rabbit stays out (${t.toFixed(1)} s)`)
    if (jj.shown === 1) assert.ok(!inside('H', jj.x, jj.z), `the jester stays out (${t.toFixed(1)} s)`)
  }
})

test('the walkthrough: 48 steps, each gate just before its lesson; from a fresh game to won, every standing spot outside every shut fence, the held loop home and locked after every step; from a version 10 save it carries on from the right step', async () => {
  const { STEPS, runNextStep, nextStep, stepLabel } = await import('../src/dev/walkthrough.js')
  const { FENCED, fenceAt, fenceClosed } = await import('../src/levels/gates/fences.js')
  const { freshProgress, serialize, parseSave } = await import('../src/progress/progress.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { doNextStep } = await import('../src/dev/nextStep.js')
  const { getProgress, resetProgress } = await import('../src/progress/store.js')
  const { machine, stepMachine, syncMachine } = await import('../src/levels/act1.js')
  const { endsIn } = await import('../src/beam/beam.js')
  assert.equal(STEPS.length, 48)
  for (const k of FENCED) {
    const i = STEPS.findIndex((s) => s.fence === k)
    assert.ok(i > 0 && STEPS[i + 1].key === k, `${k}'s gate is the step just before its lesson`)
  }
  assert.equal(stepLabel(STEPS[6]), "step 7 of 48: Honeycomb's gate")
  // every standing spot is outside every shut fence (as the progress has it then)
  const obs = allObstacles()
  let p = freshProgress()
  for (let i = 0; i < STEPS.length; i++) {
    const before = p
    const r = runNextStep(p, obs)
    assert.equal(r.step.n, i + 1)
    for (const k of FENCED) {
      if (!fenceClosed(before, k)) continue
      const c = fenceAt(k).closed
      assert.ok(Math.hypot(r.stand.x - c.x, r.stand.z - c.z) > c.r, `step ${i + 1} (${r.step.name}): not inside ${k}'s shut fence`)
    }
    if (r.step.fence) {
      assert.ok(!fenceClosed(r.p, r.step.fence), `${r.step.name}: its fence open after`)
      const fc = fenceAt(r.step.fence)
      assert.ok(Math.hypot(r.stand.x - fc.center.x, r.stand.z - fc.center.z) > fc.radius + 1, 'it stands you outside the arch...')
    }
    p = r.p
  }
  assert.equal(nextStep(p), null)
  assert.ok(p.gate.won && FENCED.every((k) => p.fences[k].open))
  // the 3D side's own path (the next step button): the held loop home and locked after every one of the 48
  resetProgress()
  for (let n = 1; n <= 48; n++) {
    const s = doNextStep()
    assert.equal(s?.n, n)
    syncMachine(machine, getProgress())
    for (let f = 0; f < 3; f++) {
      machine.dt = 1 / 60
      stepMachine(machine)
    }
    if (getProgress().act1.loop) assert.ok(machine.locked && endsIn(machine.trace, 'switchboard'), `step ${n}: the loop home and locked`)
  }
  assert.equal(machine.reaimed, 0)
  resetProgress()
  // a version 10 save (Run 19's shape: no fences) made after Ring Lock L: its solved sectors' gates open; it carries on at The Abacus' gate
  let q = freshProgress()
  while (!q.sectors[5].state.startsWith('sol')) q = runNextStep(q, obs).p
  const old = JSON.parse(serialize(q))
  delete old.fences
  old.v = 10
  old.codex = old.codex.filter((c) => !c.startsWith('gate-'))
  const back = parseSave(JSON.stringify(old))
  assert.ok(back && back.v === config.save.version, 'a version 10 save loads')
  assert.ok(back.fences.H.open && back.fences.W.open, 'the gates of its solved sectors are open')
  assert.ok(['A', 'V', 'G', 'N', 'J', 'Lp'].every((k) => !back.fences[k].open), "the others' are shut")
  assert.equal(nextStep(back).name, "The Abacus' gate")
  assert.deepEqual(back.sectors, q.sectors)
  // older ones still start fresh; a version 11 save keeps every gate as left
  assert.equal(parseSave(JSON.stringify({ ...old, v: 9 })), null)
  const kept = parseSave(serialize({ ...q, fences: { ...q.fences, A: { open: false, set: 5 } } }))
  assert.deepEqual(kept.fences.A, { open: false, set: 5 })
  assert.equal(parseSave(serialize({ ...q, fences: { ...q.fences, A: { open: false, set: 99 } } })), null, 'a bad setting starts fresh')
})

test("the gates' hints: the rabbit's at a fenced sector are about its gate machine (a nudge, then stronger), never its numbers, settings or orientations; listed in TEST_GUIDE.md", async () => {
  const { GATE_HINTS, hintFor, HINTS } = await import('../src/progress/hints.js')
  const { STEPS } = await import('../src/dev/walkthrough.js')
  const { FENCED, fenceAt } = await import('../src/levels/gates/fences.js')
  const { PUZZLES } = await import('../src/levels/gates/index.js')
  const guide = readFileSync(new URL('../TEST_GUIDE.md', import.meta.url), 'utf8')
  const p = await shutGates()
  for (const k of FENCED) {
    const h = GATE_HINTS[k]
    assert.equal(HINTS[STEPS.findIndex((s) => s.fence === k)], h)
    for (const lv of ['nudge', 'strong']) {
      const s = h[lv]
      assert.ok(!/\d/.test(s), `${k} ${lv}: no digits`)
      assert.ok(!/\b(parallel|series|left|right|up|down|clockwise|ohms?|volts?|amps?)\b/i.test(s), `${k} ${lv}: no settings or orientations: ${s}`)
      for (const n of [PUZZLES[k].TARGET, PUZZLES[k].STRENGTH, PUZZLES[k].BEAT]) if (n != null) assert.ok(!s.includes(String(n)))
      assert.ok(guide.includes(s), `${k} ${lv} in TEST_GUIDE.md section 7b`)
    }
    // at the fenced sector, by its gate machine: its own hints, a nudge then stronger
    const fc = fenceAt(k)
    const seen = new Map()
    const a = hintFor(p, fc.stand.x, fc.stand.z, seen)
    const b = hintFor(p, fc.stand.x, fc.stand.z, seen)
    assert.equal(a.text, h.nudge, `${k}: the nudge at its gate`)
    assert.equal(b.text, h.strong)
  }
})

test('the Codex: an entry for each gate on its act\'s page just after its lesson ("???" until solved), with its circuit drawing; the cheat sheet gains one circuits table and stays one page', async () => {
  const { GATE_ENTRIES, codexPages } = await import('../src/progress/codex.js')
  const { TABLES, cheatSheet } = await import('../src/progress/cheatSheet.js')
  const { openFence, freshProgress } = await import('../src/progress/progress.js')
  assert.equal(GATE_ENTRIES.length, 8)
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

test('the heap check: the new frame code (the little jesters walking and posing, every fence\'s look, every gate machine\'s look)', async (t) => {
  const { FENCED, fenceAt } = await import('../src/levels/gates/fences.js')
  const { createFenceLook, stepFenceLook } = await import('../src/levels/gates/fenceLook.js')
  const { createGateLook, setGateReading, stepGateLook } = await import('../src/levels/gates/look.js')
  const { PUZZLES } = await import('../src/levels/gates/index.js')
  const { createDwarf, dwarfPose, stepDwarf } = await import('../src/world/dwarves.js')
  const { POSE } = await import('../src/world/critters.js')
  const { newPieces } = await import('../src/levels/pieces.js')
  const fs = FENCED.map((k, i) => {
    const fc = fenceAt(k)
    const d = createDwarf(fc, config.dwarves.styles[k])
    const look = createFenceLook(newPieces(), fc.spans, false)
    const g = createGateLook(k, newPieces())
    setGateReading(g, i % 2 ? PUZZLES[k].ANSWER : PUZZLES[k].START, true)
    return { fc, d, pose: new Float32Array(POSE.length), look, g }
  })
  const alloc = measure((i) => {
    const tt = i / 60
    for (let k = 0; k < fs.length; k++) {
      const f = fs[k]
      const d = f.d
      d.px = f.fc.center.x + Math.sin(tt * 0.3) * 14
      d.pz = f.fc.center.z + Math.cos(tt * 0.3) * 14
      d.now = tt
      d.dt = 1 / 60
      d.open = tt > 400 + k * 30 ? 1 : 0 // (each in turn bows, steps aside and sits)
      stepDwarf(d)
      dwarfPose(d, f.pose)
      f.look.now = tt
      f.look.open = d.open
      stepFenceLook(f.look)
      f.g.now = tt
      f.g.dt = 1 / 60
      stepGateLook(f.g)
    }
  }, 10000, 60000)
  assert.ok(fs.every((f) => f.d.state === 3), 'every little jester bowed and sat down')
  assert.ok(alloc < 24 * 1024, `allocated ${(alloc / 1024).toFixed(1)} kB over 10,000 frames`)
  t.diagnostic(`run 20 part B frame code: ${(alloc / 1024).toFixed(1)} kB allocated in 10,000 frames`)
})
