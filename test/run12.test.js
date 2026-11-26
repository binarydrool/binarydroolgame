// RUN 12: Act 4, lessons 17 to 22 (Doors, Poppy Field, Truth Stones, One
// Crystal, Half Adder, Full Adder). A solver for each level (each answer
// the only one), the branch's new legs clear and live stop by stop to The
// Cipher's receiver, the held loop still home with every machine standing,
// the unlock graph, every piece on the sand, the save (version 6) and the
// heap check over the new frame code.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import v8 from 'node:v8'
import vm from 'node:vm'
import config from '../src/game.config.js'
import { makeSectors } from '../src/sectors/sectors.js'
import { groundAt } from '../src/world/ground.js'
import { createTrace, endsIn, makeShape, traceBeam } from '../src/beam/beam.js'
import { applySettings, makeSpine } from '../src/beam/spine.js'
import { BRANCH_IDS, LAST, RUN11, RUN12, STOPS, branchLayouts, branchLegs, endStop, makeBranch, setOpen } from '../src/beam/branch.js'
import { beamLegs, legDistance } from '../src/beam/legs.js'
import { AIMED, HIT_HOME, createMachine, stepMachine, syncMachine } from '../src/levels/act1.js'
import { BRANCH_LANDED, LEVELS, createBranchMachine, skipToAct4, solveLevel, stepBranch, syncBranch } from '../src/levels/act2.js'
import { UNLOCK_GRAPH, freshAct2, freshProgress, parseSave, serialize } from '../src/progress/progress.js'
import { AND, GATE_TABLES, OR, tableOf, tableText } from '../src/levels/logic.js'
import * as Dr from '../src/levels/doors.js'
import * as Pp from '../src/levels/poppyField.js'
import * as Ts from '../src/levels/truthStones.js'
import * as On from '../src/levels/oneCrystal.js'
import * as Ha from '../src/levels/halfAdder.js'
import * as Fa from '../src/levels/fullAdder.js'
import { REAL, SHAPES } from '../src/levels/shapes.js'
import { crystalPlan } from '../src/world/crystals.js'
import { allBeamLegs } from '../src/beam/legs.js'

const sectors = makeSectors()
const lays = branchLayouts()
const bin = (s) => parseInt(s, 2)

test('the gates read off their truth tables (00, 01, 10, 11 left to right)', () => {
  assert.deepEqual(GATE_TABLES.map(tableText), ['0001', '0111', '0110', '1110', '1000', '1001'])
  assert.equal(tableOf((a) => 1 - a), bin('1100'), 'NOT A')
  assert.equal(new Set(GATE_TABLES).size, 6, 'the six crystals all differ')
})

test('Doors: the 8 crystal settings make 8 different functions; only A clear, B NOT, join AND makes 0010', () => {
  const tables = Array.from({ length: 8 }, (_, v) => Dr.tableOfSetting(v))
  assert.equal(new Set(tables).size, 8, 'all 8 functions differ')
  const makes = tables.flatMap((t, v) => (t === Dr.TARGET ? [v] : []))
  assert.deepEqual(makes, [Dr.GOAL])
  assert.equal(Dr.notA(Dr.GOAL), 0)
  assert.equal(Dr.notB(Dr.GOAL), 1)
  assert.equal(Dr.joinOf(Dr.GOAL), Dr.AND)
  assert.equal(Dr.TARGET, bin('0010'), 'lit only for A 1, B 0')
  assert.notEqual(Dr.tableOfSetting(Dr.START), Dr.TARGET)
  // clicking: the start, then B's crystal and the join: it completes then, and only then
  let s = Dr.createDoors()
  let r = Dr.turnDoors(s, 1)
  assert.ok(!r.events.includes('match'))
  r = Dr.turnDoors(r.state, 2)
  assert.ok(r.events.includes('match') && r.state.solved && r.state.value === Dr.GOAL)
  // the demo gates' rods: the AND and OR outputs follow their inputs every beat
  const fx = Dr.createDoorsFx(Dr.START)
  for (let k = 0; k < 4; k++) {
    fx.now = (k + 0.5) * config.act4.beat
    Dr.stepDoorsFx(fx, Dr.START)
    const sel = fx.sel[0]
    const a = k >> 1
    const b = k & 1
    assert.equal((sel >> 4) & 1, a & b, 'AND')
    assert.equal((sel >> 7) & 1, a | b, 'OR')
    assert.equal((sel >> 1) & 1, 1 - a, 'NOT')
    assert.equal(fx.sel[4], k, 'the combination steps one a beat')
  }
})

test('Poppy Field: the 3 by 4 flip matrix is invertible; exactly 1 of the 4096 press sets lights all 12 (row 1 col 1, row 1 col 4, row 2 col 3, row 3 col 2, row 3 col 4)', () => {
  const seen = new Set()
  for (let m = 0; m < 4096; m++) seen.add(Pp.afterPresses(0, m))
  assert.equal(seen.size, 4096, 'invertible: every press set makes its own field')
  const works = []
  for (let m = 0; m < 4096; m++) if (Pp.afterPresses(Pp.START, m) === Pp.ALL) works.push(m)
  assert.equal(works.length, 1)
  const set = Pp.ANSWER.reduce((m, [r, c]) => m | Pp.bitOf(r, c), 0)
  assert.equal(works[0], set)
  assert.equal(Pp.START, Pp.bitOf(0, 2) | Pp.bitOf(1, 1), 'only row 1 col 3 and row 2 col 2 lit')
  // pressed in any order it completes on the last press; pressing twice cancels
  let s = Pp.createPoppies()
  let ev = []
  for (const [r, c] of [...Pp.ANSWER].reverse()) ({ state: s, events: ev } = Pp.pressPoppy(s, r * Pp.COLS + c))
  assert.ok(ev.includes('match') && s.solved)
  const t = Pp.pressPoppy(Pp.pressPoppy(Pp.createPoppies(), 5).state, 5).state
  assert.equal(t.lit, Pp.START, 'flipping twice is never flipping')
  // the demo bed: lit after its first press, dark again after the second
  const B = config.act4.beat
  assert.deepEqual([0.5, 1.5, 2.5, 3.5].map((n) => Pp.demoLit(n * B)), [true, true, false, false])
  assert.deepEqual([0.5, 2.5].map((n) => Pp.demoArm(n * B)), [0, 1])
})

test('Truth Stones: left XOR, middle NOR, right AND; only 1 of the 216 cradle settings opens the door', () => {
  let opens = 0
  for (let c = 0; c < Ts.CRADLES; c++) if (Ts.opens(c)) opens++
  assert.equal(opens, 1)
  assert.ok(Ts.opens(Ts.GOAL))
  assert.deepEqual([0, 1, 2].map((i) => Ts.cradleOf(Ts.GOAL, i)), Ts.HIDDEN)
  assert.ok(!Ts.opens(Ts.START_CRADLES))
  // reading each stone like a player: try all 4 lever pairs, find the one crystal whose table matches
  for (let i = 0; i < 3; i++) {
    let t = 0
    for (let k = 0; k < 4; k++) {
      const v = ((k >> 1) << (5 - 2 * i)) | ((k & 1) << (4 - 2 * i))
      t |= Ts.stoneOut(v, i) << (3 - k)
    }
    const kinds = GATE_TABLES.flatMap((g, n) => (g === t ? [n] : []))
    assert.deepEqual(kinds, [Ts.HIDDEN[i]], `stone ${i} reads as one crystal`)
  }
  // turning the cradles to it by clicks: it completes on the last
  let s = Ts.createTruth()
  let ev = []
  for (let i = 0; i < 3; i++) while (Ts.cradleOf(s.cradles, i) !== Ts.HIDDEN[i]) ({ state: s, events: ev } = Ts.workTruth(s, Ts.PICK_CRADLE + i))
  assert.ok(ev.includes('match') && s.solved)
})

test('One Crystal: every crystal a NAND; each board has exactly one wiring (feeds unordered) that makes its target', () => {
  const nBoard = On.BOARDS.length
  for (let b = 0; b < nBoard; b++) {
    const feeds = On.FEEDS.map((f, i) => ({ ...f, i })).filter((f) => f.b === b)
    const wirings = new Set()
    const count = feeds.reduce((n, f) => n * f.sources.length, 1)
    for (let w = 0; w < count; w++) {
      let v = On.START
      let rest = w
      for (const f of feeds) {
        v = On.withFeed(v, f.i, rest % f.sources.length)
        rest = Math.floor(rest / f.sources.length)
      }
      if (!On.boardRight(v, b)) continue
      // the wiring as unordered pairs of sources, crystal by crystal
      const key = On.BOARDS[b].crystals.map((_, c) => feeds.filter((f) => f.c === c).map((f) => f.sources[On.feedOf(v, f.i)]).sort().join('')).join('|')
      wirings.add(key)
    }
    assert.equal(wirings.size, 1, `board ${b}: ${[...wirings].join(', ')}`)
  }
  assert.ok(On.allRight(On.GOAL))
  assert.ok(!On.allRight(On.START) && [0, 1, 2].every((b) => !On.boardRight(On.START, b)), 'no board starts right')
  assert.deepEqual([0, 1, 2].map((b) => tableText(On.boardTable(On.GOAL, b))), ['1100', '0001', '0111'])
  // turning feeds by clicks reaches it: it completes on the last
  let s = On.createOneCrystal()
  let ev = []
  for (let f = 0; f < On.FEEDS.length; f++) while (On.feedOf(s.value, f) !== On.feedOf(On.GOAL, f)) ({ state: s, events: ev } = On.turnFeed(s, f))
  assert.ok(ev.includes('match') && s.solved)
})

test('Half Adder: only SUM XOR and CARRY AND of the 16 settings reads 0+0 = 00, 0+1 = 01, 1+0 = 01, 1+1 = 10', () => {
  const works = []
  for (let v = 0; v < 16; v++) if (Ha.works(v)) works.push(v)
  assert.deepEqual(works, [Ha.GOAL])
  assert.deepEqual([[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => Ha.pairOf(Ha.GOAL, a, b).toString(2).padStart(2, '0')), ['00', '01', '01', '10'])
  // (Run 13) it starts SUM AND, CARRY OR: neither socket starts right
  assert.equal(Ha.sumGate(Ha.START), AND)
  assert.equal(Ha.carryGate(Ha.START), OR)
  let s = Ha.createHalfAdder()
  let ev = []
  ;({ state: s } = Ha.turnSocket(s, Ha.SUM))
  ;({ state: s } = Ha.turnSocket(s, Ha.SUM))
  assert.ok(!s.solved, 'the sum right alone is not enough')
  for (let i = 0; i < 3; i++) ({ state: s, events: ev } = Ha.turnSocket(s, Ha.CARRY))
  assert.ok(ev.includes('match') && s.solved, 'sum AND → OR → XOR, carry OR → XOR → NAND → AND')
})

test('Full Adder: 1011 + 0110 reads 10001; of the 2048 settings only every carry gate OR with all three mirrors linked makes all three sums right', () => {
  assert.equal(Fa.SETTINGS, 2048)
  const works = []
  for (let v = 0; v < Fa.SETTINGS; v++) if (Fa.works(v)) works.push(v)
  assert.deepEqual(works, [Fa.GOAL])
  for (let i = 0; i < 4; i++) assert.equal(Fa.CHOICES[Fa.socketOf(Fa.GOAL, i)], 1, 'OR')
  for (let i = 0; i < 3; i++) assert.equal(Fa.linked(Fa.GOAL, i), 1)
  assert.equal(Fa.addUp(Fa.GOAL, bin('1011'), bin('0110')), bin('10001'))
  assert.deepEqual(Fa.SUMS.map(([a, b]) => Fa.addUp(Fa.GOAL, a, b)), Fa.SUMS.map(([a, b]) => a + b))
  assert.ok(!Fa.works(Fa.START))
  // clicking every part once is not the answer (the sockets start mixed)
  let s = Fa.createFullAdder()
  let ev = []
  for (let i = 0; i < 7; i++) ({ state: s, events: ev } = Fa.workFullAdder(s, i))
  assert.ok(!s.solved)
  // turning each socket round to OR and linking every mirror is
  s = Fa.createFullAdder()
  for (let i = 0; i < 4; i++) while (Fa.CHOICES[Fa.socketOf(s.value, i)] !== 1) ({ state: s, events: ev } = Fa.workFullAdder(s, i))
  for (let i = 0; i < 3; i++) ({ state: s, events: ev } = Fa.workFullAdder(s, Fa.PICK_MIRROR + i))
  assert.ok(ev.includes('match') && s.solved && s.value === Fa.GOAL)
})

test("the branch through Act 4: each stop opens on to the next receiver, to The Cipher's; every new leg clear of the Gate, other pads, machines, lanterns, crystals and Act 1's legs", () => {
  const b = makeBranch()
  const tr = createTrace(config.branch.maxLegs)
  for (const key of [...RUN12, 'Q']) { // (Run 13: The Cipher's machine stands where its placeholder receiver was)
    const k = STOPS.indexOf(key)
    for (let i = 0; i < STOPS.length; i++) setOpen(b, i, i < k)
    traceBeam(b.world, b.laser, tr)
    assert.equal(STOPS[endStop(b, tr)], key, `with ${k} stops open it ends at ${key}'s receiver`)
    assert.equal(tr.n, k + 1)
  }
  assert.equal(STOPS.indexOf('Q'), 18, '19 stops to The Cipher (Run 13 goes on: test/run13.test.js)')
  assert.ok(config.branch.maxLegs >= STOPS.length)
  assert.deepEqual(RUN12.map((k) => BRANCH_IDS[k]), [19, 20, 21, 22, 23, 6])
  assert.equal(BRANCH_IDS.Q, 7, 'The Cipher (Ring 1 slice 7)')
  const legs = branchLegs().slice(0, STOPS.indexOf('Q') + 1)
  assert.equal(legs.length, STOPS.indexOf('Q') + 1)
  const act1 = beamLegs()
  const { crystals } = crystalPlan(sectors, allBeamLegs())
  const all = STOPS.map((k) => ({ k, lay: lays.stops[k] }))
  for (let n = STOPS.indexOf('G'); n < legs.length; n++) {
    const g = legs[n]
    assert.ok(legDistance([g], 0, 0) > 90, `leg ${n} far from the Gate`)
    const own = [STOPS[n - 1], STOPS[n]]
    for (const { k, lay } of all) {
      if (own.includes(k)) continue
      for (const p of [...(lay.blockers ?? []), ...(lay.lanterns ?? [])]) assert.ok(legDistance([g], p.x, p.z) > 3, `leg ${n} (${own.join(' to ')}) clear of ${k}`)
    }
    for (const c of crystals) assert.ok(legDistance([g], c.x, c.z) > 3 || Math.hypot(c.x - g.bx, c.z - g.bz) < 14 || Math.hypot(c.x - g.ax, c.z - g.az) < 14, `leg ${n} clear of a crystal`)
    for (const s of sectors) {
      if (s.ring === 0) continue
      const ends = Math.hypot(g.ax - s.center.x, g.az - s.center.z) < 9 || Math.hypot(g.bx - s.center.x, g.bz - s.center.z) < 9
      if (!ends) assert.ok(legDistance([g], s.center.x, s.center.z) > config.world.sand.padRadius, `leg ${n} keeps off sector ${s.id}'s pad`)
    }
    // never over an Act 1 leg
    for (let i = 0; i <= 200; i++) {
      const x = g.ax + ((g.bx - g.ax) * i) / 200
      const z = g.az + ((g.bz - g.az) * i) / 200
      assert.ok(legDistance(act1, x, z) > 2, `leg ${n} never crosses an Act 1 leg`)
    }
  }
  // crystals stay out of every leg anyway (they are planned round them)
  for (const c of crystals) assert.ok(legDistance(legs, c.x, c.z) >= config.crystals.beamClear + c.r - 1e-9)
  // where a new leg crosses an older branch leg in plan, light passes light, and nothing stands within 2 m
  const first = STOPS.indexOf('G')
  const crossings = []
  const cross = (p, q) => {
    const d = (p.bx - p.ax) * (q.bz - q.az) - (p.bz - p.az) * (q.bx - q.ax)
    if (Math.abs(d) < 1e-9) return null
    const t = ((q.ax - p.ax) * (q.bz - q.az) - (q.az - p.az) * (q.bx - q.ax)) / d
    const u = ((q.ax - p.ax) * (p.bz - p.az) - (q.az - p.az) * (p.bx - p.ax)) / d
    return t > 0.02 && t < 0.98 && u > 0.02 && u < 0.98 ? { x: p.ax + (p.bx - p.ax) * t, z: p.az + (p.bz - p.az) * t } : null
  }
  for (let n = first; n < legs.length; n++) for (let m = 0; m < n - 1; m++) {
    const c = cross(legs[n], legs[m])
    if (!c) continue
    crossings.push(c)
    for (const k of STOPS) for (const bl of [...lays.stops[k].blockers, ...(lays.stops[k].lanterns ?? [])]) assert.ok(Math.hypot(bl.x - c.x, bl.z - c.z) > (bl.r ?? 0.3) + 2, `nothing stands at the crossing of legs ${n} and ${m}`)
  }
  assert.equal(crossings.length, 1, 'Half Adder to Full Adder crosses Mirror Rails to The Multiplier, once')
  // Truth Stones (due south, beyond the Pulley): clear of A's backstop and every Act 1 leg
  const S = lays.stops.S
  for (const p of [...S.foot, S.mirror, ...S.lanterns]) assert.ok(legDistance(act1, p.x, p.z) > 30, 'Truth Stones far off the loop')
  const backstop = Math.max(...act1.map((g) => Math.max(g.az, g.bz)))
  assert.ok(S.center.z - backstop > 35, 'well beyond the Pulley\'s backstop')
  // every Act 4 machine, its lanterns and its pieces on the sand (within 2 cm)
  for (const k of RUN12) {
    const lay = lays.stops[k]
    for (const f of lay.foot) assert.ok(Math.abs(groundAt(f.x, f.z) - lay.center.y) < 0.02, `${k}: on the sand`)
    for (const l of lay.lanterns ?? []) {
      for (const f of l.foot) assert.ok(Math.abs(groundAt(f.x, f.z) - l.y) < 0.02, `${k}: a lantern on the sand`)
      assert.ok(legDistance(legs, l.x, l.z) > 0.6, `${k}: a lantern clear of the branch`)
    }
  }
})

test('the held loop, traced with every machine standing, still comes home and stays locked with all of Act 4 solved', () => {
  const spine = makeSpine()
  applySettings(spine, AIMED)
  const posts = STOPS.flatMap((k) => lays.stops[k].blockers.map((b) => makeShape({ id: `${k} post`, kind: 'circle', x: b.x, z: b.z, r: b.r, y0: 0, y1: 3.8 })))
  const act1Ids = new Set([...spine.world.blockers.map((x) => x.id), spine.board.id])
  const bodies = makeBranch().world.blockers.filter((x) => !act1Ids.has(x.id))
  const world = { ...spine.world, blockers: [...spine.world.blockers, ...posts, ...bodies] }
  const tr = traceBeam(world, spine.laser, createTrace(config.beam.maxBounces))
  assert.ok(endsIn(tr, 'switchboard'), `the loop still comes home (it ends at ${tr.end?.id})`)
  let p = skipToAct4(freshProgress())
  for (const k of RUN12) p = solveLevel(p, k)
  const m = createMachine()
  syncMachine(m, p)
  m.dt = 1 / 60
  for (let i = 0; i < 120; i++) stepMachine(m)
  assert.ok(m.locked && (m.hits & HIT_HOME) !== 0 && m.red === 1)
})

test('the live branch through Act 4: skip to Act 4 lands it on Doors (3 gems); each solve opens the next sector and the branch lands there, to The Cipher; the unlock graph', () => {
  let p = skipToAct4(freshProgress())
  assert.ok(RUN11.every((k) => p.sectors[LEVELS[k].sector].state === 'solved'))
  assert.equal(p.sectors[BRANCH_IDS.G].state, 'new', 'the branch at Doors')
  assert.equal(p.gems, 3)
  const m = createBranchMachine()
  syncBranch(m, p, true)
  assert.equal(STOPS[m.endStop], 'G')
  m.dt = 1 / 60
  const run = (seconds) => {
    let landed = -1
    for (let i = 0; i < seconds * 60; i++) if (stepBranch(m) === BRANCH_LANDED) landed = m.endStop
    return landed
  }
  const graph = []
  for (const key of RUN12) {
    p = solveLevel(p, key)
    assert.equal(p.sectors[LEVELS[key].sector].state, 'solved')
    assert.ok(p.codex.includes(LEVELS[key].codex))
    const next = STOPS[STOPS.indexOf(key) + 1]
    assert.equal(p.sectors[BRANCH_IDS[next]].state, 'new', `${key} opens ${next}`)
    graph.push(BRANCH_IDS[next])
    syncBranch(m, p)
    assert.equal(run(config.branch.turnSeconds + 8), STOPS.indexOf(next), `the branch reaches on to ${next}'s receiver`)
  }
  assert.deepEqual(graph, [20, 21, 22, 23, 6, 7])
  assert.deepEqual([12, 19, 20, 21, 22, 23, 6].map((id) => UNLOCK_GRAPH[id][0]), [19, 20, 21, 22, 23, 6, 7])
  assert.equal(p.gems, 3, 'no gems in Act 4 before Ring Lock V')
  assert.deepEqual(
    { g: p.act2.doors, p: p.act2.poppy, s: p.act2.truthCradles, n: p.act2.oneCrystal, c: p.act2.halfAdder, f: p.act2.fullAdder },
    { g: Dr.GOAL, p: Pp.ALL, s: Ts.GOAL, n: On.GOAL, c: Ha.GOAL, f: Fa.GOAL },
  )
  assert.equal(LEVELS.G.text, 'You just built logic out of light: NOT flips it, AND needs both, OR needs either.')
  assert.equal(LEVELS.F.text, 'You just chained adders: each carry runs on to the next, the way a computer adds.')
})

test('the save (version 6 on) keeps every Act 4 machine; an older save starts fresh; the holograms are the real shapes', () => {
  assert.ok(config.save.version >= 6) // (Run 13: version 7, test/run13.test.js)
  const p0 = freshProgress()
  assert.equal(p0.act2.poppy, Pp.START)
  assert.equal(p0.act2.oneCrystal, On.START)
  const p = { ...p0, act2: { ...freshAct2(), doors: 5, poppy: 4095, truthLevers: 42, truthCradles: 96, oneCrystal: 9000, halfAdder: 9, fullAdder: 2047 } }
  assert.deepEqual(parseSave(serialize(p)).act2, p.act2)
  assert.equal(parseSave(serialize({ ...p, v: 5 })), null, 'a Run 11 save starts fresh')
  assert.equal(parseSave(serialize({ ...p, v: 6 })), null, '(Run 13) a Run 12 save starts fresh too')
  for (const bad of [{ doors: 8 }, { poppy: 4096 }, { truthLevers: 64 }, { truthCradles: 216 }, { oneCrystal: 9216 }, { halfAdder: 16 }, { fullAdder: 2048 }, { poppy: undefined }]) assert.equal(parseSave(serialize({ ...p, act2: { ...p.act2, ...bad } })), null)
  for (let l = 17; l <= 22; l++) {
    assert.ok(REAL.has(l) && SHAPES[l].length >= 6, `lesson ${l}: a real machine's shape`)
    assert.ok(SHAPES[l].some(([t, , y]) => (t === 'box' || t === 'hex') && Math.abs(y - config.branch.height) < 0.01), `lesson ${l}: its mirror at the branch's height`)
  }
})

v8.setFlagsFromString('--expose-gc')
const gc = vm.runInNewContext('gc')
// (read in chunks of 1000 frames with a collection before each, so no
// young-generation collection lands inside a reading: frame-garbage.test.js)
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
    if (alloc < best.alloc) best = { alloc, kept: h2 - h0 }
  }
  return best
}

import { writeBeam } from '../src/world/lights.js'
import { STRIPS, writeLaser } from '../src/world/laserStrips.js'

test("Run 12's frame code makes no garbage (10,000 frames): the branch through Act 4 with its near legs' light, and the six new machines' looks", (t) => {
  const m = createBranchMachine()
  let p = skipToAct4(freshProgress())
  for (const k of ['G', 'P', 'S']) p = solveLevel(p, k)
  syncBranch(m, p, true)
  m.dt = 1 / 60
  const geo = { attributes: { position: { array: new Float32Array(STRIPS * 12), needsUpdate: false }, aB: { array: new Float32Array(STRIPS * 12), needsUpdate: false } } }
  const N = lays.stops.N
  const looks = {
    dr: Dr.createDoorsFx(Dr.START),
    pp: Pp.createPoppyFx(Pp.START),
    ts: Ts.createTruthFx(0, Ts.START_CRADLES),
    on: On.createOneFx(On.START, N.feedAngles),
    ha: Ha.createHalfFx(Ha.START),
    fa: Fa.createFullFx(Fa.START),
  }
  const dt = 1 / 60
  for (const fx of Object.values(looks)) fx.dt = dt
  // (time moves by field steps, like the game's frame; no clicks: they are measured below)
  const frame = (i) => {
    m.camX = -150 + (i % 600) * 0.5 // (you walk: the light picks the legs near you)
    m.camZ = (i % 400) * 0.3
    stepBranch(m)
    writeBeam(m.trace, true, undefined, 1, m, m)
    writeLaser(geo, m.trace, 1, true, m)
    looks.dr.now += dt
    looks.dr.open = (i % 240) / 240
    Dr.stepDoorsFx(looks.dr, Dr.START)
    looks.pp.now += dt
    Pp.stepPoppyFx(looks.pp)
    looks.ts.now += dt
    looks.ts.open = (i % 300) / 300
    Ts.stepTruthFx(looks.ts, 37, Ts.START_CRADLES)
    looks.on.now += dt
    On.stepOneFx(looks.on, On.START)
    looks.ha.now += dt
    Ha.stepHalfFx(looks.ha, Ha.START)
    looks.fa.now += dt
    Fa.stepFullFx(looks.fa, Fa.START)
  }
  const r = measure(frame)
  assert.ok(r.alloc < 24 * 1024, `allocated ${(r.alloc / 1024).toFixed(1)} kB over 10,000 frames`)
  assert.ok(r.kept < 16 * 1024, `kept ${(r.kept / 1024).toFixed(1)} kB`)
  t.diagnostic(`run 12 frame code (the branch through Act 4, its near legs' light, six machines' looks): ${(r.alloc / 1024).toFixed(1)} kB allocated in 10,000 frames, ${(r.kept / 1024).toFixed(1)} kB kept`)
  // the clicks (not frame code: a click now and then runs cold, unoptimized code that boxes its numbers)
  const click = (i) => {
    if (i % 50 !== 0) return
    Dr.turnDoorsFx(looks.dr, i & 7, i % 3)
    Pp.pressPoppyFx(looks.pp, i & 4095, i % 12)
    Ts.workTruthFx(looks.ts, i & 63, Ts.START_CRADLES, i % 9)
    On.turnFeedFx(looks.on, (i * 7) % On.WIRINGS)
    Ha.turnHalfFx(looks.ha, i & 15, i & 1)
    Fa.workFullFx(looks.fa, i % 2048, i % 7)
  }
  const c = measure(click)
  t.diagnostic(`run 12 clicks: ${(c.alloc / 1024).toFixed(1)} kB for 200 rounds of six clicks (${(c.alloc / 1200).toFixed(0)} B a click)`)
})
