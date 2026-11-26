import config from '../game.config.js'
import { clack, click } from '../engine/sound.js'
import { branchLayouts } from '../beam/branch.js'
import * as Dr from '../levels/doors.js'
import * as Pp from '../levels/poppyField.js'
import * as Ts from '../levels/truthStones.js'
import { DOORS_MIRROR, POPPY_MIRROR, TRUTH_MIRROR, buildDoors, buildPoppy, buildTruth } from './act4Parts.js'
import { lever, openAngle, pick, save, solvedIn } from './kitTools.js'
import { driven, gearAt, needle } from './motion.js'

// ACT 4'S MACHINES, one kit each (Run 12: lessons 17 to 22), for
// BranchScene.jsx, like Run 10's (act2Kits.js) and Run 11's (act3Kits.js):
// where it stands, its one merged geometry, the boxes a click is tested
// against, what the center dot aims at, its living parts (gears, a gauge,
// an armillary turning on spin channel 3) and its puzzle (the plain-JS
// rules and look in src/levels/), started from the save.

const SB = () => config.switchboard
const LIT = () => [config.act4.lit, config.act4.litGlow] // Act 4's violet lamps and glass rods
const bits = (v) => (v & 1) + ((v >> 1) & 1) + ((v >> 2) & 1) + ((v >> 3) & 1)
// every Act 4 machine's motion: its gear train, its gauge, its armillary
const motionOf = (start = 0) => (m) => {
  gearAt(m, 0, 8)
  driven(m, 1, 0, -1 / 0.78)
  needle(m, 2, start)
  gearAt(m, 3, 3)
}

// LESSON 17, DOORS
function doors() {
  const lay = branchLayouts().stops.G
  const D = config.doors
  const k = { key: 'G', lay, hint: 'click a crystal on the console to turn it to its other kind', mirrorPiece: DOORS_MIRROR, height: D.frameTop + 0.2, lit: LIT() }
  // its mirror never turns: solved, its doors swing open (as far as the branch machine has eased it)
  k.mirrorFixed = true
  k.open = (e) => (k.fx.open = e)
  k.geo = buildDoors(lay, openAngle('G', lay))
  k.picks = lay.sockets.map((s, i) => pick(i, Dr.PIECE_CRYSTAL + i, 0.15, 0.32, 0.16, s.lx, s.ly - 0.03, s.lz))
  k.aim = [D.width + 1.2, D.frameTop + 0.2, 2.6, (D.frameTop + 0.2) / 2, 0.9]
  k.motion = motionOf()
  k.start = (p) => {
    k.game = Dr.createDoors(p.act2.doors, solvedIn(p, 'G'))
    k.fx = Dr.createDoorsFx(k.game.value)
    k.piece = k.fx.piece
    k.sel = k.fx.sel
  }
  k.sync = (p) => {
    if (k.game.solved !== solvedIn(p, 'G') || k.game.value !== p.act2.doors) {
      k.game = Dr.createDoors(p.act2.doors, solvedIn(p, 'G'))
      Dr.setDoorsFx(k.fx, k.game.value)
    }
  }
  k.click = (i, now) => {
    const r = Dr.turnDoors(k.game, i)
    if (!r.events.length) return ''
    k.game = r.state
    k.fx.now = now
    Dr.turnDoorsFx(k.fx, k.game.value, i)
    click(0.2)
    save({ doors: k.game.value })
    return r.events.includes('match') ? 'match' : 'move'
  }
  k.frame = (now, dt, m) => {
    k.fx.now = now
    k.fx.dt = dt
    Dr.stepDoorsFx(k.fx, k.game.value)
    m.target[2] = bits(k.fx.sel[2] | 0) / 4 // the gauge: how much of the live row is lit
  }
  return k
}

// LESSON 18, POPPY FIELD
function poppy() {
  const lay = branchLayouts().stops.P
  const P = config.poppy
  const k = { key: 'P', lay, hint: 'click a poppy to press it (it flips itself and its neighbors)', mirrorPiece: POPPY_MIRROR, height: P.bed.y + P.stem + 0.4, lit: LIT() }
  k.geo = buildPoppy(lay, openAngle('P', lay))
  const top = P.bed.y + P.stem / 2 + P.bloom
  k.picks = lay.poppies.map((q, i) => pick(i, i, P.bed.pitch * 0.85, P.stem + 2 * P.bloom + 0.1, P.bed.pitch * 0.85, q.lx, top, q.lz))
  k.aim = [2 * lay.bed.hx + 0.4, P.bed.y + P.stem + 0.6, 2 * lay.bed.hz + 0.4, (P.bed.y + P.stem + 0.6) / 2, P.bed.z]
  k.motion = motionOf()
  k.start = (p) => {
    k.game = Pp.createPoppies(p.act2.poppy, solvedIn(p, 'P'))
    k.fx = Pp.createPoppyFx(k.game.lit)
    k.piece = k.fx.piece
    k.sel = k.fx.sel
  }
  k.sync = (p) => {
    if (k.game.solved !== solvedIn(p, 'P') || k.game.lit !== p.act2.poppy) {
      k.game = Pp.createPoppies(p.act2.poppy, solvedIn(p, 'P'))
      Pp.setPoppyFx(k.fx, k.game.lit)
    }
  }
  k.click = (i, now) => {
    const r = Pp.pressPoppy(k.game, i)
    if (!r.events.length) return ''
    k.game = r.state
    k.fx.now = now
    Pp.pressPoppyFx(k.fx, k.game.lit, i)
    click(0.16)
    save({ poppy: k.game.lit })
    return r.events.includes('match') ? 'match' : 'move'
  }
  k.frame = (now, dt, m) => {
    k.fx.now = now
    k.fx.dt = dt
    Pp.stepPoppyFx(k.fx)
    let n = 0
    for (let i = 0; i < Pp.CELLS; i++) n += (k.game.lit >> i) & 1
    m.target[2] = n / Pp.CELLS // the gauge: how many are lit
  }
  return k
}

// LESSON 19, TRUTH STONES
function truth() {
  const lay = branchLayouts().stops.S
  const T = config.truth
  const k = { key: 'S', lay, hint: 'click a lever to flip a stone\'s input, or a crystal to turn the cradle to the next one', mirrorPiece: TRUTH_MIRROR, height: T.frame.top + 0.6, lit: LIT() }
  k.mirrorFixed = true
  k.open = (e) => (k.fx.open = e)
  k.geo = buildTruth(lay, openAngle('S', lay))
  k.picks = [
    ...lay.levers.map((lv, j) => lever(j, lv.lx, lv.ly, lv.lz, 0.2, Ts.PIECE_LEVER + j)),
    ...lay.cradles.map((c, i) => pick(Ts.PICK_CRADLE + i, Ts.PIECE_CRADLE + i, 0.16, 0.26, 0.16, c.lx, c.ly + 0.14, c.lz + 0.08)),
  ]
  k.aim = [2 * T.frame.x + 0.8, T.frame.top + 0.3, 2.4, (T.frame.top + 0.3) / 2, 0.7]
  k.motion = motionOf()
  k.start = (p) => {
    k.game = Ts.createTruth(p.act2.truthLevers, p.act2.truthCradles, solvedIn(p, 'S'))
    k.fx = Ts.createTruthFx(k.game.levers, k.game.cradles)
    k.piece = k.fx.piece
    k.sel = k.fx.sel
  }
  k.sync = (p) => {
    if (k.game.solved !== solvedIn(p, 'S') || k.game.levers !== p.act2.truthLevers || k.game.cradles !== p.act2.truthCradles) {
      k.game = Ts.createTruth(p.act2.truthLevers, p.act2.truthCradles, solvedIn(p, 'S'))
      Ts.setTruthFx(k.fx, k.game.levers, k.game.cradles)
    }
  }
  k.click = (i, now) => {
    const r = Ts.workTruth(k.game, i)
    if (!r.events.length) return ''
    k.game = r.state
    k.fx.now = now
    Ts.workTruthFx(k.fx, k.game.levers, k.game.cradles, i)
    if (i < Ts.LEVERS) clack(SB().levers.clackVolume * 0.6, SB().levers.flipSeconds)
    else click(0.18)
    save({ truthLevers: k.game.levers, truthCradles: k.game.cradles })
    return r.events.includes('match') ? 'match' : 'move'
  }
  k.frame = (now, dt, m) => {
    k.fx.now = now
    k.fx.dt = dt
    Ts.stepTruthFx(k.fx, k.game.levers, k.game.cradles)
    m.target[2] = bits(k.fx.sel[0] | 0) / 3 // the gauge: how many stones are lit
  }
  return k
}

export const RUN12_KITS = { G: doors, P: poppy, S: truth } // (One Crystal, Half Adder and Full Adder: part 2)
