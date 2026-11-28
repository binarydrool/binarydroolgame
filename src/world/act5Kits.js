import config from '../game.config.js'
import { buzz, clack, click, ring } from '../engine/sound.js'
import { live } from '../engine/live.js'
import { branchLayouts } from '../beam/branch.js'
import * as Ck from '../levels/clock.js'
import * as Jr from '../levels/lightJars.js'
import * as Ad from '../levels/addresses.js'
import { ADDRESSES_MIRROR, CLOCK_MIRROR, JARS_MIRROR, buildAddresses, buildClock, buildJars } from './act5Parts.js'
import { lever, openAngle, pick, save, solvedIn } from './kitTools.js'
import * as Lk from '../levels/ringLock.js'
import * as In from '../levels/instructions.js'
import * as Lo from '../levels/loops.js'
import * as Cs from '../levels/choices.js'
import * as Bp from '../levels/brokenProgram.js'
import { argMax, beatAt, restartBoard } from '../levels/program.js'
import { changeProgramFx, createProgramFx, setProgramFx, stepProgramFx, turnProgramFx, turnWheelFx } from '../levels/programFx.js'
import { BROKEN_PIECES, CHOICES_PIECES, INSTR_PIECES, LOOPS_PIECES, buildBroken, buildChoices, buildInstructions, buildLoops } from './act5Parts.js'
import { LOCK_MIRROR, buildLock } from './act2Parts.js'
import { driven, gearAt, needle, setAngle } from './motion.js'

// ACT 5'S MACHINES, one kit each (Run 13: lessons 25 to 27), for
// BranchScene.jsx, like Act 4's (act4Kits.js): where it stands, its one
// merged geometry, the boxes a click is tested against, what the center
// dot aims at, its living parts and its puzzle, started from the save.
// Light Jars and Addresses can complete without a click (a write lands on
// the next beat; Light Jars' byte reaches Addresses live): their poll()
// says 'match' once, the frame it happens.

const SB = () => config.switchboard
const LIT = () => [config.act5.lit, config.act5.litGlow] // Act 5's ice blue lamps, jars and glass rods
const bits = (v) => {
  let n = 0
  for (let i = 0; i < 8; i++) n += (v >> i) & 1
  return n
}
// every Act 5 machine's motion: its gear train, its gauge (and a set channel)
const motionOf = (m) => {
  gearAt(m, 0, 7)
  driven(m, 1, 0, -1 / 0.78)
  needle(m, 2, 0)
  setAngle(m, 3)
}
// (Run 23) the cheats' clicks: n clicks on one pick (dir −1: right clicks), and a wheel of m faces turned from a to b the short way
const clicks = (n, p, dir = 1) => Array.from({ length: n }, () => ({ pick: p, dir }))
const shortWay = (a, b, m, p) => {
  const on = (((b - a) % m) + m) % m
  return on <= m / 2 ? clicks(on, p) : clicks(m - on, p, -1)
}
// a kit's one-shot completion (read by BranchScene each frame)
function polled(k) {
  k.pending = ''
  k.poll = () => {
    if (!k.pending) return ''
    const r = k.pending
    k.pending = ''
    return r
  }
}

// LESSON 25, THE CLOCK
function clock() {
  const lay = branchLayouts().stops.B
  const C = config.clock
  const k = { key: 'B', lay, hint: 'click a lever to flip it (up = 1)', mirrorPiece: CLOCK_MIRROR, height: C.frame.top + 0.6, lit: LIT() }
  // its mirror never turns: solved, its shutter wheel lifts (as far as the branch machine has eased it)
  k.mirrorFixed = true
  k.open = (e) => (k.fx.open = e)
  k.geo = buildClock(lay, openAngle('B', lay))
  k.picks = lay.levers.map((lv, i) => lever(i, lv.lx, lv.ly, lv.lz, 0.2))
  k.aim = [2 * C.frame.x + 1.0, C.frame.top + 0.3, 2.2, (C.frame.top + 0.3) / 2, 0.6]
  k.motion = motionOf
  k.start = (p) => {
    k.game = Ck.createClock(p.act2.clock, solvedIn(p, 'B'))
    k.fx = Ck.createClockFx(k.game.count)
    k.piece = k.fx.piece
    k.sel = k.fx.sel
  }
  k.sync = (p) => {
    if (k.game.solved !== solvedIn(p, 'B') || k.game.count !== p.act2.clock) {
      k.game = Ck.createClock(p.act2.clock, solvedIn(p, 'B'))
      Ck.setClockFx(k.fx, k.game.count)
    }
  }
  k.click = (i, now) => {
    const r = Ck.flipClock(k.game, i)
    if (!r.events.length) return ''
    k.game = r.state
    k.fx.now = now
    Ck.flipClockFx(k.fx, k.game.count, i)
    clack(SB().levers.clackVolume * 0.6, SB().levers.flipSeconds)
    save({ clock: k.game.count })
    return r.events.includes('match') ? 'match' : 'move'
  }
  k.frame = (now, dt, m) => {
    k.fx.now = now
    k.fx.dt = dt
    Ck.stepClockFx(k.fx, k.game.count, k.game.solved)
    m.target[2] = k.game.count / 15 // the gauge: the count
    m.target[3] = k.fx.piece[Ck.PIECE_ESCAPE * 4] // the escape wheel, a tooth a tick
    if (k.fx.struck && live.reading?.owner === k.owner) ring(C.tickVolume) // the bell's tick (heard in the close view)
  }
  // (Run 23) its cheat: flip each lever whose bit differs from 0110
  k.cheat = () => [...Array(Ck.LEVERS).keys()].filter((i) => Ck.leverUp(k.game.count, i) !== Ck.leverUp(Ck.GOAL, i)).map((i) => ({ pick: i }))
  return k
}

// LESSON 26, LIGHT JARS
function lightJars() {
  const lay = branchLayouts().stops.J
  const J = config.lightJars
  const k = { key: 'J', lay, hint: 'pull the left lever to write (on the next beat), the right one to clear', mirrorPiece: JARS_MIRROR, height: J.railY + 0.3, lit: LIT() }
  k.geo = buildJars(lay, openAngle('J', lay))
  k.picks = lay.levers.map((lv, j) => lever(j, lv.lx, lv.ly, lv.lz, 0.24, Jr.PIECE_LEVER + j))
  k.aim = [2 * lay.hw + 0.6, J.railY + 0.3, 1.8, (J.railY + 0.3) / 2, 0.3]
  k.motion = motionOf
  polled(k)
  k.start = (p) => {
    k.game = Jr.createJars(p.act2.jars, solvedIn(p, 'J'))
    k.fx = Jr.createJarsFx(k.game.jars)
    k.piece = k.fx.piece
    k.sel = k.fx.sel
  }
  k.sync = (p) => {
    if (k.game.solved !== solvedIn(p, 'J') || k.game.jars !== p.act2.jars) {
      k.game = Jr.createJars(p.act2.jars, solvedIn(p, 'J'))
      Jr.setJarsFx(k.fx, k.game.jars)
    }
  }
  k.click = (j, now) => {
    const r = Jr.pullJars(k.game, j, Jr.beatAt(now))
    if (!r.events.length) return ''
    k.game = r.state
    k.fx.now = now
    Jr.pullJarsFx(k.fx, j)
    clack(SB().levers.clackVolume * 0.7, SB().levers.flipSeconds)
    if (j === Jr.CLEAR) {
      Jr.clearJarsFx(k.fx)
      save({ jars: 0 })
    }
    return 'move'
  }
  // a write lands on the first beat after its pull, from the Gate's clock, wherever you are (Run 14:
  // BranchScene ticks every kit every frame, drawn or not; the byte is the one the rail showed on that beat)
  k.tick = () => {
    const now = k.t[0]
    if (k.game.pending < 0 || Math.floor(now / config.act5.beat) === k.game.pending) return
    const r = Jr.landJars(k.game, Jr.beatAt(now))
    k.game = r.state
    k.fx.now = now
    Jr.storeJarsFx(k.fx, k.game.jars)
    if (Math.hypot(live.x - lay.center.x, live.z - lay.center.z) < config.performance.cheapRange) click(0.14) // (heard only near it)
    save({ jars: k.game.jars })
    if (r.events.includes('match')) k.pending = 'match'
  }
  k.frame = (now, dt, m) => {
    k.fx.now = now
    k.fx.dt = dt
    Jr.stepJarsFx(k.fx)
    m.target[2] = bits(k.game.jars) / 8 // the gauge: how many jars hold light
  }
  // (Run 23) its cheat: early in the 2nd byte's beat (01010101), pull write, so the 3rd (45) lands
  const B = () => config.act5.beat
  k.cheat = () => [
    { until: () => Jr.beatAt(k.t[0]) % Jr.CYCLE === 1 && k.t[0] - Jr.beatAt(k.t[0]) * B() < B() / 2, max: Jr.CYCLE * B() + 1 },
    { pick: Jr.WRITE },
    { until: () => k.game.solved, max: 2 * B() },
  ]
  return k
}

// LESSON 27, ADDRESSES
function addresses() {
  const lay = branchLayouts().stops.Y
  const D = config.addresses
  const k = { key: 'Y', lay, hint: 'click a lever to flip it: the 3 levers pick the row', mirrorPiece: ADDRESSES_MIRROR, height: D.wall.top + 0.3, lit: LIT() }
  k.geo = buildAddresses(lay, openAngle('Y', lay))
  k.picks = lay.levers.map((lv, i) => lever(i, lv.lx, lv.ly, lv.lz, 0.2, Ad.PIECE_LEVER + i))
  k.aim = [D.wall.width + 1.0, D.wall.top + 0.3, 2.2, (D.wall.top + 0.3) / 2, 0.5]
  k.motion = motionOf
  polled(k)
  k.start = (p) => {
    k.held = p.act2.jars
    k.game = Ad.createAddresses(p.act2.address, solvedIn(p, 'Y'))
    k.fx = Ad.createAddressesFx(k.game.address, k.held, lay.mirrorAngles)
    k.piece = k.fx.piece
    k.sel = k.fx.sel
  }
  k.sync = (p) => {
    if (k.game.solved !== solvedIn(p, 'Y') || k.game.address !== p.act2.address) {
      k.game = Ad.createAddresses(p.act2.address, solvedIn(p, 'Y'))
      Ad.setAddressesFx(k.fx, k.game.address, k.held)
    }
    if (k.held !== p.act2.jars) {
      // Light Jars' byte comes in along the glass rods, live
      k.held = p.act2.jars
      Ad.heldFx(k.fx, k.game.address, k.held)
      const r = Ad.checkAddresses(k.game, k.held)
      if (r.events.length) {
        k.game = r.state
        k.pending = 'match'
      }
    }
  }
  k.click = (i, now) => {
    const r = Ad.flipAddress(k.game, i, k.held)
    if (!r.events.length) return ''
    k.game = r.state
    k.fx.now = now
    Ad.flipAddressFx(k.fx, k.game.address, k.held, i)
    clack(SB().levers.clackVolume * 0.6, SB().levers.flipSeconds)
    save({ address: k.game.address })
    return r.events.includes('match') ? 'match' : 'move'
  }
  k.frame = (now, dt, m) => {
    k.fx.now = now
    k.fx.dt = dt
    Ad.stepAddressesFx(k.fx)
    m.target[2] = k.game.address / 7 // the gauge: the address
  }
  // (Run 23) its cheat: flip each lever whose bit differs from row 110 (Light Jars already holds 45)
  k.cheat = () => [...Array(Ad.LEVERS).keys()].filter((i) => Ad.leverUp(k.game.address, i) !== Ad.leverUp(Ad.GOAL, i)).map((i) => ({ pick: i }))
  return k
}

export const RUN13_ACT5_KITS = { B: clock, J: lightJars, Y: addresses }

// ── RUN 14: lessons 28 to 32 ────────────────────────────────────────────
// A program machine's look spec (levels/programFx.js) from its pieces.
const specOf = (P, n, wheels, more = {}) => ({ n, wheels, bot: P.bot, cell: config.program.cell, demo: null, hornets: [], mask: 0, bellows: P.bellows, flywheel: P.flywheel, piston: P.piston, bead: -1, shutter: -1, lift: 0, ...more })
const demoOf = (lay, prog, bot) => ({ prog, n: prog.length, bot, cell: lay.demo.cell })
// what a program machine's aim box and blockers' height are
const aimOf = (lay) => [4.4, lay.roll.top + 0.5, 2.4, (lay.roll.top + 0.5) / 2, 0.2]
// The run completes by the Gate's clock (wherever you are): `k.from` is the beat
// the program last changed (its run starts on the next), `k.done` how many beats
// after that it shows complete (−1: it never does).
function clockDone(k, now) {
  if (!k.game.ok || k.game.solved || k.done < 0) return
  if (k.from < 0) k.from = beatAt(now)
  if (beatAt(now) - k.from >= k.done) {
    k.game = { ...k.game, solved: true }
    k.pending = 'match'
  }
}

// INSTRUCTIONS, LOOPS AND CHOICES: a roll whose open wheels turn a face a click.
function wheelKit(key, M, P, build, saveKey, hint, more) {
  const lay = branchLayouts().stops[key]
  const L = M.level
  const wheels = L.wheels.map((w, i) => ({ piece: P.wheels[i], step: !!w.step }))
  const spec = specOf(P, L.n, wheels, more(lay))
  // the faces the look shows: a hex wheel its digit, a step wheel its face
  const shown = (vals) => vals.map((v, i) => (L.wheels[i].step ? v : L.wheels[i].faces[v]))
  const k = { key, lay, hint, mirrorPiece: P.mirror, height: lay.roll.top + 0.4, lit: LIT(), stung: -1, backs: true }
  k.geo = build(lay, openAngle(key, lay))
  const H = config.program.hit
  k.picks = lay.wheels.map((w, i) => pick(i, P.wheels[i], H, H, H, w.lx, w.ly, w.lz))
  k.aim = aimOf(lay)
  k.motion = motionOf
  k.red = () => k.fx.v[2]
  polled(k)
  const begin = (p) => {
    k.game = L.create(p.act2[saveKey], solvedIn(p, key))
    const prog = L.programOf(k.game.vals)
    k.done = L.doneBeats(prog)
    k.from = -1
    return prog
  }
  k.start = (p) => {
    const prog = begin(p)
    k.fx = createProgramFx(spec, prog, shown(k.game.vals))
    k.piece = k.fx.piece
    k.sel = k.fx.sel
  }
  k.sync = (p) => {
    if (k.game.solved !== solvedIn(p, key) || L.encode(k.game.vals) !== p.act2[saveKey]) setProgramFx(k.fx, begin(p), shown(k.game.vals))
  }
  k.click = (i, now, dir = 1) => {
    const r = L.click(k.game, i, dir)
    if (!r.events.length) return ''
    k.game = r.state
    const prog = L.programOf(k.game.vals)
    k.done = L.doneBeats(prog)
    k.fx.now = now
    k.from = beatAt(now)
    turnProgramFx(k.fx, prog, i, shown(k.game.vals)[i], dir)
    clack(SB().levers.clackVolume * 0.5, SB().levers.flipSeconds)
    save({ [saveKey]: L.encode(k.game.vals) })
    return 'move'
  }
  k.tick = () => {
    if (k.game.ok && !k.game.solved && k.done >= 0) clockDone(k, k.t[0])
  }
  k.frame = (now, dt, m) => {
    k.fx.now = now
    k.fx.dt = dt
    if (k.fx.board.beat < 0 && k.from >= 0) restartBoard(k.fx.board, k.from)
    k.fx.v[0] = k.game.solved ? 1 : 0
    stepProgramFx(k.fx)
    m.target[2] = k.fx.board.run.moves / 16 // the gauge: how far the bot has gone
    // a hornet's sting buzzes (heard in the close view)
    const stung = k.fx.board.stung
    if (stung >= 0 && stung !== k.stung && live.reading?.owner === k.owner) buzz(config.program.buzzVolume, config.program.buzzSeconds)
    k.stung = stung
  }
  // (Run 23) its cheat: turn each wheel the short way to the answer's face, then wait for the run to end
  k.cheat = () => [...L.facesOf(M.ANSWER).flatMap((f, i) => shortWay(k.game.vals[i], f, L.wheels[i].faces.length, i)), { until: () => k.game.solved, max: 60 }]
  return k
}
const instructions = () => wheelKit('I', In, INSTR_PIECES, buildInstructions, 'instructions', 'click a wheel to turn it (right click: back): set the number each line works on', (lay) => ({ demo: demoOf(lay, In.DEMO, INSTR_PIECES.demoBot) }))
const loops = () => wheelKit('Lp', Lo, LOOPS_PIECES, buildLoops, 'loops', 'click a wheel to turn it (right click: back): set the number each line works on', () => ({ bead: LOOPS_PIECES.bead }))
function choices() {
  const k = wheelKit('Ch', Cs, CHOICES_PIECES, buildChoices, 'choices', 'click a wheel to turn it, right click back (the arrows show each step)', (lay) => ({
    demo: demoOf(lay, Cs.DEMO, CHOICES_PIECES.demoBot),
    hornets: Cs.HORNET_CELLS.map((cell, i) => ({ cell, piece: CHOICES_PIECES.hornets[i] })),
    mask: Cs.HORNETS,
    shutter: CHOICES_PIECES.shutter,
    lift: config.choices.shutter.lift,
  }))
  // its mirror never turns: solved, its great iron shutter lifts (as far as the branch machine has eased it)
  k.mirrorFixed = true
  k.open = (e) => (k.fx.v[1] = e)
  k.height = config.choices.frame.top
  return k
}

// THE BROKEN PROGRAM: a click on a line's number opens it (the last one goes back as punched); then its two wheels turn.
function broken() {
  const lay = branchLayouts().stops.Bp
  const P = BROKEN_PIECES
  const n = Bp.LINES
  const spec = specOf(P, n, P.wheels.map((piece) => ({ piece, step: false })))
  const k = { key: 'Bp', lay, hint: "click a line's number to open it, then its wheels to fix it (right click: back)", mirrorPiece: P.mirror, height: lay.roll.top + 0.4, lit: LIT(), backs: true }
  k.geo = buildBroken(lay, openAngle('Bp', lay))
  const H = config.program.hit
  // picks 0..9 the line numbers, 10..29 the wheels (opcodes, then numbers: levels/brokenProgram.js)
  k.picks = [...lay.numbers.map((q, i) => pick(i, -1, H, H, H, q.lx, q.ly, q.lz)), ...lay.wheels.map((w, i) => pick(n + i, P.wheels[i], H, H, H, w.lx, w.ly, w.lz))]
  k.aim = aimOf(lay)
  k.motion = motionOf
  k.red = () => k.fx.v[2]
  polled(k)
  const digits = (prog, w) => (w < n ? prog[w] >> 4 : prog[w - n] & 15)
  const punched = (open) => ((1 << n) - 1) & ~(open >= 0 ? 1 << open : 0)
  const begin = (p) => {
    k.game = Bp.createBroken(p.act2.broken, solvedIn(p, 'Bp'))
    if (k.game.solved && !k.game.ok) k.game = Bp.createBroken(Bp.GOAL, true) // (solved from outside: the fix)
    const prog = Bp.programOf(k.game.open, k.game.byte)
    k.done = Bp.doneBeats(prog)
    k.from = -1
    return prog
  }
  const showFx = () => {
    k.fx.open = k.game.solved ? -1 : k.game.open
    k.fx.punched = k.game.solved ? (1 << n) - 1 : punched(k.game.open)
  }
  k.start = (p) => {
    const prog = begin(p)
    k.fx = createProgramFx(spec, prog, P.wheels.map((_, w) => digits(prog, w)))
    showFx()
    k.piece = k.fx.piece
    k.sel = k.fx.sel
  }
  k.sync = (p) => {
    if (k.game.solved !== solvedIn(p, 'Bp') || Bp.encode(k.game) !== p.act2.broken) {
      const prog = begin(p)
      setProgramFx(k.fx, prog, P.wheels.map((_, w) => digits(prog, w)))
      showFx()
    }
  }
  k.click = (i, now, d = 1) => {
    const dir = i < n ? 1 : d // (a line's number just opens it, whichever click)
    const r = Bp.clickBroken(k.game, i, dir)
    if (!r.events.length) return ''
    k.game = r.state
    const prog = Bp.programOf(k.game.open, k.game.byte)
    k.done = Bp.doneBeats(prog)
    k.fx.now = now
    k.from = beatAt(now)
    for (let w = 0; w < 2 * n; w++) if (k.fx.face[w] !== digits(prog, w)) turnWheelFx(k.fx, w, digits(prog, w), w === i - n ? dir : 1)
    changeProgramFx(k.fx, prog)
    showFx()
    clack(SB().levers.clackVolume * (r.events.includes('turn') ? 0.5 : 0.7), SB().levers.flipSeconds)
    save({ broken: Bp.encode(k.game) })
    return 'move'
  }
  k.tick = () => {
    if (!k.game.ok || k.game.solved || k.done < 0) return
    clockDone(k, k.t[0])
    if (k.game.solved) showFx()
  }
  k.frame = (now, dt, m) => {
    k.fx.now = now
    k.fx.dt = dt
    if (k.fx.board.beat < 0 && k.from >= 0) restartBoard(k.fx.board, k.from)
    stepProgramFx(k.fx)
    m.target[2] = k.fx.board.run.moves / 16
  }
  // (Run 23) its cheat: open line 2 (if it isn't), turn its opcode to 4, then its number to 4 (44), and wait for the run
  k.cheat = () => {
    const line = Bp.BUG_LINE
    const goal = Bp.FIXED[line]
    const out = k.game.open === line ? [] : [{ pick: line }]
    let s = k.game.open === line ? k.game : Bp.clickBroken(k.game, line).state
    const ops = shortWay(Bp.OPS.indexOf(s.byte >> 4), Bp.OPS.indexOf(goal >> 4), Bp.OPS.length, Bp.OP_WHEEL + line)
    for (const c of ops) s = Bp.clickBroken(s, c.pick, c.dir).state // (the opcode's turn may clip the number)
    const args = shortWay(s.byte & 15, goal & 15, argMax(goal >> 4, n) + 1, Bp.ARG_WHEEL + line)
    return [...out, ...ops, ...args, { until: () => k.game.solved, max: 60 }]
  }
  return k
}

// LESSON 32, RING LOCK E: Ring Lock L's lock, in Act 5's ice blue
function lockE() {
  const lay = branchLayouts().stops.E
  const K = config.ringLock
  const k = { key: 'E', lay, hint: 'click a handle (or the wheel) to turn the letters', mirrorPiece: LOCK_MIRROR, height: K.y + K.radius + 0.2, lit: LIT() }
  k.geo = buildLock(lay, openAngle('E', lay))
  k.picks = [...lay.handles.map((h, i) => pick(i, -1, 0.42, 0.5, 0.3, h.lx, h.ly + 0.05, 0.1)), pick(2, -1, 2 * K.wheel, 2 * K.wheel, 0.12, 0, K.y, 0.03)]
  k.aim = [2 * K.radius + 1.3, K.y + K.radius + 0.3, 1.4, (K.y + K.radius + 0.3) / 2, 0.1]
  k.motion = (m) => {
    setAngle(m, 0)
    driven(m, 1, 0, -0.3 / 0.2)
    needle(m, 2, 0)
  }
  k.start = (p) => {
    k.game = Lk.createLock(p.act2.lockE, solvedIn(p, 'E'), Lk.GOAL_E)
    k.fx = Lk.createLockFx(k.game.index, k.game.solved)
    k.piece = k.fx.piece
  }
  k.sync = (p) => {
    if (k.game.solved !== solvedIn(p, 'E') || k.game.index !== p.act2.lockE) k.game = Lk.createLock(p.act2.lockE, solvedIn(p, 'E'), Lk.GOAL_E)
  }
  k.click = (i) => {
    const r = Lk.turnLock(k.game, i === 0 ? -1 : 1)
    if (!r.events.length) return ''
    k.game = r.state
    clack(0.25, 0.18)
    save({ lockE: k.game.index })
    return r.events.includes('match') ? 'match' : 'move'
  }
  k.frame = (now, dt, m) => {
    k.fx.now = now
    k.fx.dt = dt
    Lk.stepLockFx(k.fx, k.game.index, k.game.solved)
    m.target[0] = k.fx.piece[0]
    m.target[2] = k.fx.v[1]
  }
  // (Run 23) its cheat: turn the wheel to E the short way (handle 0 turns back, handle 1 on)
  k.cheat = () => {
    const on = (Lk.GOAL_E - k.game.index + Lk.LETTERS.length) % Lk.LETTERS.length
    return on <= Lk.LETTERS.length / 2 ? clicks(on, 1) : clicks(Lk.LETTERS.length - on, 0)
  }
  return k
}

export const RUN14_KITS = { I: instructions, Lp: loops, Ch: choices, Bp: broken, E: lockE }
