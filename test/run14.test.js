// RUN 14: lessons 28 to 32 (Instructions, Loops, Choices, The Broken
// Program, Ring Lock E), the end of Act 5, the branch to the Gate. The
// program engine; a solver for each level (each answer the only one); the
// branch's new legs (both relays, The Broken Program's shift, Ring Lock E's)
// clear and live stop by stop to the Gate's receiver; every crossing; the
// held loop home and locked with everything solved; the unlock graph; 7
// gems; every piece on the sand; the save (version 8); the Light Jars fix;
// the heap check over the new frame code.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import v8 from 'node:v8'
import vm from 'node:vm'
import { readFileSync } from 'node:fs'
import config from '../src/game.config.js'
import { makeSectors } from '../src/sectors/sectors.js'
import { GATE_ID, sectorIdAt } from '../src/sectors/geometry.js'
import { groundAt, padAt, padCenter } from '../src/world/ground.js'
import { createTrace, endsIn, makeShape, traceBeam } from '../src/beam/beam.js'
import { applySettings, makeSpine } from '../src/beam/spine.js'
import { BRANCH_IDS, LAST, RELAYS, RUN13, RUN14, STOPS, branchLayouts, branchLegs, endStop, makeBranch, middleOfSector, setOpen } from '../src/beam/branch.js'
import { allBeamLegs, beamLegs, legDistance } from '../src/beam/legs.js'
import { AIMED, HIT_HOME, createMachine, stepMachine, syncMachine } from '../src/levels/act1.js'
import { BRANCH_LANDED, LEVELS, createBranchMachine, skipToAct5, solveLevel, stepBranch, syncBranch } from '../src/levels/act2.js'
import { UNLOCK_GRAPH, freshAct2, freshProgress, parseSave, serialize } from '../src/progress/progress.js'
import * as Pg from '../src/levels/program.js'
import * as Fx from '../src/levels/programFx.js'
import * as In from '../src/levels/instructions.js'
import * as Lo from '../src/levels/loops.js'
import * as Cs from '../src/levels/choices.js'
import * as Bp from '../src/levels/brokenProgram.js'
import * as Lk from '../src/levels/ringLock.js'
import * as Jr from '../src/levels/lightJars.js'
import { REAL, SHAPES } from '../src/levels/shapes.js'
import { crystalPlan } from '../src/world/crystals.js'
import { furniturePlan } from '../src/world/furniture.js'

const sectors = makeSectors()
const lays = branchLayouts()
const act1 = beamLegs()
const P = (bytes) => Uint8Array.from(bytes)
const hex = (cells) => cells.map((c) => c.toString(16).toUpperCase()).join(' ')
// every setting of a wheel level: the ones that complete it
function solutions(L) {
  const sizes = L.wheels.map((w) => w.faces.length)
  const total = sizes.reduce((a, b) => a * b, 1)
  const out = []
  const vals = sizes.map(() => 0)
  for (let k = 0; k < total; k++) {
    let t = k
    for (let i = 0; i < sizes.length; i++) {
      vals[i] = t % sizes[i]
      t = Math.floor(t / sizes[i])
    }
    if (L.works(L.programOf(vals))) out.push(vals.map((v, i) => L.wheels[i].faces[v]))
  }
  return { total, out }
}

test('the program engine: LOAD, ADD (wrapping in 4 bits), JUMP and jump if zero; the trail; the end and its rest; a hornet\'s sting; a run that never ends', () => {
  // LOAD and ADD move the bot to cell A and light it; 1 right, 4 down, F left, C up; past F wraps to 0
  let r = Pg.simulate(P([0x13, 0x21, 0x24, 0x2f, 0x2c, 0x2c, 0x2d]), 7)
  assert.deepEqual(r.moves, [3, 4, 8, 7, 3, 0xf, 0xc])
  assert.ok(r.ended && !r.stung && r.trail === Pg.maskOf([3, 4, 8, 7, 0xf, 0xc]) && r.a === 0xc && r.cell === 0xc)
  assert.equal(r.beats, 7, 'one line a beat; it ends as the pointer passes the last line')
  assert.equal(Pg.simulate(P([0x1f, 0x21]), 2).a, 0, 'F + 1 wraps to 0')
  // a jump to the end stop ends the run; a jump if zero jumps only on 0
  assert.deepEqual(Pg.simulate(P([0x15, 0x33, 0x21, 0x21]), 4).moves, [5, 6], 'JUMP 3 skips line 2')
  r = Pg.simulate(P([0x12, 0x34, 0x21]), 3)
  assert.ok(r.ended && r.moves.length === 1 && r.beats === 2, 'JUMP to the line count (the end stop) ends it')
  assert.deepEqual(Pg.simulate(P([0x11, 0x43, 0x21]), 3).moves, [1, 2], 'not zero: jump if zero runs on')
  assert.deepEqual(Pg.simulate(P([0x10, 0x43, 0x21]), 3).moves, [0], 'zero: it jumps (here to the end)')
  // the demo of Choices: 13 2F 44 31 counts down 3, 2, 1, 0 and jump if zero lets it out on 0
  r = Pg.simulate(Cs.DEMO, 4)
  assert.ok(r.ended && r.cell === 0)
  assert.deepEqual(r.moves, [3, 2, 1, 0])
  // the demo of Instructions: 10 21 24 31 staircases forever
  r = Pg.simulate(In.DEMO, 4, 0, 200, 9)
  assert.ok(!r.ended)
  assert.deepEqual(r.moves, [0, 1, 5, 6, 0xa, 0xb, 0xf, 0, 4])
  // the run, beat by beat: it ends, rests program.restBeats, the board clears, it runs again; a sting reruns after program.stingBeats
  const run = Pg.createRun()
  const prog = P([0x12, 0x21])
  for (let i = 0; i < 2; i++) Pg.stepRun(run, prog, 2, 0)
  assert.ok(run.status === Pg.END && run.trail === Pg.maskOf([2, 3]))
  for (let i = 0; i < config.program.restBeats; i++) Pg.stepRun(run, prog, 2, 0)
  assert.ok(run.status === Pg.RUN && run.trail === 0 && run.cell === Pg.DOCK && run.pc === 0, 'after its rest the board clears, the bot back in its dock')
  Pg.stepRun(run, prog, 2, 0)
  assert.equal(run.cell, 2, 'and it runs again')
  const sting = Pg.createRun()
  Pg.stepRun(sting, P([0x13, 0x2f]), 2, Pg.maskOf([2]))
  Pg.stepRun(sting, P([0x13, 0x2f]), 2, Pg.maskOf([2]))
  assert.ok(sting.status === Pg.STING && sting.cell === 2, 'landing on a hornet stops it')
  for (let i = 0; i < config.program.stingBeats; i++) Pg.stepRun(sting, P([0x13, 0x2f]), 2, Pg.maskOf([2]))
  assert.ok(sting.status === Pg.RUN && sting.cell === Pg.DOCK, 'it reruns after its beats')
  // a run that never ends keeps going
  r = Pg.simulate(P([0x10, 0x21, 0x31]), 3, 0, 300, 64)
  assert.ok(!r.ended && r.moves.length === 64)
  // the look's board follows the same run by the Gate's beat (a long gap is caught up)
  const b = Pg.createBoard()
  Pg.restartBoard(b, 100)
  b.v[4] = 1 / 60
  Pg.stepBoard(b, P([0x19, 0x2f, 0x2c]), 3, 0, 103)
  assert.ok(b.run.status === Pg.END && b.run.trail === Pg.maskOf([9, 8, 4]))
})

test('Instructions: only LOAD 9, ADD F, ADD C, JUMP 5, (ADD 8), ADD 1 of all 16 × 16 × 16 × 7 × 16 settings draws 9, 8, 4, 5 and ends', () => {
  assert.deepEqual(In.OPS, [Pg.LOAD, Pg.ADD, Pg.ADD, Pg.JUMP, Pg.ADD, Pg.ADD])
  assert.equal(Pg.argOf(In.level.programOf([0, 0, 0, 0, 0])[4]), 8, 'line 4 punched ADD 8 (the trap)')
  assert.deepEqual(In.WHEELS.map((w) => w.faces.length), [16, 16, 16, 7, 16], 'the jump\'s wheel offers 0 to the end stop (6)')
  const { total, out } = solutions(In.level)
  assert.equal(total, 16 * 16 * 16 * 7 * 16)
  assert.deepEqual(out, [[9, 0xf, 0xc, 5, 1]])
  const prog = In.level.programOf(In.level.facesOf(In.ANSWER))
  assert.deepEqual([...prog].map((b) => b.toString(16)), ['19', '2f', '2c', '35', '28', '21'])
  assert.deepEqual(Pg.simulate(prog, 6).moves, In.STEPS)
  assert.equal(In.level.doneBeats(prog), 5, 'it shows complete the beat its run ends')
  // JUMP 4 runs the trap: the bot goes to C, not 5
  const trap = In.level.programOf(In.level.facesOf([9, 0xf, 0xc, 4, 1]))
  assert.deepEqual(Pg.simulate(trap, 6).moves, [9, 8, 4, 0xc, 0xd])
  assert.equal(LEVELS.I.text, 'You just ran a program: each line is one byte, a hex opcode and the number it works on.')
})

test('Loops: only LOAD 0, ADD 5, ADD F, JUMP 1 of 16 × 16 × 16 × 5 never ends and runs the carved cycle 0 5 4 9 8 D C 1 four times in its first 32 moves', () => {
  assert.deepEqual(Lo.CYCLE, [0, 5, 4, 9, 8, 0xd, 0xc, 1])
  const { total, out } = solutions(Lo.level)
  assert.equal(total, 16 * 16 * 16 * 5)
  assert.deepEqual(out, [[0, 5, 0xf, 1]])
  const prog = Lo.level.programOf(Lo.level.facesOf(Lo.ANSWER))
  const r = Pg.simulate(prog, 4, 0, 400, 40)
  assert.ok(!r.ended && hex(r.moves.slice(0, 32)) === hex([...Lo.CYCLE, ...Lo.CYCLE, ...Lo.CYCLE, ...Lo.CYCLE]))
  assert.equal(Lo.level.doneBeats(prog), 12, 'it shows complete when the bot comes round to step 1 again')
  assert.equal(LEVELS.Lp.text, 'You just wrote a loop: a few lines run again and again, so a short program can count on forever.')
})

test('Choices: only ADD C, ADD F, jump if zero to 5, JUMP 1 of 4 × 4 × 6 × 6 walks F B A 6 5 1 0 through the hornets into the nest and ends', () => {
  assert.deepEqual(Cs.STEPS, [1, 4, 0xc, 0xf])
  assert.deepEqual(Cs.HORNET_CELLS, [2, 3, 4, 8, 9, 0xd, 0xe])
  const { total, out } = solutions(Cs.level)
  assert.equal(total, 4 * 4 * 6 * 6)
  assert.deepEqual(out, [[0xc, 0xf, 5, 1]])
  const prog = Cs.level.programOf(Cs.level.facesOf(Cs.ANSWER))
  assert.equal(prog[0], 0x1f, 'line 0 punched LOAD F')
  const r = Pg.simulate(prog, 5, Cs.HORNETS)
  assert.ok(r.ended && !r.stung && r.cell === 0)
  assert.deepEqual(r.moves, Cs.PATH)
  // a wrong step lands on a hornet: it stings
  assert.ok(Pg.simulate(Cs.level.programOf(Cs.level.facesOf([0xf, 0xc, 5, 1])), 5, Cs.HORNETS).stung, 'F first: the bot lands on E')
  assert.equal(LEVELS.Ch.text, 'You just made a choice: jump if zero lets a program stop when it gets there.')
})

test('The Broken Program: the roll draws a slid, broken E; of every single line edit only line 2 back to 44 draws the E; one line open at a time', () => {
  assert.deepEqual([...Bp.FIXED].map((b) => b.toString(16)), ['12', '2f', '44', '31', '24', '24', '21', '23', '21', '21'])
  assert.equal(Bp.ROLL[2], 0x34, 'the bug: line 2 reads JUMP 4')
  const fixed = Pg.simulate(Bp.FIXED, 10)
  assert.ok(fixed.ended && fixed.trail === Pg.maskOf(Bp.E))
  const broken = Pg.simulate(Bp.ROLL, 10)
  assert.ok(broken.ended && broken.trail === Pg.maskOf([1, 2, 5, 9, 0xa, 0xd, 0xe, 0xf]), 'the slid E')
  assert.equal(Bp.BYTES.length, 2 * 16 + 2 * 11, 'every byte a line\'s wheels can show (opcodes 1 to 4; a jump\'s number 0 to A)')
  const fixes = []
  for (let line = 0; line < 10; line++) for (const b of Bp.BYTES) if (Bp.works(Bp.programOf(line, b))) fixes.push([line, b])
  assert.deepEqual(fixes, [[2, 0x44]])
  // by its wheels: open line 2, turn its opcode on once (3 to 4): it completes once its run ends
  let s = Bp.createBroken()
  assert.ok(!s.ok && s.open === -1)
  s = Bp.clickBroken(s, Bp.NUMBER + 2).state
  assert.ok(s.open === 2 && s.byte === 0x34)
  assert.deepEqual(Bp.clickBroken(s, Bp.OP_WHEEL + 5).events, [], 'a punched line\'s wheels do not turn')
  s = Bp.clickBroken(s, Bp.OP_WHEEL + 2).state
  assert.ok(s.byte === 0x44 && s.ok)
  assert.equal(Bp.encode(s), Bp.GOAL)
  assert.equal(Bp.doneBeats(Bp.programOf(2, 0x44)), 12)
  // opening another line puts the last one back as punched
  let t = Bp.clickBroken(Bp.clickBroken(Bp.createBroken(), 3).state, Bp.ARG_WHEEL + 3).state
  assert.ok(t.open === 3 && t.byte === 0x32)
  t = Bp.clickBroken(t, 6).state
  assert.ok(t.open === 6 && t.byte === Bp.ROLL[6] && Bp.programOf(t.open, t.byte)[3] === Bp.ROLL[3])
  assert.equal(Bp.clickBroken(t, 6).state.open, -1, 'its own number again closes it')
  // a jump's number wheel stops at the end stop (A); an opcode wheel turning to a jump keeps its number in range
  let u = Bp.clickBroken(Bp.createBroken(), 1).state // 2F
  u = Bp.clickBroken(u, Bp.OP_WHEEL + 1).state
  assert.equal(u.byte, 0x3a)
  assert.equal(Bp.clickBroken(u, Bp.ARG_WHEEL + 1).state.byte, 0x30)
  assert.equal(LEVELS.Bp.text, 'You just fixed a bug: one wrong bit can break a whole program, so you read it line by line.')
})

test('Ring Lock E: 4 clicks on from A (or 22 back) read E; its bands are Ring 4\'s byte 01000101, 94 to 106 m up the Gate', () => {
  assert.equal(Lk.LETTERS[Lk.GOAL_E], 'E')
  for (const [dir, n] of [[1, 4], [-1, 22]]) {
    let s = Lk.createLock(0, false, Lk.GOAL_E)
    let ev = []
    for (let i = 0; i < n; i++) ({ state: s, events: ev } = Lk.turnLock(s, dir))
    assert.ok(ev.includes('match') && s.solved, `${n} clicks ${dir > 0 ? 'on' : 'back'}`)
  }
  assert.equal(Lk.BAND_BYTE_E, '01000101')
  assert.deepEqual(config.gateBands.rings[3], [94, 106])
  assert.equal(BRANCH_IDS.E, 32)
  assert.ok(readFileSync(new URL('../src/world/GateBands.jsx', import.meta.url), 'utf8').includes("{ letter: 'E', sector: sectorIdOf(4, 8) }"), 'the E bands open with Ring Lock E\'s sector (32)')
  assert.equal(LEVELS.E.text, 'You just read E off the machine: 01000101.')
})

test('the Run 13 fix: a Light Jars write lands the byte the rail showed on the beat after the pull, however late it is landed', () => {
  for (let k = 0; k < Jr.CYCLE; k++) {
    const pulled = Jr.pullJars(Jr.createJars(), Jr.WRITE, 80 + k).state
    for (const late of [1, 2, 5, 13]) assert.equal(Jr.landJars(pulled, 80 + k + late).state.jars, Jr.railAt(81 + k), `pulled on beat ${80 + k}, landed ${late} beats later`)
  }
  assert.ok(Jr.landJars(Jr.pullJars(Jr.createJars(), Jr.WRITE, 41).state, 47).events.includes('match'), 'a pull on the 2nd byte stores 45 even if landed late')
  assert.equal(Jr.landJars(Jr.pullJars(Jr.createJars(), Jr.WRITE, 399).state, 3).state.jars, Jr.railAt(400), 'and across the clock\'s wrap')
  const kits = readFileSync(new URL('../src/world/act5Kits.js', import.meta.url), 'utf8')
  const scene = readFileSync(new URL('../src/world/BranchScene.jsx', import.meta.url), 'utf8')
  assert.ok(kits.includes('k.tick = () => {\n    const now = k.t[0]\n    if (k.game.pending < 0'), 'Light Jars lands its write in its tick...')
  assert.ok(scene.indexOf('kit.tick()') > 0 && scene.indexOf('kit.tick()') < scene.indexOf('if (!root.current.visible) return'), '...which runs every frame, drawn or not')
})

// legs: 24 Y→I, 25 I→I relay, 26 I relay→Loops, 27 Loops→Choices, 28 Choices→The Broken Program, 29 →Ring Lock E, 30 →the Gate
const legs = branchLegs()
const FIRST = STOPS.indexOf('I') + 1 // (the Y → I leg: with The Cipher's relay before it)
const NAMES = ['Addresses to Instructions', 'Instructions to its relay', 'the relay to Loops', 'Loops to Choices', 'Choices to The Broken Program', 'The Broken Program to Ring Lock E', 'Ring Lock E to the Gate']

test("the branch to the Gate: each Run 14 stop opens on to the next; Instructions' relay; 31 legs; every new leg clear of the Gate area (all but the last), other pads, machines, lanterns and crystals", () => {
  const b = makeBranch()
  const tr = createTrace(config.branch.maxLegs)
  for (const key of [...RUN14, LAST]) {
    const k = STOPS.indexOf(key)
    for (let i = 0; i < STOPS.length; i++) setOpen(b, i, i < k)
    traceBeam(b.world, b.laser, tr)
    assert.equal(STOPS[endStop(b, tr)], key, `with ${k} stops open it ends at ${key}'s receiver`)
    assert.equal(tr.n, k + 1 + RELAYS.filter((r) => k > STOPS.indexOf(r.after)).length)
  }
  assert.deepEqual(RUN14.map((k) => BRANCH_IDS[k]), [28, 30, 31, 8, 32])
  assert.equal(BRANCH_IDS[LAST], GATE_ID)
  assert.equal(legs.length, 31)
  assert.equal(config.branch.maxLegs, 36)
  // the relay: on open sand, off every pad and its crystals, south of the Pulley's backstop
  const relay = lays.relays['I relay']
  assert.deepEqual([relay.center.x, relay.center.z], config.relayI)
  for (const s of sectors) if (s.ring > 0) assert.ok(Math.hypot(relay.center.x - s.center.x, relay.center.z - s.center.z) > config.crystals.ring[1] + 5, `the relay is off sector ${s.id}'s pad and crystals`)
  assert.ok(relay.center.z > sectors.find((s) => s.id === 29).center.z + config.beam.receiverBack + 15, 'well past the Pulley\'s backstop (sector 29)')
  const { crystals } = crystalPlan(sectors, allBeamLegs())
  // leg n runs from ends[n] to ends[n + 1] (the prism, then every stop with the relays after theirs)
  const ends = ['prism', ...STOPS.flatMap((k) => [k, ...RELAYS.filter((r) => r.after === k).map((r) => r.after)])]
  const others = (n) => STOPS.filter((k) => k !== LAST && k !== ends[n] && k !== ends[n + 1])
  for (let n = FIRST; n < legs.length; n++) {
    const g = legs[n]
    const name = NAMES[n - FIRST]
    if (n < legs.length - 1) assert.ok(legDistance([g], 0, 0) > config.world.disc.gateRadius + 15, `${name}: well outside the Gate area`)
    for (const k of others(n)) for (const p of [...lays.stops[k].blockers, ...(lays.stops[k].lanterns ?? [])]) assert.ok(legDistance([g], p.x, p.z) > 3, `${name}: clear of ${k}`)
    for (const c of crystals) assert.ok(legDistance([g], c.x, c.z) > 1.5, `${name}: clear of a crystal`)
    for (const s of sectors) {
      if (s.ring === 0) continue
      const pc = s.id === BRANCH_IDS.Bp ? lays.stops.Bp.center : s.center
      const ends = Math.hypot(g.ax - pc.x, g.az - pc.z) < 9 || Math.hypot(g.bx - pc.x, g.bz - pc.z) < 9
      if (!ends) assert.ok(legDistance([g], pc.x, pc.z) > config.world.sand.padRadius + 5, `${name}: keeps well off sector ${s.id}'s pad`)
    }
  }
  // the Ring 4 chord (Loops to Choices) and the relay's legs stay well outside the Gate area
  for (let n = FIRST + 1; n <= FIRST + 3; n++) assert.ok(legDistance([legs[n]], 0, 0) > 57, NAMES[n - FIRST])
  // Choices: the branch passes between its frame's posts (into its mirror)
  for (const q of lays.stops.Ch.posts) assert.ok(legDistance([legs[FIRST + 3]], q.x, q.z) > q.hx + 0.3, 'between Choices\' posts')
})

test("the Gate's receiver: the last leg runs from Ring Lock E into a brass ring round the Gate column at 2.9 m; the Gate's furniture keeps clear of it", () => {
  const last = legs.at(-1)
  const R = config.gateReceiver.radius
  assert.ok(Math.abs(Math.hypot(last.bx, last.bz) - (R + lays.stops[LAST].hit.hz)) < 0.02, 'it ends on the ring\'s near side')
  assert.ok(Math.hypot(last.bx, last.bz) > config.world.gate.radius, 'outside the column')
  assert.ok(Math.abs(last.y - 2.9) < 1e-9 && config.branch.height === 2.9)
  const toE = Math.atan2(lays.stops.E.mirror.x, lays.stops.E.mirror.z)
  assert.ok(Math.abs(Math.atan2(last.bx, last.bz) - toE) < 0.05, 'facing Ring Lock E')
  const F = furniturePlan()
  for (const k of F.rocks) assert.ok(legDistance([last], k.x, k.z) > config.furniture.beamClear + k.size - 1e-9, 'rocks clear')
  for (const g of F.grass) assert.ok(legDistance([last], g.x, g.z) > config.furniture.beamClear - 1e-9, 'sea grass clear')
  for (const b of F.blockers) assert.ok(legDistance([last], b.x, b.z) > config.furniture.beamClear + b.r - 1e-9, 'the ruins clear')
  const { crystals } = crystalPlan(sectors, allBeamLegs())
  for (const c of crystals) assert.ok(legDistance([last], c.x, c.z) > config.crystals.beamClear, 'the Gate\'s crystals clear')
})

test('The Broken Program stands 10° round Ring 1 toward slice 7 (its pad, crystals and wisps with it) and Ring Lock E 4 m south west; every piece off the loop; exactly one loop crossing; every branch crossing over open sand', () => {
  const bp = lays.stops.Bp
  const s8 = sectors.find((s) => s.id === 8)
  const pc = padCenter(1, 8)
  assert.ok(Math.hypot(bp.center.x - pc.x, bp.center.z - pc.z) < 1e-9, 'the machine stands at its moved pad\'s middle')
  assert.ok(Math.abs(Math.hypot(pc.x, pc.z) - Math.hypot(s8.center.x, s8.center.z)) < 1e-9 && Math.abs(Math.hypot(pc.x - s8.center.x, pc.z - s8.center.z) - 2 * 197.5 * Math.sin((5 * Math.PI) / 180)) < 0.01, '10° round Ring 1')
  assert.equal(sectorIdAt(bp.center.x, bp.center.z), 8, 'still in its sector')
  assert.equal(padAt(pc.x, pc.z), 0, 'on its flat pad')
  assert.ok(padAt(s8.center.x, s8.center.z) > 0.99, 'the old middle is plain sand now')
  assert.deepEqual(middleOfSector(8), bp.center, 'its hologram rises at the machine')
  assert.equal(config.brokenProgram.shift, -10)
  const { clusters } = crystalPlan(sectors, allBeamLegs())
  assert.ok(clusters.some((c) => Math.hypot(c.x - pc.x, c.z - pc.z) <= config.crystals.ring[1] + 0.01 && c.act === 5), 'its ice blue crystals round its pad')
  // Ring Lock E: 4 m south west, every piece 3.7 m off every loop leg; and every Run 14 machine on its pad
  const e = lays.stops.E
  const s32 = sectors.find((s) => s.id === 32)
  assert.ok(Math.abs(Math.hypot(e.center.x - s32.center.x, e.center.z - s32.center.z) - 4) < 0.01)
  for (const k of RUN14) {
    const lay = lays.stops[k]
    const mid = k === 'Bp' ? pc : sectors.find((s) => s.id === BRANCH_IDS[k]).center
    const pts = [...lay.foot, lay.mirror, ...lay.lanterns.flatMap((l) => l.foot)]
    for (const p of pts) assert.ok(legDistance(act1, p.x, p.z) >= 3.7, `${k}: every piece at least 3.7 m off every loop leg`)
    for (const p of pts) assert.ok(Math.hypot(p.x - mid.x, p.z - mid.z) < config.world.sand.padRadius, `${k}: on its pad`)
  }
  // the loop crossings: one, The Broken Program to Ring Lock E over the loop's A to B leg
  const crossings = []
  for (let n = FIRST; n < legs.length; n++) {
    const g = legs[n]
    for (let i = 0; i <= 2000; i++) {
      const x = g.ax + ((g.bx - g.ax) * i) / 2000
      const z = g.az + ((g.bz - g.az) * i) / 2000
      if (legDistance(act1, x, z) > 0.3) continue
      if (!crossings.length || Math.hypot(crossings.at(-1).x - x, crossings.at(-1).z - z) > 3) crossings.push({ n, x, z })
    }
  }
  assert.equal(crossings.length, 1)
  const c = crossings[0]
  assert.equal(c.n, FIRST + 5, 'on The Broken Program to Ring Lock E')
  assert.ok(legDistance([act1[2]], c.x, c.z) < 0.3, "over the loop's A to B leg")
  const { crystals } = crystalPlan(sectors, allBeamLegs())
  const nothingNear = (x, z, label) => {
    for (const k of STOPS) for (const bl of [...lays.stops[k].blockers, ...(lays.stops[k].lanterns ?? [])]) assert.ok(Math.hypot(bl.x - x, bl.z - z) > (bl.r ?? 0.3) + 2, `${label}: nothing stands within 2 m`)
    for (const r of Object.values(lays.relays)) assert.ok(Math.hypot(r.center.x - x, r.center.z - z) > 2.4, `${label}: no relay within 2 m`)
    for (const cr of crystals) assert.ok(Math.hypot(cr.x - x, cr.z - z) > 2, `${label}: no crystal`)
  }
  nothingNear(c.x, c.z, 'the loop crossing')
  for (const k of STOPS) if (k !== LAST) assert.ok(Math.hypot(lays.stops[k].center.x - c.x, lays.stops[k].center.z - c.z) >= 15, `the loop crossing: at least 15 m from ${k}'s machine`)
  for (const s of sectors) if (s.ring > 0) assert.ok(Math.hypot(s.center.x - c.x, s.center.z - c.z) > config.world.sand.padRadius + 5, `the loop crossing: off sector ${s.id}'s pad`)
  // the branch crossings in plan (light passes light): every one over open sand
  const cross = (p, q) => {
    const d = (p.bx - p.ax) * (q.bz - q.az) - (p.bz - p.az) * (q.bx - q.ax)
    if (Math.abs(d) < 1e-9) return null
    const t = ((q.ax - p.ax) * (q.bz - q.az) - (q.az - p.az) * (q.bx - q.ax)) / d
    const u = ((q.ax - p.ax) * (p.bz - p.az) - (q.az - p.az) * (p.bx - p.ax)) / d
    return t > 0.02 && t < 0.98 && u > 0.02 && u < 0.98 ? { x: p.ax + (p.bx - p.ax) * t, z: p.az + (p.bz - p.az) * t } : null
  }
  const over = []
  for (let n = FIRST; n < legs.length; n++) for (let m = 0; m < n - 1; m++) {
    const x = cross(legs[n], legs[m])
    if (!x) continue
    over.push([n, m])
    nothingNear(x.x, x.z, `legs ${n} and ${m}`)
  }
  // Choices to The Broken Program and The Broken Program to Ring Lock E each cross The Multiplier to The Dark Ring (leg 7) and The Cipher to its relay (leg 19)
  assert.deepEqual(over, [[FIRST + 4, 7], [FIRST + 4, 19], [FIRST + 5, 7], [FIRST + 5, 19]])
})

test('the held loop, traced with every machine standing (both relays as tall posts too), still comes home and stays locked with everything solved', () => {
  const spine = makeSpine()
  applySettings(spine, AIMED)
  const posts = [...STOPS.flatMap((k) => lays.stops[k].blockers), ...Object.values(lays.relays).flatMap((r) => r.blockers)].map((b, i) => makeShape({ id: `post ${i}`, kind: 'circle', x: b.x, z: b.z, r: b.r, y0: 0, y1: 4.2 }))
  const act1Ids = new Set([...spine.world.blockers.map((x) => x.id), spine.board.id])
  const bodies = makeBranch().world.blockers.filter((x) => !act1Ids.has(x.id))
  const world = { ...spine.world, blockers: [...spine.world.blockers, ...posts, ...bodies] }
  const tr = traceBeam(world, spine.laser, createTrace(config.beam.maxBounces))
  assert.ok(endsIn(tr, 'switchboard'), `the loop still comes home (it ends at ${tr.end?.id})`)
  let p = skipToAct5(freshProgress())
  for (const k of RUN14) p = solveLevel(p, k)
  const m = createMachine()
  syncMachine(m, p)
  m.dt = 1 / 60
  for (let i = 0; i < 120; i++) stepMachine(m)
  assert.ok(m.locked && (m.hits & HIT_HOME) !== 0 && m.red === 1)
})

test('the live branch: skip to Act 5 lands it on Instructions (4 gems); each solve opens the next and the branch lands there, to the Gate; Choices, The Broken Program and Ring Lock E pay 7 gems in all; the unlock graph', () => {
  let p = skipToAct5(freshProgress())
  assert.ok(RUN13.every((k) => p.sectors[LEVELS[k].sector].state === 'solved'))
  assert.equal(p.sectors[BRANCH_IDS.I].state, 'new', 'the branch at Instructions')
  assert.equal(p.gems, 4)
  const m = createBranchMachine()
  syncBranch(m, p, true)
  assert.equal(STOPS[m.endStop], 'I')
  m.dt = 1 / 60
  const run = (seconds) => {
    let landed = -1
    for (let i = 0; i < seconds * 60; i++) if (stepBranch(m) === BRANCH_LANDED) landed = m.endStop
    return landed
  }
  const graph = []
  const gems = []
  for (const key of RUN14) {
    p = solveLevel(p, key)
    assert.equal(p.sectors[LEVELS[key].sector].state, 'solved')
    assert.ok(p.codex.includes(LEVELS[key].codex))
    const next = STOPS[STOPS.indexOf(key) + 1]
    assert.equal(p.sectors[BRANCH_IDS[next]].state, 'new', `${key} opens ${next}`)
    graph.push(BRANCH_IDS[next])
    gems.push(p.gems)
    syncBranch(m, p)
    assert.equal(run(config.branch.turnSeconds + 10), STOPS.indexOf(next), `the branch reaches on to ${next}'s receiver`)
  }
  assert.deepEqual(graph, [30, 31, 8, 32, GATE_ID])
  assert.deepEqual(gems, [4, 4, 5, 6, 7], 'Choices the 5th, The Broken Program the 6th, Ring Lock E the 7th')
  assert.deepEqual([27, 28, 30, 31, 8, 32].map((id) => UNLOCK_GRAPH[id][0]), [28, 30, 31, 8, 32, GATE_ID])
  assert.deepEqual({ i: p.act2.instructions, l: p.act2.loops, c: p.act2.choices, b: p.act2.broken, e: p.act2.lockE }, { i: In.GOAL, l: Lo.GOAL, c: Cs.GOAL, b: Bp.GOAL, e: 4 })
})

test('every Run 14 piece on the sand (2 cm), the relay too; the save (version 8) keeps every new machine; an older save starts fresh; the holograms are the real shapes', () => {
  for (const k of RUN14) {
    const lay = lays.stops[k]
    for (const f of lay.foot) assert.ok(Math.abs(groundAt(f.x, f.z) - lay.center.y) < 0.02, `${k}: on the sand`)
    for (const l of lay.lanterns) {
      for (const f of l.foot) assert.ok(Math.abs(groundAt(f.x, f.z) - l.y) < 0.02, `${k}: a lantern on the sand`)
      assert.ok(legDistance(legs, l.x, l.z) > 0.6, `${k}: a lantern clear of the branch`)
    }
  }
  const relay = lays.relays['I relay']
  assert.ok(Math.abs(groundAt(relay.center.x, relay.center.z) - relay.center.y) < 0.02)
  assert.ok(config.save.version >= 8) // (Run 15: version 9, test/run15.test.js)
  const p0 = freshProgress()
  assert.deepEqual([p0.act2.instructions, p0.act2.loops, p0.act2.choices, p0.act2.broken, p0.act2.lockE], [0, 0, 0, 0, 0])
  const p = { ...p0, act2: { ...freshAct2(), instructions: In.GOAL, loops: 0x1234, choices: Cs.GOAL, broken: Bp.encode({ open: 4, byte: 0x2a }), lockE: 4 } }
  assert.deepEqual(parseSave(serialize(p)).act2, p.act2)
  assert.equal(parseSave(serialize({ ...p, v: 7 })), null, 'a Run 13 save starts fresh')
  for (const bad of [{ instructions: In.level.max + 1 }, { loops: -1 }, { choices: 1.5 }, { broken: Bp.MAX + 1 }, { lockE: 26 }, { lockE: undefined }]) assert.equal(parseSave(serialize({ ...p, act2: { ...p.act2, ...bad } })), null)
  for (let l = 28; l <= 32; l++) {
    assert.ok(REAL.has(l) && SHAPES[l].length >= 6, `lesson ${l}: a real machine's shape`)
    assert.ok(SHAPES[l].some(([t, , y]) => t === 'box' && Math.abs(y - config.branch.height) < 0.01), `lesson ${l}: its mirror (or shutter) at the branch's height`)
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

test("Run 14's frame code makes no garbage (10,000 frames): the branch to the Gate with its near legs' light, and the program machines' and Ring Lock E's looks", (t) => {
  const m = createBranchMachine()
  let p = skipToAct5(freshProgress())
  for (const k of ['I', 'Lp', 'Ch']) p = solveLevel(p, k)
  syncBranch(m, p, true)
  m.dt = 1 / 60
  const geo = { attributes: { position: { array: new Float32Array(STRIPS * 12), needsUpdate: false }, aB: { array: new Float32Array(STRIPS * 12), needsUpdate: false } } }
  const spec = (n, wheels, more = {}) => ({ n, wheels: wheels.map((w, i) => ({ piece: i, step: !!w.step })), bot: 20, cell: 0.13, demo: null, hornets: [], mask: 0, bellows: 21, flywheel: 22, piston: 23, bead: -1, shutter: -1, lift: 0, ...more })
  const looks = [
    Fx.createProgramFx(spec(6, In.WHEELS, { demo: { prog: In.DEMO, n: 4, bot: 24, cell: 0.055 } }), In.level.programOf(In.level.facesOf(In.ANSWER)), In.ANSWER),
    Fx.createProgramFx(spec(4, Lo.WHEELS, { bead: 25 }), Lo.level.programOf(Lo.level.facesOf(Lo.ANSWER)), Lo.ANSWER),
    Fx.createProgramFx(spec(5, Cs.WHEELS, { demo: { prog: Cs.DEMO, n: 4, bot: 24, cell: 0.055 }, hornets: Cs.HORNET_CELLS.map((cell, i) => ({ cell, piece: 26 + i })), mask: Cs.HORNETS, shutter: 33, lift: 1.2 }), Cs.level.programOf([1, 0, 0, 0]), [4, 1, 0, 0]),
    Fx.createProgramFx(spec(10, Array.from({ length: 20 }, () => ({}))), Bp.ROLL, Array.from({ length: 20 }, (_, w) => (w < 10 ? Bp.ROLL[w] >> 4 : Bp.ROLL[w - 10] & 15))),
  ]
  const lk = Lk.createLockFx(1, false)
  const dt = 1 / 60
  for (const fx of looks) fx.dt = dt
  lk.dt = dt
  const frame = (i) => {
    m.camX = -60 + (i % 600) * 0.1 // (you walk round Ring 4's west: the light picks the legs near you)
    m.camZ = -40 + (i % 400) * 0.25
    stepBranch(m)
    writeBeam(m.trace, true, undefined, 1, m, m)
    writeLaser(geo, m.trace, 1, true, m)
    for (let k = 0; k < looks.length; k++) {
      const fx = looks[k]
      fx.now += dt
      fx.v[1] = (i % 240) / 240
      Fx.stepProgramFx(fx)
    }
    lk.now += dt
    Lk.stepLockFx(lk, 4, (i & 1024) !== 0)
  }
  const r = measure(frame)
  assert.ok(r.alloc < 24 * 1024, `allocated ${(r.alloc / 1024).toFixed(1)} kB over 10,000 frames`)
  assert.ok(r.kept < 16 * 1024, `kept ${(r.kept / 1024).toFixed(1)} kB`)
  t.diagnostic(`run 14 frame code (the branch to the Gate, its near legs' light, four program machines' looks with two demo boards, Ring Lock E): ${(r.alloc / 1024).toFixed(1)} kB allocated in 10,000 frames, ${(r.alloc / 1024 / 10).toFixed(2)} kB per 1,000; ${(r.kept / 1024).toFixed(1)} kB kept`)
  const prog = Bp.programOf(2, 0x44)
  const click = (i) => {
    if (i % 50 !== 0) return
    Fx.turnProgramFx(looks[0], looks[0].prog, i % 5, i & 15)
    Fx.turnWheelFx(looks[3], 2, 4)
    Fx.changeProgramFx(looks[3], prog)
  }
  const c = measure(click)
  t.diagnostic(`run 14 clicks: ${(c.alloc / 1024).toFixed(1)} kB for 200 rounds of three clicks (${(c.alloc / 600).toFixed(0)} B a click)`)
})
