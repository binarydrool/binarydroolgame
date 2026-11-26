// ACT 1, start to finish, in plain Node: the Pulley, B and C, the second
// byte, the full aim (Switchboard → A → B → C → the Switchboard, exactly
// one right setting per leg), the 9 second lock and its reset, the unlock
// graph with Act 1 and the beam map's plan, and the machines' pieces on
// their sand pads.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import config from '../src/game.config.js'
import { makeSectors, PLAN } from '../src/sectors/sectors.js'
import { GATE_ID } from '../src/sectors/geometry.js'
import { groundAt } from '../src/world/ground.js'
import { LOOP_LOCKED } from '../src/beam/beam.js'
import { ARROW_TURNS, RIGHT_TURNS, SPINE_IDS, faceAngle, makeSpine } from '../src/beam/spine.js'
import { GOAL, WEIGHTS, createPulley, createPulleyFx, moveWeight, stepPulleyFx, toggleWeight, totalOf } from '../src/levels/pulley.js'
import { createDial, dialLevers, dialValue, flipDial } from '../src/levels/dial.js'
import { BYTE, BYTE2, TIMING, TIMING2, createSwitchboard, flip, readByte, sequenceOf, signalAt } from '../src/levels/switchboard.js'
import { AFTER_PUZZLES, AIMED, HIT_B, HIT_C, HIT_HOME, createMachine, setLaser, setSettings, skipToLaser, stepMachine, syncMachine } from '../src/levels/act1.js'
import { pulleyLayout, switchboardLayout, turntableLayout } from '../src/levels/layout.js'
import { LOOP_OPENS, act1Stage, fireLaser, freshProgress, finishLayer, lockLoop, opensOf, parseSave, serialize, UNLOCK_GRAPH } from '../src/progress/progress.js'

const sectors = makeSectors()
const at = (id) => sectors.find((s) => s.id === id)
const DT = 1 / 60

test('the Pulley: only 8 + 2 + 1 makes 11, and a player hanging weights solves it once', () => {
  assert.deepEqual(WEIGHTS, [8, 4, 2, 1])
  assert.equal(GOAL, 11)
  // every way to hang the 4 weights: exactly one adds to 11
  const ways = []
  for (let m = 0; m < 16; m++) {
    const hung = [8, 4, 2, 1].map((w) => (m & w) !== 0)
    if (totalOf(hung) === GOAL) ways.push(hung)
  }
  assert.deepEqual(ways, [[true, false, true, true]])
  // the solver: from all lifted, hang each weight the goal's bits need (highest first)
  let st = createPulley(0)
  const fx = createPulleyFx(st)
  let matches = 0
  for (let i = 0; i < 4; i++) {
    if (((GOAL >> (3 - i)) & 1) === 0) continue
    const r = toggleWeight(st, i)
    st = r.state
    moveWeight(fx, i, st.hung[i], totalOf(st.hung))
    if (r.events.includes('match')) matches++
  }
  assert.equal(matches, 1, 'it completes once, at 11')
  assert.ok(st.solved)
  // the cube rides up to notch 11 (frames), the weights reach their hooks
  for (let i = 0; i < 240; i++) {
    fx.now += DT
    fx.dt = DT
    stepPulleyFx(fx)
  }
  assert.equal(fx.shown, 11)
  assert.deepEqual([...fx.place], [1, 0, 1, 1])
  // lifting one and hanging it again never completes it twice; solved stays solved
  const again = toggleWeight(toggleWeight(st, 3).state, 3)
  assert.ok(!again.events.includes('match') && again.state.solved)
})

test('B and C: exactly one dial setting faces each mirror along its arrow, and the levers find it', () => {
  const sp = makeSpine()
  const seen = []
  for (const key of ['B', 'C']) {
    const c = sp.cubes[key]
    const lay = turntableLayout({ x: c.x, z: c.z }, c.angle0, faceAngle(c, ARROW_TURNS[key]))
    const arrowWorld = lay.arrow.angle + lay.turn
    const fits = []
    for (let v = 0; v < 16; v++) {
      const d = faceAngle(c, v) - arrowWorld
      if (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < 1e-6) fits.push(v)
    }
    assert.deepEqual(fits, [ARROW_TURNS[key]], `${key}: one turn faces its arrow`)
    assert.notEqual(ARROW_TURNS[key], RIGHT_TURNS[key], `${key}: the arrow is not the aiming answer`)
    seen.push(Math.round((((arrowWorld * 180) / Math.PI) % 360 + 360) % 360))
    // the solver: flip the levers the answer's bits need, from all down
    let st = createDial(0, ARROW_TURNS[key])
    let matched = 0
    dialLevers(ARROW_TURNS[key]).forEach((upNeeded, i) => {
      if (!upNeeded) return
      const r = flipDial(st, i)
      st = r.state
      if (r.events.includes('match')) matched++
    })
    assert.equal(matched, 1)
    assert.ok(st.solved && st.value === ARROW_TURNS[key])
    assert.equal(dialValue(dialLevers(st.value)), st.value)
    // the arrow lies on the sand clear of the dial's pedestal
    const ped = lay.dial.pedestal
    for (const p of lay.arrow.points) assert.ok(Math.hypot(p.lx - ped.lx, p.lz - ped.lz) > 0.6, `${key}'s arrow clears its dial`)
  }
  assert.notEqual(seen[0], seen[1], 'each has a different arrow')
  assert.deepEqual(ARROW_TURNS, { B: 3, C: 10 })
})

test('the second byte: 01001100 (L) at 1 beat a slot with the green start, read and solved like a player', () => {
  assert.equal(BYTE2, '01001100')
  assert.equal(String.fromCharCode(parseInt(BYTE2, 2)), 'L')
  assert.equal(TIMING2.slot, 1)
  const seq = sequenceOf(TIMING2, BYTE2)
  assert.equal(seq.length, 9, 'the green start and 8 slots of one beat')
  assert.equal(signalAt(seq, 0.2), 'start')
  for (const from of [0, 0.3, 2.7, 5.1, 8.95]) assert.equal(readByte(seq, from), BYTE2, `read from beat ${from}`)
  // the first byte's levers don't fire it; levers flipped to the light do
  assert.ok(!flip(createSwitchboard(false, BYTE2), 0, BYTE2).events.includes('match'))
  let st = createSwitchboard(false, BYTE2)
  let fired = 0
  for (let i = 0; i < 8; i++) {
    if (BYTE2[i] !== '1') continue
    const r = flip(st, i, BYTE2)
    st = r.state
    if (r.events.includes('match')) fired++
  }
  assert.equal(fired, 1)
  assert.notEqual(BYTE, BYTE2)
  assert.equal(readByte(sequenceOf(TIMING, BYTE), 0), BYTE, 'the first byte still reads as before')
})

test('the full aim: exactly one right setting per leg, Switchboard → A → B → C → back into the Switchboard', () => {
  const m = createMachine()
  m.dt = DT
  setLaser(m, true)
  // as the first puzzles leave them: under A's cube, into its backstop
  setSettings(m, AFTER_PUZZLES)
  stepMachine(m)
  assert.equal(m.end, 'A backstop')
  assert.equal(m.hits, 0)
  // the laser's notch at A is not the Pulley's 11
  assert.equal(m.spine.rightHeights.A, AIMED.weights)
  assert.notEqual(AIMED.weights, GOAL)
  // A: every weight total and every turn; only one sends it to B
  const legA = []
  for (let w = 0; w < 16; w++)
    for (let t = 0; t < 16; t++) {
      setSettings(m, { ...AFTER_PUZZLES, weights: w, turnA: t })
      stepMachine(m)
      if (m.trace.nBounced >= 1 && m.trace.bounced[0] === m.spine.cubes.A && (m.trace.end === m.spine.cubes.B || m.trace.bounced[1] === m.spine.cubes.B)) legA.push([w, t])
    }
  assert.deepEqual(legA, [[AIMED.weights, AIMED.turnA]])
  // B (A aimed): only one turn sends it to C
  const legB = []
  for (let t = 0; t < 16; t++) {
    setSettings(m, { ...AFTER_PUZZLES, weights: AIMED.weights, turnA: AIMED.turnA, turnB: t })
    stepMachine(m)
    if (m.trace.bounced[1] === m.spine.cubes.B && (m.trace.end === m.spine.cubes.C || m.trace.bounced[2] === m.spine.cubes.C)) legB.push(t)
  }
  assert.deepEqual(legB, [AIMED.turnB])
  // C (A and B aimed): only one turn sends it home into the Switchboard's center light
  const legC = []
  for (let t = 0; t < 16; t++) {
    setSettings(m, { ...AIMED, turnC: t })
    stepMachine(m)
    if ((m.hits & HIT_HOME) !== 0) legC.push(t)
  }
  assert.deepEqual(legC, [AIMED.turnC])
  setSettings(m, AIMED)
  stepMachine(m)
  assert.equal(m.hits & (HIT_B | HIT_C | HIT_HOME), HIT_B | HIT_C | HIT_HOME, 'every receiver lit')
  assert.deepEqual(AIMED, { weights: 6, turnA: 5, turnB: 9, turnC: 14 })
})

test('the loop: the machine turns red while held, fades back if broken, locks at 9 s and stays', () => {
  const m = createMachine()
  m.dt = DT
  setLaser(m, true)
  setSettings(m, AIMED)
  let t = 0
  while (t < 8.5) {
    assert.notEqual(stepMachine(m), LOOP_LOCKED)
    t += DT
  }
  assert.ok(m.red > 0.9 && m.red < 1, `nearly red at 8.5 s (${m.red.toFixed(2)})`)
  // broken before 9 s: it fades back and the hold starts again
  setSettings(m, { turnB: 0 })
  for (let i = 0; i < 60 * config.loop.redFade + 2; i++) stepMachine(m)
  assert.equal(m.red, 0)
  assert.equal(m.loop.held, 0)
  setSettings(m, AIMED)
  let locks = 0
  let lockedAt = -1
  for (let i = 0; i < 60 * 12; i++) if (stepMachine(m) === LOOP_LOCKED) {
      locks++
      lockedAt = i * DT
    }
  assert.equal(locks, 1, 'it locks once')
  assert.ok(Math.abs(lockedAt - config.beam.holdSeconds) < 3 * DT, `after 9 s (${lockedAt.toFixed(2)} s)`)
  assert.ok(m.locked && m.red === 1)
  // once locked, it holds: the machines no longer move, the red stays
  assert.equal(setSettings(m, { turnC: 0 }), false)
  for (let i = 0; i < 120; i++) stepMachine(m)
  assert.ok(m.red === 1 && (m.hits & HIT_HOME) !== 0)
})

test('the unlock graph with Act 1: every stage in order, the gem, the next sector, the save', () => {
  let p = freshProgress()
  const stages = [act1Stage(p)]
  p = finishLayer(p, SPINE_IDS.switchboard, 'prove')
  stages.push(act1Stage(p))
  p = finishLayer(p, SPINE_IDS.A, 'prove')
  stages.push(act1Stage(p))
  assert.equal(p.sectors[SPINE_IDS.B].state, 'new')
  assert.equal(p.sectors[SPINE_IDS.C].state, 'new')
  p = finishLayer(p, SPINE_IDS.C, 'prove')
  stages.push(act1Stage(p))
  p = finishLayer(p, SPINE_IDS.B, 'prove')
  stages.push(act1Stage(p))
  p = fireLaser(p)
  stages.push(act1Stage(p))
  assert.equal(p.sectors[LOOP_OPENS[0]].state, 'locked', 'the next sector waits for the loop')
  p = lockLoop(p)
  stages.push(act1Stage(p))
  assert.deepEqual(stages, ['switchboard', 'pulley', 'mirrors', 'mirrors', 'wake', 'aim', 'locked'])
  assert.equal(p.gems, 1, 'the loop pays one gem')
  assert.equal(lockLoop(p).gems, 1, 'only once')
  assert.equal(p.sectors[LOOP_OPENS[0]].state, 'new')
  assert.deepEqual([at(LOOP_OPENS[0]).ring, at(LOOP_OPENS[0]).slice], [1, 2], 'Honeycomb, Ring 1 slice 2')
  assert.deepEqual(parseSave(serialize(p)), p, 'the save keeps it all')
  // ?dev's skip lands at the laser
  const skipped = skipToLaser(freshProgress())
  assert.equal(act1Stage(skipped), 'aim')
  assert.deepEqual({ ...skipped.act1, laser: undefined, loop: undefined }, { ...AFTER_PUZZLES, laser: undefined, loop: undefined })
  // a machine follows the save
  const m = createMachine()
  syncMachine(m, p)
  assert.ok(m.on && m.locked && m.red === 1)
})

test('the beam map: all 32 lessons once, in order along the chain, each Ring Lock in its own ring', () => {
  const lessons = PLAN.map((x) => x[1])
  assert.deepEqual([...lessons].sort((a, b) => a - b), Array.from({ length: 32 }, (_, i) => i + 1))
  // Act 1: the Switchboard, A, B and C hold lessons 1 to 4
  assert.deepEqual([SPINE_IDS.switchboard, SPINE_IDS.A, SPINE_IDS.B, SPINE_IDS.C].map((id) => at(id).level), [1, 2, 3, 4])
  // the Ring Locks (lessons 8, 16, 24, 32) sit in rings 1, 2, 3, 4
  for (const [lesson, ring] of [[8, 1], [16, 2], [24, 3], [32, 4]]) assert.equal(sectors.find((s) => s.level === lesson).ring, ring, `lesson ${lesson}`)
  // from the loop's sector the graph walks lessons 5, 6, ... 32, then the Gate
  let id = LOOP_OPENS[0]
  const walk = []
  while (id !== GATE_ID) {
    walk.push(at(id).level)
    const next = opensOf(id)
    assert.equal(next.length, 1, `sector ${id} opens one`)
    id = next[0]
  }
  assert.deepEqual(walk, Array.from({ length: 28 }, (_, i) => i + 5))
  assert.equal(Object.keys(UNLOCK_GRAPH).length, 32)
})

test("the Act 1 machines' pieces sit on their flat sand pads (within 2 cm)", () => {
  const sp = makeSpine()
  const flat = (pts, what) => {
    const y0 = groundAt(pts[0].x, pts[0].z)
    for (const p of pts) {
      assert.ok(Math.abs(groundAt(p.x, p.z) - p.y) < 1e-9, `${what}: y is the sand there`)
      assert.ok(Math.abs(p.y - y0) < 0.02, `${what}: on the flat pad`)
    }
  }
  const sb = switchboardLayout(at(SPINE_IDS.switchboard).center)
  flat([...sb.panel.foot, ...sb.lanterns.flatMap((l) => l.foot)], 'the Switchboard')
  const pa = pulleyLayout(at(SPINE_IDS.A).center)
  flat([pa.center, ...pa.plinth.foot, ...pa.shelf.foot, ...pa.back.foot, ...pa.dial.pedestal.foot, ...pa.lanterns.flatMap((l) => l.foot)], 'the Pulley')
  for (const key of ['B', 'C']) {
    const c = sp.cubes[key]
    const tl = turntableLayout({ x: c.x, z: c.z }, c.angle0, faceAngle(c, ARROW_TURNS[key]))
    flat([tl.center, ...tl.drum.foot, ...tl.arrow.points, ...tl.dial.pedestal.foot, ...tl.lanterns.flatMap((l) => l.foot)], `turntable ${key}`)
  }
})
