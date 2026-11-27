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

test('the save (version 9): gems set, the processor\'s wheels, ran, won, the shot; an older save or a bad value starts fresh; ?dev replays the finale', () => {
  assert.equal(config.save.version, 9)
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

v8.setFlagsFromString('--expose-gc')
const gc = vm.runInNewContext('gc')
