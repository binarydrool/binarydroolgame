// RUN 16: the Codex and its cheat sheet, the power ups (the Run Stone and
// the Wing Stone, Run and Fly, the map flight), the Workbench, the polish
// (the prism's new spot, the plaques' digits, the program wheels' digits,
// the branch's landing glow), the save (version 10) and the heap check
// over the new frame code (frame code alone).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import v8 from 'node:v8'
import vm from 'node:vm'
import config from '../src/game.config.js'
import { GATE_ID, sectorIdAt } from '../src/sectors/geometry.js'
import { PLAN, makeSectors } from '../src/sectors/sectors.js'
import { groundAt } from '../src/world/ground.js'
import { branchLayouts, branchLegs } from '../src/beam/branch.js'
import { allBeamLegs, legDistance } from '../src/beam/legs.js'
import { crystalPlan } from '../src/world/crystals.js'
import { CODEX_IDS } from '../src/levels/act1.js'
import { LEVELS, skipToAct4, skipToGate } from '../src/levels/act2.js'
import * as Pr from '../src/levels/processor.js'
import { freshProgress, parseSave, serialize, setBench, setPower, solveProcessor, unlockFly, unlockPowers, unlockRun, winGate } from '../src/progress/progress.js'
import { ALL, ENTRIES, EXTRAS, PAGES, codexPages, earnedCount } from '../src/progress/codex.js'
import { TABLES, cheatSheet, layoutSheet, sheetBlocks, wrapLines } from '../src/progress/cheatSheet.js'
import * as Rs from '../src/levels/runStone.js'
import * as Ws from '../src/levels/wingStone.js'
import { runStoneLayout, wingStoneLayout } from '../src/levels/powerLayout.js'
import { TAU, ceilingAt, createFlight, createWalker, flightPath, flightTo, stepFlight, stepWalker } from '../src/engine/fly.js'
import { jumpObstacles } from '../src/sectors/jump.js'

const sectors = makeSectors()
const lays = branchLayouts()
// everything earned: the whole main path, the finale, both power ups
const everything = () => unlockPowers(winGate(solveProcessor(skipToGate(freshProgress()))))

// ── PART 1: THE CODEX AND THE CHEAT SHEET ───────────────────────────────
test('the Codex: 33 entries in one table, each tied to its own sector (its lesson, its act\'s page), each with a real name and the line its solve writes', () => {
  assert.equal(ENTRIES.length, 33)
  const ids = new Set(ENTRIES.map((e) => e.sector))
  assert.equal(ids.size, 33, 'one entry per sector')
  for (let s = 1; s <= 32; s++) assert.ok(ids.has(s), `sector ${s}`)
  assert.ok(ids.has(GATE_ID), 'the Gate')
  for (const e of ENTRIES) {
    if (e.sector !== GATE_ID) assert.equal(e.lesson, PLAN[e.sector - 1][1], `${e.name}'s lesson`)
    assert.ok(e.real && e.text && e.id, `${e.name}: a real name, a line, an id`)
    assert.ok(e.page >= 0 && e.page < PAGES.length)
  }
  assert.equal(new Set(ALL.map((e) => e.id)).size, ALL.length, 'every codex id once')
  // the ids are the ones the solves write
  assert.equal(ENTRIES.find((e) => e.sector === 1).id, CODEX_IDS.switchboard)
  assert.equal(ENTRIES.find((e) => e.sector === 29).id, CODEX_IDS.A)
  assert.equal(ENTRIES.find((e) => e.sector === 24).id, CODEX_IDS.B)
  assert.equal(ENTRIES.find((e) => e.sector === 18).id, CODEX_IDS.C)
  for (const L of Object.values(LEVELS)) assert.equal(ENTRIES.find((e) => e.sector === L.sector).id, L.codex, `sector ${L.sector}`)
  assert.equal(ENTRIES.find((e) => e.sector === GATE_ID).id, Pr.CODEX_ID)
  assert.equal(ENTRIES.find((e) => e.sector === 23).real, 'a half adder')
  // a fresh game has none; the whole game earns every one (the extras too)
  assert.equal(earnedCount(freshProgress()), 0)
  const all = everything()
  assert.equal(earnedCount(all), ALL.length, 'every entry earned by the end (both stones too)')
  const pages = codexPages(all)
  assert.equal(pages.length, 6)
  assert.ok(pages.every((p) => p.entries.every((e) => e.earned)))
  assert.equal(EXTRAS.length, 4 + 7) // (Run 20: and the sector gates' entries; Run 21: 7 gates)
  // an unsolved lesson shows in its place (??? on its page)
  const mid = codexPages(skipToAct4(freshProgress()))
  assert.ok(mid[1].entries.every((e) => e.earned || e.extra), 'Act 2 earned')
  assert.ok(mid[3].entries.every((e) => !e.earned), 'Act 4 not yet: in place as ???')
})

test("the cheat sheet fits one page (A4 and US Letter) with everything earned: its line budget per column", () => {
  const S = config.cheatSheet
  assert.ok(S.page.width <= 210 - 20 && S.page.width <= 215.9 - 20, 'its width fits both papers with 10 mm margins')
  assert.ok(S.page.height <= 297 - 20 && S.page.height <= 279.4 - 20, 'its height fits both papers with 10 mm margins')
  const pt = 25.4 / 72 // mm a point
  assert.ok(S.lines * S.lineHeight * pt + 13 <= S.page.height, 'its columns (and its head) fit the page height')
  assert.equal(wrapLines('one two three', 7), 2)
  assert.equal(wrapLines(''), 0)
  const all = everything()
  const sheet = cheatSheet(all)
  assert.ok(sheet.fits, 'every block placed')
  const blocks = sheetBlocks(all)
  assert.equal(blocks.filter((b) => b.kind === 'entry').length, ALL.length, 'every entry earned')
  assert.equal(blocks.filter((b) => b.kind === 'table').length, TABLES.length, 'every table earned')
  for (const u of sheet.used) assert.ok(u <= S.lines, `a column's ${u} lines within ${S.lines}`)
  const total = sheet.used.reduce((a, b) => a + b, 0)
  assert.equal(total, blocks.reduce((a, b) => a + b.lines, 0))
  // the tables earned: six gate tables and NOT, opcodes 1 to 5, LOVE's four rows
  const gates = blocks.find((b) => b.title?.startsWith('Gates'))
  assert.equal(gates.rows.length, 7)
  assert.equal(blocks.find((b) => b.title?.startsWith('Opcodes')).rows.length, 5)
  assert.deepEqual(blocks.find((b) => b.title === 'The rings in binary').rows.map((r) => r.slice(-8)), ['01001100', '01001111', '01010110', '01000101'])
  // earlier: only what is earned (no LOVE row before its bands show)
  const mid = sheetBlocks(skipToAct4(freshProgress()))
  const love = mid.find((b) => b.title === 'The rings in binary')
  assert.deepEqual(love.rows.map((r) => r.slice(-8)), ['01001100', '01001111'])
  assert.ok(!mid.some((b) => b.title?.startsWith('Opcodes')))
  assert.equal(sheetBlocks(freshProgress()).length, 0)
  // a sheet too big for the page says so
  assert.equal(layoutSheet([{ lines: S.lines + 1 }]).fits, false)
})

// ── PART 2: THE POWER UPS ───────────────────────────────────────────────
// turning on the spot: `turns` whole turns (signed) over `seconds`, at 60 frames a second
const spin = (x, z, turns, seconds, from = 0) => {
  const n = Math.round(seconds * 60)
  return Array.from({ length: n + 1 }, (_, i) => [x, z, from + (turns * TAU * i) / n, 1 / 60])
}
test('the Run Stone reads TURN in ASCII; 3 whole turns one way on its plate within 20 s unlocks Run (2.9 turns, mixed directions, stepping off or too slow do not)', () => {
  assert.equal(Rs.decode(Rs.BYTES), 'TURN')
  assert.deepEqual(Rs.holesOf(Rs.BYTES[0]), [0, 1, 0, 1, 0, 1, 0, 0], 'T is 01010100, high bit on top')
  const L = runStoneLayout()
  const { x, z } = L.plate
  assert.equal(Rs.runSamples(x, z, spin(x, z, 3.02, 8)), true, '3 turns to the left')
  assert.equal(Rs.runSamples(x, z, spin(x, z, -3.02, 12)), true, '3 turns to the right')
  assert.equal(Rs.runSamples(x + 0.6, z - 0.5, spin(x + 0.6, z - 0.5, 3.02, 8)), true, 'anywhere on the plate')
  assert.equal(Rs.runSamples(x, z, spin(x, z, 2.9, 8)), false, '2.9 turns')
  assert.equal(Rs.runSamples(x, z, [...spin(x, z, 1.6, 4), ...spin(x, z, -1.6, 4, 1.6 * TAU)]), false, 'mixed directions')
  assert.equal(Rs.runSamples(x, z, [...spin(x, z, 2, 5), ...spin(x + 1.2, z, 0, 0.2, 2 * TAU), ...spin(x, z, 1.1, 3, 2 * TAU)]), false, 'stepping off starts again')
  assert.equal(Rs.runSamples(x, z, spin(x, z, 3.02, 24)), false, 'too slow (over 20 s)')
  assert.equal(Rs.runSamples(x, z, spin(x + 1.2, z, 3.02, 8)), false, 'off the plate')
  // a small jitter back does not break it
  const jit = [...spin(x, z, 1.5, 4), ...spin(x, z, -0.03, 0.2, 1.5 * TAU), ...spin(x, z, 1.6, 4, (1.5 - 0.03) * TAU)]
  assert.equal(Rs.runSamples(x, z, jit), true, 'a jitter back of 11° is kept')
  // the progress: Run unlocks, its codex line; Shift runs faster than the jog
  const p = unlockRun(freshProgress())
  assert.equal(p.power.run, true)
  assert.ok(p.codex.includes(Rs.CODEX_ID))
  assert.ok(config.player.runSpeed > config.player.jogSpeed * 1.5)
})

test('the Wing Stone: x + 0011 = 1010 has one x of 16 (0111); lighting it unlocks Fly', () => {
  assert.deepEqual(Ws.solutions(), [Ws.GOAL])
  assert.equal(Ws.bitsOf(Ws.GOAL), '0111')
  let s = Ws.createWing()
  let last = null
  for (const i of [1, 2, 3]) last = Ws.toggleStone(s, i), (s = last.state)
  assert.ok(last.events.includes('match') && s.solved && s.value === 0b0111)
  assert.equal(Ws.toggleStone(s, 0).events.length, 0, 'solved, it stays')
  let wrong = 0
  for (let v = 0; v < 16; v++) if (v !== Ws.GOAL && Ws.fits(v)) wrong++
  assert.equal(wrong, 0)
  const p = unlockFly(freshProgress())
  assert.equal(p.power.fly, true)
  assert.equal(p.power.wing, Ws.GOAL)
  assert.ok(p.codex.includes(Ws.CODEX_ID))
})

test('both stones stand on their pads (on the sand, 2 cm), off the main path: clear of their machines (the Vault\'s door swing too), every beam leg and the crystals', () => {
  const legs = allBeamLegs()
  const plan = crystalPlan(sectors, allBeamLegs())
  const W = lays.stops.W
  const V = lays.stops.V
  for (const [L, M, name] of [[runStoneLayout(), W, 'the Run Stone'], [wingStoneLayout(), V, 'the Wing Stone']]) {
    for (const f of L.foot) assert.ok(Math.abs(groundAt(f.x, f.z) - L.center.y) < 0.02, `${name} on the sand`)
    assert.ok(Math.hypot(L.center.x - M.center.x, L.center.z - M.center.z) < config.world.sand.padRadius - 0.6, `${name} on its pad`)
    for (const b of M.blockers) for (const f of L.foot) assert.ok(Math.hypot(b.x - f.x, b.z - f.z) > b.r + 0.15, `${name} clear of its machine`)
    for (const f of L.foot) assert.ok(legDistance(legs, f.x, f.z) > 1.5, `${name} clear of every beam leg`)
    for (const c of plan.crystals) for (const f of L.foot) assert.ok(Math.hypot(c.x - f.x, c.z - f.z) > 0.5, `${name} clear of the crystals`)
    assert.equal(sectorIdAt(L.center.x, L.center.z), M === W ? 4 : 11)
  }
  // the Vault's door swing (on its left hinge, 0 to 100° open toward you: act3Parts.js turns it about −y) never reaches the Wing Stone or its lantern
  const ws = wingStoneLayout()
  const R = config.vault.door.radius
  const near = [...ws.foot, ...ws.lanterns.flatMap((l) => l.foot)]
  for (let a = 0; a <= config.vault.openAngle; a += 5) {
    const t = (a * Math.PI) / 180
    for (let u = 0; u <= 2 * R; u += 0.1) {
      const q = V.toWorld(V.hinge.lx + Math.cos(t) * u, V.hinge.lz + Math.sin(t) * u)
      for (const f of near) assert.ok(Math.hypot(f.x - q.x, f.z - q.z) > config.vault.door.depth + 0.3, 'clear of the door\'s swing')
    }
  }
  // the Run Stone's plate: stand on it, in front of the slab
  const rs = runStoneLayout()
  assert.ok(Math.hypot(rs.plate.x - rs.center.x, rs.plate.z - rs.center.z) > config.runStone.slab.depth / 2 + config.runStone.plateRadius * 0.9)
})

test('Fly: Space jumps, held you rise to the 14 m ceiling (never past the dome) and settle back when you let go; you never pass through the column, a machine or the wall at any height; without Fly nothing lifts you', () => {
  const P = config.player
  const blockers = jumpObstacles(sectors).slice(1) // (the machines; the column is always kept off)
  const m = createWalker(0, P.startDistance)
  m.fly = 1
  m.dt = 1 / 60
  const keys = { f: true, b: false, l: false, r: false, jog: false }
  m.jump = 1
  m.hold = 1
  let top = 0
  // fly north (into the column), then everywhere round the disc
  for (let i = 0; i < 60 * 60; i++) {
    m.yaw = (i / 600) * TAU * 0.5
    stepWalker(m, keys, blockers)
    top = Math.max(top, m.alt)
    assert.ok(m.alt <= P.fly.ceiling + 1e-9 && m.alt <= ceilingAt(m.x, m.z) + 1e-9, 'under the ceiling')
    assert.ok(Math.hypot(m.x, m.z) >= config.world.gate.radius + P.gateClearance - 1e-6, 'never in the column')
    for (const b of blockers) assert.ok(Math.hypot(m.x - b.x, m.z - b.z) >= b.r - 0.05, 'never through a machine')
    assert.ok(Math.hypot(m.x, m.z) <= 220 - config.world.wallInset + 1e-6)
  }
  assert.ok(top > P.fly.ceiling - 0.01, 'it reaches the ceiling')
  // the ceiling everywhere inside the dome (with its clearance)
  for (let r = 0; r <= 219; r += 7) assert.ok(Math.hypot(r, groundAt(r, 0) + ceilingAt(r, 0) + P.eyeHeight) < config.world.dome.radius - config.shot.domeClear + 1e-9)
  m.hold = 0
  for (let i = 0; i < 60 * 15; i++) stepWalker(m, keys, blockers)
  assert.equal(m.alt, 0, 'let go: back on the sand')
  // a tap is a small hop
  m.jump = 1
  let hop = 0
  for (let i = 0; i < 60 * 5; i++) stepWalker(m, keys, blockers), (hop = Math.max(hop, m.alt))
  assert.ok(hop > 0.3 && hop < 2 && m.alt === 0, `a hop of ${hop.toFixed(2)} m`)
  // no Fly: Space does nothing
  const n = createWalker(0, 30)
  n.dt = 1 / 60
  n.jump = 1
  n.hold = 1
  for (let i = 0; i < 120; i++) stepWalker(n, keys, blockers)
  assert.equal(n.alt, 0)
})

test('the map flight: only to unlocked sectors, in a smooth arc that never passes the column, stays inside the dome and lands on a free spot by the machine', () => {
  const obstacles = jumpObstacles(sectors)
  const p = skipToAct4(freshProgress())
  const list = sectors.map((s) => ({ ...s, state: s.ring === 0 ? 'open' : p.sectors[s.id].state }))
  const locked = list.find((s) => s.state === 'locked')
  assert.equal(flightTo(0, 10, 0, locked, obstacles), null, 'a locked sector: no flight')
  const open = list.filter((s) => s.state !== 'locked')
  assert.ok(open.length > 10)
  const starts = [{ x: 0, z: 10 }, { x: 150, z: -40 }, { x: -60, z: 170 }, { x: 0, z: -200 }]
  for (const st of starts) {
    for (const s of open) {
      const f = flightTo(st.x, st.z, 0, s, obstacles)
      assert.ok(f, `a flight to ${s.name}`)
      const path = flightPath(f)
      for (const q of path) {
        assert.ok(Math.hypot(q.x, q.z) >= Math.min(Math.hypot(st.x, st.z), Math.hypot(f.tx, f.tz)) - 1e-6, 'never nearer the middle than its ends')
        assert.ok(Math.hypot(q.x, q.z) >= config.world.gate.radius + config.player.gateClearance - 1e-6, 'never in the column')
        const eye = groundAt(q.x, q.z) + q.alt + config.player.eyeHeight
        assert.ok(Math.hypot(q.x, q.z, eye) < config.world.dome.radius - config.shot.domeClear + 1e-6, 'inside the dome')
        assert.ok(q.alt >= 0)
      }
      const end = path[path.length - 1]
      assert.equal(end.alt, 0)
      for (const o of obstacles) assert.ok(Math.hypot(end.x - o.x, end.z - o.z) >= o.r + config.player.flight.landClear - 1e-3, 'lands free')
      if (s.ring > 0) assert.equal(sectorIdAt(end.x, end.z), s.id, `lands in ${s.name}`)
    }
  }
  // smooth: no jump between frames
  const f = createFlight(0, 10, 0, -120, -90)
  let last = { x: 0, z: 10, alt: 0 }
  for (const q of flightPath(f)) {
    assert.ok(Math.hypot(q.x - last.x, q.z - last.z) < 3, 'smooth along the ground')
    last = q
  }
})

test('the save (version 10): the power ups and the stones kept; an older save or a bad value starts fresh', () => {
  assert.equal(config.save.version, 16) // (Run 20: 11, the sector gates; Run 21: 12, 7 gates; Run 22: 13; Run 23: 14; Run 24: 15, no little jesters, lives or spider fields; Run 25: 16, the walls from the start, the sky's clock; versions 10 to 15 are carried over: test/run21.test.js, test/run24.test.js, test/run25.test.js)
  const p = setBench(setPower(unlockRun(freshProgress()), { wing: 5 }), { reg: 0x41, gates: 3, gate: 6, add: 0x5a, roll: [0x13, 0x21, 0x31, 0x40, 0x50, 0x10, 0x10, 0x10] })
  const q = parseSave(serialize(p))
  assert.deepEqual(q.power, { run: true, fly: false, wing: 5 })
  assert.deepEqual(q.bench, p.bench)
  assert.ok(q.codex.includes(Rs.CODEX_ID))
  assert.equal(parseSave(serialize({ ...p, v: 9 })), null, 'version 9 starts fresh')
  assert.equal(parseSave(serialize({ ...p, power: { run: 1, fly: false, wing: 0 } })), null)
  assert.equal(parseSave(serialize({ ...p, bench: { ...p.bench, roll: [0x13] } })), null)
  assert.equal(parseSave(serialize({ ...p, bench: { ...p.bench, roll: [0, 0, 0, 0, 0, 0, 0, 0] } })), null, 'an opcode 0 line')
  assert.equal(parseSave(serialize({ ...p, power: undefined })), null)
  assert.deepEqual(freshProgress().power, { run: false, fly: false, wing: 0 })
})

// ── THE HEAP CHECK ──────────────────────────────────────────────────────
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
export { measure }

test("Run 16's frame code makes no garbage (10,000 frames): walking and flying, the map flight, the Run Stone's turn check and look, the Wing Stone's look", (t) => {
  const blockers = jumpObstacles(sectors).slice(1)
  const w = createWalker(0, 10)
  w.fly = 1
  w.run = 1
  w.dt = 1 / 60
  const keys = { f: true, b: false, l: true, r: false, jog: true }
  const f = createFlight(0, 10, 0, -120, -90)
  const c = Rs.createTurnCheck(0, 0)
  const sel = new Float32Array(16)
  const piece = new Float32Array(160)
  const look = Ws.createWingLook(piece, sel, 5, 2.2)
  look.solved = 1
  look.dt = 1 / 60
  const frame = (i) => {
    w.yaw = (i & 1023) * 0.01
    w.hold = (i >> 8) & 1
    if ((i & 511) === 0) w.jump = 1
    stepWalker(w, keys, blockers)
    f.dt = 1 / 60
    if (stepFlight(f)) {
      f.done = 0
      f.t = 0
    }
    c.v[Rs.X] = 0.1
    c.v[Rs.Z] = 0.1
    c.v[Rs.YAW] += (i & 1023) === 512 ? -0.6 : 0.02 // (turning on, and back now and then: every path warmed up, no jump when a window starts again)
    c.v[Rs.DT] = 1 / 60
    if (Rs.stepTurnCheck(c)) c.done = 0
    Rs.writeRunLook(sel, c)
    look.now += 1 / 60
    look.value = i & 15
    Ws.stepWingLook(look)
  }
  const r = measure(frame)
  assert.ok(r.alloc < 24 * 1024, `allocated ${(r.alloc / 1024).toFixed(1)} kB over 10,000 frames`)
  assert.ok(r.kept < 16 * 1024, `kept ${(r.kept / 1024).toFixed(1)} kB`)
  t.diagnostic(`run 16 frame code: ${(r.alloc / 1024).toFixed(1)} kB allocated in 10,000 frames; ${(r.kept / 1024).toFixed(1)} kB kept`)
})

// ── PART 3: THE WORKBENCH ───────────────────────────────────────────────
import * as Wb from '../src/levels/workbench.js'
import { workbenchLayout } from '../src/levels/powerLayout.js'
import { gateKeep, inGateKeep, jarSpot, processorLayout } from '../src/levels/gateLayout.js'
import { inLandingView } from '../src/world/crystals.js'
import { furniturePlan } from '../src/world/furniture.js'
import { GATE_NAMES, GATE_TABLES, gate } from '../src/levels/logic.js'
import { MEMORY } from '../src/levels/processor.js'
import { freshBench } from '../src/progress/progress.js'

test("the Workbench's readouts: every byte as binary, hex, its capital letter (blank if none) and signed; every gate; every 4 bit sum; the roll's FLASH", () => {
  for (let b = 0; b < 256; b++) {
    const r = Wb.readByte(b)
    assert.equal(parseInt(r.bits, 2), b)
    assert.equal(parseInt(r.hex, 16), b)
    assert.equal(r.letter, b >= 65 && b <= 90 ? String.fromCharCode(b) : '')
    assert.equal(r.signed, b < 128 ? b : b - 256)
    assert.equal(Wb.signedText(Wb.signedMask(b)), String(r.signed), `the signed readout of ${b}`)
  }
  assert.equal(Wb.readByte(0b01001100).letter, 'L')
  assert.equal(Wb.signedText(Wb.signedMask(0b11111010)), '-6')
  assert.equal(Wb.signedText(Wb.signedMask(128)), '-128')
  // the gates: logic.js's six tables and NOT on A
  for (let g = 0; g < 7; g++) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
    const want = g === Wb.NOT_A ? 1 - a : gate(g, a, b)
    assert.equal(Wb.gateOf(g, a, b), want)
    assert.equal((Wb.gateTable(g) >> (3 - ((a << 1) | b))) & 1, want)
  }
  assert.deepEqual(GATE_NAMES.map((_, g) => Wb.gateTable(g)), GATE_TABLES)
  for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) assert.equal(Wb.add4(a, b), a + b)
  // the look shows them (selects): the register, the gate bench, the adder
  const L = Wb.createBenchLook()
  const all = everything()
  const tools = Wb.toolsOf(all)
  for (const v of [0, 65, 90, 91, 200, 255]) {
    Wb.setBenchLook(L, { ...freshBench(), reg: v, gates: 2, gate: 0, add: 0x9 | (0x8 << 4) }, tools)
    L.now = 1
    L.dt = 1 / 60
    Wb.stepBenchLook(L)
    assert.equal(L.sel[Wb.SEL.byte], v)
    assert.equal(L.sel[Wb.SEL.hexHi] * 16 + L.sel[Wb.SEL.hexLo], v)
    assert.equal(L.sel[Wb.SEL.letter], v >= 65 && v <= 90 ? v - 64 : 0)
    assert.equal((L.sel[Wb.SEL.adder] >> 8) & 31, 17, '9 + 8 = 10001')
    assert.equal((L.sel[Wb.SEL.gates] >> Wb.GATE_BITS.out) & 1, 0, 'A 1 AND B 0 = 0')
  }
  // the tools appear as their lessons are solved
  assert.equal(Wb.toolsOf(freshProgress()), 0, 'a fresh game: every tool covered')
  const mid = Wb.toolsOf(skipToAct4(freshProgress()))
  assert.ok(Wb.has(mid, Wb.TOOLS.register) && Wb.has(mid, Wb.TOOLS.letter) && Wb.has(mid, Wb.TOOLS.signed) && Wb.has(mid, Wb.TOOLS.adder))
  assert.ok(!Wb.has(mid, Wb.TOOLS.gates) && !Wb.has(mid, Wb.TOOLS.roll))
  assert.equal(Wb.clickBench(freshBench(), 0, Wb.PICK.register), null, 'a covered tool takes no click')
  assert.deepEqual(Wb.gatesKnown(tools), [0, 1, 2, 3, 4, 5, 6])
  assert.deepEqual(Wb.opsKnown(tools), [1, 2, 3, 4, 5])
  assert.deepEqual(Wb.opsKnown(Wb.toolsOf(skipToGate(freshProgress()))), [1, 2, 3, 4], 'FLASH only once the Gate is solved')
  // clicks: a lever flips its bit; the socket cycles the gates it knows; a wheel turns
  let bench = freshBench()
  bench = Wb.clickBench(bench, tools, Wb.PICK.register + 1)
  assert.equal(bench.reg, 0b01000000)
  bench = Wb.clickBench(bench, tools, Wb.PICK.socket)
  assert.equal(bench.gate, 1)
  bench = Wb.clickBench(bench, tools, Wb.PICK.socket, -1)
  assert.equal(bench.gate, 0)
  bench = Wb.clickBench(bench, tools, Wb.PICK.addA)
  assert.equal(Wb.adderA(bench), 8)
  bench = Wb.clickBench(bench, tools, Wb.PICK.addB + 3)
  assert.equal(Wb.adderB(bench), 1)
  bench = Wb.clickBench(bench, tools, Wb.PICK.wheels) // line 0's opcode: LOAD → ADD
  assert.equal(bench.roll[0], 0x20)
  bench = Wb.clickBench(bench, tools, Wb.PICK.wheels + 1, -1) // line 0's number back: 0 → F
  assert.equal(bench.roll[0], 0x2f)
  // the roll runs LOAD 4, FLASH, ADD 4, FLASH, ...: FLASH sends the byte at memory address A (L, then O)
  assert.deepEqual(Wb.flashesOf([0x14, 0x50, 0x24, 0x50, 0x24, 0x50, 0x10, 0x50]), [...'LOVE'].map((c) => c.charCodeAt(0)))
  assert.equal(MEMORY[4], 76)
})

test('the Workbench stands at the Gate on the landing spot\'s left (facing north), off the view north, on the sand, clear of the jar, the processor, the furniture, the crystals and every beam leg; present from the start', () => {
  const lay = workbenchLayout()
  assert.equal(sectorIdAt(lay.center.x, lay.center.z), GATE_ID)
  assert.ok(lay.center.x < -6 && lay.center.z > 0 && lay.center.z < config.player.startDistance, 'west of the landing spot: on its left as you face north')
  for (const f of lay.foot) assert.ok(Math.abs(groundAt(f.x, f.z) - lay.center.y) < 0.02, 'on the sand')
  for (const q of [...lay.foot, ...lay.blockers]) assert.ok(!inLandingView(q.x, q.z), `off the view north (${q.x.toFixed(1)}, ${q.z.toFixed(1)})`)
  const legs = allBeamLegs()
  for (const q of [...lay.foot, ...lay.blockers]) assert.ok(legDistance(legs, q.x, q.z) > 2, 'clear of every beam leg')
  for (const q of lay.foot) assert.ok(Math.abs(q.x) > 3, 'clear of the finale beam (x = 0)')
  const j = jarSpot()
  for (const q of lay.foot) assert.ok(Math.hypot(q.x - j.x, q.z - j.z) > 2, 'clear of the jar')
  const P = processorLayout()
  for (const b of P.blockers) for (const q of lay.foot) assert.ok(Math.hypot(b.x - q.x, b.z - q.z) > b.r + 2, 'clear of the processor')
  const F = furniturePlan()
  for (const r of F.rocks) for (const b of lay.blockers) assert.ok(Math.hypot(r.x - b.x, r.z - b.z) > b.r + r.size * 0.5, 'no rock on it')
  for (const g of F.grass) for (const b of lay.blockers) assert.ok(Math.hypot(g.x - b.x, g.z - b.z) > b.r, 'no sea grass on it')
  for (const list of [F.ruins.columns, F.ruins.fallen, F.ruins.pipes, F.ruins.gears, [F.ruins.valve]]) for (const r of list) for (const q of lay.foot) assert.ok(Math.hypot(r.x - q.x, r.z - q.z) > 1.5, 'the ruins clear of it')
  const C = crystalPlan(sectors, legs)
  for (const c of C.crystals) for (const b of lay.blockers) assert.ok(Math.hypot(c.x - b.x, c.z - b.z) > b.r, 'no crystal on it')
  assert.ok(gateKeep().some((k) => Math.hypot(k.x - lay.center.x, k.z - lay.center.z) < 0.01), 'the furniture keeps off it')
  // every lever's and wheel's hit box at least 12 cm (the wheels 15)
  assert.ok(config.workbench.leverGap >= 0.12 && config.workbench.hit >= 0.15)
  assert.equal(lay.wheels.length, 2 * Wb.LINES)
  assert.ok(config.workbench.pitch >= config.workbench.hit, "the roll's lines far enough apart for their wheels' hit boxes")
})

// ── PART 4: POLISH ──────────────────────────────────────────────────────
import { beamLegs } from '../src/beam/legs.js'
import { prismPoint } from '../src/beam/branch.js'
import { landed, landing as L0, pulseOf, reset, stepLanding } from '../src/levels/landing.js'

test("the prism stands farther from the Switchboard in the loop's last leg (still on its pad); the branch past Honeycomb's mirror is unchanged; the held loop's tests still pass", () => {
  const p = prismPoint()
  const old = prismPoint(undefined, config.branch.prismFaceAlong)
  const sb = sectors.find((s) => s.id === 1).center
  assert.ok(config.branch.prismAlong >= config.branch.prismFaceAlong + 2, 'farther along the C to Switchboard leg')
  assert.ok(legDistance(beamLegs().slice(-1), p.x, p.z) < 1e-6, 'standing in the loop\'s last leg')
  assert.ok(Math.hypot(p.x - sb.x, p.z - sb.z) + config.prism.side < config.world.sand.padRadius, 'on its pad')
  assert.ok(Math.hypot(p.x - old.x, p.z - old.z) > 2)
  // the branch past its first leg: the same as with the prism where it stood (Runs 10 to 15)
  const now = branchLegs()
  const before = branchLegs(makeBranchAt(config.branch.prismFaceAlong))
  assert.equal(now.length, before.length)
  for (let i = 1; i < now.length; i++) for (const k of ['ax', 'az', 'bx', 'bz']) assert.ok(Math.abs(now[i][k] - before[i][k]) < 0.01, `leg ${i} unchanged`)
  assert.ok(Math.abs(now[0].bx - before[0].bx) < 0.05 && Math.abs(now[0].bz - before[0].bz) < 0.05, 'the first leg still ends on Honeycomb\'s crystal')
})
import { branchLayouts as layoutsAt, makeBranch } from '../src/beam/branch.js'
function makeBranchAt(along) {
  return makeBranch(layoutsAt(undefined, along))
}

test('carved digits: every plaque\'s at least 9 cm tall, the program wheels\' at least 4.5 cm on 16 sided drums (their faces wide enough), hit boxes 15 cm; the Gate column holds its look past the top bands (106 m)', () => {
  const min = 0.09
  for (const [name, h] of [
    ['the Pulley', config.pulley.digit?.height ?? 0.2],
    ['Take Away', config.takeAway.plaque.text],
    ['The Vault', config.vault.plaqueText],
    ['Full Adder', config.fullAdder.plaqueText],
    ['Half Adder', config.halfAdder.table.text],
    ['the target boards', config.program.targetDigit * Math.min(config.instructions.target.cell, config.loops.target.cell, config.brokenProgram.target.cell)],
  ]) assert.ok(h >= min - 1e-9, `${name}: ${h} m`)
  const W = config.program.wheel
  assert.ok(W.digit >= 0.045)
  const face = 2 * W.radius * Math.tan(Math.PI / 16)
  assert.ok(face > W.digit * 0.6 + 0.004, 'a digit fits across its face')
  assert.ok(W.length > W.digit + 0.01, '...and along the axle')
  assert.ok(config.program.hit >= 0.15)
  const R = config.program.row
  assert.ok(R.arg - R.op >= 2 * W.radius + 0.02, 'the opcode and number drums clear of each other')
  assert.ok(R.lamps - R.arg >= W.radius + 0.01)
  // the column
  const top = Math.max(...config.gateBands.rings.map((r) => r[1]))
  const G = config.world.gate
  assert.ok(G.topFade[0] >= top, `its look holds to ${G.topFade[0]} m, over the top band at ${top} m`)
  assert.ok(G.height >= G.topFade[1] - 1e-9, 'it fades out before its top')
  assert.ok(config.shot.clearColumn > G.height, 'the final shot rises over it before gliding in')
})

test("the branch's landing cue: the new receiver pulses gold until you look at it once; a gold glow runs along the sand under the last leg for 6 s", () => {
  const L = { ...L0 }
  reset(L)
  landed(L, 5, 0, 0, 30, -40, 2.9)
  L.dt = 1 / 60
  L.camX = 0
  L.camY = 1.7
  L.camZ = 10
  L.fx = 0
  L.fy = 0
  L.fz = 1 // looking south: away from it
  let peak = 0
  for (let i = 0; i < 120; i++) stepLanding(L), (peak = Math.max(peak, pulseOf(L, 5)))
  assert.ok(peak > 0.9 && !L.seen, 'pulsing while unseen')
  assert.equal(pulseOf(L, 4), 0, 'only its own receiver')
  // look at it
  const d = Math.hypot(30, 2.9 - 1.7, -50)
  L.fx = 30 / d
  L.fy = (2.9 - 1.7) / d
  L.fz = -50 / d
  stepLanding(L)
  assert.ok(L.seen && pulseOf(L, 5) === 0, 'seen once: no more pulse')
  assert.ok(L.glow > 0, 'the sand still glows')
  for (let i = 0; i < 60 * 5; i++) stepLanding(L)
  assert.equal(L.glow, 0, 'gone after 6 s')
})

test("Run 16's Workbench and landing frame code make no garbage (10,000 frames)", (t) => {
  const L = Wb.createBenchLook()
  const tools = Wb.toolsOf(everything())
  Wb.setBenchLook(L, { ...freshBench(), roll: [0x14, 0x50, 0x24, 0x50, 0x41, 0x31, 0x10, 0x10] }, tools)
  L.dt = 1 / 60
  const C = { ...L0 }
  reset(C)
  landed(C, 3, 0, 0, 10, 10, 2.9)
  C.dt = 1 / 60
  const frame = (i) => {
    L.now += 1 / 60
    L.reg = i & 255
    Wb.stepBenchLook(L)
    C.camX = (i & 63) * 0.1
    stepLanding(C)
    if (C.t > 7) C.t = 0
  }
  const r = measure(frame)
  assert.ok(r.alloc < 24 * 1024, `allocated ${(r.alloc / 1024).toFixed(1)} kB over 10,000 frames`)
  assert.ok(r.kept < 16 * 1024, `kept ${(r.kept / 1024).toFixed(1)} kB`)
  t.diagnostic(`run 16 workbench and landing frame code: ${(r.alloc / 1024).toFixed(1)} kB allocated in 10,000 frames; ${(r.kept / 1024).toFixed(1)} kB kept`)
})
