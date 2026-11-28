import { BoxGeometry } from 'three'
import config from '../game.config.js'
import { clack, click, success } from '../engine/sound.js'
import { live } from '../engine/live.js'
import { GATE_ID } from '../sectors/geometry.js'
import { setCradleGem, setGate, solveProcessor } from '../progress/progress.js'
import { getProgress, updateProgress } from '../progress/store.js'
import { GEMS, createCradleLook, finaleMachine, setGem, writeCradle } from '../levels/finale.js'
import { cradleLayout, processorLayout } from '../levels/gateLayout.js'
import * as Pr from '../levels/processor.js'
import { beatAt, restartBoard } from '../levels/program.js'
import { turnProgramFx } from '../levels/programFx.js'
import { CHAIN_BITS, buildCradle, buildProcessor, chainPitch, chainSegments } from './gateParts.js'
import { pick } from './kitTools.js'
import { newPieces, newSelects } from '../levels/pieces.js'
import { driven, gearAt, needle, setAngle } from './motion.js'
import { FLASH_UNIFORMS } from './flashUniforms.js'
import { POWER_KITS } from './powerKits.js'
import { FENCE_KITS } from './fenceKits.js'

// RUN 15'S MACHINES, one kit each, for FinaleScene.jsx (like the branch
// machines' kits, act2Kits.js): where it stands, its one merged geometry,
// the boxes a click is tested against, what the center dot aims at, its
// close view, its living parts and its puzzle, started from the save.
//  cradle     the gem cradle beside the Pulley, with the crown mirror on
//             the Pulley's frame (shown once sector 33 is new)
//  processor  the Gate's processor (sector 33: its hologram rises at the
//             Gate's foot when the branch lands in the Gate's receiver)
// Each: start(p), sync(p), click(pick, now, dir) → '' | 'move' | 'match',
// frame(now, dt, motion) (no garbage), tick() (every frame, drawn or not),
// poll() ('match' once), shows(p, veiled), solid(p), solve().

const LIT = () => [config.act5.lit, config.act5.litGlow]
const aimBox = (w, h, d, x, y, z) => new BoxGeometry(w, h, d).translate(x, y, z)
const gateOpen = (p, veiled) => p.sectors[GATE_ID].state !== 'locked' && !veiled.includes(GATE_ID)
const motionOf = (m) => {
  gearAt(m, 0, 7)
  driven(m, 1, 0, -1 / 0.78)
  needle(m, 2, 0)
  setAngle(m, 3)
}

// THE GEM CRADLE AND THE CROWN MIRROR (built in the Pulley's frame)
function cradle() {
  const lay = cradleLayout()
  const C = config.cradle
  const k = { key: 'cradle', owner: 'gate cradle', lay, origin: lay.pulley, hint: 'click the cradle to set a gem', lit: [C.gem, C.gemGlow], height: C.top + 0.2, backs: false, sel: null }
  k.geo = buildCradle(lay)
  const [cx, cz] = C.at
  k.picks = [pick(0, -1, C.hit, C.hit * 0.8, C.hit * 0.6, cx, C.top + 0.06, cz + 0.05)]
  k.aim = aimBox(0.8, C.top + 0.35, 0.8, cx, (C.top + 0.35) / 2, cz)
  // its close view: in front of the pedestal (toward the Gate), looking down at the ring
  k.pose = () => {
    const V = C.view
    const cam = lay.toWorld(cx + V.x, cz + V.distance)
    const at = lay.toWorld(cx, cz)
    return { x: cam.x, y: lay.pulley.y + V.height, z: cam.z, lookX: at.x, lookY: lay.pulley.y + V.lookHeight, lookZ: at.z, seconds: V.seconds }
  }
  k.near = lay.pulley
  k.motion = (m) => setAngle(m, 0)
  k.shows = (p, veiled) => gateOpen(p, veiled)
  k.solid = () => true
  k.start = (p) => {
    k.set = p.gate.cradle
    k.piece = newPieces()
    k.sel = newSelects()
    k.look = createCradleLook(k.piece, k.sel, chainSegments(), CHAIN_BITS, chainPitch())
  }
  k.sync = (p) => {
    k.set = p.gate.cradle
  }
  k.click = () => {
    const p = getProgress()
    const r = setGem({ set: p.gate.cradle }, p.gems)
    if (!r.events.length) return ''
    if (r.events.includes('empty')) {
      click(config.loop.lockedClick) // no gem to set: a dull tick
      return ''
    }
    updateProgress(setCradleGem) // (the maps show the gems left)
    k.set = r.state.set
    finaleMachine.crownGoal = k.set / GEMS
    clack(0.22, 0.05)
    success(config.switchboard.chime * 0.5, 0.1)
    return r.events.includes('full') ? 'match' : 'move'
  }
  k.solve = () => {}
  // (Run 23) its cheat: a click for every gem it still lacks
  k.cheat = () => Array.from({ length: Math.max(0, GEMS - k.set) }, () => ({ pick: 0 }))
  k.frame = (now) => {
    k.look.set = k.set
    k.look.now = now
    writeCradle(finaleMachine, k.look)
  }
  return k
}

// THE GATE'S PROCESSOR (sector 33)
function processor() {
  const lay = processorLayout()
  const L = Pr.level
  const C = config.processor
  const k = { key: 'processor', owner: 'gate processor', lay, origin: lay.center, hint: 'click a wheel to turn it (right click: back)', lit: LIT(), height: lay.wall.top + 0.2, backs: true, stung: -1 }
  k.geo = buildProcessor(lay)
  const H = config.program.hit
  k.picks = lay.wheels.map((w, i) => pick(i, Pr.PIECES_OF.wheels[i], H, H, H, w.lx, w.ly, w.lz))
  k.aim = aimBox(4.6, lay.wall.top + 0.4, 2.2, 0.1, (lay.wall.top + 0.4) / 2, -0.1)
  k.pose = () => {
    const V = C.view
    const cam = lay.toWorld(V.x, V.distance)
    const at = lay.toWorld(V.x, 0)
    return { x: cam.x, y: lay.center.y + V.height, z: cam.z, lookX: at.x, lookY: lay.center.y + V.lookHeight, lookZ: at.z, seconds: V.seconds }
  }
  k.near = lay.center
  k.motion = motionOf
  k.shows = (p, veiled) => gateOpen(p, veiled)
  k.solid = (p) => p.sectors[GATE_ID].solid || p.gate.ran
  k.red = () => k.fx.v[2]
  k.pending = ''
  k.poll = () => {
    const r = k.pending
    k.pending = ''
    return r
  }
  const shown = (vals) => vals.map((v, i) => L.wheels[i].faces[v])
  const begin = (p) => {
    k.game = L.create(p.gate.processor, p.gate.ran)
    const prog = L.programOf(k.game.vals)
    k.done = L.doneBeats(prog)
    k.from = -1
    return prog
  }
  k.start = (p) => {
    const prog = begin(p)
    k.fx = Pr.createProcessorFx(prog, shown(k.game.vals))
    k.piece = k.fx.piece
    k.sel = k.fx.sel
  }
  k.sync = (p) => {
    if (k.game.solved !== p.gate.ran || L.encode(k.game.vals) !== p.gate.processor) Pr.setProcessorFx(k.fx, begin(p), shown(k.game.vals))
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
    clack(config.switchboard.levers.clackVolume * 0.5, config.switchboard.levers.flipSeconds)
    updateProgress((q) => setGate(q, { processor: L.encode(k.game.vals) }), true)
    return 'move'
  }
  // it completes by the Gate's clock, wherever you are, the beat its run ends
  k.tick = () => {
    const now = k.t[0]
    if (!k.game.ok || k.game.solved || k.done < 0) return
    if (k.from < 0) k.from = beatAt(now)
    if (beatAt(now) - k.from >= k.done) {
      k.game = { ...k.game, solved: true }
      k.pending = 'match'
    }
  }
  k.solve = () => updateProgress(solveProcessor)
  // (Run 23) its cheat: each wheel the short way round to its answer's face, then its run to the end (the word flashed)
  k.cheat = () => {
    const want = L.facesOf(Pr.ANSWER)
    const out = []
    for (let i = 0; i < want.length; i++) {
      const n = L.wheels[i].faces.length
      const d = (((want[i] - k.game.vals[i]) % n) + n) % n
      for (let s = 0; s < (d <= n / 2 ? d : n - d); s++) out.push({ pick: i, dir: d <= n / 2 ? 1 : -1 })
    }
    out.push({ until: () => k.game.solved, max: 60 })
    return out
  }
  const FU = FLASH_UNIFORMS
  k.frame = (now, dt, m) => {
    k.fx.now = now
    k.fx.dt = dt
    if (k.fx.board.beat < 0 && k.from >= 0) restartBoard(k.fx.board, k.from)
    Pr.stepProcessorFx(k.fx)
    m.target[2] = k.fx.board.run.flashes / 4 // the gauge: how many bytes it has flashed this run
    // a flashed byte's light runs up the column (GateBands.jsx draws it)
    Pr.writeFlash(k.fx, FU.uFlash.value, FU.uFlashBits.value)
    const stung = k.fx.board.run.status
    if (stung !== k.stung && stung === 2 && live.reading?.owner === k.owner) click(0.18) // (a 5th flash: the register clears red)
    k.stung = stung
  }
  k.hidden = () => {
    FU.uFlash.value[2] = 0
  }
  return k
}

// (Run 16: the power ups' stones and the Workbench, powerKits.js, mount the same way)
const MAKE = { cradle, processor, ...POWER_KITS, ...FENCE_KITS } // (Run 20: the sector gates' machines, 'fence:H' ...)
export function makeGateKit(key) {
  const k = MAKE[key]()
  k.t = new Float64Array(2) // [0] the time now, [1] this frame's step (seconds): set before tick() (typed: a double handed to a function would be boxed)
  if (!k.sel) k.sel = null
  return k
}
