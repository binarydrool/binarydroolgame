// RUN 11: lessons 11 to 16, all of Ring 2. A solver for each level (only
// rows 0 and 2 make 1011 × 0101; only 11111010 is −6; only 11100011 takes
// 29 from 89; only 8 + 1 of the 32 weight choices reads 3; each x is the
// only 4 bits that fit; the O wheel), the branch's new legs clear and live
// stop by stop, Take Away and the branch off the held loop (it still
// reaches home and stays locked with Ring 2 solved), the unlock graph, 3
// gems by Ring Lock O, the bands plan, every piece on the sand, the Wing
// Stone's spot free, the save (version 5) and the heap check over the new
// frame code.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import v8 from 'node:v8'
import vm from 'node:vm'
import config from '../src/game.config.js'
import { makeSectors, byteOf } from '../src/sectors/sectors.js'
import { groundAt } from '../src/world/ground.js'
import { createTrace, endsIn, makeShape, traceBeam } from '../src/beam/beam.js'
import { applySettings, makeSpine } from '../src/beam/spine.js'
import { BRANCH_IDS, RUN10, RUN11, STOPS, branchLayouts, branchLegs, endStop, makeBranch, middleOfSector, setOpen } from '../src/beam/branch.js'
import { beamLegs, legDistance } from '../src/beam/legs.js'
import { AIMED, HIT_HOME, createMachine, stepMachine, syncMachine } from '../src/levels/act1.js'
import { BRANCH_LANDED, LEVELS, createBranchMachine, skipToAct2, skipToRing2, solveLevel, stepBranch, syncBranch } from '../src/levels/act2.js'
import { UNLOCK_GRAPH, freshAct2, freshProgress, parseSave, serialize } from '../src/progress/progress.js'
import * as Mu from '../src/levels/multiplier.js'
import * as Dk from '../src/levels/darkRing.js'
import * as Ta from '../src/levels/takeAway.js'
import * as Ov from '../src/levels/overflow.js'
import * as Vt from '../src/levels/vault.js'
import * as Lk from '../src/levels/ringLock.js'
import { carriesOf, createRipple, rippleTo, stepRipple } from '../src/levels/ripple.js'
import { REAL, SHAPES } from '../src/levels/shapes.js'

const sectors = makeSectors()
const lays = branchLayouts()
const bin = (s) => parseInt(s, 2)

test('The Multiplier: its rows hold 1011 shifted 0 to 3 places, and of all 16 choices only rows 0 and 2 make 1011 × 0101 = 00110111', () => {
  assert.deepEqual([0, 1, 2, 3].map(Mu.rowValue), [bin('00001011'), bin('00010110'), bin('00101100'), bin('01011000')])
  const makes = []
  for (let rows = 0; rows < 16; rows++) if (Mu.sumOf(rows) === Mu.A * Mu.B) makes.push(rows)
  assert.deepEqual(makes, [0b0101], 'one row for every 1 in 0101')
  assert.equal(Mu.PRODUCT, bin('00110111'))
  // it completes the moment the right rows are in, and only then
  let s = Mu.createMultiplier()
  let ev = []
  for (const k of [0, 1, 2, 1]) ({ state: s, events: ev } = Mu.pullRow(s, k))
  assert.ok(ev.includes('match') && s.solved && s.rows === 0b0101)
  for (let rows = 0; rows < 16; rows++) for (let k = 0; k < 4; k++) {
    const r = Mu.pullRow(Mu.createMultiplier(rows ^ (1 << k)), k)
    assert.equal(r.events.includes('match'), rows === 0b0101)
  }
  // the sum ripples: bit i takes its new value i steps late, and the carry lamps follow it across
  assert.equal(carriesOf(11, 44), 0b00001000, '1011 + 101100 carries once, out of the 8s')
  const r = createRipple(0)
  rippleTo(r, 0b11111111, 10, carriesOf(0b01111111, 1))
  stepRipple(r, 10 + 3.5 * 0.1, 0.1)
  assert.equal(r[4], 0b00001111)
})

test('The Dark Ring: the marks read 0..7 then −8..−1 (1111 sits just before 0000), and only 11111010 (−6) completes it, however it is set', () => {
  assert.deepEqual(Array.from({ length: 16 }, (_, k) => Dk.markValue(k)), [0, 1, 2, 3, 4, 5, 6, 7, -8, -7, -6, -5, -4, -3, -2, -1])
  assert.equal(Dk.markValue(15) + 1, Dk.markValue(0), '−1 then 0: 1111 sits just before 0000')
  assert.equal(Dk.signedOf(Dk.GOAL), -6)
  assert.equal(Dk.GOAL, bin('11111010'))
  // the pointer steps round one mark a beat
  const B = config.darkRing.beat
  assert.deepEqual([0, 1, 15, 16, 17].map((n) => Dk.pointerMark((n + 0.5) * B)), [0, 1, 15, 0, 1])
  // whatever lever is pulled into it, only 11111010 completes
  const works = new Set()
  for (let v = 0; v < 256; v++) {
    for (let i = 0; i < 8; i++) if (Dk.pullDark(Dk.createDarkRing(v), i).events.includes('match')) works.add(v ^ (1 << (7 - i)))
    if (Dk.pullDark(Dk.createDarkRing(v), Dk.INVERT).events.includes('match')) works.add(Dk.invert(v))
    if (Dk.pullDark(Dk.createDarkRing(v), Dk.PLUS_ONE).events.includes('match')) works.add(Dk.plusOne(v))
  }
  assert.deepEqual([...works], [Dk.GOAL])
  // the lesson's way: 6, flip every bit, add one
  let s = Dk.createDarkRing(0)
  for (const i of [5, 6]) s = Dk.pullDark(s, i).state
  assert.equal(s.value, 6)
  s = Dk.pullDark(s, Dk.INVERT).state
  assert.equal(s.value, bin('11111001'))
  const r = Dk.pullDark(s, Dk.PLUS_ONE)
  assert.ok(r.events.includes('match') && r.state.solved)
})

test('Take Away: an engine that only adds; only row 2 = 11100011 (−29) completes it, the sum reads 00111100 = 89 − 29, and the extra carry falls away', () => {
  assert.equal(Ta.ROW1, 89)
  assert.equal(Ta.TAKE, 29)
  const works = []
  for (let v = 0; v < 256; v++) for (let i = 0; i < 8; i++) if (Ta.workTakeAway(Ta.createTakeAway(v ^ (1 << (7 - i))), i).events.includes('match') && !works.includes(v)) works.push(v)
  assert.deepEqual(works, [bin('11100011')])
  const e = Ta.engine(Ta.GOAL)
  assert.equal(e.sum, bin('00111100'))
  assert.equal(e.sum, 89 - 29)
  assert.equal(e.carry, 1, 'the carry past the 8th rod: its ball drops into the tray')
  // the Dark Ring's way works here too: 00011101, flip, +1
  let s = Ta.createTakeAway(Ta.TAKE)
  s = Ta.workTakeAway(s, Ta.INVERT).state
  const r = Ta.workTakeAway(s, Ta.PLUS_ONE)
  assert.ok(r.events.includes('match') && r.events.includes('carry'))
  // adding a negative subtracts, for every pair that fits
  for (let a = 0; a < 128; a += 7) for (let b = 0; b <= a; b += 5) assert.equal((a + (-b & 0xff)) & 0xff, a - b)
})

test('Overflow: 250 plus the weights hung wraps past 255; of all 32 choices only 8 and 1 read 3 (00000011); the wheels count it', () => {
  assert.equal(config.overflow.start, bin('11111010'))
  const reads3 = []
  for (let mask = 0; mask < 32; mask++) if (Ov.counterOf(mask) === 3) reads3.push(mask)
  assert.deepEqual(reads3, [Ov.GOAL])
  assert.deepEqual(Ov.WEIGHTS.filter((_, k) => Ov.hung(Ov.GOAL, k)), [8, 1])
  // hanging them: the counter wraps (the 9th bit's ball) and it completes
  let s = Ov.createOverflow()
  let r = Ov.moveWeight(s, 1)
  assert.ok(r.events.includes('wrap'), '250 + 8 rolls past 11111111')
  r = Ov.moveWeight(r.state, 4)
  assert.ok(r.events.includes('match') && r.state.solved)
  // the wheels at a whole count read its 8 bits (wheel i shows 1 at π)
  for (const c of [250, 255, 256, 259, 3]) for (let i = 0; i < 8; i++) {
    const a = Ov.wheelAngle(c, i) % (2 * Math.PI)
    assert.ok(Math.abs(a - (((c & 0xff) >> i) & 1) * Math.PI) < 1e-9, `count ${c}, wheel ${i}`)
  }
  // the look rolls toward the total and the ball lands once past 255
  const fx = Ov.createOverflowFx(0)
  fx.dt = 1 / 60
  let landed = 0
  for (let i = 0; i < 300; i++) landed += Ov.stepOverflowFx(fx, Ov.GOAL)
  assert.equal(fx.v[0], 259)
  assert.equal(landed, 1)
})

test('The Vault: each plaque has exactly one x of the 16 that fits (0111, 1011, 0110); all three right and it opens', () => {
  assert.deepEqual(Vt.EQUATIONS.map((e) => e.text), ['x+0101=1100', 'x-0101=0110', 'x×0010=1100'])
  for (let p = 0; p < 3; p++) {
    const fit = []
    for (let x = 0; x < 16; x++) if (Vt.fits(p, x)) fit.push(x)
    assert.deepEqual(fit, [[0b0111, 0b1011, 0b0110][p]], `plaque ${p}`)
  }
  assert.equal(Vt.GOAL, bin('011110110110'))
  // only the goal of all 4096 settings lights every lamp
  let all = 0
  for (let v = 0; v < 4096; v++) if (Vt.rightMask(v) === 7) all++
  assert.equal(all, 1)
  let s = Vt.createVault()
  let ev = []
  const lamps = []
  for (let i = 0; i < 12; i++) if (Vt.leverUp(Vt.GOAL, i)) {
    ;({ state: s, events: ev } = Vt.flipVault(s, i))
    if (ev.includes('lamp')) lamps.push(i >> 2)
  }
  assert.deepEqual(lamps, [0, 1, 2], 'each plaque\'s lamp lights as its x is set')
  assert.ok(ev.includes('match') && s.solved)
})

test('Ring Lock O: the wheel opens only at O; the Gate\'s bands plan gives L, O, V and E their own places (L kept where it was)', () => {
  const opens = []
  let s = Lk.createLock(0, false, Lk.GOAL_O)
  for (let n = 1; n <= 26 && !s.solved; n++) {
    const r = Lk.turnLock(s, 1)
    s = r.state
    if (r.events.includes('match')) opens.push(Lk.LETTERS[s.index])
  }
  assert.deepEqual(opens, ['O'])
  assert.equal(Lk.BAND_BYTE_O, '01001111')
  assert.equal(Lk.letterOfByte(Lk.BAND_BYTE_O), 'O')
  // L's lock still opens only at L
  assert.equal(Lk.turnLock(Lk.createLock(Lk.GOAL - 1), 1).events.includes('match'), true)
  assert.equal(Lk.turnLock(Lk.createLock(Lk.GOAL_O - 1), 1).events.includes('match'), false)
  // the bands plan: four ranges up the column, in order, apart, L at 13 to 43 m, each shorter than the one below
  const R = config.gateBands.rings
  assert.equal(R.length, 4)
  assert.deepEqual(R[0], [13, 43])
  for (let i = 0; i < 4; i++) {
    assert.ok(R[i][1] > R[i][0])
    if (i > 0) {
      assert.ok(R[i][0] > R[i - 1][1], 'apart')
      assert.ok(R[i][1] - R[i][0] < R[i - 1][1] - R[i - 1][0], 'shorter')
    }
  }
  // read from its own Ring Lock (its sector's middle), each range's middle is under 60° up (the view tilts 80°)
  for (const [i, id] of [5, 12, 17, 32].entries()) {
    const c = sectors.find((q) => q.id === id).center
    const up = (Math.atan2((R[i][0] + R[i][1]) / 2 - config.player.eyeHeight, Math.hypot(c.x, c.z)) * 180) / Math.PI
    assert.ok(up < 60, `ring ${i + 1}: ${up.toFixed(0)}° up`)
  }
  assert.equal(['L', 'O', 'V', 'E'].map((l) => Lk.letterOfByte(byteOf(l))).join(''), 'LOVE')
})

test('the branch round Ring 2: each new stop opens on to the next receiver, ending at Doors\'; every leg clear of the Gate, other pads, machines and lanterns', () => {
  const b = makeBranch()
  const tr = createTrace(config.branch.maxLegs)
  for (const key of [...RUN11, 'G']) { // (Run 12: Doors' machine stands where its placeholder receiver was)
    const k = STOPS.indexOf(key)
    for (let i = 0; i < STOPS.length; i++) setOpen(b, i, i < k)
    traceBeam(b.world, b.laser, tr)
    assert.equal(STOPS[endStop(b, tr)], key, `with ${k} stops open it ends at ${key}'s receiver`)
    assert.equal(tr.n, k + 1)
  }
  assert.equal(BRANCH_IDS.G, 19, 'Doors (Ring 3 slice 3)')
  const legs = branchLegs().slice(0, STOPS.indexOf('Q') + 1) // (Run 13's legs, with The Cipher's relay: test/run13.test.js)
  assert.equal(legs.length, STOPS.indexOf('Q') + 1)
  const all = STOPS.map((k) => ({ k, lay: lays.stops[k] }))
  legs.forEach((g, n) => {
    assert.ok(legDistance([g], 0, 0) > (n < STOPS.indexOf('G') ? 100 : 90), 'far from the Gate') // (Run 12's Ring 3 chords pass 99 m out)
    // other machines' pieces and lanterns: only the leg's own two stops stand near it (and under it)
    const own = [STOPS[n - 1], STOPS[n]]
    for (const { k, lay } of all) {
      if (own.includes(k)) continue
      for (const p of [...(lay.blockers ?? []), ...(lay.lanterns ?? [])]) assert.ok(legDistance([g], p.x, p.z) > 3, `leg ${n} clear of ${k}`)
    }
    for (const s of sectors) {
      if (s.ring === 0) continue
      const ends = Math.hypot(g.ax - s.center.x, g.az - s.center.z) < 9 || Math.hypot(g.bx - s.center.x, g.bz - s.center.z) < 9
      if (!ends) assert.ok(legDistance([g], s.center.x, s.center.z) > config.world.sand.padRadius, `leg ${n} keeps off sector ${s.id}'s pad`)
    }
  })
  // every Run 11 machine, its lanterns and its pieces on the sand (within 2 cm), the lanterns clear of the branch
  for (const k of RUN11) {
    const lay = lays.stops[k]
    for (const f of lay.foot) assert.ok(Math.abs(groundAt(f.x, f.z) - lay.center.y) < 0.02, `${k}: on the sand`)
    for (const l of lay.lanterns) {
      for (const f of l.foot) assert.ok(Math.abs(groundAt(f.x, f.z) - l.y) < 0.02, `${k}: a lantern on the sand`)
      assert.ok(legDistance(legs, l.x, l.z) > 0.6, `${k}: a lantern clear of the branch`)
    }
  }
  const D = lays.stops.G
  for (const f of D.foot) assert.ok(Math.abs(groundAt(f.x, f.z) - D.center.y) < 0.02, 'Doors on the sand')
})

test('Take Away stands off the held loop; the branch crosses the loop only over open sand; the held loop still reaches home and stays locked with all of Ring 2 solved', () => {
  const act1 = beamLegs()
  const T = lays.stops.T
  const sector9 = sectors.find((s) => s.id === BRANCH_IDS.T)
  assert.ok(legDistance(act1, sector9.center.x, sector9.center.z) < 0.5, 'the loop\'s first leg runs right through sector 9')
  assert.deepEqual(middleOfSector(BRANCH_IDS.T), T.center, 'its hologram rises at the machine, off the line')
  // every piece of Take Away (and every Run 11 machine) stands well off every Act 1 leg
  for (const k of RUN11) {
    const lay = lays.stops[k]
    for (const p of [...lay.foot, lay.mirror]) assert.ok(legDistance(act1, p.x, p.z) > 2, `${k}: a piece clear of the loop`)
    for (const b of lay.blockers) assert.ok(legDistance(act1, b.x, b.z) - b.r > 2, `${k}: clear of the loop`)
  }
  // where the branch passes over a loop leg, it is high over it and nothing stands there
  const legs = branchLegs().slice(0, STOPS.indexOf('Q') + 1) // (Run 13's crossings: test/run13.test.js)
  const crossings = []
  legs.forEach((g, n) => {
    for (let i = 0; i <= 400; i++) {
      const x = g.ax + ((g.bx - g.ax) * i) / 400
      const z = g.az + ((g.bz - g.az) * i) / 400
      if (Math.hypot(x - lays.point.x, z - lays.point.z) < 1.5 || legDistance(act1, x, z) > 0.5) continue
      if (!crossings.length || Math.hypot(crossings.at(-1).x - x, crossings.at(-1).z - z) > 5) crossings.push({ n, x, z })
      for (const k of STOPS) for (const b of lays.stops[k].blockers) assert.ok(Math.hypot(b.x - x, b.z - z) > b.r + 2, `nothing stands where leg ${n} crosses the loop`)
    }
  })
  assert.equal(crossings.length, 2, 'it crosses the loop twice: behind Take Away, and once far off its pad')
  assert.ok(crossings.every((c) => STOPS[c.n] === 'O'), 'both on the leg out of Take Away')
  assert.ok(config.branch.height - act1[0].y > 0.9, 'well over the loop')
  // the held loop, traced with every machine of the branch standing (their bodies, Take Away's included, as tall posts)
  const spine = makeSpine()
  applySettings(spine, AIMED)
  const posts = STOPS.flatMap((k) => lays.stops[k].blockers.map((b) => makeShape({ id: `${k} post`, kind: 'circle', x: b.x, z: b.z, r: b.r, y0: 0, y1: 3.5 })))
  const act1Ids = new Set([...spine.world.blockers.map((x) => x.id), spine.board.id])
  const bodies = makeBranch().world.blockers.filter((x) => !act1Ids.has(x.id)) // (the branch machines' own boxes, not Act 1's again)
  assert.ok(bodies.length >= 15) // (Run 10's 6, Run 11's 9: the Vault has its base and 3 lecterns; Run 12's in test/run12.test.js)
  const world = { ...spine.world, blockers: [...spine.world.blockers, ...posts, ...bodies] }
  const tr = traceBeam(world, spine.laser, createTrace(config.beam.maxBounces))
  assert.ok(endsIn(tr, 'switchboard'), `the loop still comes home (it ends at ${tr.end?.id})`)
  // with all of Ring 2 solved, the loop stays locked and keeps coming home
  let p = skipToRing2(freshProgress())
  for (const k of RUN11) p = solveLevel(p, k)
  const m = createMachine()
  syncMachine(m, p)
  m.dt = 1 / 60
  for (let i = 0; i < 120; i++) stepMachine(m)
  assert.ok(m.locked && (m.hits & HIT_HOME) !== 0 && m.red === 1)
  assert.equal(p.act1.loop, true)
})

test('the live branch round Ring 2: from The Multiplier each solve opens the next sector and the branch lands there, to Doors; the unlock graph; 3 gems by Ring Lock O', () => {
  let p = skipToRing2(freshProgress())
  assert.ok(RUN10.every((k) => p.sectors[LEVELS[k].sector].state === 'solved'))
  assert.equal(p.sectors[BRANCH_IDS.X].state, 'new', 'the branch at The Multiplier')
  assert.equal(p.gems, 2)
  const m = createBranchMachine()
  syncBranch(m, p, true)
  assert.equal(STOPS[m.endStop], 'X')
  m.dt = 1 / 60
  const run = (seconds) => {
    let landed = -1
    for (let i = 0; i < seconds * 60; i++) if (stepBranch(m) === BRANCH_LANDED) landed = m.endStop
    return landed
  }
  const graph = []
  for (const key of RUN11) {
    const id = LEVELS[key].sector
    p = solveLevel(p, key)
    assert.equal(p.sectors[id].state, 'solved')
    assert.ok(p.codex.includes(LEVELS[key].codex))
    const next = STOPS[STOPS.indexOf(key) + 1]
    assert.equal(p.sectors[BRANCH_IDS[next]].state, 'new', `${key} opens ${next}`)
    graph.push(BRANCH_IDS[next])
    syncBranch(m, p)
    assert.equal(run(config.branch.turnSeconds + 8), STOPS.indexOf(next), `the branch reaches on to ${next}'s receiver`)
  }
  assert.deepEqual(graph, [16, 9, 10, 11, 12, 19], '15 → 16 → 9 → 10 → 11 → 12 → 19')
  assert.deepEqual([14, 15, 16, 9, 10, 11, 12].map((id) => UNLOCK_GRAPH[id][0]), [15, 16, 9, 10, 11, 12, 19])
  assert.equal(p.gems, 3, 'the loop, Ring Lock L and Ring Lock O')
  assert.equal(solveLevel(p, 'K').gems, 3, 'a gem only once')
  assert.deepEqual(
    { x: p.act2.multiplier, d: p.act2.darkRing, t: p.act2.takeAway, o: p.act2.overflow, v: p.act2.vault, k: p.act2.lockO },
    { x: 0b0101, d: 0b11111010, t: 0b11100011, o: 0b10010, v: Vt.GOAL, k: Lk.GOAL_O },
  )
  // the codex texts
  assert.equal(LEVELS.X.text, 'You just multiplied: shift and add, one row for every 1.')
  assert.equal(LEVELS.K.text, 'You just read O off the machine: 01001111.')
})

test('The Vault keeps room for the Wing Stone; its door swings clear of the lecterns; the save (version 5) keeps every Ring 2 machine; the holograms are the real shapes', () => {
  const V = lays.stops.V
  const W = V.wingStone
  for (const b of V.blockers) assert.ok(Math.hypot(b.x - W.x, b.z - W.z) > b.r + 1.2, 'the Wing Stone\'s spot is free')
  assert.ok(legDistance(branchLegs(), W.x, W.z) > 1.5)
  assert.ok(Math.hypot(W.x - V.center.x, W.z - V.center.z) < config.world.sand.padRadius - 1)
  assert.ok(Math.abs(groundAt(W.x, W.z) - V.center.y) < 0.02)
  // the door (2 radii from its hinge at its far edge) never reaches a lectern, a lantern or the Wing Stone's spot
  const hinge = V.toWorld(V.hinge.lx, V.hinge.lz)
  const reach = 2 * config.vault.door.radius + 0.1
  for (const l of V.lecterns) for (const f of l.foot) assert.ok(Math.hypot(f.x - hinge.x, f.z - hinge.z) > reach, 'a lectern clear of the door\'s swing')
  assert.ok(Math.hypot(W.x - hinge.x, W.z - hinge.z) > reach)
  // the save (Run 12: version 6, test/run12.test.js; Ring 2's machines still kept)
  assert.ok(config.save.version >= 5)
  const p0 = skipToAct2(freshProgress())
  const p = { ...p0, act2: { ...freshAct2(), multiplier: 5, darkRing: 250, takeAway: 227, overflow: 9, vault: Vt.GOAL, lockO: 14 } }
  assert.deepEqual(parseSave(serialize(p)).act2, p.act2)
  assert.equal(parseSave(serialize({ ...p, v: 4 })), null, 'a Run 10 save starts fresh')
  assert.equal(parseSave(serialize({ ...p, v: 9 })), null, 'an older save starts fresh') // (Run 20: a version 10 save is carried over with its gates; Run 21: a version 11 too: the older one is version 9)
  for (const bad of [{ multiplier: 16 }, { overflow: 32 }, { vault: 4096 }, { lockO: 26 }, { darkRing: -1 }, { takeAway: 1.5 }, { vault: undefined }]) assert.equal(parseSave(serialize({ ...p, act2: { ...p.act2, ...bad } })), null)
  for (let l = 11; l <= 16; l++) {
    assert.ok(REAL.has(l) && SHAPES[l].length >= 6, `lesson ${l}: a real machine's shape`)
    assert.ok(SHAPES[l].some(([t, , y]) => t === 'box' && Math.abs(y - config.branch.height) < 0.01), `lesson ${l}: its mirror at the branch's height`)
  }
})

import { writeBeam } from '../src/world/lights.js'
import { STRIPS, writeLaser } from '../src/world/laserStrips.js'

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

test("Run 11's frame code makes no garbage (10,000 frames): the branch round Ring 2 with its near legs' light, and the six new machines' looks", (t) => {
  const m = createBranchMachine()
  let p = skipToRing2(freshProgress())
  for (const k of ['X', 'D', 'T']) p = solveLevel(p, k)
  syncBranch(m, p)
  m.dt = 1 / 60
  const geo = { attributes: { position: { array: new Float32Array(STRIPS * 12), needsUpdate: false }, aB: { array: new Float32Array(STRIPS * 12), needsUpdate: false } } }
  const looks = {
    mu: Mu.createMultiplierFx(1),
    dk: Dk.createDarkFx(6),
    ta: Ta.createTakeAwayFx(29),
    ov: Ov.createOverflowFx(0),
    vt: Vt.createVaultFx(0),
    lk: Lk.createLockFx(3, false),
  }
  const dt = 1 / 60
  for (const fx of Object.values(looks)) fx.dt = dt
  const fresh = freshProgress()
  // (time moves by field steps, like the game's frame). Run 12: the frame
  // code alone is measured first; the clicks and the branch's re-syncs
  // (a progress change, not a frame) after it, on their own. Mixed into
  // one loop they read 77.6 kB in Run 11: rare calls run in V8's
  // unoptimized code, where every number it works out is a new heap
  // number, so they counted as if the frame made garbage.
  const frame = (i) => {
    m.camX = -150 + (i % 600) * 0.5 // (you walk: the light picks the legs near you)
    m.camZ = (i % 400) * 0.3
    stepBranch(m)
    writeBeam(m.trace, true, undefined, 1, m, m)
    writeLaser(geo, m.trace, 1, true, m)
    looks.mu.now += dt
    Mu.stepMultiplierFx(looks.mu, i % 600 ? 5 : 1)
    looks.dk.now += dt
    Dk.stepDarkFx(looks.dk)
    looks.ta.now += dt
    Ta.stepTakeAwayFx(looks.ta, i % 800 ? 227 : 29)
    Ta.ballLanded(looks.ta)
    looks.ov.now += dt
    Ov.stepOverflowFx(looks.ov, (i >> 9) & 31)
    looks.vt.now += dt
    looks.vt.open = (i % 240) / 240
    Vt.stepVaultFx(looks.vt)
    Lk.stepLockFx(looks.lk, i % 26, false)
  }
  const r = measure(frame)
  assert.ok(r.alloc < 24 * 1024, `allocated ${(r.alloc / 1024).toFixed(1)} kB over 10,000 frames`)
  assert.ok(r.kept < 16 * 1024, `kept ${(r.kept / 1024).toFixed(1)} kB`)
  t.diagnostic(`run 11 frame code (the branch round Ring 2, its near legs' light, six machines' looks): ${(r.alloc / 1024).toFixed(1)} kB allocated in 10,000 frames, ${(r.kept / 1024).toFixed(1)} kB kept`)
  // the events Run 11 mixed in: clicks every few hundred frames and a re-sync every 2000
  const events = (i) => {
    if (i % 2000 === 0) syncBranch(m, i % 4000 === 0 ? p : fresh)
    if (i % 300 === 0) Mu.pullFx(looks.mu, i % 600 ? 5 : 1, 2)
    if (i % 500 === 0) Dk.pullDarkFx(looks.dk, 249, Dk.INVERT)
    if (i % 400 === 0) Ta.workFx(looks.ta, i % 800 ? 227 : 29, Ta.PLUS_ONE)
    if (i % 350 === 0) Vt.flipVaultFx(looks.vt, i & 4095, i % 12)
  }
  const e = measure((i) => {
    events(i)
    frame(i)
  })
  assert.ok(e.kept < 48 * 1024, `kept ${(e.kept / 1024).toFixed(1)} kB`)
  t.diagnostic(`run 11 frames with its clicks and re-syncs mixed in (as Run 11 measured): ${(e.alloc / 1024).toFixed(1)} kB allocated, ${(e.kept / 1024).toFixed(1)} kB kept`)
})
