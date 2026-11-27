// RUN 10: Act 2's beam (the branch) and lessons 5 to 10. A solver for each
// level (Honeycomb's only byte, The Liar's one flip of 16, the DROOL tape
// decoded and typed, the L wheel, the Abacus sum, Mirror Rails' shifts),
// the branch's legs clear and live (each solve extends it to the next
// receiver), the unlock graph through Run 10, every piece on the sand, the
// save, and the heap check over the new frame code.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import v8 from 'node:v8'
import vm from 'node:vm'
import config from '../src/game.config.js'
import { makeSectors } from '../src/sectors/sectors.js'
import { groundAt } from '../src/world/ground.js'
import { createTrace, traceBeam } from '../src/beam/beam.js'
import { BRANCH_IDS, MIRRORS, OPEN_TURN, RELAYS, RUN10, STOPS, branchLayouts, branchLegs, endStop, makeBranch, prismPoint, setOpen } from '../src/beam/branch.js'
import { allBeamLegs, beamLegs, legDistance } from '../src/beam/legs.js'
import { BRANCH_LANDED, LEVELS, createBranchMachine, skipToAct2, solveLevel, stepBranch, syncBranch } from '../src/levels/act2.js'
import { freshAct2, freshProgress, lockLoop, parseSave, serialize } from '../src/progress/progress.js'
import { crystalPlan } from '../src/world/crystals.js'
import * as H from '../src/levels/honeycomb.js'
import * as Li from '../src/levels/liar.js'
import * as Wd from '../src/levels/firstWords.js'
import * as Lk from '../src/levels/ringLock.js'
import * as Ab from '../src/levels/abacus.js'
import * as Rl from '../src/levels/mirrorRails.js'
import { REAL, SHAPES } from '../src/levels/shapes.js'

const sectors = makeSectors()

test('Honeycomb: 16 cells count 0000 to 1111, and only 01001100 (4C) of all 256 lever settings solves it', () => {
  assert.deepEqual(H.cellBits(0), [0, 0, 0, 0])
  assert.deepEqual(H.cellBits(12), [1, 1, 0, 0])
  assert.deepEqual(H.cellBits(15), [1, 1, 1, 1])
  assert.equal(H.hexOf(H.GOAL), H.GOAL_TEXT)
  assert.equal(H.GOAL_TEXT, '4C')
  // the moment the levers read v (one lever flipped into it), does it complete?
  const works = []
  for (let v = 0; v < 256; v++) for (let i = 0; i < 8; i++) if (H.flipHoneycomb(H.createHoneycomb(v ^ (1 << (7 - i))), i).events.includes('match') && !works.includes(v)) works.push(v)
  assert.deepEqual(works, [0b01001100])
  // solved, the levers no longer move
  assert.equal(H.flipHoneycomb({ value: H.GOAL, solved: true }, 0).events.length, 0)
})

test('The Liar: one row and one column odd; of all 16 single flips exactly one (the liar) makes everything even; a wrong flip clacks back', () => {
  const o = Li.oddLines(Li.START)
  assert.deepEqual(o, { rows: [Li.LIAR.row], cols: [Li.LIAR.col] })
  const solves = []
  for (let i = 0; i < 16; i++) if (Li.isEven(Li.START ^ (1 << i))) solves.push(i)
  assert.deepEqual(solves, [Li.LIAR_INDEX])
  // the three examples are even in every row and column, counting their parity stones
  for (const ex of Li.EXAMPLES) assert.ok(Li.isEven(ex.grid, ex.parity))
  // a wrong flip: worse, then it clacks back after its moment; the liar's flip solves it
  const s = Li.createLiar()
  assert.equal(Li.flipLiar(s, 0, 10), 'wrong')
  assert.ok(Li.oddLines(s.grid).rows.length + Li.oddLines(s.grid).cols.length > 2, 'a wrong flip makes it worse')
  assert.equal(Li.flipLiar(s, Li.LIAR_INDEX, 10.1), '', 'one flip at a time')
  assert.equal(Li.stepLiar(s, 10 + config.liar.backSeconds - 0.01), false)
  assert.equal(Li.stepLiar(s, 10 + config.liar.backSeconds), true)
  assert.equal(s.grid, Li.START)
  assert.equal(Li.flipLiar(s, Li.LIAR_INDEX, 20), 'match')
  assert.equal(s.grid, Li.TRUTH)
})

test('First Words: the telegraph tape reads DROOL (holes = 1), and typing it on the typewriter solves it', () => {
  const holes = Wd.TAPE.map(Wd.holesOf)
  assert.deepEqual(Wd.TAPE, [68, 82, 79, 79, 76])
  assert.equal(Wd.decodeTape(holes), 'DROOL')
  let s = Wd.createWords()
  let ev = []
  for (const k of Wd.keysFor('DROX')) ({ state: s, events: ev } = Wd.pressKey(s, k))
  assert.equal(s.typed, 'DROX')
  ;({ state: s } = Wd.pressKey(s, Wd.BACK))
  for (const k of Wd.keysFor('OL')) ({ state: s, events: ev } = Wd.pressKey(s, k))
  assert.equal(s.typed, 'DROOL')
  assert.ok(ev.includes('match') && s.solved)
  // each typed letter's byte is the tape's byte (letters are numbers)
  assert.deepEqual([...s.typed].map((c) => c.charCodeAt(0)), Wd.TAPE)
  // the typewriter takes only 5 letters
  let t = Wd.createWords('ABCDE')
  assert.deepEqual(Wd.pressKey(t, 0).events, ['full'])
})

test('Ring Lock L: the Gate\'s bands read 01001100, which is L; the wheel opens only at L', () => {
  assert.equal(Lk.BAND_BYTE, '01001100')
  assert.equal(Lk.letterOfByte(Lk.BAND_BYTE), 'L')
  const opens = []
  for (let n = 1; n <= 26; n++) {
    let s = Lk.createLock()
    let ev = []
    for (let i = 0; i < n; i++) ({ state: s, events: ev } = Lk.turnLock(s, 1))
    if (ev.includes('match')) opens.push(Lk.LETTERS[s.index])
    if (s.solved) break
  }
  assert.deepEqual(opens, ['L'])
  // backward from A gets there too (15 clicks back)
  let s = Lk.createLock()
  for (let i = 0; i < 15; i++) s = Lk.turnLock(s, -1).state
  assert.ok(s.solved && Lk.LETTERS[s.index] === 'L')
})

test('The Abacus: 01011011 + 00110110 with carries is 10010001, and only that row 3 of all 256 solves it; the small adder counts', () => {
  const { sum, carries } = Ab.addBits(Ab.ROW1, Ab.ROW2)
  assert.equal(sum, Ab.ROW1 + Ab.ROW2)
  assert.equal(sum, 0b10010001)
  assert.ok(carries.some((c) => c === 1), 'it needs carries')
  for (let i = 0; i < 300; i++) {
    const a = (i * 37) & 127
    const b = (i * 91) & 127
    assert.equal(Ab.addBits(a, b).sum, a + b)
  }
  const works = []
  for (let v = 0; v < 256; v++) for (let i = 0; i < 8; i++) if (Ab.flipBead(Ab.createAbacus(v ^ (1 << (7 - i))), i).events.includes('match') && !works.includes(v)) works.push(v)
  assert.deepEqual(works, [Ab.SUM])
  // the small adder reads 5 a moment into beat 5, then 6
  const A = config.abacus
  const read = (t) => [0, 1, 2, 3].reduce((v, j) => v * 2 + Math.round(Ab.counterBead(t, j)), 0)
  assert.equal(read(5 * A.beat + 0.7 * A.beat), 5)
  assert.equal(read(6 * A.beat + 0.7 * A.beat), 6)
  assert.equal(read(16 * A.beat + 0.7 * A.beat), 0, 'past 15 it wraps round')
})

test('Mirror Rails: only shifting right 3 times (net) from 01011000 reaches 00001011 without a reset; bits that fall off are gone', () => {
  const paths = Rl.pathsTo(Rl.GOAL, Rl.START, 8)
  assert.ok(paths.length > 0)
  const shortest = Math.min(...paths.map((p) => p.length))
  assert.deepEqual(paths.filter((p) => p.length === shortest), ['RRR'])
  for (const p of paths) assert.equal([...p].filter((c) => c === 'R').length - [...p].filter((c) => c === 'L').length, 3, `${p}: net 3 right`)
  // three right pulls solve it
  let s = Rl.createRails()
  let ev = []
  for (let i = 0; i < 3; i++) ({ state: s, events: ev } = Rl.pull(s, Rl.RIGHT))
  assert.ok(ev.includes('match') && s.value === 11)
  // shift left twice and the top 1 falls off: it can never come back without a reset
  let t = Rl.createRails()
  for (let i = 0; i < 2; i++) ({ state: t, events: ev } = Rl.pull(t, Rl.LEFT))
  assert.ok(ev.includes('lost'))
  assert.equal(t.value, 0b01100000)
  assert.equal(Rl.pathsTo(Rl.GOAL, t.value, 8).length, 0)
  assert.equal(Rl.pull(t, Rl.RESET).state.value, Rl.START)
  // left doubles, right halves
  assert.equal(Rl.shiftLeft(11), 22)
  assert.equal(Rl.shiftRight(22), 11)
})

test('the branch: it leaves the prism (in the loop\'s last leg, east of the Switchboard) and each opened stop sends it on to the next receiver', () => {
  const p = prismPoint()
  const sb = sectors.find((s) => s.id === 1).center
  assert.ok(p.x > sb.x + 1, 'east of the Switchboard')
  assert.ok(Math.hypot(p.x - sb.x, p.z - sb.z) < config.world.sand.padRadius, 'on its pad')
  assert.ok(legDistance(beamLegs().slice(-1), p.x, p.z) < 1e-6, 'standing in the loop\'s last leg')
  const b = makeBranch()
  const tr = createTrace(config.branch.maxLegs)
  for (let k = 0; k < STOPS.length; k++) {
    for (let i = 0; i < STOPS.length; i++) setOpen(b, i, i < k)
    traceBeam(b.world, b.laser, tr)
    assert.equal(STOPS[endStop(b, tr)], STOPS[k], `with ${k} stops open it ends at ${STOPS[k]}'s receiver`)
    // (Run 13: The Cipher's fixed relay mirror comes right after its own; Run 14: Instructions' too)
    const relays = RELAYS.filter((r) => k > STOPS.indexOf(r.after)).length
    assert.deepEqual(tr.bounced.slice(0, tr.nBounced).map((c) => c.id), b.chain.slice(0, k + relays).map((c) => c.id))
    assert.equal(tr.nPassed, 0, 'it never runs through the Gate column')
  }
  // each mirror's open turn is the only one of its 16 that sends its leg on
  for (let i = 0; i < STOPS.length; i++) setOpen(b, i, true)
  MIRRORS.forEach((key, i) => {
    const c = b.cubes[key]
    const ci = b.chain.indexOf(c)
    const good = []
    for (let t = 0; t < 16; t++) {
      c.turn = t
      traceBeam(b.world, b.laser, tr)
      const next = b.chain[ci + 1]
      if ((next && tr.nBounced > ci + 1 && tr.bounced[ci + 1] === next) || (!next && tr.nBounced === ci + 1 && endStop(b, tr) === i + 1)) good.push(t)
    }
    c.turn = OPEN_TURN
    assert.deepEqual(good, [OPEN_TURN], `${key}: one right turn`)
  })
})

test("the branch's legs: clear of the Gate, the machines, the crystals and Act 1's legs; every machine on the sand, the Run Stone's spot kept free", () => {
  const legs = branchLegs()
  const act1 = beamLegs()
  const BY = config.branch.height
  const lays = branchLayouts()
  assert.equal(legs.length, STOPS.length + RELAYS.length) // (Run 11: on round Ring 2 to Doors; its new legs: test/run11.test.js; Run 13's, The Cipher's relay too: test/run13.test.js)
  for (const [n, g] of legs.slice(0, STOPS.indexOf('Q') + 1).entries()) {
    // the Gate: far from its column (Rings 1 and 2: over 100 m; Run 12's Ring 3 chords pass 99 m out, test/run12.test.js)
    assert.ok(legDistance([g], 0, 0) > 90)
    // Act 1's legs: never crossing them (only the prism stands in one)
    for (let i = 0; i <= 40; i++) {
      const x = g.ax + ((g.bx - g.ax) * i) / 40
      const z = g.az + ((g.bz - g.az) * i) / 40
      if (n < 7 && Math.hypot(x - lays.point.x, z - lays.point.z) > 1.5) assert.ok(legDistance(act1, x, z) > 1, 'clear of Act 1\'s legs')
    }
    // other sectors' middles (their machines and holograms): a leg passes only its own two
    for (const s of sectors) {
      if (s.ring === 0) continue
      const ends = [g.ax, g.az, g.bx, g.bz]
      const own = Math.hypot(ends[0] - s.center.x, ends[1] - s.center.z) < 9 || Math.hypot(ends[2] - s.center.x, ends[3] - s.center.z) < 9
      if (!own) assert.ok(legDistance([g], s.center.x, s.center.z) > config.world.sand.padRadius, `a leg keeps off sector ${s.id}'s pad`)
    }
  }
  // the crystals (built out of every beam's legs) keep clear of the branch
  const { crystals } = crystalPlan(sectors, allBeamLegs())
  for (const c of crystals) assert.ok(legDistance(legs, c.x, c.z) >= config.crystals.beamClear + c.r - 1e-9)
  assert.ok(config.crystals.height[1] < BY - 0.4, 'crystals stay under it anyway')
  // every machine's pieces stand on the sand (within 2 cm), its lanterns too, and under the branch
  for (const k of STOPS) {
    const lay = lays.stops[k]
    for (const f of lay.foot) assert.ok(Math.abs(groundAt(f.x, f.z) - lay.center.y) < 0.02, `${k}: on the sand`)
    for (const l of lay.lanterns ?? []) {
      for (const f of l.foot) assert.ok(Math.abs(groundAt(f.x, f.z) - l.y) < 0.02)
      assert.ok(legDistance(legs, l.x, l.z) > 0.6, `${k}: a lantern clear of the branch`)
    }
    assert.ok(Math.abs(lay.mirror.y + BY - lay.center.y - BY) < 0.02)
  }
  for (const f of lays.prism.foot) assert.ok(Math.abs(groundAt(f.x, f.z) - lays.prism.center.y) < 0.02, 'the prism on the sand')
  // First Words keeps room at its pad's edge for the Run Stone (Run 16)
  const W = lays.stops.W
  for (const b of W.blockers) assert.ok(Math.hypot(b.x - W.runStone.x, b.z - W.runStone.z) > b.r + 1.2, 'the Run Stone\'s spot is free')
  assert.ok(legDistance(legs, W.runStone.x, W.runStone.z) > 1.5)
  assert.ok(Math.hypot(W.runStone.x - W.center.x, W.runStone.z - W.center.z) < config.world.sand.padRadius)
})

test('the live branch: the loop locks, the prism rises and the branch lands on Honeycomb; each solve opens the next sector and the branch lands there', () => {
  let p = skipToAct2(freshProgress())
  assert.equal(p.act1.loop, true)
  assert.equal(p.sectors[BRANCH_IDS.H].state, 'new', 'the loop opens Honeycomb')
  const m = createBranchMachine()
  syncBranch(m, freshProgress(), true)
  syncBranch(m, p)
  m.dt = 1 / 60
  const run = (seconds) => {
    let landed = -1
    for (let i = 0; i < seconds * 60; i++) if (stepBranch(m) === BRANCH_LANDED) landed = m.endStop
    return landed
  }
  assert.equal(run(config.branch.prismSeconds + 6), 0, 'it lands on Honeycomb\'s receiver')
  const graph = []
  for (const key of RUN10) {
    const id = LEVELS[key].sector
    p = solveLevel(p, key)
    assert.equal(p.sectors[id].state, 'solved')
    assert.ok(p.codex.includes(LEVELS[key].codex))
    const next = STOPS[STOPS.indexOf(key) + 1]
    assert.equal(p.sectors[BRANCH_IDS[next]].state, 'new', `${key} opens ${next}`)
    graph.push(BRANCH_IDS[next])
    syncBranch(m, p)
    assert.equal(run(config.branch.turnSeconds + 6), STOPS.indexOf(next), `the branch reaches on to ${next}'s receiver`)
  }
  assert.deepEqual(graph, [3, 4, 5, 13, 14, 15], 'the loop → 2 → 3 → 4 → 5 → 13 → 14 → 15')
  assert.equal(p.gems, 2, 'the loop and Ring Lock L pay a gem each')
  assert.equal(p.act2.words, 'DROOL')
  // a reset closes it all again
  syncBranch(m, freshProgress())
  stepBranch(m)
  assert.equal(m.shown, 0)
  assert.equal(m.prism, 0)
})

test('the save keeps each new machine\'s state; an old one starts fresh; the new holograms are their real scenes\' shapes', () => {
  assert.ok(config.save.version >= 4)
  let p = lockLoop(freshProgress())
  p = { ...p, act2: { ...freshAct2(), honeycomb: 0x4c, words: 'DRO', lock: 11, abacus: 145, rails: 22 } }
  assert.deepEqual(parseSave(serialize(p)).act2, p.act2)
  assert.equal(parseSave(serialize({ ...p, v: 9 })), null) // (Run 20: a version 10 save is carried over with its gates; Run 21: a version 11 too: the older one is version 9)
  assert.equal(parseSave(serialize({ ...p, act2: { ...p.act2, words: 'drool!' } })), null)
  assert.equal(parseSave(serialize({ ...p, act2: undefined })), null)
  for (let l = 5; l <= 10; l++) {
    assert.ok(REAL.has(l) && SHAPES[l].length >= 6, `lesson ${l}: a real machine's shape`)
    assert.ok(SHAPES[l].some(([t, , y]) => t !== 'ring' && Math.abs(y - config.branch.height) < 0.01) || l === 6 || l === 7, `lesson ${l}: its top mirror at the branch's height`)
  }
})

import { writeBeam } from '../src/world/lights.js'
import { writeLaser } from '../src/world/laserStrips.js'
import { particleFx, stepEmitters } from '../src/world/particles.js'
import { STRIPS } from '../src/world/laserStrips.js'

v8.setFlagsFromString('--expose-gc')
const gc = vm.runInNewContext('gc')
function measure(frame, n = 10000) {
  for (let i = 0; i < 3 * n; i++) frame(i)
  let best = { alloc: Infinity, kept: Infinity }
  for (let w = 0; w < 3; w++) {
    gc()
    gc()
    const h0 = process.memoryUsage().heapUsed
    for (let i = 0; i < n; i++) frame(i)
    const h1 = process.memoryUsage().heapUsed
    gc()
    gc()
    const h2 = process.memoryUsage().heapUsed
    if (h1 - h0 < best.alloc) best = { alloc: h1 - h0, kept: h2 - h0 }
  }
  return best
}

test("the new frame code makes no garbage (10,000 frames): the branch, both beams' light and strips, the sparks, the six machines' looks", (t) => {
  const m = createBranchMachine()
  const p = solveLevel(solveLevel(skipToAct2(freshProgress()), 'H'), 'L')
  syncBranch(m, p)
  m.dt = 1 / 60
  const geo = { attributes: { position: { array: new Float32Array(STRIPS * 12), needsUpdate: false }, aB: { array: new Float32Array(STRIPS * 12), needsUpdate: false } } }
  const lays = branchLayouts()
  const looks = {
    hc: H.createHoneycombFx(0x4c, lays.stops.H.wall),
    li: Li.createLiarFx(Li.createLiar()),
    wd: Wd.createWordsFx('DRO'),
    lk: Lk.createLockFx(3, false),
    ab: Ab.createAbacusFx(17),
    rl: Rl.createRailsFx(Rl.START),
  }
  const liar = Li.createLiar()
  const fresh = freshProgress()
  const dt = 1 / 60
  for (const fx of Object.values(looks)) fx.dt = dt
  // (time moves by field steps, like the game's frame: no number made per frame)
  const frame = (i) => {
    if (i % 2000 === 0) syncBranch(m, i % 4000 === 0 ? p : fresh) // (an event now and then: the branch goes out and back)
    stepBranch(m)
    writeBeam(m.trace, true, undefined, 1, m)
    writeLaser(geo, m.trace, 1, true, m)
    stepEmitters(particleFx)
    looks.hc.now += dt
    H.stepHoneycombFx(looks.hc)
    looks.li.slide = (i % 120) / 120
    Li.stepLiarFx(looks.li, liar)
    looks.wd.now += dt
    Wd.stepWordsFx(looks.wd)
    Lk.stepLockFx(looks.lk, i % 26, false)
    looks.ab.now += dt
    Ab.stepAbacusFx(looks.ab, i & 255)
    looks.rl.now += dt
    Rl.stepRailsFx(looks.rl)
  }
  const r = measure(frame)
  assert.ok(r.alloc < 160 * 1024, `allocated ${(r.alloc / 1024).toFixed(1)} kB over 10,000 frames`)
  assert.ok(r.kept < 48 * 1024, `kept ${(r.kept / 1024).toFixed(1)} kB`)
  t.diagnostic(`run 10 (the branch, both beams, sparks, six machines' looks): ${(r.alloc / 1024).toFixed(1)} kB allocated in 10,000 frames, ${(r.kept / 1024).toFixed(1)} kB kept`)
})
