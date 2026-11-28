// RUN 15: the Gate finale (sector 33). The gem cradle and the crown mirror
// at the Pulley (its path clear of the held loop and the branch; the held
// loop still home and locked with it up), the Gate's processor (FLASH; its
// answer the only one), the finale beam, the jar's spot, the final shot's
// path, every piece on the sand, the save (version 9), the right click
// wheels, and the heap check over the new frame code.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import v8 from 'node:v8'
import vm from 'node:vm'
import config from '../src/game.config.js'
import { GATE_ID, sectorIdAt } from '../src/sectors/geometry.js'
import { groundAt } from '../src/world/ground.js'
import { createTrace, endsIn, makeShape, traceBeam } from '../src/beam/beam.js'
import { applySettings, makeSpine } from '../src/beam/spine.js'
import { branchLegs } from '../src/beam/branch.js'
import { legDistance } from '../src/beam/legs.js'
import { AIMED, HIT_HOME, createMachine, stepMachine, syncMachine } from '../src/levels/act1.js'
import { skipToGate } from '../src/levels/act2.js'
import { fillCradle, freshProgress, parseSave, replayFinale, serialize, setCradleGem, setGate, solveProcessor, winGate } from '../src/progress/progress.js'
import * as Fn from '../src/levels/finale.js'
import { cradleLayout } from '../src/levels/gateLayout.js'

const spine = makeSpine()
applySettings(spine, AIMED)
const held = (() => {
  const tr = traceBeam(spine.world, spine.laser, createTrace(config.beam.maxBounces))
  return Array.from({ length: tr.n }, (_, i) => ({ ...tr.segs[i], y: tr.y }))
})()
const branch = branchLegs()
// meters from a point to a horizontal leg (at its height)
const dist3 = (legs, x, y, z) => Math.min(...legs.map((s) => Math.hypot(legDistance([s], x, z), y - s.y)))

test('the gem cradle: each click sets one gem (the count drops by one), 7 is full, none to set does nothing; it shows once sector 33 is new; gems set stay set (saved)', () => {
  let s = Fn.createCradle(0)
  const events = []
  for (let k = 0; k < 7; k++) {
    const r = Fn.setGem(s, 7 - k)
    events.push(r.events.join('+'))
    s = r.state
  }
  assert.deepEqual(events, ['set', 'set', 'set', 'set', 'set', 'set', 'set+full'])
  assert.deepEqual(Fn.setGem(s, 3).events, [], 'full: nothing more')
  assert.deepEqual(Fn.setGem(Fn.createCradle(2), 0).events, ['empty'], 'no gem to set')
  let p = skipToGate(freshProgress())
  assert.equal(p.gems, 7, 'the main path pays all 7')
  assert.equal(p.sectors[GATE_ID].state, 'new', 'the branch lands in the Gate: sector 33 new (the cradle shows)')
  for (let k = 0; k < 7; k++) p = setCradleGem(p)
  assert.deepEqual([p.gems, p.gate.cradle], [0, 7])
  assert.equal(setCradleGem(p), p, 'nothing more to set')
  assert.deepEqual(parseSave(serialize(p)).gate, p.gate, 'saved')
  const half = fillCradle(setCradleGem(setCradleGem(skipToGate(freshProgress()))))
  assert.deepEqual([half.gems, half.gate.cradle], [0, 7], "?dev: the cradle filled with the gems you have")
})

test('the crown mirror: a notch a gem up its rails behind the frame, the 7th over the top beam to the front at the finale beam\'s height, tipped to send the beam into the cube', () => {
  const p = { y: 0, z: 0, tilt: 0 }
  const W = config.crown
  const ys = Array.from({ length: 8 }, (_, k) => Fn.crownAt(Fn.notchOf(k), p).y)
  for (let k = 1; k < 7; k++) assert.ok(ys[k] > ys[k - 1] + 0.5, `notch ${k} higher`)
  assert.ok(Math.abs(ys[0] - W.restY) < 1e-9 && Math.abs(ys[6] - W.topY) < 1e-9)
  Fn.crownAt(1, p)
  assert.ok(Math.abs(p.y - config.finale.beamY) < 1e-9 && p.z === W.frontZ && p.z > 0.4, 'up: in front of the top beam, at the beam\'s height')
  // the beam (along local −z) off the crown's face goes up into the cube's bottom
  const g = Fn.finaleGeometry()
  const n = { y: Math.sin(p.tilt), z: Math.cos(p.tilt) }
  const d = { y: 0, z: -1 }
  const k = d.y * n.y + d.z * n.z
  const o = { y: d.y - 2 * k * n.y, z: d.z - 2 * k * n.z }
  const want = { y: g.bottom.y - g.crown.y, z: Math.hypot(g.bottom.x - g.crown.x, g.bottom.z - g.crown.z) }
  const ang = Math.abs(Math.atan2(o.y, o.z) - Math.atan2(want.y, want.z))
  assert.ok(ang < 0.002, `it sends the beam into the cube (off by ${((ang * 180) / Math.PI).toFixed(3)}°)`)
  assert.ok(g.crown.y > 4.4 && Math.abs(g.crown.x) < 0.01, 'the crown, the column and the cube in one line north to south')
  // the machine rides it a notch at a time, at crown.speed, and its travel turns the wheel
  const f = Fn.createFinale()
  f.dt = 1 / 60
  f.crownGoal = Fn.notchOf(3)
  let t = 0
  while (f.crown < f.crownGoal && t < 60) {
    Fn.stepFinale(f)
    t += f.dt
  }
  assert.ok(Math.abs(f.crown - Fn.notchOf(3)) < 1e-9 && f.travel > 2, `rode 3 notches (${f.travel.toFixed(2)} m in ${t.toFixed(1)} s)`)
  assert.ok(!f.up)
  f.crownGoal = 1
  for (let i = 0; i < 60 * 30; i++) Fn.stepFinale(f)
  assert.ok(f.up, 'up with 7')
})

test("the crown mirror's path never touches the held loop or the branch; with it up the held loop still comes home and stays locked", () => {
  const path = Fn.crownPath(300)
  const R = config.crown.size * 0.75 + config.crown.depth
  let near = Infinity
  for (const q of path) near = Math.min(near, dist3(held, q.x, q.y, q.z) - R, dist3(branch, q.x, q.y, q.z) - R)
  assert.ok(near > config.crown.clearance, `its nearest beam is ${near.toFixed(2)} m off`)
  // the held loop traced with the crown standing at every point of its path (and its chain) as a tall box
  const lay = cradleLayout()
  const boxes = path.map((q, i) => makeShape({ id: `crown ${i}`, kind: 'box', x: q.x, z: q.z, hx: config.crown.size / 2 + 0.05, hz: config.crown.depth + 0.05, angle: lay.turn, y0: q.y - config.crown.size / 2 - 0.05, y1: config.crown.sheave[0] }))
  const world = { ...spine.world, blockers: [...spine.world.blockers, ...boxes] }
  const tr = traceBeam(world, spine.laser, createTrace(config.beam.maxBounces))
  assert.ok(endsIn(tr, 'switchboard'), `the loop still comes home (it ends at ${tr.end?.id})`)
  let p = skipToGate(freshProgress())
  for (let k = 0; k < 7; k++) p = setCradleGem(p)
  p = winGate(solveProcessor(p))
  const m = createMachine()
  syncMachine(m, p)
  m.dt = 1 / 60
  for (let i = 0; i < 120; i++) stepMachine(m)
  assert.ok(m.locked && (m.hits & HIT_HOME) !== 0 && m.red === 1, 'locked, A still at notch 6')
  assert.equal(p.act1.weights, AIMED.weights)
})

test('the cradle on the sand beside the Pulley (2 cm), on its pad, clear of the loop', () => {
  const lay = cradleLayout()
  for (const f of lay.foot) assert.ok(Math.abs(groundAt(f.x, f.z) - lay.pulley.y) < 0.02, 'on the sand')
  assert.equal(sectorIdAt(lay.center.x, lay.center.z), 29, "in the Pulley's sector")
  assert.ok(Math.hypot(lay.center.x - lay.pulley.x, lay.center.z - lay.pulley.z) < 3.5)
  assert.ok(legDistance(held, lay.center.x, lay.center.z) > 1.5, 'off the held loop')
})

test('the save (version 9): gems set, the processor\'s wheels, ran, won, the shot; an older save or a bad value starts fresh; the dev panel replays the finale', () => {
  assert.ok(config.save.version >= 9) // (Run 16: version 10, test/run16.test.js)
  const p0 = freshProgress()
  assert.deepEqual(p0.gate, { cradle: 0, processor: 0, ran: false, won: false, shot: false })
  const p = setGate(skipToGate(p0), { cradle: 5, processor: 0x0123, ran: true, won: true, shot: true })
  assert.deepEqual(parseSave(serialize(p)).gate, p.gate)
  assert.equal(parseSave(serialize({ ...p, v: 8 })), null, 'a Run 14 save starts fresh')
  for (const bad of [{ cradle: 8 }, { cradle: -1 }, { processor: 1.5 }, { won: 1 }, { shot: undefined }]) assert.equal(parseSave(serialize({ ...p, gate: { ...p.gate, ...bad } })), null)
  assert.equal(parseSave(serialize({ ...p, gate: undefined })), null)
  const won = winGate(solveProcessor(fillCradle(skipToGate(p0))))
  assert.equal(won.sectors[GATE_ID].state, 'solved')
  const again = replayFinale(won)
  assert.deepEqual([again.gate.won, again.gate.shot, again.gate.ran, again.gate.cradle, again.sectors[GATE_ID].state], [false, false, true, 7, 'open'])
})

// ── PART 2: THE GATE'S PROCESSOR ───────────────────────────────────────
import * as Pg from '../src/levels/program.js'
import * as Pr from '../src/levels/processor.js'
import { gateKeep, inGateKeep, jarSpot, processorLayout } from '../src/levels/gateLayout.js'
import { allBeamLegs } from '../src/beam/legs.js'
import { inLandingView } from '../src/world/crystals.js'
import { furniturePlan } from '../src/world/furniture.js'
import { crystalPlan } from '../src/world/crystals.js'
import { makeSectors } from '../src/sectors/sectors.js'
import { processorShape } from '../src/levels/shapes.js'

const P = (bytes) => Uint8Array.from(bytes)
test('FLASH (50): it sends the byte at memory address A up the column; the register keeps the bytes flashed this run in order; a 5th clears it red and the run reruns', () => {
  assert.equal(Pg.FLASH, 5)
  assert.equal(String.fromCharCode(...Pr.MEMORY), 'EIDRLAWNOSTHVGKU')
  assert.deepEqual([...Pr.MEMORY].slice(0, 1).concat(Pr.MEMORY[4], Pr.MEMORY[8], Pr.MEMORY[12]), [0b01000101, 0b01001100, 0b01001111, 0b01010110])
  // LOAD 9, FLASH, LOAD 2, FLASH: S then D, and it ends
  const r = Pg.simulate(P([0x19, 0x50, 0x12, 0x50]), 4)
  assert.ok(r.ended && !r.stung)
  assert.equal(String.fromCharCode(...Pr.bytesOf(r.flashes)), 'SD')
  // LOAD 0, FLASH, jump if zero to 1: E, E, E, E, then the 5th clears it red (like a sting)
  const run = Pg.createRun()
  const prog = P([0x10, 0x50, 0x41])
  let flashes = 0
  for (let b = 0; b < 20 && run.status === Pg.RUN; b++) {
    Pg.stepRun(run, prog, 3, 0)
    if (run.flashed >= 0) flashes++
  }
  assert.equal(flashes, 4)
  assert.equal(run.status, Pg.STING, 'the 5th flash stops it red')
  for (let b = 0; b < config.program.stingBeats; b++) Pg.stepRun(run, prog, 3, 0)
  assert.deepEqual([run.status, run.flashes, run.pc], [Pg.RUN, 0, 0], 'the register clears and the run starts again')
  // the processor's look: the register's rows, the flashed row's shutter and its light up the column
  const fx = Pr.createProcessorFx(Pr.level.programOf(Pr.level.facesOf(Pr.ANSWER)), Pr.ANSWER)
  fx.dt = 1 / 60
  const seen = []
  for (let i = 0; i < 60 * 12; i++) {
    fx.now += fx.dt
    Pr.stepProcessorFx(fx)
    if (fx.up[1] === 0 || (fx.up[1] > 0 && fx.up[1] < fx.dt / config.processor.flashSeconds + 1e-9)) seen.push(String.fromCharCode(fx.up[0]))
  }
  assert.equal(seen.slice(0, 4).join(''), 'LOVE', 'its light runs up the column a byte a flash')
})

test('the processor: only LOAD 4, FLASH, jump if zero to 5, ADD 4, JUMP 1 of all 16 × 6 × 16 × 6 settings flashes exactly L, O, V, E and ends', () => {
  assert.deepEqual(Pr.level.wheels.map((w) => w.faces.length), [16, 6, 16, 6])
  const out = []
  for (let a = 0; a < 16; a++) for (let b = 0; b < 6; b++) for (let c = 0; c < 16; c++) for (let d = 0; d < 6; d++) if (Pr.level.works(Pr.level.programOf([a, b, c, d]))) out.push([a, b, c, d])
  assert.deepEqual(out, [Pr.ANSWER], `${out.length} of ${16 * 6 * 16 * 6} work`)
  const prog = Pr.level.programOf(Pr.level.facesOf(Pr.ANSWER))
  assert.equal(Pg.hexOf(prog[0]) + Pg.hexOf(prog[1]) + Pg.hexOf(prog[2]) + Pg.hexOf(prog[3]) + Pg.hexOf(prog[4]), '1450452431')
  const r = Pr.level.run(prog)
  assert.equal(String.fromCharCode(...Pr.bytesOf(r.flashes)), 'LOVE')
  assert.ok(r.ended && r.beats === Pr.level.doneBeats(prog) && r.beats === 15, 'it shows complete the beat its run ends (15 beats)')
  // near misses: the end stop at 4 loops on E; ADD C flashes L then E; LOAD 8 flashes O, V, E
  assert.ok(!Pr.level.works(Pr.level.programOf([4, 4, 4, 1])) && !Pr.level.works(Pr.level.programOf([4, 5, 12, 1])) && !Pr.level.works(Pr.level.programOf([8, 5, 4, 1])))
  assert.equal(Pr.CODEX, 'You just ran the whole machine: memory, a loop and a choice, all in light.')
  let p = solveProcessor(skipToGate(freshProgress()))
  assert.ok(p.gate.ran && p.gate.processor === Pr.GOAL && p.codex.includes(Pr.CODEX_ID))
})

test("the processor stands at the Gate's foot on the side facing the Pulley, every piece on the sand (2 cm), clear of the landing spot's view north (all but its low rods and collar), the furniture, the crystals and every beam leg", () => {
  const lay = processorLayout()
  assert.equal(sectorIdAt(lay.center.x, lay.center.z), GATE_ID)
  assert.ok(lay.center.z > 0 && lay.center.x > 0, 'south east: the side facing the Pulley')
  for (const f of lay.foot) assert.ok(Math.abs(groundAt(f.x, f.z) - lay.center.y) < 0.02, 'on the sand')
  for (const l of lay.lanterns) for (const f of l.foot) assert.ok(Math.abs(groundAt(f.x, f.z) - l.y) < 0.02, 'a lantern on the sand')
  // the tall pieces (everything but the low glass rods and the collar round the column's foot) off the view north
  const tall = [...lay.foot.filter((f) => !lay.posts.includes(f)), ...lay.blockers]
  for (const q of tall) assert.ok(!inLandingView(q.x, q.z), `off the landing view (${q.x.toFixed(1)}, ${q.z.toFixed(1)})`)
  assert.ok(config.processor.rods.y < 0.6 && config.processor.footRing.height < 0.6, 'its rods and collar stay low')
  const legs = allBeamLegs()
  for (const q of [...lay.foot, ...lay.blockers]) assert.ok(legDistance(legs, q.x, q.z) > 1.5, 'clear of every beam leg')
  const F = furniturePlan()
  for (const r of F.rocks) assert.ok(!inGateKeep(r.x, r.z, r.size * 0.5), 'no rock on it')
  for (const g of F.grass) assert.ok(!inGateKeep(g.x, g.z), 'no sea grass on it')
  for (const list of [F.ruins.columns, F.ruins.fallen, F.ruins.pipes, F.ruins.gears, [F.ruins.valve]]) for (const r of list) assert.ok(Math.hypot(r.x - lay.center.x, r.z - lay.center.z) > 5, 'the ruins clear of it')
  const C = crystalPlan(makeSectors(), legs)
  for (const c of C.crystals) assert.ok(!inGateKeep(c.x, c.z), 'no crystal on it')
  assert.ok(gateKeep().length > 10)
  const shape = processorShape()
  assert.ok(shape.length >= 8, 'its hologram is its real shape')
})

// ── PART 3: THE FINALE ──────────────────────────────────────────────────
import { branchLayouts, STOPS } from '../src/beam/branch.js'
import { FURNITURE } from '../src/world/furniture.js'

// meters between two segments in 3D (sampled finely: plenty for these lengths)
function segDist(a, b, c, d, n = 400) {
  let best = Infinity
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const p = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t }
    const vx = d.x - c.x
    const vy = d.y - c.y
    const vz = d.z - c.z
    const u = Math.max(0, Math.min(1, ((p.x - c.x) * vx + (p.y - c.y) * vy + (p.z - c.z) * vz) / (vx * vx + vy * vy + vz * vz || 1)))
    best = Math.min(best, Math.hypot(p.x - c.x - vx * u, p.y - c.y - vy * u, p.z - c.z - vz * u))
  }
  return best
}
const leg3 = (l) => [{ x: l.ax, y: l.y, z: l.az }, { x: l.bx, y: l.y, z: l.bz }]

test('the finale beam: from the column toward the Pulley at its height, high over everything, into the top beam (a red spot) or, with the crown up, off the crown up into the cube; clear of every machine, the loop and the branch', () => {
  const g = Fn.finaleGeometry()
  const F = config.finale
  assert.ok(Math.abs(Math.hypot(g.from.x, g.from.z) - config.world.gate.radius) < 1e-9, 'it leaves the column\'s surface')
  assert.ok(g.from.y === F.beamY && g.spot.y === F.beamY && g.crown.y === F.beamY)
  assert.ok(Math.abs(F.beamY - (config.pulley.height + 0.02)) < 0.06, "the red spot on the top beam's brass face")
  assert.ok(g.spot.z > g.crown.z, 'the crown up stands in front of the top beam (the Gate side)')
  // clear of the loop and the branch (3D)
  const across = [g.from, g.crown]
  const up = [g.crown, g.bottom]
  for (const l of [...held, ...branch]) {
    const [c, d] = leg3(l)
    assert.ok(segDist(across[0], across[1], c, d) > 1.5, 'the beam over the loop and the branch')
    assert.ok(segDist(up[0], up[1], c, d) > 1.5, 'the up leg clear')
  }
  // over every machine: nothing but the Pulley stands within 2 m of its line (and the Gate's furniture is low)
  const lays = branchLayouts()
  for (const k of STOPS) for (const b of lays.stops[k].blockers) assert.ok(legDistance([{ ax: g.from.x, az: g.from.z, bx: g.crown.x, bz: g.crown.z }], b.x, b.z) > 2, `${k} off its line`)
  for (const r of Object.values(lays.relays)) assert.ok(legDistance([{ ax: g.from.x, az: g.from.z, bx: g.crown.x, bz: g.crown.z }], r.center.x, r.center.z) > 2)
  for (const c of FURNITURE.ruins.columns) assert.ok(c.h < F.beamY - 1)
  assert.ok(config.furniture.rocks.gateSize[1] < F.beamY - 2 && config.crystals.height[1] < F.beamY - 1.5)
  const pl = processorLayout()
  for (const b of pl.blockers) assert.ok(legDistance([{ ax: g.from.x, az: g.from.z, bx: g.crown.x, bz: g.crown.z }], b.x, b.z) > 3, 'the processor off it')
  // the up leg never through the column or its bands
  for (let i = 0; i <= 200; i++) {
    const t = i / 200
    const y = g.crown.y + (g.bottom.y - g.crown.y) * t
    const r = Math.hypot(g.crown.x + (g.bottom.x - g.crown.x) * t, g.crown.z + (g.bottom.z - g.crown.z) * t)
    if (y < config.gateBands.rings[3][1] + 4) assert.ok(r > config.gateBands.radius + 1, 'off the column')
  }
  assert.ok(Math.hypot(g.bottom.x, g.bottom.z) < 1e-9 && g.bottom.y < config.world.dome.radius, 'the cube hangs at the top of the dome, over the Gate')
})

test('the word as light: L, O, V, E a beat a bit (lit = 1), then dark; the cube takes it whole only with the crown up: the chord, it stops and opens, the jar sinks and lands', () => {
  const bits = Array.from({ length: Fn.cycleBeats() }, (_, b) => Fn.streamBit(b))
  assert.equal(bits.slice(0, 32).join(''), '01001100010011110101011001000101')
  assert.ok(bits.slice(32).every((b) => b === -1) && bits.length === 32 + config.finale.gapBeats)
  const f = Fn.createFinale()
  f.dt = 1 / 60
  f.ran = true
  f.crownGoal = Fn.notchOf(6)
  const beat = config.act5.beat
  let taken = -1
  let landed = -1
  for (let i = 0; i < 60 * 60 && taken < 0; i++) {
    f.now += f.dt
    if (Fn.stepFinale(f) === Fn.TAKEN) taken = i
  }
  assert.equal(taken, -1, 'with 6 gems the beam only burns the top beam')
  f.crownGoal = 1
  let upAt = -1
  for (let i = 0; i < 60 * 200 && landed < 0; i++) {
    f.now += f.dt
    const ev = Fn.stepFinale(f)
    if (f.up && upAt < 0) upAt = f.now
    if (ev === Fn.TAKEN) taken = f.now
    if (ev === Fn.LANDED) landed = f.now
  }
  assert.ok(upAt > 0 && taken > upAt, 'it takes the word only after the crown is up')
  const n = Fn.cycleBeats() * beat
  assert.ok(taken - upAt <= 2 * n + beat && taken - upAt >= Fn.WORD_BEATS * beat - 1e-6, `a whole word went in (${(taken - upAt).toFixed(1)} s)`)
  assert.ok(f.won && f.rate === 0 && f.open === 1, 'still and open')
  assert.ok(Math.abs(landed - taken - config.finale.jarAt - config.finale.fallSeconds) < 0.1, 'the jar lands after its fall')
  const j = jarSpot()
  assert.ok(f.landed && f.jarX === j.x && f.jarZ === j.z && Math.abs(f.jarY - j.y) < 1e-9)
  // a loaded won game: the cube open, the jar down; ?dev's replay: shut and spinning, no jar
  const w = Fn.createFinale()
  Fn.syncFinale(w, { cradle: 7, ran: true, won: true }, true)
  assert.ok(w.up && w.open === 1 && w.landed)
  Fn.syncFinale(w, { cradle: 7, ran: true, won: false })
  assert.ok(!w.won && w.open === 0 && !w.landed && w.rate > 0)
})

test("the jar's spot: on the sand at the landing spot's side of the Gate, clear of the column, the processor, every beam (its fall too), the furniture and the landing spot", () => {
  const j = jarSpot()
  const P = config.player
  assert.ok(Math.abs(groundAt(j.x, j.z) - j.y) < 1e-9 && j.z > 0, "on the sand, the landing spot's side")
  assert.ok(Math.hypot(j.x, j.z) > config.world.gate.radius + P.gateClearance + 1.5, 'off the column')
  assert.ok(Math.hypot(j.x, j.z - P.startDistance) > 3 && Math.hypot(j.x, j.z - P.startDistance) < 6, 'beside the landing spot (in sight as you land)')
  assert.ok(legDistance(allBeamLegs(), j.x, j.z) > 2, 'off every beam leg')
  const g = Fn.finaleGeometry()
  assert.ok(legDistance([{ ax: g.from.x, az: g.from.z, bx: g.crown.x, bz: g.crown.z }], j.x, j.z) > 1.5 + config.finale.sway, 'its fall off the finale beam')
  for (const b of FURNITURE.blockers) assert.ok(Math.hypot(b.x - j.x, b.z - j.z) > b.r + 0.8, 'off the furniture')
  for (const b of processorLayout().blockers) assert.ok(Math.hypot(b.x - j.x, b.z - j.z) > 3, 'off the processor')
  assert.equal(sectorIdAt(j.x, j.z), GATE_ID)
})

test('the final shot: from the camera up to the top of the dome, looking straight down, holding, back down to where it began; never through the dome, the column or the cube; walking or Esc skips it back', () => {
  const S = config.shot
  const R = config.world.dome.radius
  const cubeLow = config.finale.cube.y - config.finale.cube.size / 2
  const starts = [[0, 1.7, 10], [-2.6, 1.15 + 0.4, 7.4], [0, 1.7, 3.71], [3.5, 1.7, -1.5], [0, 1.7, -219], [155, 1.7, 155], [-219, 1.7, 0]]
  for (const [x, y, z] of starts) {
    const s = Fn.createShot()
    Fn.startShot(s, x, y, z)
    let top = 0
    let looked = 0
    let t = 0
    let ended = false
    while (!ended && t < 60) {
      ended = Fn.stepShot(s, 1 / 60)
      t += 1 / 60
      assert.ok(Math.hypot(s.x, s.y, s.z) < R - S.domeClear, `inside the dome (${s.x.toFixed(1)}, ${s.y.toFixed(1)}, ${s.z.toFixed(1)})`)
      if (s.y < S.clearColumn) assert.ok(Math.hypot(s.x, s.z) > config.world.gate.radius + 0.3 || s.y < 0, 'never through the column')
      assert.ok(s.y < cubeLow - 3, 'under the cube')
      top = Math.max(top, s.y)
      looked = Math.max(looked, s.look)
    }
    assert.ok(ended, 'it ends')
    assert.ok(Math.abs(t - S.riseSeconds - S.holdSeconds - S.downSeconds) < 0.1, `it takes ${t.toFixed(1)} s`)
    assert.ok(Math.abs(top - S.top) < 1e-6 && looked === 1, 'up to the top, looking straight down')
    assert.ok(Math.hypot(s.x - x, s.y - y, s.z - z) < 1e-6 && s.k === 0, 'back where it began')
  }
  const s = Fn.createShot()
  Fn.startShot(s, 0, 1.7, 10)
  for (let i = 0; i < 60 * 9; i++) Fn.stepShot(s, 1 / 60)
  Fn.skipShot(s)
  let t = 0
  while (Fn.shotOn(s)) {
    Fn.stepShot(s, 1 / 60)
    t += 1 / 60
  }
  assert.ok(t <= S.skipSeconds + 0.05, `skipped back in ${t.toFixed(2)} s`)
})

// ── PART 4: THE RUN 14 FIX ──────────────────────────────────────────────
import * as Fx from '../src/levels/programFx.js'
import * as In from '../src/levels/instructions.js'
import * as Cs from '../src/levels/choices.js'
import * as Bp from '../src/levels/brokenProgram.js'

test('the Run 14 fix: every hex wheel and the step wheels turn back a face on a right click (or a Shift click), on the program machines and the processor; their drums turn back too', () => {
  for (const L of [In.level, Cs.level, Pr.level]) {
    for (let i = 0; i < L.wheels.length; i++) {
      const m = L.wheels[i].faces.length
      let s = L.create(0)
      s = L.click(s, i, -1).state
      assert.equal(s.vals[i], m - 1, 'back from the first face to the last')
      s = L.click(s, i, 1).state
      assert.equal(s.vals[i], 0, 'and on again')
    }
  }
  // Choices' step wheels: 1 → F (back) → C (back)
  let c = Cs.level.create(0)
  c = Cs.level.click(c, 0, -1).state
  c = Cs.level.click(c, 0, -1).state
  assert.equal(Cs.level.wheels[0].faces[c.vals[0]], 0xc)
  // The Broken Program: an open line's opcode and number wheels back
  let b = Bp.createBroken()
  b = Bp.clickBroken(b, 2).state
  b = Bp.clickBroken(b, Bp.OP_WHEEL + 2, -1).state
  assert.equal(b.byte >> 4, 2, 'JUMP back to ADD')
  b = Bp.clickBroken(b, Bp.ARG_WHEEL + 2, -1).state
  assert.equal(b.byte & 15, 3)
  b = Bp.clickBroken(b, Bp.OP_WHEEL + 2, 1).state
  b = Bp.clickBroken(b, Bp.OP_WHEEL + 2, 1).state
  b = Bp.clickBroken(b, Bp.ARG_WHEEL + 2, 1).state
  assert.equal(b.byte, 0x44, 'the fix, reached back and on')
  // the drum turns back (its angle goes down a face)
  const spec = { n: 5, wheels: [{ piece: 0, step: false }, { piece: 1, step: true }], bot: 39, cell: 0, demo: null, hornets: [], mask: 0, bellows: 30, flywheel: 31, piston: 32, bead: -1, shutter: -1, lift: 0 }
  const fx = Fx.createProgramFx(spec, Uint8Array.from([0x10, 0x20, 0x30, 0x40, 0x50]), [3, 0])
  const g0 = fx.goal[0]
  Fx.turnWheelFx(fx, 0, 2, -1)
  assert.ok(Math.abs(fx.goal[0] - (g0 - (Math.PI * 2) / 16)) < 1e-9, 'a hex wheel back one face')
  Fx.turnWheelFx(fx, 1, 3, -1)
  assert.ok(Math.abs(fx.goal[1] + Math.PI / 2) < 1e-9, 'a step wheel back one face')
})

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
    // (Run 16) the lowest of each across the windows: a real leak or real garbage shows in all three; under load a background compile can land in one window
    best = { alloc: Math.min(best.alloc, alloc), kept: Math.min(best.kept, h2 - h0) }
  }
  return best
}

test("Run 15's frame code makes no garbage (10,000 frames): the finale (the crown riding, the word as light, the cube opening, the jar sinking), the cradle's and the processor's looks, the flash's light, the final shot", (t) => {
  const f = Fn.createFinale()
  f.dt = 1 / 60
  f.ran = true
  const pieces = new Float32Array(160)
  const sel = new Float32Array(16)
  const look = Fn.createCradleLook(pieces, sel, 22, 21, config.crown.link * 0.78)
  const fx = Pr.createProcessorFx(Pr.level.programOf(Pr.level.facesOf(Pr.ANSWER)), Pr.ANSWER)
  fx.dt = 1 / 60
  const fl = new Float32Array(4)
  const bits = new Float32Array(8)
  const shot = Fn.createShot()
  const frame = (i) => {
    f.now += f.dt
    f.crownGoal = ((i >> 9) % 8) / 7 // (it rides up and down a notch at a time)
    if ((i & 8191) === 0 && f.won) Fn.unWin(f)
    Fn.stepFinale(f)
    look.set = (i >> 9) % 8
    look.now = f.now
    Fn.writeCradle(f, look)
    fx.now += fx.dt
    Pr.stepProcessorFx(fx)
    Pr.writeFlash(fx, fl, bits)
    if (!Fn.shotOn(shot)) Fn.startShot(shot, 0, 1.7, 10)
    Fn.stepShot(shot, 1 / 60)
  }
  const r = measure(frame)
  assert.ok(r.alloc < 24 * 1024, `allocated ${(r.alloc / 1024).toFixed(1)} kB over 10,000 frames`)
  assert.ok(r.kept < 16 * 1024, `kept ${(r.kept / 1024).toFixed(1)} kB`)
  t.diagnostic(`run 15 frame code: ${(r.alloc / 1024).toFixed(1)} kB allocated in 10,000 frames, ${(r.alloc / 1024 / 10).toFixed(2)} kB per 1,000; ${(r.kept / 1024).toFixed(1)} kB kept`)
})
