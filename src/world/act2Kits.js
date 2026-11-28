import config from '../game.config.js'
import { clack, click } from '../engine/sound.js'
import { BRANCH_IDS, STOPS, branchLayouts } from '../beam/branch.js'
import { lever, openAngle, pick, save, solvedIn } from './kitTools.js'
import { RUN11_KITS } from './act3Kits.js'
import { RUN12_KITS, RUN13_ACT4_KITS } from './act4Kits.js'
import { RUN13_ACT5_KITS, RUN14_KITS } from './act5Kits.js'
import * as H from '../levels/honeycomb.js'
import * as Li from '../levels/liar.js'
import * as Wd from '../levels/firstWords.js'
import * as Lk from '../levels/ringLock.js'
import * as Ab from '../levels/abacus.js'
import * as Rl from '../levels/mirrorRails.js'
import { ABACUS_MIRROR, HONEYCOMB_CRYSTAL, LOCK_MIRROR, RAILS_MIRROR, WORDS_MIRROR, buildAbacus, buildHoneycomb, buildLiar, buildLock, buildRails, buildWords } from './act2Parts.js'
import { driven, gearAt, needle, setAngle } from './motion.js'

// ACT 2'S AND ACT 3'S MACHINES, one kit each (Run 10; Run 11's six, all of
// Ring 2, are in act3Kits.js; Run 12's six, Act 4, in act4Kits.js; Run 13's
// Cipher and Ring Lock V there too, and its Act 5 three in act5Kits.js), for BranchScene.jsx:
// where it stands (levels/act2Layout.js via beam/branch.js), its one
// merged geometry (act2Parts.js), the boxes a click is tested against
// (each a pick and the piece it outlines), what the center dot aims at,
// its living parts, and its puzzle (the plain-JS rules and look in
// src/levels/), started from the save. Made once per machine.
//  start(p)          (re)starts the puzzle and its look from the progress
//  sync(p)           ...only if the save changed it from outside (the dev panel)
//  click(pick, now)  a click on a pick: '' (nothing), 'move' or 'match' (solved)
//  frame(now, dt, m) the per-frame look (no garbage): fills piece / sel and the motion targets
//  poll()            (Run 13, if it has one) 'match' once, the frame it completes without a click
// piece and sel ARE the material's uPiece and uSel arrays (shared).

const SB = () => config.switchboard

function honeycomb() {
  const lay = branchLayouts().stops.H
  const Hc = config.honeycomb
  const k = { key: 'H', lay, hint: 'click a lever to flip it', mirrorPiece: HONEYCOMB_CRYSTAL, height: lay.wall.top, lit: [config.act2.lit, config.act2.litGlow] }
  k.geo = buildHoneycomb(lay, openAngle('H', lay))
  k.picks = lay.levers.map((lv, i) => lever(i, lv.lx, Hc.leverY, lv.lz, 0.22))
  k.aim = [2 * lay.wall.hw + 0.4, lay.wall.top + 0.3, 2.2, (lay.wall.top + 0.3) / 2, 0.4]
  k.motion = (m) => {
    gearAt(m, 0, 9)
    driven(m, 1, 0, -1 / 0.78)
    needle(m, 2, 0)
  }
  k.start = (p) => {
    k.game = H.createHoneycomb(p.act2.honeycomb, solvedIn(p, 'H'))
    k.fx = H.createHoneycombFx(k.game.value, lay.wall)
    k.piece = k.fx.piece
  }
  k.sync = (p) => {
    if (k.game.solved !== solvedIn(p, 'H') || k.game.value !== p.act2.honeycomb) {
      k.game = H.createHoneycomb(p.act2.honeycomb, solvedIn(p, 'H'))
      H.setHoneycombLevers(k.fx, k.game.value)
    }
  }
  k.click = (i) => {
    const r = H.flipHoneycomb(k.game, i)
    if (!r.events.length) return ''
    k.game = r.state
    H.swingHoneycomb(k.fx, k.game.value, i)
    clack(SB().levers.clackVolume * 0.7, SB().levers.flipSeconds)
    save({ honeycomb: k.game.value })
    return r.events.includes('match') ? 'match' : 'move'
  }
  k.frame = (now, dt, m) => {
    k.fx.now = now
    H.stepHoneycombFx(k.fx)
    m.target[2] = k.game.value / 255
  }
  // (Run 23) its cheat: flip each lever whose bit differs from the plaque's byte
  k.cheat = () => {
    const out = []
    for (let i = 0; i < H.LEVERS; i++) if (H.leverUp(k.game.value, i) !== H.leverUp(H.GOAL, i)) out.push({ pick: i })
    return out
  }
  return k
}

function liar() {
  const lay = branchLayouts().stops.L
  const L = config.liar
  const k = { key: 'L', lay, hint: 'click a stone to turn it over', mirrorPiece: 17, height: L.topY, lit: [config.act2.lit, config.act2.litGlow] }
  // its mirror never turns: solved, its shutters slide down (as far as the branch machine has eased them)
  k.mirrorFixed = true
  k.open = (e) => (k.fx.slide = e)
  k.geo = buildLiar(lay, openAngle('L', lay))
  k.picks = []
  for (let r = 0; r < Li.SIZE; r++) for (let c = 0; c < Li.SIZE; c++) {
    const p = lay.at(r, c)
    k.picks.push(pick(r * Li.SIZE + c, r * Li.SIZE + c, L.stone + 0.04, L.stone + 0.04, 0.16, p.lx, p.ly, L.z - 0.04))
  }
  k.aim = [2 * lay.grid.hx + 0.6, L.topY + 0.1, 1.6, (L.topY + 0.1) / 2, 0.2]
  k.motion = (m) => {
    gearAt(m, 0, 7)
    driven(m, 1, 0, -1 / 0.78)
    needle(m, 2, 2 / 6)
  }
  k.start = (p) => {
    k.game = Li.createLiar(solvedIn(p, 'L'))
    k.fx = Li.createLiarFx(k.game)
    k.piece = k.fx.piece
    k.odd = 2
  }
  k.sync = (p) => {
    if (k.game.solved !== solvedIn(p, 'L')) k.game = Li.createLiar(solvedIn(p, 'L'))
  }
  k.click = (i, now) => {
    const r = Li.flipLiar(k.game, i, now)
    if (!r) return ''
    clack(SB().levers.clackVolume * 0.8, 0.12)
    const o = Li.oddLines(k.game.grid)
    k.odd = o.rows.length + o.cols.length // (an event: the gauge reads how many lines are odd)
    return r === 'match' ? 'match' : 'move'
  }
  k.frame = (now, dt, m) => {
    if (Li.stepLiar(k.game, now)) {
      clack(SB().levers.clackVolume * 0.6, 0.1, 2) // the wrong one clacks back
      k.odd = 2
    }
    k.fx.now = now
    k.fx.dt = dt
    Li.stepLiarFx(k.fx, k.game)
    m.target[2] = k.game.solved ? 0 : k.odd / 6
  }
  // (Run 23) its cheat: wait out a wrong flip's clack back, then turn over the liar (the stone in the odd row and the odd column)
  k.cheat = () => {
    const g = k.game.wrong >= 0 ? k.game.grid ^ (1 << k.game.wrong) : k.game.grid
    const o = Li.oddLines(g)
    if (o.rows.length !== 1 || o.cols.length !== 1) return []
    return [{ until: () => k.game.wrong < 0, max: config.liar.backSeconds + 1 }, { pick: o.rows[0] * Li.SIZE + o.cols[0] }]
  }
  return k
}

function words() {
  const lay = branchLayouts().stops.W
  const W = config.firstWords
  const k = { key: 'W', lay, hint: 'click a key to type it (the arrow takes one back)', mirrorPiece: WORDS_MIRROR, height: W.tapeY[0] + 0.3, lit: [config.act2.lit, config.act2.litGlow] }
  k.geo = buildWords(lay, openAngle('W', lay))
  k.picks = lay.keys.map((key) => pick(key.k, key.k, W.keyPick[0], W.keyPick[1], W.keyPick[2], key.lx, key.ly, key.lz)) // (Run 13: 12 cm across)
  k.aim = [config.firstWords.desk.width + 0.4, W.tapeY[0] + 0.4, 1.6, (W.tapeY[0] + 0.4) / 2, 0.3]
  k.motion = (m) => {
    gearAt(m, 0, 11)
    driven(m, 1, 0, -0.07 / 0.055)
    needle(m, 2, 0)
  }
  k.start = (p) => {
    k.game = Wd.createWords(p.act2.words, solvedIn(p, 'W'))
    k.fx = Wd.createWordsFx(k.game.typed)
    k.piece = k.fx.piece
    k.sel = k.fx.sel
  }
  k.sync = (p) => {
    if (k.game.solved !== solvedIn(p, 'W') || k.game.typed !== p.act2.words) {
      k.game = Wd.createWords(p.act2.words, solvedIn(p, 'W'))
      Wd.setTyped(k.fx, k.game.typed)
    }
  }
  k.click = (i, now) => {
    const r = Wd.pressKey(k.game, i)
    if (!r.events.length) return ''
    k.fx.now = now
    Wd.pressFx(k.fx, i)
    if (r.events.includes('full')) {
      click(0.12)
      return ''
    }
    k.game = r.state
    Wd.setTyped(k.fx, k.game.typed)
    clack(0.22, 0.05)
    save({ words: k.game.typed })
    return r.events.includes('match') ? 'match' : 'move'
  }
  k.frame = (now, dt, m) => {
    k.fx.now = now
    k.fx.dt = dt
    Wd.stepWordsFx(k.fx)
    m.target[2] = k.fx.n / 5
  }
  // (Run 23) its cheat: back over the letters that aren't the start of DROOL, then type the rest
  k.cheat = () => {
    const t = k.game.typed
    let n = 0
    while (n < t.length && t[n] === Wd.WORD[n]) n++
    const out = []
    for (let i = n; i < t.length; i++) out.push({ pick: Wd.BACK })
    for (const key of Wd.keysFor(Wd.WORD.slice(n))) out.push({ pick: key })
    return out
  }
  return k
}

function lock() {
  const lay = branchLayouts().stops.R
  const K = config.ringLock
  const k = { key: 'R', lay, hint: 'click a handle (or the wheel) to turn the letters', mirrorPiece: LOCK_MIRROR, height: K.y + K.radius + 0.2, lit: [config.act2.lit, config.act2.litGlow] }
  k.geo = buildLock(lay, openAngle('R', lay))
  k.picks = [
    ...lay.handles.map((h, i) => pick(i, -1, 0.42, 0.5, 0.3, h.lx, h.ly + 0.05, 0.1)),
    pick(2, -1, 2 * K.wheel, 2 * K.wheel, 0.12, 0, K.y, 0.03),
  ]
  k.aim = [2 * K.radius + 1.3, K.y + K.radius + 0.3, 1.4, (K.y + K.radius + 0.3) / 2, 0.1]
  k.motion = (m) => {
    setAngle(m, 0)
    driven(m, 1, 0, -0.3 / 0.2)
    needle(m, 2, 0)
  }
  k.start = (p) => {
    k.game = Lk.createLock(p.act2.lock, solvedIn(p, 'R'))
    k.fx = Lk.createLockFx(k.game.index, k.game.solved)
    k.piece = k.fx.piece
  }
  k.sync = (p) => {
    if (k.game.solved !== solvedIn(p, 'R') || k.game.index !== p.act2.lock) k.game = Lk.createLock(p.act2.lock, solvedIn(p, 'R'))
  }
  k.click = (i) => {
    const r = Lk.turnLock(k.game, i === 0 ? -1 : 1)
    if (!r.events.length) return ''
    k.game = r.state
    clack(0.25, 0.18)
    save({ lock: k.game.index })
    return r.events.includes('match') ? 'match' : 'move'
  }
  k.frame = (now, dt, m) => {
    k.fx.now = now
    k.fx.dt = dt
    Lk.stepLockFx(k.fx, k.game.index, k.game.solved)
    m.target[0] = k.fx.piece[0]
    m.target[2] = k.fx.v[1]
  }
  // (Run 23) its cheat: turn the wheel the shorter way round to its letter (handle 0 turns back, handle 1 on)
  k.cheat = () => {
    const n = Lk.LETTERS.length
    const d = (k.game.goal - k.game.index + n) % n
    return Array.from({ length: d <= n / 2 ? d : n - d }, () => ({ pick: d <= n / 2 ? 1 : 0 }))
  }
  return k
}

function abacus() {
  const lay = branchLayouts().stops.A
  const A = config.abacus
  const k = { key: 'A', lay, hint: 'click a rod in the lowest row to move its bead', mirrorPiece: ABACUS_MIRROR, height: A.rowY[0] + A.rod / 2 + 0.3, lit: [config.act2.lit3, config.act2.lit3Glow] }
  k.geo = buildAbacus(lay, openAngle('A', lay))
  k.picks = Array.from({ length: 8 }, (_, i) => pick(i, i, (A.width / 8) * 0.92, A.rod + 0.04, 0.18, lay.rodX(i), A.rowY[2], 0))
  k.aim = [A.width + 1.2, A.rowY[0] + A.rod / 2 + 0.4, 1.4, (A.rowY[0] + A.rod / 2 + 0.4) / 2, 0.1]
  k.motion = (m) => {
    gearAt(m, 0, 8)
    driven(m, 1, 0, -1 / 0.78)
    needle(m, 2, 0)
    gearAt(m, 3, 40)
  }
  k.start = (p) => {
    k.game = Ab.createAbacus(p.act2.abacus, solvedIn(p, 'A'))
    k.fx = Ab.createAbacusFx(k.game.row3)
    k.piece = k.fx.piece
  }
  k.sync = (p) => {
    if (k.game.solved !== solvedIn(p, 'A') || k.game.row3 !== p.act2.abacus) k.game = Ab.createAbacus(p.act2.abacus, solvedIn(p, 'A'))
  }
  k.click = (i) => {
    const r = Ab.flipBead(k.game, i)
    if (!r.events.length) return ''
    k.game = r.state
    clack(0.2, 0.15)
    save({ abacus: k.game.row3 })
    return r.events.includes('match') ? 'match' : 'move'
  }
  k.frame = (now, dt, m) => {
    k.fx.now = now
    k.fx.dt = dt
    Ab.stepAbacusFx(k.fx, k.game.row3)
    m.target[2] = k.game.row3 / 255
  }
  // (Run 23) its cheat: flip each rod of the lowest row whose bead differs from the sum's
  k.cheat = () => {
    const out = []
    for (let i = 0; i < Ab.BITS; i++) if (Ab.beadUp(k.game.row3, i) !== Ab.beadUp(Ab.SUM, i)) out.push({ pick: i })
    return out
  }
  return k
}

function rails() {
  const lay = branchLayouts().stops.M
  const M = config.rails
  const k = { key: 'M', lay, hint: 'click a lever to pull it (left, right, or back to the start)', mirrorPiece: RAILS_MIRROR, height: 2.6, lit: [config.act2.lit3, config.act2.lit3Glow] }
  k.geo = buildRails(lay, openAngle('M', lay))
  k.picks = lay.levers.map((lv, i) => lever(i, lv.lx, lv.ly, M.levers[1] + 0.22, 0.28))
  k.aim = [8 * M.pitch + 1.6, 2.7, 1.8, 1.35, 0.3]
  k.motion = (m) => {
    setAngle(m, 0)
    driven(m, 1, 0, -1 / 0.78)
    needle(m, 2, Rl.START / 255)
  }
  k.start = (p) => {
    k.game = Rl.createRails(p.act2.rails, solvedIn(p, 'M'))
    k.fx = Rl.createRailsFx(k.game.value)
    k.piece = k.fx.piece
    k.sel = k.fx.sel
  }
  k.sync = (p) => {
    if (k.game.solved !== solvedIn(p, 'M') || k.game.value !== p.act2.rails) {
      k.game = Rl.createRails(p.act2.rails, solvedIn(p, 'M'))
      Rl.setRailsFx(k.fx, k.game.value)
    }
  }
  k.click = (i, now) => {
    const r = Rl.pull(k.game, i)
    if (!r.events.length) return ''
    k.game = r.state
    k.fx.now = now
    Rl.pullFx(k.fx, i, k.game.value)
    clack(SB().levers.clackVolume * 0.8, SB().levers.flipSeconds)
    if (r.events.includes('lost')) click(0.2) // a bit fell off the end
    save({ rails: k.game.value })
    return r.events.includes('match') ? 'match' : 'move'
  }
  k.frame = (now, dt, m) => {
    k.fx.now = now
    k.fx.dt = dt
    Rl.stepRailsFx(k.fx)
    m.target[0] = (k.fx.piece[Rl.PIECE_COMB * 4 + 1] / 0.1) // the gears turn as the comb slides
    m.target[2] = k.game.value / 255
  }
  // (Run 23) its cheat: the fewest pulls (left, right, reset) from the register's value to 11, by a breadth first search
  k.cheat = () => {
    const from = new Map([[k.game.value, null]])
    const queue = [k.game.value]
    for (let q = 0; q < queue.length && !from.has(Rl.GOAL); q++) {
      const v = queue[q]
      for (const [lv, w] of [[Rl.LEFT, Rl.shiftLeft(v)], [Rl.RIGHT, Rl.shiftRight(v)], [Rl.RESET, Rl.START]]) {
        if (from.has(w)) continue
        from.set(w, [v, lv])
        queue.push(w)
      }
    }
    const out = []
    for (let v = Rl.GOAL; from.get(v); v = from.get(v)[0]) out.unshift({ pick: from.get(v)[1] })
    return out
  }
  return k
}

const MAKE = { H: honeycomb, L: liar, W: words, R: lock, A: abacus, M: rails, ...RUN11_KITS, ...RUN12_KITS, ...RUN13_ACT4_KITS, ...RUN13_ACT5_KITS, ...RUN14_KITS }
// Makes the kit for stop `key` (once per machine).
// Is there a machine for this stop yet? (World.jsx mounts only those)
export const hasKit = (key) => key in MAKE
export function makeKit(key) {
  const k = MAKE[key]()
  k.sector = BRANCH_IDS[key]
  k.stop = STOPS.indexOf(key)
  k.owner = `act2 ${key}`
  k.t = new Float64Array(1) // (Run 14) the time, for its tick (BranchScene writes it every frame)
  if (!k.sel) k.sel = null
  return k
}
