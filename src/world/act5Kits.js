import config from '../game.config.js'
import { clack, click, ring } from '../engine/sound.js'
import { live } from '../engine/live.js'
import { branchLayouts } from '../beam/branch.js'
import * as Ck from '../levels/clock.js'
import * as Jr from '../levels/lightJars.js'
import * as Ad from '../levels/addresses.js'
import { ADDRESSES_MIRROR, CLOCK_MIRROR, JARS_MIRROR, buildAddresses, buildClock, buildJars } from './act5Parts.js'
import { lever, openAngle, save, solvedIn } from './kitTools.js'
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
  k.frame = (now, dt, m) => {
    k.fx.now = now
    k.fx.dt = dt
    // a write lands on the first beat after its pull
    if (k.game.pending >= 0 && Jr.beatAt(now) !== k.game.pending) {
      const r = Jr.landJars(k.game, Jr.beatAt(now))
      k.game = r.state
      Jr.storeJarsFx(k.fx, k.game.jars)
      click(0.14)
      save({ jars: k.game.jars })
      if (r.events.includes('match')) k.pending = 'match'
    }
    Jr.stepJarsFx(k.fx)
    m.target[2] = bits(k.game.jars) / 8 // the gauge: how many jars hold light
  }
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
  return k
}

export const RUN13_ACT5_KITS = { B: clock, J: lightJars, Y: addresses }
