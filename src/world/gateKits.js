import { BoxGeometry } from 'three'
import config from '../game.config.js'
import { clack, click, success } from '../engine/sound.js'
import { live } from '../engine/live.js'
import { GATE_ID } from '../sectors/geometry.js'
import { setCradleGem, setGate, solveProcessor } from '../progress/progress.js'
import { getProgress, updateProgress } from '../progress/store.js'
import { GEMS, crownAt, finaleMachine, setGem } from '../levels/finale.js'
import { cradleLayout, processorLayout } from '../levels/gateLayout.js'
import * as Pr from '../levels/processor.js'
import { beatAt, restartBoard } from '../levels/program.js'
import { turnProgramFx } from '../levels/programFx.js'
import { CHAIN_BITS, CRADLE_PIECES, SEL_GEMS, buildCradle, buildProcessor, chainPitch, chainSegments } from './gateParts.js'
import { pick } from './kitTools.js'
import { newPieces, newSelects } from '../levels/pieces.js'
import { driven, gearAt, needle, setAngle } from './motion.js'
import { FLASH_UNIFORMS } from './GateBands.jsx'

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
  const W = config.crown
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
  k.p = new Float64Array(4) // [0] y, [1] z, [2] tilt (the crown, local), [3] spare
  const pose = { y: 0, z: 0, tilt: 0 }
  k.start = (p) => {
    k.set = p.gate.cradle
    k.piece = newPieces()
    k.sel = newSelects()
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
  k.frame = (now, dt) => {
    const P = k.piece
    const sel = k.sel
    const f = finaleMachine
    crownAt(f.crown, pose)
    // the crown rides (slide up, slide2 back along −z) and tips (turn about −x)
    const j = CRADLE_PIECES.crown * 4
    P[j] = pose.tilt
    P[j + 1] = pose.y - W.restY
    P[j + 2] = -(pose.z - W.backZ)
    // its chain: from the sheave to the crown's hook ring, turned toward it, its links running up as it rides
    const [sy, sz] = W.sheave
    const hy = pose.y + Math.cos(pose.tilt) * (W.size / 2 + 0.03)
    const hz = pose.z - Math.sin(pose.tilt) * (W.size / 2 + 0.03)
    const dy = hy - sy
    const dz = hz - sz
    const len = Math.sqrt(dy * dy + dz * dz)
    const c = CRADLE_PIECES.chain * 4
    const per = 2 * chainPitch()
    const run = f.travel % per
    P[c] = Math.atan2(-dz, -dy)
    P[c + 1] = run
    let a = 0
    let b = 0
    const segs = chainSegments()
    for (let s = 0; s < segs; s++) {
      if (0.08 + (s + 1) * W.segment - run > len + 0.02) break
      if (s < CHAIN_BITS) a += 1 << s
      else b += 1 << (s - CHAIN_BITS)
    }
    sel[0] = a
    sel[1] = b
    // the sheave turns with the chain
    P[CRADLE_PIECES.sheave * 4] = -f.travel / 0.07
    // the gems set glow in their sockets
    let m = 0
    for (let g = 0; g < GEMS; g++) {
      if (g < k.set) m += 1 << g
      P[CRADLE_PIECES.gems[g] * 4 + 3] = 0.85 + 0.15 * Math.sin(now * 1.7 + g * 0.9)
    }
    sel[SEL_GEMS] = m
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
  const FU = FLASH_UNIFORMS
  k.frame = (now, dt, m) => {
    k.fx.now = now
    k.fx.dt = dt
    if (k.fx.board.beat < 0 && k.from >= 0) restartBoard(k.fx.board, k.from)
    Pr.stepProcessorFx(k.fx)
    m.target[2] = k.fx.board.run.flashes / 4 // the gauge: how many bytes it has flashed this run
    // a flashed byte's light runs up the column (GateBands.jsx draws it)
    const up = k.fx.up
    const fl = FU.uFlash.value
    const bits = FU.uFlashBits.value
    if (up[1] >= 0) {
      const e = up[1]
      fl[0] = C.flashFrom + (C.flashTo - C.flashFrom) * e * (2 - e)
      fl[1] = C.flashBand
      fl[2] = Math.min(1, (1 - e) * 4) * Math.min(1, e * 12)
      for (let j = 0; j < 8; j++) bits[j] = (up[0] >> (7 - j)) & 1
    } else fl[2] = 0
    const stung = k.fx.board.run.status
    if (stung !== k.stung && stung === 2 && live.reading?.owner === k.owner) click(0.18) // (a 5th flash: the register clears red)
    k.stung = stung
  }
  k.hidden = () => {
    FU.uFlash.value[2] = 0
  }
  return k
}

const MAKE = { cradle, processor }
export function makeGateKit(key) {
  const k = MAKE[key]()
  k.t = new Float64Array(1)
  if (!k.sel) k.sel = null
  return k
}
