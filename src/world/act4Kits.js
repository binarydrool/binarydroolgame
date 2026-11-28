import config from '../game.config.js'
import { clack, click } from '../engine/sound.js'
import { branchLayouts } from '../beam/branch.js'
import * as Dr from '../levels/doors.js'
import * as Pp from '../levels/poppyField.js'
import * as Ts from '../levels/truthStones.js'
import * as On from '../levels/oneCrystal.js'
import * as Ha from '../levels/halfAdder.js'
import * as Fa from '../levels/fullAdder.js'
import * as Cp from '../levels/cipher.js'
import * as Lk from '../levels/ringLock.js'
import { CIPHER_MIRROR, DOORS_MIRROR, FULL_MIRROR, HALF_MIRROR, ONE_MIRROR, POPPY_MIRROR, TRUTH_MIRROR, buildCipher, buildDoors, buildFullAdder, buildHalfAdder, buildOneCrystal, buildPoppy, buildTruth } from './act4Parts.js'
import { LOCK_MIRROR, buildLock } from './act2Parts.js'
import { lever, openAngle, pick, save, solvedIn } from './kitTools.js'
import { driven, gearAt, needle, setAngle } from './motion.js'

// ACT 4'S MACHINES, one kit each (Run 12: lessons 17 to 22), for
// BranchScene.jsx, like Run 10's (act2Kits.js) and Run 11's (act3Kits.js):
// where it stands, its one merged geometry, the boxes a click is tested
// against, what the center dot aims at, its living parts (gears, a gauge,
// an armillary turning on spin channel 3) and its puzzle (the plain-JS
// rules and look in src/levels/), started from the save.

const SB = () => config.switchboard
const LIT = () => [config.act4.lit, config.act4.litGlow] // Act 4's violet lamps and glass rods
const bits = (v) => (v & 1) + ((v >> 1) & 1) + ((v >> 2) & 1) + ((v >> 3) & 1)
// (Run 23) the cheats' clicks: n clicks on one pick (a wheel turned on n times)
const clicks = (n, p) => Array.from({ length: n }, () => ({ pick: p }))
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
  // (Run 23) its cheat: turn each socket whose kind differs from the answer's (A clear, B NOT, join AND)
  k.cheat = () => [0, 1, 2].filter((i) => ((k.game.value ^ Dr.GOAL) >> (2 - i)) & 1).map((i) => ({ pick: i }))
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
  // (Run 23) its cheat: the smallest press set that lights all 12 from here (all 4096 tried)
  k.cheat = () => {
    const ones = (m) => bits(m) + bits(m >> 4) + bits(m >> 8)
    let best = -1
    for (let m = 0; m <= Pp.ALL; m++) if (Pp.afterPresses(k.game.lit, m) === Pp.GOAL && (best < 0 || ones(m) < ones(best))) best = m
    const out = []
    for (let i = 0; i < Pp.CELLS; i++) if ((best >> i) & 1) out.push({ pick: i })
    return out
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
  // (Run 23) its cheat: turn each cradle on to its stone's hidden gate (the levers don't matter)
  k.cheat = () => Ts.HIDDEN.flatMap((g, i) => clicks((g - Ts.cradleOf(k.game.cradles, i) + Ts.KINDS) % Ts.KINDS, Ts.PICK_CRADLE + i))
  return k
}

// LESSON 20, ONE CRYSTAL
function oneCrystal() {
  const lay = branchLayouts().stops.N
  const O = config.oneCrystal
  const k = { key: 'N', lay, hint: 'click a small feed mirror to turn it to the next light it can see', mirrorPiece: ONE_MIRROR, height: O.board.y + O.board.height / 2 + 0.5, lit: LIT() }
  k.geo = buildOneCrystal(lay, openAngle('N', lay))
  k.picks = On.FEEDS.map((fd, f) => {
    const [u, v] = O.pieces[fd.b].feeds[fd.c][fd.side]
    const c = lay.toScene(fd.b, u, v, 0.05)
    return pick(f, On.PIECE_FEED + f, config.oneCrystal.feedPick, config.oneCrystal.feedPick, config.oneCrystal.feedPick, c.x, c.y, c.z) // (Run 13: 12 cm, was 9)
  })
  k.aim = [2 * 1.62 + O.board.width + 0.4, O.board.y + O.board.height / 2 + 0.5, 1.6, (O.board.y + O.board.height / 2 + 0.5) / 2, 0.4]
  k.motion = motionOf()
  k.start = (p) => {
    k.game = On.createOneCrystal(p.act2.oneCrystal, solvedIn(p, 'N'))
    k.fx = On.createOneFx(k.game.value, lay.feedAngles)
    k.piece = k.fx.piece
    k.sel = k.fx.sel
  }
  k.sync = (p) => {
    if (k.game.solved !== solvedIn(p, 'N') || k.game.value !== p.act2.oneCrystal) {
      k.game = On.createOneCrystal(p.act2.oneCrystal, solvedIn(p, 'N'))
      On.setOneFx(k.fx, k.game.value)
    }
  }
  k.click = (f) => {
    const r = On.turnFeed(k.game, f)
    if (!r.events.length) return ''
    k.game = r.state
    On.turnFeedFx(k.fx, k.game.value)
    click(0.14)
    if (r.events.includes('board')) click(0.24) // a board comes right: its lamp lights
    save({ oneCrystal: k.game.value })
    return r.events.includes('match') ? 'match' : 'move'
  }
  k.frame = (now, dt, m) => {
    k.fx.now = now
    k.fx.dt = dt
    On.stepOneFx(k.fx, k.game.value)
    m.target[2] = bits(k.fx.sel[7] | 0) / 3 // the gauge: how many boards are right
  }
  // (Run 23) its cheat: turn each feed mirror on to the answer's source
  k.cheat = () => On.FEEDS.flatMap((fd, f) => clicks((On.feedOf(On.GOAL, f) - On.feedOf(k.game.value, f) + fd.sources.length) % fd.sources.length, f))
  return k
}

// LESSON 21, HALF ADDER
function halfAdder() {
  const lay = branchLayouts().stops.C
  const H = config.halfAdder
  const k = { key: 'C', lay, hint: 'click a socket\'s crystal to turn it to the next gate', mirrorPiece: HALF_MIRROR, height: H.board.y + H.board.height / 2 + 0.5, lit: LIT() }
  k.geo = buildHalfAdder(lay, openAngle('C', lay))
  // pick 0: the sum socket (right), 1: the carry socket (left)
  k.picks = [Ha.SUM, Ha.CARRY].map((s) => pick(s, s, 0.18, 0.3, 0.18, lay.sockets[s === Ha.SUM ? 1 : 0].lx, H.socketY - 0.03, 0.1))
  k.aim = [H.board.width + 2.2, H.board.y + H.board.height / 2 + 0.4, 1.8, (H.board.y + H.board.height / 2 + 0.4) / 2, 0.35]
  k.motion = motionOf()
  k.start = (p) => {
    k.game = Ha.createHalfAdder(p.act2.halfAdder, solvedIn(p, 'C'))
    k.fx = Ha.createHalfFx(k.game.value)
    k.piece = k.fx.piece
    k.sel = k.fx.sel
  }
  k.sync = (p) => {
    if (k.game.solved !== solvedIn(p, 'C') || k.game.value !== p.act2.halfAdder) {
      k.game = Ha.createHalfAdder(p.act2.halfAdder, solvedIn(p, 'C'))
      Ha.setHalfFx(k.fx, k.game.value)
    }
  }
  k.click = (s, now) => {
    const r = Ha.turnSocket(k.game, s)
    if (!r.events.length) return ''
    k.game = r.state
    k.fx.now = now
    Ha.turnHalfFx(k.fx, k.game.value, s)
    click(0.18)
    save({ halfAdder: k.game.value })
    return r.events.includes('match') ? 'match' : 'move'
  }
  k.frame = (now, dt, m) => {
    k.fx.now = now
    k.fx.dt = dt
    Ha.stepHalfFx(k.fx, k.game.value)
    const s = k.fx.sel[0] | 0
    m.target[2] = (((s >> 3) & 1) * 2 + ((s >> 2) & 1)) / 2 // the gauge: the sum now (0, 1 or 2)
  }
  // (Run 23) its cheat: turn the sum socket on to XOR and the carry socket on to AND
  k.cheat = () => [...clicks((((Ha.GOAL >> 2) - (k.game.value >> 2)) & 3), Ha.SUM), ...clicks(((Ha.GOAL - k.game.value) & 3), Ha.CARRY)]
  return k
}

// LESSON 22, FULL ADDER
function fullAdder() {
  const lay = branchLayouts().stops.F
  const F = config.fullAdder
  const S = F.station
  const k = { key: 'F', lay, hint: 'click a station\'s carry crystal to turn its gate, or a carry mirror to link it', mirrorPiece: FULL_MIRROR, height: F.stoneY + 0.4, lit: LIT() }
  k.geo = buildFullAdder(lay, openAngle('F', lay))
  k.picks = [
    // (Run 13: bigger, easy at the close view's 4.6 m: the crystals 24 × 34 × 22 cm, was 16 × 28 × 16; the mirrors 30 × 30 × 20 cm, was 20 × 22 × 14)
    ...F.stationX.map((x, i) => pick(i, Fa.PIECE_CRYSTAL + i, F.crystalPick[0], F.crystalPick[1], F.crystalPick[2], x - 0.2, 0.36 + 0.2, S.depth / 2 + 0.06)),
    ...lay.mirrors.map((m, i) => pick(Fa.PICK_MIRROR + i, Fa.PIECE_MIRROR + i, F.mirrorPick[0], F.mirrorPick[1], F.mirrorPick[2], m.lx, m.ly, m.lz)),
  ]
  k.aim = [2 * lay.hw + 1.4, F.stoneY + 0.4, 3.2, (F.stoneY + 0.4) / 2, 0.9]
  k.motion = motionOf()
  k.start = (p) => {
    k.game = Fa.createFullAdder(p.act2.fullAdder, solvedIn(p, 'F'))
    k.fx = Fa.createFullFx(k.game.value)
    k.piece = k.fx.piece
    k.sel = k.fx.sel
  }
  k.sync = (p) => {
    if (k.game.solved !== solvedIn(p, 'F') || k.game.value !== p.act2.fullAdder) {
      k.game = Fa.createFullAdder(p.act2.fullAdder, solvedIn(p, 'F'))
      Fa.snapFullFx(k.fx, k.game.value)
    }
  }
  k.click = (i, now) => {
    const r = Fa.workFullAdder(k.game, i)
    if (!r.events.length) return ''
    k.game = r.state
    k.fx.now = now
    Fa.workFullFx(k.fx, k.game.value, i)
    if (i < Fa.STATIONS) click(0.18)
    else clack(0.22, 0.12)
    save({ fullAdder: k.game.value })
    return r.events.includes('match') ? 'match' : 'move'
  }
  k.frame = (now, dt, m) => {
    k.fx.now = now
    k.fx.dt = dt
    Fa.stepFullFx(k.fx, k.game.value)
    m.target[2] = bits(k.fx.sel[7] | 0) / 3 // the gauge: how many sums come out right
  }
  // (Run 23) its cheat: turn every carry socket on to OR, then link each mirror that's away
  k.cheat = () => [
    ...[0, 1, 2, 3].flatMap((i) => clicks((Fa.socketOf(Fa.GOAL, i) - Fa.socketOf(k.game.value, i) + Fa.CHOICES.length) % Fa.CHOICES.length, i)),
    ...[0, 1, 2].filter((i) => Fa.linked(k.game.value, i) !== Fa.linked(Fa.GOAL, i)).map((i) => ({ pick: Fa.PICK_MIRROR + i })),
  ]
  return k
}

export const RUN12_KITS = { G: doors, P: poppy, S: truth, N: oneCrystal, C: halfAdder, F: fullAdder }

// LESSON 23, THE CIPHER (Run 13)
function cipher() {
  const lay = branchLayouts().stops.Q
  const C = config.cipher
  const T = C.tablet
  const top = T.y + T.height / 2
  const k = { key: 'Q', lay, hint: 'click a key lever to flip it (up = 1)', mirrorPiece: CIPHER_MIRROR, height: top + 0.2, lit: LIT() }
  k.geo = buildCipher(lay, openAngle('Q', lay))
  k.picks = lay.levers.map((lv, i) => lever(i, lv.lx, lv.ly, lv.lz, 0.2))
  k.aim = [T.width + 0.4, top + 0.3, 2.0, (top + 0.3) / 2, 0.2]
  k.motion = motionOf()
  k.start = (p) => {
    k.game = Cp.createCipher(p.act2.cipher, solvedIn(p, 'Q'))
    k.fx = Cp.createCipherFx(k.game.key)
    k.piece = k.fx.piece
    k.sel = k.fx.sel
  }
  k.sync = (p) => {
    if (k.game.solved !== solvedIn(p, 'Q') || k.game.key !== p.act2.cipher) {
      k.game = Cp.createCipher(p.act2.cipher, solvedIn(p, 'Q'))
      Cp.setCipherFx(k.fx, k.game.key)
    }
  }
  k.click = (i, now) => {
    const r = Cp.flipKey(k.game, i)
    if (!r.events.length) return ''
    k.game = r.state
    k.fx.now = now
    Cp.flipCipherFx(k.fx, k.game.key, i)
    clack(SB().levers.clackVolume * 0.6, SB().levers.flipSeconds)
    save({ cipher: k.game.key })
    return r.events.includes('match') ? 'match' : 'move'
  }
  k.frame = (now, dt, m) => {
    k.fx.now = now
    k.fx.dt = dt
    Cp.stepCipherFx(k.fx)
    m.target[2] = k.game.key / 255 // the gauge: the key's value
  }
  // (Run 23) its cheat: flip each key lever whose bit differs from the key (Ring 1's byte, L)
  k.cheat = () => [...Array(Cp.BITS).keys()].filter((i) => Cp.leverUp(k.game.key, i) !== Cp.leverUp(Cp.KEY, i)).map((i) => ({ pick: i }))
  return k
}

// LESSON 24, RING LOCK V (Run 13): Ring Lock L's lock, in Act 4's violet
function lockV() {
  const lay = branchLayouts().stops.U
  const K = config.ringLock
  const k = { key: 'U', lay, hint: 'click a handle (or the wheel) to turn the letters', mirrorPiece: LOCK_MIRROR, height: K.y + K.radius + 0.2, lit: LIT() }
  k.geo = buildLock(lay, openAngle('U', lay))
  k.picks = [...lay.handles.map((h, i) => pick(i, -1, 0.42, 0.5, 0.3, h.lx, h.ly + 0.05, 0.1)), pick(2, -1, 2 * K.wheel, 2 * K.wheel, 0.12, 0, K.y, 0.03)]
  k.aim = [2 * K.radius + 1.3, K.y + K.radius + 0.3, 1.4, (K.y + K.radius + 0.3) / 2, 0.1]
  k.motion = (m) => {
    setAngle(m, 0)
    driven(m, 1, 0, -0.3 / 0.2)
    needle(m, 2, 0)
  }
  k.start = (p) => {
    k.game = Lk.createLock(p.act2.lockV, solvedIn(p, 'U'), Lk.GOAL_V)
    k.fx = Lk.createLockFx(k.game.index, k.game.solved)
    k.piece = k.fx.piece
  }
  k.sync = (p) => {
    if (k.game.solved !== solvedIn(p, 'U') || k.game.index !== p.act2.lockV) k.game = Lk.createLock(p.act2.lockV, solvedIn(p, 'U'), Lk.GOAL_V)
  }
  k.click = (i) => {
    const r = Lk.turnLock(k.game, i === 0 ? -1 : 1)
    if (!r.events.length) return ''
    k.game = r.state
    clack(0.25, 0.18)
    save({ lockV: k.game.index })
    return r.events.includes('match') ? 'match' : 'move'
  }
  k.frame = (now, dt, m) => {
    k.fx.now = now
    k.fx.dt = dt
    Lk.stepLockFx(k.fx, k.game.index, k.game.solved)
    m.target[0] = k.fx.piece[0]
    m.target[2] = k.fx.v[1]
  }
  // (Run 23) its cheat: turn the wheel to V the short way (handle 0 turns back, handle 1 on)
  k.cheat = () => {
    const on = (Lk.GOAL_V - k.game.index + Lk.LETTERS.length) % Lk.LETTERS.length
    return on <= Lk.LETTERS.length / 2 ? clicks(on, 1) : clicks(Lk.LETTERS.length - on, 0)
  }
  return k
}

export const RUN13_ACT4_KITS = { Q: cipher, U: lockV }
