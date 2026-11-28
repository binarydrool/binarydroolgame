import { BoxGeometry } from 'three'
import config from '../game.config.js'
import { clack } from '../engine/sound.js'
import { live } from '../engine/live.js'
import { setPower, unlockFly, unlockRun } from '../progress/progress.js'
import { updateProgress } from '../progress/store.js'
import { runStoneLayout, wingStoneLayout, workbenchLayout } from '../levels/powerLayout.js'
import * as Wb from '../levels/workbench.js'
import { setBench } from '../progress/progress.js'
import { getProgress } from '../progress/store.js'
import { buildWorkbench } from './workbenchParts.js'
import { driven, gearAt, needle } from './motion.js'
import * as Rs from '../levels/runStone.js'
import * as Ws from '../levels/wingStone.js'
import { newPieces, newSelects } from '../levels/pieces.js'
import { buildRunStone, buildWingStone } from './powerParts.js'
import { pick } from './kitTools.js'
import { BRANCH_IDS } from '../beam/branch.js'

// THE POWER UPS' STONES (Run 16), one kit each, for FinaleScene.jsx (like
// gateKits.js): where it stands, its one merged geometry, the boxes a
// click is tested against, its close view and its rule, started from the
// save. Both optional, never on the main path.
//  runStone   at First Words' pad (shown once its sector is open): stand on
//             its plate and turn round 3 times one way (tick() reads where
//             you are and look every frame, drawn or not: plain JS,
//             levels/runStone.js); done, Run unlocks
//  wingStone  at The Vault's pad (shown once its sector is open): click its
//             4 small stones; 0111 and Fly unlocks

const aimBox = (w, h, d, x, y, z) => new BoxGeometry(w, h, d).translate(x, y, z)
const open = (p, veiled, key) => {
  const id = BRANCH_IDS[key]
  return p.sectors[id].state !== 'locked' && !veiled.includes(id)
}
const poseOf = (lay, V) => () => {
  const cam = lay.toWorld(V.x, V.distance)
  const to = lay.toWorld(V.x, 0)
  return { x: cam.x, y: lay.center.y + V.height, z: cam.z, lookX: to.x, lookY: lay.center.y + V.lookHeight, lookZ: to.z, seconds: V.seconds }
}

function runStone() {
  const lay = runStoneLayout()
  const S = config.runStone
  const k = { key: 'runStone', owner: 'run stone', lay, origin: lay.center, hint: ' ', lit: [config.act2.lit, S.glow], height: S.slab.height + 0.3, backs: false, pending: '' }
  k.geo = buildRunStone(lay)
  k.picks = []
  k.aim = aimBox(S.slab.width + 0.2, S.slab.height + 0.3, 0.6, 0, (S.slab.height + 0.3) / 2, 0)
  k.pose = poseOf(lay, S.view)
  k.near = lay.center
  k.motion = () => {}
  k.shows = (p, veiled) => open(p, veiled, 'W')
  k.solid = () => true
  k.check = Rs.createTurnCheck(lay.plate.x, lay.plate.z)
  k.start = (p) => {
    k.piece = newPieces()
    k.sel = newSelects()
    k.check.done = p.power.run ? 1 : 0
    k.on = k.shows(p, [])
  }
  k.sync = (p) => {
    k.check.done = p.power.run ? 1 : 0
    k.on = k.shows(p, [])
  }
  k.click = () => ''
  // (Run 23) its cheat: no clicks: out of its close view, onto the plate, then three quick turns the same way (your camera)
  k.cheat = () => [{ act: () => live.standOn?.(lay.plate.x, lay.plate.z) }, { wait: 0.6 }, { turn: (Rs.DOTS + 0.25) * Math.PI * 2, seconds: S.seconds * 0.5 }, { until: () => k.check.done === 1, max: 3 }]
  // every frame, drawn or not: are you on the plate, turning?
  k.tick = () => {
    const c = k.check
    if (c.done || !k.on || live.flight || live.alt > 0.05) return
    c.v[Rs.X] = live.x
    c.v[Rs.Z] = live.z
    c.v[Rs.YAW] = live.yaw
    c.v[Rs.DT] = k.t[1]
    if (Rs.stepTurnCheck(c)) k.pending = 'match'
  }
  k.poll = () => {
    const r = k.pending
    k.pending = ''
    return r
  }
  k.solve = () => updateProgress(unlockRun)
  k.frame = () => Rs.writeRunLook(k.sel, k.check)
  return k
}

function wingStone() {
  const lay = wingStoneLayout()
  const S = config.wingStone
  const k = { key: 'wingStone', owner: 'wing stone', lay, origin: lay.center, hint: 'click a small stone to light it', lit: [config.act2.lit, config.act2.litGlow], height: S.slab.height + 0.3, backs: false }
  k.geo = buildWingStone(lay)
  const face = S.slab.depth / 2
  k.picks = Array.from({ length: Ws.STONES }, (_, i) => pick(i, -1, S.stones.hit, S.stones.hit, 0.14, lay.stoneX(i), S.stones.y, face + 0.04))
  k.aim = aimBox(S.slab.width + 0.2, S.slab.height + 0.3, 0.6, 0, (S.slab.height + 0.3) / 2, 0)
  k.pose = poseOf(lay, S.view)
  k.near = lay.center
  k.motion = () => {}
  k.shows = (p, veiled) => open(p, veiled, 'V')
  k.solid = () => true
  k.start = (p) => {
    k.piece = newPieces()
    k.sel = newSelects()
    k.game = Ws.createWing(p.power.wing, p.power.fly)
    k.look = Ws.createWingLook(k.piece, k.sel, S.wing.feathers, S.wing.seconds)
    k.look.open = p.power.fly ? 1 : 0
  }
  k.sync = (p) => {
    if (k.game.solved !== p.power.fly || k.game.value !== p.power.wing) k.game = Ws.createWing(p.power.wing, p.power.fly)
  }
  k.click = (i) => {
    const r = Ws.toggleStone(k.game, i)
    if (!r.events.length) return ''
    k.game = r.state
    clack(config.switchboard.levers.clackVolume * 0.5, 0.08)
    updateProgress((q) => setPower(q, { wing: k.game.value }), true)
    return r.events.includes('match') ? 'match' : 'move'
  }
  k.solve = () => updateProgress(unlockFly)
  // (Run 23) its cheat: light each small stone whose bit differs from x (the slab's sum solved)
  k.cheat = () => Array.from({ length: Ws.STONES }, (_, i) => i).filter((i) => ((k.game.value >> (Ws.STONES - 1 - i)) & 1) !== ((Ws.GOAL >> (Ws.STONES - 1 - i)) & 1)).map((i) => ({ pick: i }))
  k.frame = (now, dt) => {
    const L = k.look
    L.now = now
    L.dt = dt
    L.value = k.game.value
    L.solved = k.game.solved ? 1 : 0
    Ws.stepWingLook(L)
  }
  return k
}

// THE WORKBENCH (at the Gate, present from the start): its tools appear as their lessons are solved
function workbench() {
  const lay = workbenchLayout()
  const B = config.workbench
  const k = { key: 'workbench', owner: 'workbench', lay, origin: lay.center, hint: 'click a lever, the crystal or a wheel (right click: back)', lit: [config.act5.lit, config.act5.litGlow], height: B.panel.top + 0.2, backs: true }
  k.geo = buildWorkbench(lay)
  const H = B.hit
  const L = B.leverGap
  const P = Wb.PICK
  k.picks = []
  lay.register.levers.forEach((lv, i) => k.picks.push(pick(P.register + i, Wb.PIECES_OF.register + i, L, 0.3, 0.3, lv.lx, lv.ly, lv.lz + 0.12)))
  lay.gates.levers.forEach((lv, j) => k.picks.push(pick(P.a + j, Wb.PIECES_OF.a + j, Math.max(L, 0.14), 0.3, 0.3, lv.lx, lv.ly, lv.lz + 0.12)))
  const C = lay.gates.crystal
  k.picks.push(pick(P.socket, Wb.PIECES_OF.crystal, 0.16, 0.26, 0.16, C.lx, C.ly, C.lz))
  ;[...lay.adder.a, ...lay.adder.b].forEach((lv, i) => k.picks.push(pick(P.addA + i, Wb.PIECES_OF.adder + i, L, 0.19, 0.26, lv.lx, lv.ly, lv.lz + 0.1)))
  lay.wheels.forEach((w, i) => k.picks.push(pick(P.wheels + i, Wb.PIECES_OF.wheels + i, H, H, H, w.lx, w.ly, w.lz)))
  const T = B.table
  k.aim = aimBox(T.width + 0.6, B.panel.top + 0.4, T.depth + 0.9, 0.3, (B.panel.top + 0.4) / 2, -0.2)
  k.pose = poseOf(lay, B.view)
  k.near = lay.center
  k.motion = (m) => {
    gearAt(m, 0, 7)
    driven(m, 1, 0, -1 / 0.78)
    needle(m, 2, 0)
  }
  k.shows = () => true
  k.solid = () => true
  k.start = (p) => {
    k.look = Wb.createBenchLook()
    k.piece = k.look.piece
    k.sel = k.look.sel
    k.tools = Wb.toolsOf(p)
    k.bench = p.bench
    Wb.setBenchLook(k.look, p.bench, k.tools)
  }
  k.sync = (p) => {
    const tools = Wb.toolsOf(p)
    if (tools !== k.tools) {
      k.tools = tools
      k.look.tools = tools
    }
    if (p.bench !== k.bench && JSON.stringify(p.bench) !== JSON.stringify(k.bench)) {
      k.bench = p.bench
      Wb.setBenchLook(k.look, p.bench, k.tools)
    }
  }
  k.click = (i, now, dir = 1) => {
    const next = Wb.clickBench(k.bench, k.tools, i, dir)
    if (!next) return ''
    k.look.now = now
    Wb.changeBenchLook(k.look, next, dir)
    k.bench = next
    clack(config.switchboard.levers.clackVolume * 0.5, config.switchboard.levers.flipSeconds)
    updateProgress((q) => setBench(q, next), true)
    k.bench = getProgress().bench
    return 'move'
  }
  k.solve = () => {}
  k.frame = (now, dt, m) => {
    const L2 = k.look
    L2.now = now
    L2.dt = dt
    Wb.stepBenchLook(L2)
    m.target[2] = L2.reg / 255
  }
  return k
}

const noted = (make) => () => {
  const k = make()
  k.note = 'world: power ups' // (the frame meter: its frame time)
  return k
}
export const POWER_KITS = { runStone: noted(runStone), wingStone: noted(wingStone), workbench: noted(workbench) }
