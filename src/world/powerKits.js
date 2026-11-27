import { BoxGeometry } from 'three'
import config from '../game.config.js'
import { clack } from '../engine/sound.js'
import { live } from '../engine/live.js'
import { setPower, unlockFly, unlockRun } from '../progress/progress.js'
import { updateProgress } from '../progress/store.js'
import { runStoneLayout, wingStoneLayout } from '../levels/powerLayout.js'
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
  // every frame, drawn or not: are you on the plate, turning?
  k.tick = () => {
    const c = k.check
    if (c.done || !k.on || live.flight || live.alt > 0.05) return
    c.x = live.x
    c.z = live.z
    c.yaw = live.yaw
    c.dt = k.t[1]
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

const noted = (make) => () => {
  const k = make()
  k.note = 'world: power ups' // (?perf: its frame time)
  return k
}
export const POWER_KITS = { runStone: noted(runStone), wingStone: noted(wingStone) }
