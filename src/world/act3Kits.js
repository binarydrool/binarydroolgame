import config from '../game.config.js'
import { clack, click } from '../engine/sound.js'
import { branchLayouts } from '../beam/branch.js'
import * as Mu from '../levels/multiplier.js'
import * as Dk from '../levels/darkRing.js'
import * as Ta from '../levels/takeAway.js'
import * as Ov from '../levels/overflow.js'
import * as Vt from '../levels/vault.js'
import * as Lk from '../levels/ringLock.js'
import { LOCK_MIRROR, buildLock } from './act2Parts.js'
import { DARK_MIRROR, MULTIPLIER_MIRROR, OVERFLOW_MIRROR, TAKE_MIRROR, VAULT_MIRROR, buildDarkRing, buildMultiplier, buildOverflow, buildTakeAway, buildVault } from './act3Parts.js'
import { lever, openAngle, pick, save, solvedIn } from './kitTools.js'
import { driven, gearAt, needle, setAngle } from './motion.js'

// RING 2'S MACHINES, one kit each (Run 11), for BranchScene.jsx (the same
// kit as Run 10's, act2Kits.js): where it stands, its one merged geometry,
// the boxes a click is tested against, what the center dot aims at, its
// living parts and its puzzle (the plain-JS rules and look in src/levels/),
// started from the save.

const SB = () => config.switchboard
const LIT = () => [config.act2.lit3, config.act2.lit3Glow] // Act 3's emerald lamps
const leverClack = () => clack(SB().levers.clackVolume * 0.8, SB().levers.flipSeconds)

// LESSON 11, THE MULTIPLIER
function multiplier() {
  const lay = branchLayouts().stops.X
  const M = config.multiplier
  const k = { key: 'X', lay, hint: 'click a lever (or its row) to drop the row into the sum, or lift it out', mirrorPiece: MULTIPLIER_MIRROR, height: lay.top + 0.2, lit: LIT() }
  k.geo = buildMultiplier(lay, openAngle('X', lay))
  k.picks = [
    ...lay.levers.map((lv, i) => pick(i, Mu.ROWS + i, 0.12, 0.22, 0.36, lv.lx, lv.ly, lv.lz + 0.13)),
    ...M.rowY.map((y, i) => pick(i, i, 2 * lay.hw, 0.18, 0.12, 0, y, 0.03)),
  ]
  k.aim = [2 * lay.hw + 1.0, lay.top + 0.3, 1.4, (lay.top + 0.3) / 2, 0.1]
  k.motion = (m) => {
    gearAt(m, 0, 8)
    driven(m, 1, 0, -1 / 0.78)
    needle(m, 2, 0)
  }
  k.start = (p) => {
    k.game = Mu.createMultiplier(p.act2.multiplier, solvedIn(p, 'X'))
    k.fx = Mu.createMultiplierFx(k.game.rows)
    k.piece = k.fx.piece
    k.sel = k.fx.sel
  }
  k.sync = (p) => {
    if (k.game.solved !== solvedIn(p, 'X') || k.game.rows !== p.act2.multiplier) {
      k.game = Mu.createMultiplier(p.act2.multiplier, solvedIn(p, 'X'))
      Mu.setMultiplierFx(k.fx, k.game.rows)
    }
  }
  k.click = (i, now) => {
    const r = Mu.pullRow(k.game, i)
    if (!r.events.length) return ''
    k.game = r.state
    k.fx.now = now
    Mu.pullFx(k.fx, k.game.rows, i)
    leverClack()
    save({ multiplier: k.game.rows })
    return r.events.includes('match') ? 'match' : 'move'
  }
  k.frame = (now, dt, m) => {
    k.fx.now = now
    k.fx.dt = dt
    Mu.stepMultiplierFx(k.fx, k.game.rows)
    m.target[2] = k.fx.sum[4] / 255
  }
  // (Run 23) its cheat: pull each row's lever that is in (or out) against rows 0 and 2
  k.cheat = () => Array.from({ length: Mu.ROWS }, (_, i) => i).filter((i) => ((k.game.rows ^ Mu.GOAL) >> i) & 1).map((i) => ({ pick: i }))
  return k
}

// LESSON 12, THE DARK RING
function darkRing() {
  const lay = branchLayouts().stops.D
  const D = config.darkRing
  const k = { key: 'D', lay, hint: 'click a lever to flip it (the left one flips them all, the right one adds 1)', mirrorPiece: DARK_MIRROR, height: D.y + D.radius + 0.2, lit: LIT() }
  k.geo = buildDarkRing(lay, openAngle('D', lay))
  k.picks = lay.levers.map((lv, i) => lever(i, lv.lx, lv.ly, lv.lz, i < 8 ? 0.22 : 0.28))
  k.aim = [2 * D.radius + 1.4, D.y + D.radius + 0.3, 1.9, (D.y + D.radius + 0.3) / 2, 0.45]
  k.motion = (m) => {
    gearAt(m, 0, 7)
    driven(m, 1, 0, -1 / 0.78)
    needle(m, 2, 0.5)
  }
  k.start = (p) => {
    k.game = Dk.createDarkRing(p.act2.darkRing, solvedIn(p, 'D'))
    k.fx = Dk.createDarkFx(k.game.value)
    k.piece = k.fx.piece
    k.sel = k.fx.sel
  }
  k.sync = (p) => {
    if (k.game.solved !== solvedIn(p, 'D') || k.game.value !== p.act2.darkRing) {
      k.game = Dk.createDarkRing(p.act2.darkRing, solvedIn(p, 'D'))
      Dk.setDarkFx(k.fx, k.game.value)
    }
  }
  k.click = (i, now) => {
    const r = Dk.pullDark(k.game, i)
    if (!r.events.length) return ''
    k.game = r.state
    k.fx.now = now
    Dk.pullDarkFx(k.fx, k.game.value, i)
    leverClack()
    if (i === Dk.INVERT) click(0.16) // the shutters flip round
    save({ darkRing: k.game.value })
    return r.events.includes('match') ? 'match' : 'move'
  }
  k.frame = (now, dt, m) => {
    k.fx.now = now
    k.fx.dt = dt
    Dk.stepDarkFx(k.fx)
    m.target[2] = (Dk.signedOf(k.game.value) + 128) / 255 // the gauge reads it signed: −128 on the left, 127 on the right
  }
  // (Run 23) its cheat: flip each lever whose bit differs from 11111010 (−6)
  k.cheat = () => Array.from({ length: Dk.LEVERS }, (_, i) => i).filter((i) => Dk.leverUp(k.game.value, i) !== Dk.leverUp(Dk.GOAL, i)).map((i) => ({ pick: i }))
  return k
}

// LESSON 13, TAKE AWAY
function takeAway() {
  const lay = branchLayouts().stops.T
  const T = config.takeAway
  const k = { key: 'T', lay, hint: 'click a rod in the middle row to move its bead (the levers flip them all, or add 1)', mirrorPiece: TAKE_MIRROR, height: lay.top + 0.2, lit: LIT() }
  k.geo = buildTakeAway(lay, openAngle('T', lay))
  k.picks = [
    ...Array.from({ length: 8 }, (_, i) => pick(i, i, (T.width / 8) * 0.92, T.rod + 0.04, 0.18, lay.rodX(i), T.rowY[1], 0)),
    ...lay.levers.map((lv, j) => lever(Ta.INVERT + j, lv.lx, lv.ly, lv.lz - 0.02, 0.26, Ta.PIECE_LEVER + j)),
  ]
  k.aim = [T.width + 1.4, lay.top + 0.3, 1.6, (lay.top + 0.3) / 2, 0.3]
  k.motion = (m) => {
    gearAt(m, 0, 8)
    driven(m, 1, 0, -1 / 0.78)
    needle(m, 2, 0)
  }
  k.start = (p) => {
    k.game = Ta.createTakeAway(p.act2.takeAway, solvedIn(p, 'T'))
    k.fx = Ta.createTakeAwayFx(k.game.row2)
    k.piece = k.fx.piece
    k.sel = k.fx.sel
  }
  k.sync = (p) => {
    if (k.game.solved !== solvedIn(p, 'T') || k.game.row2 !== p.act2.takeAway) {
      k.game = Ta.createTakeAway(p.act2.takeAway, solvedIn(p, 'T'))
      Ta.setTakeAwayFx(k.fx, k.game.row2)
    }
  }
  k.click = (i, now) => {
    const r = Ta.workTakeAway(k.game, i)
    if (!r.events.length) return ''
    k.game = r.state
    k.fx.now = now
    Ta.workFx(k.fx, k.game.row2, i >= Ta.INVERT ? i : -1)
    if (i >= Ta.INVERT) leverClack()
    else clack(0.2, 0.15)
    save({ takeAway: k.game.row2 })
    return r.events.includes('match') ? 'match' : 'move'
  }
  k.frame = (now, dt, m) => {
    k.fx.now = now
    k.fx.dt = dt
    Ta.stepTakeAwayFx(k.fx, k.game.row2)
    if (Ta.ballLanded(k.fx)) click(0.3) // the clink of the carry ball in its tray
    m.target[2] = k.fx.sum[4] / 255
  }
  // (Run 23) its cheat: move each middle row bead that differs from −29 (11100011)
  k.cheat = () => Array.from({ length: Ta.BITS }, (_, i) => i).filter((i) => Ta.beadUp(k.game.row2, i) !== Ta.beadUp(Ta.GOAL, i)).map((i) => ({ pick: i }))
  return k
}

// LESSON 14, OVERFLOW
function overflow() {
  const lay = branchLayouts().stops.O
  const O = config.overflow
  const k = { key: 'O', lay, hint: 'click a weight to hang it on its hook (or lift it off)', mirrorPiece: OVERFLOW_MIRROR, height: lay.top + 0.2, lit: LIT() }
  k.geo = buildOverflow(lay, openAngle('O', lay))
  const h = O.hookY - O.shelfY + 0.3
  k.picks = Ov.WEIGHTS.map((_, j) => pick(j, j, 0.26, h, 0.2, lay.hookX(j), (O.hookY + O.shelfY) / 2, 0.16))
  k.aim = [2 * lay.hw + 1.0, lay.top + 0.3, 1.5, (lay.top + 0.3) / 2, 0.1]
  k.motion = (m) => {
    gearAt(m, 0, 9)
    driven(m, 1, 0, -1 / 0.78)
    needle(m, 2, O.start / 255)
  }
  k.start = (p) => {
    k.game = Ov.createOverflow(p.act2.overflow, solvedIn(p, 'O'))
    k.fx = Ov.createOverflowFx(k.game.mask)
    k.piece = k.fx.piece
    k.sel = k.fx.sel
  }
  k.sync = (p) => {
    if (k.game.solved !== solvedIn(p, 'O') || k.game.mask !== p.act2.overflow) {
      k.game = Ov.createOverflow(p.act2.overflow, solvedIn(p, 'O'))
      Ov.setOverflowFx(k.fx, k.game.mask)
    }
  }
  k.click = (i) => {
    const r = Ov.moveWeight(k.game, i)
    if (!r.events.length) return ''
    k.game = r.state
    clack(0.24, 0.12)
    save({ overflow: k.game.mask })
    return r.events.includes('match') ? 'match' : 'move'
  }
  k.frame = (now, dt, m) => {
    k.fx.now = now
    k.fx.dt = dt
    if (Ov.stepOverflowFx(k.fx, k.game.mask)) click(0.3) // the 9th bit's ball lands in its tray
    m.target[2] = (Math.floor(k.fx.v[0]) & 255) / 255
  }
  // (Run 23) its cheat: hang or lift each weight that differs from the 8 and the 1 hung
  k.cheat = () => Ov.WEIGHTS.map((_, j) => j).filter((j) => Ov.hung(k.game.mask, j) !== Ov.hung(Ov.GOAL, j)).map((j) => ({ pick: j }))
  return k
}

// LESSON 15, THE VAULT
function vault() {
  const lay = branchLayouts().stops.V
  const V = config.vault
  const k = { key: 'V', lay, hint: 'click a lever under a plaque to flip it (4 for each x)', mirrorPiece: VAULT_MIRROR, height: V.door.y + V.frame, lit: LIT() }
  // its mirror never turns: solved, its door swings open (as far as the branch machine has eased it)
  k.mirrorFixed = true
  k.open = (e) => (k.fx.open = e)
  k.geo = buildVault(lay, openAngle('V', lay))
  k.picks = lay.levers.map((lv, i) => pick(i, i, V.leverPick[0], V.leverPick[1], V.leverPick[2], lv.lx, lv.ly, lv.lz + V.leverPick[2] / 2)) // (Run 13: bigger, 14.5 cm across)
  k.aim = [2 * V.frame + 1.2, V.door.y + V.frame + 0.2, 4.4, (V.door.y + V.frame + 0.2) / 2, 1.6]
  k.motion = (m) => {
    gearAt(m, 0, 6)
    driven(m, 1, 0, -1 / 0.78)
    needle(m, 2, 0)
    setAngle(m, 3)
  }
  k.start = (p) => {
    k.game = Vt.createVault(p.act2.vault, solvedIn(p, 'V'))
    k.fx = Vt.createVaultFx(k.game.value)
    k.piece = k.fx.piece
    k.sel = k.fx.sel
  }
  k.sync = (p) => {
    if (k.game.solved !== solvedIn(p, 'V') || k.game.value !== p.act2.vault) {
      k.game = Vt.createVault(p.act2.vault, solvedIn(p, 'V'))
      Vt.setVaultFx(k.fx, k.game.value)
    }
  }
  k.click = (i) => {
    const r = Vt.flipVault(k.game, i)
    if (!r.events.length) return ''
    k.game = r.state
    Vt.flipVaultFx(k.fx, k.game.value, i)
    clack(SB().levers.clackVolume * 0.6, SB().levers.flipSeconds)
    if (r.events.includes('lamp')) click(0.14) // a plaque's lamp lights
    save({ vault: k.game.value })
    return r.events.includes('match') ? 'match' : 'move'
  }
  k.frame = (now, dt, m) => {
    k.fx.now = now
    k.fx.dt = dt
    Vt.stepVaultFx(k.fx)
    const lit = k.fx.sel[0] | 0
    m.target[2] = ((lit & 1) + ((lit >> 1) & 1) + ((lit >> 2) & 1)) / 3
    m.target[3] = k.fx.open * Math.PI * 3 // the handwheel spins as the bolts draw back
  }
  // (Run 23) its cheat: flip each lever whose bit differs from the three answers' x
  k.cheat = () => Array.from({ length: Vt.PLAQUES * Vt.XBITS }, (_, i) => i).filter((i) => Vt.leverUp(k.game.value, i) !== Vt.leverUp(Vt.GOAL, i)).map((i) => ({ pick: i }))
  return k
}

// LESSON 16, RING LOCK O: Ring Lock L's lock, set to O
function lockO() {
  const lay = branchLayouts().stops.K
  const K = config.ringLock
  const k = { key: 'K', lay, hint: 'click a handle (or the wheel) to turn the letters', mirrorPiece: LOCK_MIRROR, height: K.y + K.radius + 0.2, lit: LIT() }
  k.geo = buildLock(lay, openAngle('K', lay))
  k.picks = [...lay.handles.map((h, i) => pick(i, -1, 0.42, 0.5, 0.3, h.lx, h.ly + 0.05, 0.1)), pick(2, -1, 2 * K.wheel, 2 * K.wheel, 0.12, 0, K.y, 0.03)]
  k.aim = [2 * K.radius + 1.3, K.y + K.radius + 0.3, 1.4, (K.y + K.radius + 0.3) / 2, 0.1]
  k.motion = (m) => {
    setAngle(m, 0)
    driven(m, 1, 0, -0.3 / 0.2)
    needle(m, 2, 0)
  }
  k.start = (p) => {
    k.game = Lk.createLock(p.act2.lockO, solvedIn(p, 'K'), Lk.GOAL_O)
    k.fx = Lk.createLockFx(k.game.index, k.game.solved)
    k.piece = k.fx.piece
  }
  k.sync = (p) => {
    if (k.game.solved !== solvedIn(p, 'K') || k.game.index !== p.act2.lockO) k.game = Lk.createLock(p.act2.lockO, solvedIn(p, 'K'), Lk.GOAL_O)
  }
  k.click = (i) => {
    const r = Lk.turnLock(k.game, i === 0 ? -1 : 1)
    if (!r.events.length) return ''
    k.game = r.state
    clack(0.25, 0.18)
    save({ lockO: k.game.index })
    return r.events.includes('match') ? 'match' : 'move'
  }
  k.frame = (now, dt, m) => {
    k.fx.now = now
    k.fx.dt = dt
    Lk.stepLockFx(k.fx, k.game.index, k.game.solved)
    m.target[0] = k.fx.piece[0]
    m.target[2] = k.fx.v[1]
  }
  // (Run 23) its cheat: turn the wheel the short way round to O (handle 1 on, handle 0 back)
  k.cheat = () => {
    const on = (Lk.GOAL_O - k.game.index + Lk.LETTERS.length) % Lk.LETTERS.length
    return on <= Lk.LETTERS.length / 2 ? Array.from({ length: on }, () => ({ pick: 1 })) : Array.from({ length: Lk.LETTERS.length - on }, () => ({ pick: 0 }))
  }
  return k
}

export const RUN11_KITS = { X: multiplier, D: darkRing, T: takeAway, O: overflow, V: vault, K: lockO }
