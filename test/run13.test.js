// RUN 13: lessons 23 to 27 (The Cipher, Ring Lock V, The Clock, Light
// Jars, Addresses). A solver for each level (each answer the only one),
// the branch's new legs clear and live stop by stop to Instructions'
// receiver (with The Cipher's relay), every loop crossing over open sand,
// Ring Lock V and The Clock off the held loop's first leg, the held loop
// still home and locked with everything through Addresses solved, the
// unlock graph, 4 gems, every piece on the sand, the save (version 7) and
// the heap check over the new frame code.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import v8 from 'node:v8'
import vm from 'node:vm'
import config from '../src/game.config.js'
import { makeSectors } from '../src/sectors/sectors.js'
import { groundAt } from '../src/world/ground.js'
import { createTrace, endsIn, makeShape, traceBeam } from '../src/beam/beam.js'
import { applySettings, makeSpine } from '../src/beam/spine.js'
import { BRANCH_IDS, RELAYS, RUN12, RUN13, STOPS, branchLayouts, branchLegs, endStop, makeBranch, middleOfSector, setOpen } from '../src/beam/branch.js'
import { allBeamLegs, beamLegs, legDistance } from '../src/beam/legs.js'
import { AIMED, HIT_HOME, createMachine, stepMachine, syncMachine } from '../src/levels/act1.js'
import { BRANCH_LANDED, LEVELS, createBranchMachine, skipToAct4End, solveLevel, stepBranch, syncBranch } from '../src/levels/act2.js'
import { UNLOCK_GRAPH, freshAct2, freshProgress, parseSave, serialize } from '../src/progress/progress.js'
import * as Cp from '../src/levels/cipher.js'
import * as Lk from '../src/levels/ringLock.js'
import * as Ck from '../src/levels/clock.js'
import * as Jr from '../src/levels/lightJars.js'
import * as Ad from '../src/levels/addresses.js'
import { REAL, SHAPES } from '../src/levels/shapes.js'
import { crystalPlan } from '../src/world/crystals.js'
import { readFileSync } from 'node:fs'

const sectors = makeSectors()
const lays = branchLayouts()
const bin = (s) => parseInt(s, 2)
const act1 = beamLegs()

test('The Cipher: only the key 01001100 (Ring 1\'s byte) of the 256 makes the wheels read OPEN; XOR twice with a key gives the byte back', () => {
  assert.deepEqual(Cp.CODED, ['00000011', '00011100', '00001001', '00000010'].map(bin))
  const works = []
  for (let k = 0; k < 256; k++) if (Cp.works(k)) works.push(k)
  assert.deepEqual(works, [bin('01001100')])
  assert.equal(Cp.KEY, bin('01001100'))
  assert.equal(Cp.decode(Cp.KEY), 'OPEN')
  assert.equal(Cp.decode(0), '    ', 'with no key the coded bytes are no letters: the wheels show blanks')
  assert.equal(Cp.letterOf(bin('01000001')), 'A')
  assert.equal(Cp.letterOf(bin('01011011')), '', 'past Z is a blank')
  // flipping the key's levers up from the start: it completes on the last
  let s = Cp.createCipher()
  let ev = []
  for (let i = 0; i < 8; i++) if (Cp.leverUp(Cp.KEY, i)) ({ state: s, events: ev } = Cp.flipKey(s, i))
  assert.ok(ev.includes('match') && s.solved && s.key === Cp.KEY)
  // the demo: the byte, XORed once by the arm's pass, then again, is back
  const B = config.act4.beat * config.cipher.demoBeats
  const seen = [0.75, 1.1, 1.75, 2.1].map((n) => Cp.demoValue(n * B))
  assert.deepEqual(seen, [Cp.DEMO_BYTE ^ Cp.DEMO_KEY, Cp.DEMO_BYTE ^ Cp.DEMO_KEY, Cp.DEMO_BYTE, Cp.DEMO_BYTE])
  assert.equal(Cp.DEMO_BYTE ^ Cp.DEMO_KEY ^ Cp.DEMO_KEY, Cp.DEMO_BYTE)
  // the look: the live rows and wheels follow the key
  const fx = Cp.createCipherFx(Cp.KEY)
  Cp.stepCipherFx(fx)
  assert.deepEqual([5, 6, 7, 8].map((c) => String.fromCharCode(64 + fx.sel[c])).join(''), 'OPEN')
})

test('Ring Lock V: 21 clicks on from A (or 5 back) read V; its bands are Ring 3\'s byte 01010110, 73 to 91 m up the Gate', () => {
  assert.equal(Lk.LETTERS[Lk.GOAL_V], 'V')
  for (const [dir, n] of [[1, 21], [-1, 5]]) {
    let s = Lk.createLock(0, false, Lk.GOAL_V)
    let ev = []
    for (let i = 0; i < n; i++) ({ state: s, events: ev } = Lk.turnLock(s, dir))
    assert.ok(ev.includes('match') && s.solved, `${n} clicks ${dir > 0 ? 'on' : 'back'}`)
  }
  assert.equal(Lk.BAND_BYTE_V, '01010110')
  assert.equal(Lk.letterOfByte(Lk.BAND_BYTE_V), 'V')
  assert.deepEqual(config.gateBands.rings[2], [73, 91])
  assert.equal(BRANCH_IDS.U, 17)
  assert.ok(readFileSync(new URL('../src/world/GateBands.jsx', import.meta.url), 'utf8').includes("{ letter: 'V', sector: sectorIdOf(3, 1) }"), 'the V bands open with Ring Lock V\'s sector (17)')
})

test('The Clock: only 0110 (6/8 s, the Gate\'s 0.75 s beat) of the 16 strikes in step; 12 strikes on every other beat, 3 between beats', () => {
  const works = []
  for (let n = 0; n < 16; n++) if (Ck.inStep(n)) works.push(n)
  assert.deepEqual(works, [bin('0110')])
  assert.equal(Ck.tickOf(Ck.GOAL), config.act5.beat)
  assert.equal(Ck.tickOf(12), 2 * config.act5.beat, '12 strikes on every other beat')
  assert.ok(!Ck.inStep(12) && !Ck.inStep(3) && !Ck.inStep(0))
  // setting it by its levers: it completes on the last flip
  let s = Ck.createClock()
  let ev = []
  for (let i = 0; i < 4; i++) if (Ck.leverUp(Ck.GOAL, i)) ({ state: s, events: ev } = Ck.flipClock(s, i))
  assert.ok(ev.includes('match') && s.solved)
  // the look: set at 6, its ticks start on the next beat and strike on every beat after
  const fx = Ck.createClockFx(0)
  fx.now = 10.3
  Ck.flipClockFx(fx, 6, 1)
  const strikes = []
  const dt = 1 / 240
  for (let i = 0; i < 240 * 4; i++) {
    fx.now += dt
    fx.dt = dt
    Ck.stepClockFx(fx, 6, false)
    if (fx.struck) strikes.push(fx.now)
  }
  assert.ok(strikes.length >= 4)
  for (const t of strikes) {
    const off = t / config.act5.beat - Math.round(t / config.act5.beat)
    assert.ok(Math.abs(off) * config.act5.beat < 2 * dt, `a strike at ${t.toFixed(3)} s lands on a beat`)
  }
})

test('Light Jars: of the 4 bytes only the 3rd (01000101, the plaque\'s 45) completes; the write lands on the beat after the pull; the jars hold while the rail is dark', () => {
  assert.deepEqual(Jr.BYTES, ['01000100', '01010101', '01000101', '01000111'].map(bin))
  assert.equal(Jr.GOAL, 0x45)
  const stored = []
  for (let k = 0; k < Jr.CYCLE; k++) {
    const pulled = Jr.pullJars(Jr.createJars(), Jr.WRITE, 40 + k).state
    assert.deepEqual(Jr.landJars(pulled, 40 + k).events, [], 'nothing lands on the beat it was pulled')
    const r = Jr.landJars(pulled, 41 + k)
    assert.equal(r.state.jars, Jr.railAt(41 + k), 'it stores what the rail shows on the next beat')
    stored.push(r.events.includes('match'))
  }
  assert.deepEqual(stored, [false, true, false, false, false, false, false, false], 'only a pull during the 2nd byte\'s beat stores the 3rd')
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map(Jr.railAt), [...Jr.BYTES, 0, 0, 0, 0])
  // writing again overwrites; the clear lever empties; held through the dark beats
  let s = Jr.landJars(Jr.pullJars(Jr.createJars(), Jr.WRITE, 0).state, 1).state
  assert.equal(s.jars, Jr.BYTES[1])
  s = Jr.landJars(Jr.pullJars(s, Jr.WRITE, 3).state, 4).state
  assert.equal(s.jars, 0, 'a write during the last byte stores the dark: the jars empty')
  s = Jr.landJars(Jr.pullJars(s, Jr.WRITE, 7).state, 8).state
  assert.equal(s.jars, Jr.BYTES[0])
  for (let n = 9; n < 16; n++) assert.equal(Jr.landJars(s, n).state.jars, Jr.BYTES[0], 'they keep their light while the rail is dark')
  assert.equal(Jr.pullJars(s, Jr.CLEAR, 9).state.jars, 0)
  // the clock's wrap (back to beat 0) still lands the write
  assert.equal(Jr.landJars(Jr.pullJars(Jr.createJars(), Jr.WRITE, 399).state, 0).state.jars, Jr.railAt(400))
})

test('Addresses: only row 110 holds 01000101; it completes when the read register equals what Light Jars holds, and that is 01000101', () => {
  assert.deepEqual(Ad.ROWS, ['01001100', '01000100', '01010101', '01000111', '01001001', '01000001', '01000101', '01001111'].map(bin))
  assert.deepEqual(Ad.ROWS.flatMap((b, a) => (b === 0x45 ? [a] : [])), [bin('110')])
  const works = []
  for (let a = 0; a < 8; a++) for (let h = 0; h < 256; h++) if (Ad.works(a, h)) works.push([a, h])
  assert.deepEqual(works, [[bin('110'), 0x45]])
  assert.ok(Ad.readAt(0) === Ad.ROWS[0] && !Ad.works(0, Ad.ROWS[0]), 'reading what the jars hold is not enough unless it is 45')
  let s = Ad.createAddresses()
  let ev = []
  for (let i = 0; i < 3; i++) if (Ad.leverUp(Ad.GOAL, i)) ({ state: s, events: ev } = Ad.flipAddress(s, i, 0x45))
  assert.ok(ev.includes('match') && s.solved && s.address === Ad.GOAL)
  // set first, then Light Jars comes to hold 45: it completes by itself (the rod is live)
  let t = Ad.createAddresses()
  for (let i = 0; i < 3; i++) if (Ad.leverUp(Ad.GOAL, i)) t = Ad.flipAddress(t, i, 0).state
  assert.ok(!t.solved)
  assert.deepEqual(Ad.checkAddresses(t, 0x45).events, ['match'])
})

test("the branch to Instructions' receiver: each Run 13 stop opens on to the next; The Cipher's relay; every new leg clear of the Gate, other pads, machines, lanterns and crystals", () => {
  const b = makeBranch()
  const tr = createTrace(config.branch.maxLegs)
  for (const key of [...RUN13, 'I']) { // (Run 14: Instructions' machine stands where its placeholder receiver was; the branch goes on: test/run14.test.js)
    const k = STOPS.indexOf(key)
    for (let i = 0; i < STOPS.length; i++) setOpen(b, i, i < k)
    traceBeam(b.world, b.laser, tr)
    assert.equal(STOPS[endStop(b, tr)], key, `with ${k} stops open it ends at ${key}'s receiver`)
    assert.equal(tr.n, k + 1 + (k > STOPS.indexOf('Q') ? 1 : 0), 'one leg a stop (and the relay\'s)')
  }
  assert.deepEqual(RUN13.map((k) => BRANCH_IDS[k]), [7, 17, 25, 26, 27])
  assert.equal(BRANCH_IDS.I, 28, 'Instructions (Ring 4 slice 4)')
  assert.equal(STOPS.indexOf('I'), 23)
  const legs = branchLegs().slice(0, STOPS.indexOf('I') + 2) // (to Instructions, with The Cipher's relay)
  assert.equal(branchLegs().length, STOPS.length + RELAYS.length)
  assert.ok(config.branch.maxLegs >= branchLegs().length)
  // the relay: on open sand, off every pad, far from the West Mirror
  const relay = lays.relays['Q relay']
  for (const s of sectors) if (s.ring > 0) assert.ok(Math.hypot(relay.center.x - s.center.x, relay.center.z - s.center.z) > config.crystals.ring[1] + 5, `the relay is off sector ${s.id}'s pad and crystals`)
  assert.ok(Math.abs(groundAt(relay.center.x, relay.center.z) - relay.center.y) < 0.02)
  const { crystals } = crystalPlan(sectors, allBeamLegs())
  const all = STOPS.map((k) => ({ k, lay: lays.stops[k] }))
  const first = STOPS.indexOf('Q') // leg 18 ends at The Cipher (F to Q, Run 12's); 19 on are Run 13's
  const stopOf = (n) => (n <= first ? STOPS[n] : n === first + 1 ? 'relay' : STOPS[n - 1])
  for (let n = first + 1; n < legs.length; n++) {
    const g = legs[n]
    const own = [stopOf(n - 1), stopOf(n)]
    assert.ok(legDistance([g], 0, 0) > config.world.disc.gateRadius + 15, `leg ${n} (${own.join(' to ')}) well outside the Gate area`)
    for (const { k, lay } of all) {
      if (own.includes(k)) continue
      for (const p of [...(lay.blockers ?? []), ...(lay.lanterns ?? [])]) assert.ok(legDistance([g], p.x, p.z) > 3, `leg ${n} (${own.join(' to ')}) clear of ${k}`)
    }
    for (const c of crystals) assert.ok(legDistance([g], c.x, c.z) > 1.5, `leg ${n} clear of a crystal`)
    for (const s of sectors) {
      if (s.ring === 0) continue
      const ends = Math.hypot(g.ax - s.center.x, g.az - s.center.z) < 9 || Math.hypot(g.bx - s.center.x, g.bz - s.center.z) < 9
      if (!ends) assert.ok(legDistance([g], s.center.x, s.center.z) > config.world.sand.padRadius + 5, `leg ${n} keeps well off sector ${s.id}'s pad`)
    }
  }
  // the Ring 4 chords (The Clock on to Instructions) stay well outside the Gate area
  for (let n = first + 4; n < legs.length; n++) assert.ok(legDistance([legs[n]], 0, 0) > 55, `Ring 4 chord ${n}`)
  // every Run 13 machine, its lanterns and its pieces on the sand (within 2 cm), lanterns clear of the branch
  for (const k of RUN13) {
    const lay = lays.stops[k]
    for (const f of lay.foot) assert.ok(Math.abs(groundAt(f.x, f.z) - lay.center.y) < 0.02, `${k}: on the sand`)
    for (const l of lay.lanterns ?? []) {
      for (const f of l.foot) assert.ok(Math.abs(groundAt(f.x, f.z) - l.y) < 0.02, `${k}: a lantern on the sand`)
      assert.ok(legDistance(legs, l.x, l.z) > 0.6, `${k}: a lantern clear of the branch`)
    }
  }
  // Addresses' glass rods from Light Jars: their posts on the sand, the rods over it, clear of the crystals
  const Y = lays.stops.Y
  for (const p of Y.rodPath) {
    assert.ok(Math.abs(groundAt(p.x, p.z) - (Y.center.y + p.ground)) < 0.02, 'a rod post on the sand')
    assert.ok(p.ly - p.ground >= config.addresses.rodY - 1e-9, 'the rods ride over the sand')
  }
  for (let i = 0; i + 1 < Y.rodPath.length; i++) {
    const a = Y.rodPath[i]
    const c = Y.rodPath[i + 1]
    for (let u = 0; u <= 10; u++) {
      const x = a.x + ((c.x - a.x) * u) / 10
      const z = a.z + ((c.z - a.z) * u) / 10
      const y = a.ly + ((c.ly - a.ly) * u) / 10
      assert.ok(Y.center.y + y > groundAt(x, z) + 0.05, 'a rod never dips into the sand')
      for (const cr of crystals) assert.ok(Math.hypot(cr.x - x, cr.z - z) > cr.r + 0.3, 'the rods keep off the crystals')
    }
  }
  assert.ok(Math.hypot(Y.rodPath[0].x - lays.stops.J.center.x, Y.rodPath[0].z - lays.stops.J.center.z) < 1.5, 'they start at Light Jars')
})

test('Ring Lock V and The Clock stand off the held loop\'s first leg; the branch crosses the loop only twice, over open sand, far from every machine', () => {
  for (const [k, id] of [['U', 17], ['B', 25]]) {
    const s = sectors.find((q) => q.id === id)
    assert.ok(legDistance(act1, s.center.x, s.center.z) < 0.5, `the loop's first leg runs right through sector ${id}`)
    const lay = lays.stops[k]
    assert.deepEqual(middleOfSector(id), lay.center, `${k}: its hologram rises at the machine`)
    const pts = [...lay.foot, lay.mirror, ...lay.lanterns.flatMap((l) => l.foot)]
    if (k === 'B') pts.push(lay.toWorld(lay.cableEnd.lx, lay.cableEnd.lz))
    for (const p of pts) assert.ok(legDistance(act1, p.x, p.z) >= 3.7, `${k}: every piece at least 3.7 m off every loop leg`)
    for (const p of pts) assert.ok(Math.hypot(p.x - s.center.x, p.z - s.center.z) < config.world.sand.padRadius, `${k}: on its pad`)
  }
  // the loop crossings: every point of the new legs over a loop leg (Run 13's: to Instructions; Run 14's: test/run14.test.js)
  const legs = branchLegs().slice(0, STOPS.indexOf('I') + 2)
  const first = STOPS.indexOf('Q')
  const crossings = []
  for (let n = first + 1; n < legs.length; n++) {
    const g = legs[n]
    for (let i = 0; i <= 2000; i++) {
      const x = g.ax + ((g.bx - g.ax) * i) / 2000
      const z = g.az + ((g.bz - g.az) * i) / 2000
      if (legDistance(act1, x, z) > 0.3) continue
      if (!crossings.length || Math.hypot(crossings.at(-1).x - x, crossings.at(-1).z - z) > 3) crossings.push({ n, x, z })
    }
  }
  assert.equal(crossings.length, 2, 'Ring Lock V to The Clock crosses the first leg and the West to East Mirror leg')
  const legU = first + 3 // (first + 1: The Cipher to its relay; + 2: the relay to Ring Lock V)
  for (const c of crossings) {
    assert.equal(c.n, legU, 'both on the leg from Ring Lock V to The Clock')
    for (const k of STOPS) {
      const lay = lays.stops[k]
      for (const b of [...lay.blockers, ...(lay.lanterns ?? [])]) assert.ok(Math.hypot(b.x - c.x, b.z - c.z) > (b.r ?? 0.3) + 2, 'nothing stands within 2 m')
      assert.ok(Math.hypot(lay.center.x - c.x, lay.center.z - c.z) >= 15, `at least 15 m from ${k}'s machine`)
    }
    for (const s of sectors) if (s.ring > 0) assert.ok(Math.hypot(s.center.x - c.x, s.center.z - c.z) > config.world.sand.padRadius + 5, `off sector ${s.id}'s pad`)
    const { crystals } = crystalPlan(sectors, allBeamLegs())
    for (const cr of crystals) assert.ok(Math.hypot(cr.x - c.x, cr.z - c.z) > 2, 'no crystal at a crossing')
  }
  assert.ok(config.branch.height - act1[0].y > 0.9, 'well over the loop')
  // where a new leg crosses an older branch leg in plan, light passes light, and nothing stands within 2 m
  const cross = (p, q) => {
    const d = (p.bx - p.ax) * (q.bz - q.az) - (p.bz - p.az) * (q.bx - q.ax)
    if (Math.abs(d) < 1e-9) return null
    const t = ((q.ax - p.ax) * (q.bz - q.az) - (q.az - p.az) * (q.bx - q.ax)) / d
    const u = ((q.ax - p.ax) * (p.bz - p.az) - (q.az - p.az) * (p.bx - p.ax)) / d
    return t > 0.02 && t < 0.98 && u > 0.02 && u < 0.98 ? { x: p.ax + (p.bx - p.ax) * t, z: p.az + (p.bz - p.az) * t } : null
  }
  const over = []
  for (let n = first + 1; n < legs.length; n++) for (let m = 0; m < n - 1; m++) {
    const c = cross(legs[n], legs[m])
    if (!c) continue
    over.push({ n, m, ...c })
    for (const k of STOPS) for (const bl of [...lays.stops[k].blockers, ...(lays.stops[k].lanterns ?? [])]) assert.ok(Math.hypot(bl.x - c.x, bl.z - c.z) > (bl.r ?? 0.3) + 2, `nothing stands at the crossing of legs ${n} and ${m}`)
  }
  assert.equal(over.length, 1, 'The Cipher to its relay crosses The Multiplier to The Dark Ring, once')
  assert.equal(over[0].n, first + 1)
})

test('the held loop, traced with every machine standing (the relay too), still comes home and stays locked with everything through Addresses solved', () => {
  const spine = makeSpine()
  applySettings(spine, AIMED)
  const posts = [...STOPS.flatMap((k) => lays.stops[k].blockers), ...lays.relays['Q relay'].blockers].map((b, i) => makeShape({ id: `post ${i}`, kind: 'circle', x: b.x, z: b.z, r: b.r, y0: 0, y1: 4.2 }))
  const act1Ids = new Set([...spine.world.blockers.map((x) => x.id), spine.board.id])
  const bodies = makeBranch().world.blockers.filter((x) => !act1Ids.has(x.id))
  const world = { ...spine.world, blockers: [...spine.world.blockers, ...posts, ...bodies] }
  const tr = traceBeam(world, spine.laser, createTrace(config.beam.maxBounces))
  assert.ok(endsIn(tr, 'switchboard'), `the loop still comes home (it ends at ${tr.end?.id})`)
  let p = skipToAct4End(freshProgress())
  for (const k of RUN13) p = solveLevel(p, k)
  const m = createMachine()
  syncMachine(m, p)
  m.dt = 1 / 60
  for (let i = 0; i < 120; i++) stepMachine(m)
  assert.ok(m.locked && (m.hits & HIT_HOME) !== 0 && m.red === 1)
})

test("the live branch: skip to Act 4 end lands it on The Cipher (3 gems); each solve opens the next sector and the branch lands there, to Instructions'; Ring Lock V makes 4 gems; the unlock graph", () => {
  let p = skipToAct4End(freshProgress())
  assert.ok(RUN12.every((k) => p.sectors[LEVELS[k].sector].state === 'solved'))
  assert.equal(p.sectors[BRANCH_IDS.Q].state, 'new', 'the branch at The Cipher')
  assert.equal(p.gems, 3)
  const m = createBranchMachine()
  syncBranch(m, p, true)
  assert.equal(STOPS[m.endStop], 'Q')
  m.dt = 1 / 60
  const run = (seconds) => {
    let landed = -1
    for (let i = 0; i < seconds * 60; i++) if (stepBranch(m) === BRANCH_LANDED) landed = m.endStop
    return landed
  }
  const graph = []
  for (const key of RUN13) {
    p = solveLevel(p, key)
    assert.equal(p.sectors[LEVELS[key].sector].state, 'solved')
    assert.ok(p.codex.includes(LEVELS[key].codex))
    const next = STOPS[STOPS.indexOf(key) + 1]
    assert.equal(p.sectors[BRANCH_IDS[next]].state, 'new', `${key} opens ${next}`)
    graph.push(BRANCH_IDS[next])
    syncBranch(m, p)
    assert.equal(run(config.branch.turnSeconds + 9), STOPS.indexOf(next), `the branch reaches on to ${next}'s receiver`)
    if (key === 'U') assert.equal(p.gems, 4, 'Ring Lock V pays the 4th gem')
  }
  assert.deepEqual(graph, [17, 25, 26, 27, 28])
  assert.deepEqual([6, 7, 17, 25, 26, 27].map((id) => UNLOCK_GRAPH[id][0]), [7, 17, 25, 26, 27, 28])
  assert.equal(p.gems, 4)
  assert.deepEqual({ q: p.act2.cipher, u: p.act2.lockV, b: p.act2.clock, j: p.act2.jars, y: p.act2.address }, { q: bin('01001100'), u: 21, b: 6, j: 0x45, y: 6 })
  assert.equal(LEVELS.Q.text, 'You just decoded a secret: XOR with the key hides it, XOR with the key again brings it back.')
  assert.equal(LEVELS.U.text, 'You just read V off the machine: 01010110.')
  assert.equal(LEVELS.B.text, 'You just set the clock: every part of a computer moves on the same beat.')
  assert.equal(LEVELS.J.text, 'You just stored a byte: light that holds itself is memory.')
  assert.equal(LEVELS.Y.text, 'You just read memory by address: the number says where, the byte is what.')
})

test('the save (version 7) keeps every Run 13 machine; an older save starts fresh; the holograms are the real shapes', () => {
  assert.ok(config.save.version >= 7) // (Run 14: version 8, test/run14.test.js)
  const p0 = freshProgress()
  assert.deepEqual([p0.act2.cipher, p0.act2.lockV, p0.act2.clock, p0.act2.jars, p0.act2.address], [0, 0, 0, 0, 0])
  const p = { ...p0, act2: { ...freshAct2(), cipher: 76, lockV: 21, clock: 6, jars: 69, address: 6 } }
  assert.deepEqual(parseSave(serialize(p)).act2, p.act2)
  assert.equal(parseSave(serialize({ ...p, v: 6 })), null, 'a Run 12 save starts fresh')
  for (const bad of [{ cipher: 256 }, { lockV: 26 }, { clock: 16 }, { jars: -1 }, { address: 8 }, { jars: undefined }]) assert.equal(parseSave(serialize({ ...p, act2: { ...p.act2, ...bad } })), null)
  for (let l = 23; l <= 27; l++) {
    assert.ok(REAL.has(l) && SHAPES[l].length >= 6, `lesson ${l}: a real machine's shape`)
    assert.ok(SHAPES[l].some(([t, , y]) => (t === 'box' || t === 'hex') && Math.abs(y - config.branch.height) < 0.01), `lesson ${l}: its mirror (or eye) at the branch's height`)
  }
})

v8.setFlagsFromString('--expose-gc')
const gc = vm.runInNewContext('gc')
// (read in chunks of 1000 frames with a collection before each, as Run 12's)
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
    // (Run 16) the lowest of each across the windows: a real leak or real garbage shows in all three; under load a background compile can land in one window
    best = { alloc: Math.min(best.alloc, alloc), kept: Math.min(best.kept, h2 - h0) }
  }
  return best
}

import { writeBeam } from '../src/world/lights.js'
import { STRIPS, writeLaser } from '../src/world/laserStrips.js'

test("Run 13's frame code makes no garbage (10,000 frames): the branch through Act 5 with its near legs' light, and the five new machines' looks", (t) => {
  const m = createBranchMachine()
  let p = skipToAct4End(freshProgress())
  for (const k of ['Q', 'U', 'B']) p = solveLevel(p, k)
  syncBranch(m, p, true)
  m.dt = 1 / 60
  const geo = { attributes: { position: { array: new Float32Array(STRIPS * 12), needsUpdate: false }, aB: { array: new Float32Array(STRIPS * 12), needsUpdate: false } } }
  const looks = {
    cp: Cp.createCipherFx(Cp.START),
    lk: Lk.createLockFx(3, false),
    ck: Ck.createClockFx(6),
    jr: Jr.createJarsFx(0),
    ad: Ad.createAddressesFx(0, 0x45, lays.stops.Y.mirrorAngles),
  }
  const dt = 1 / 60
  for (const fx of Object.values(looks)) fx.dt = dt
  const frame = (i) => {
    m.camX = 20 + (i % 600) * 0.1 // (you walk round Ring 4: the light picks the legs near you)
    m.camZ = -80 + (i % 400) * 0.3
    stepBranch(m)
    writeBeam(m.trace, true, undefined, 1, m, m)
    writeLaser(geo, m.trace, 1, true, m)
    looks.cp.now += dt
    Cp.stepCipherFx(looks.cp)
    looks.lk.now += dt
    Lk.stepLockFx(looks.lk, 21, (i & 1024) !== 0)
    looks.ck.now += dt
    looks.ck.open = (i % 240) / 240
    Ck.stepClockFx(looks.ck, 6, (i & 512) !== 0)
    looks.jr.now += dt
    Jr.stepJarsFx(looks.jr)
    looks.ad.now += dt
    Ad.stepAddressesFx(looks.ad)
  }
  const r = measure(frame)
  assert.ok(r.alloc < 24 * 1024, `allocated ${(r.alloc / 1024).toFixed(1)} kB over 10,000 frames`)
  assert.ok(r.kept < 16 * 1024, `kept ${(r.kept / 1024).toFixed(1)} kB`)
  t.diagnostic(`run 13 frame code (the branch through Act 5, its near legs' light, five machines' looks): ${(r.alloc / 1024).toFixed(1)} kB allocated in 10,000 frames, ${(r.alloc / 1024 / 10).toFixed(2)} kB per 1,000; ${(r.kept / 1024).toFixed(1)} kB kept`)
  const click = (i) => {
    if (i % 50 !== 0) return
    Cp.flipCipherFx(looks.cp, i & 255, i & 7)
    Ck.flipClockFx(looks.ck, i & 15, i & 3)
    Jr.pullJarsFx(looks.jr, i & 1)
    Jr.storeJarsFx(looks.jr, i & 255)
    Ad.flipAddressFx(looks.ad, i & 7, 0x45, i % 3)
  }
  const c = measure(click)
  t.diagnostic(`run 13 clicks: ${(c.alloc / 1024).toFixed(1)} kB for 200 rounds of five clicks (${(c.alloc / 1000).toFixed(0)} B a click)`)
})
