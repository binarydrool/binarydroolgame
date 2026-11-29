import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { BoxGeometry } from 'three'
import config from '../game.config.js'
import { pace } from '../engine/loop.js'
import { note } from '../engine/busy.js'
import { live, setReading } from '../engine/live.js'
import { success } from '../engine/sound.js'
import { GATE_ID } from '../sectors/geometry.js'
import { makeSolid } from '../progress/progress.js'
import { getProgress, updateProgress } from '../progress/store.js'
import { ASLEEP, notYetFor } from '../progress/hints.js'
import { kitCheat, registerCheat } from '../dev/cheats.js'
import { processorShape } from '../levels/shapes.js'
import { groundContact, pieceMaterial } from './switchboardMaterials.js'
import { holoMaterial } from './materials.js'
import { shapeGeometry } from './Holograms.jsx'
import { makeGateKit } from './gateKits.js'
import { FINE_PARTS, splitByPart } from './splitGeo.js'
import { createMotion, stepMotion } from './motion.js'
import { KIND, addEmitters, makeEmitter, particleFx, setGroup } from './particles.js'
import { addUsable } from './usables.js'
import { bindPicking } from './closeView.js'
import { useBlockers } from './useBlockers.js'
import { lightsOn, useLanterns } from './useLanterns.js'

// ONE RUN 15 MACHINE, in 3D (like BranchScene.jsx): the gem cradle at the
// Pulley (with the crown mirror on the Pulley's frame) or the Gate's
// processor (`which`: gateKits.js); (Run 16) or the Run Stone, the Wing
// Stone or the Workbench (powerKits.js); (Run 20) or a sector gate's machine
// ('fence:K', fenceKits.js). Its kit holds where it stands, its one
// merged geometry and its puzzle; this mounts it:
//  • ONE draw (the pieces material), shown while the Gate's sector is
//    open (the branch has landed in the Gate's receiver) and near; the
//    processor's hologram rises at the Gate's foot first and it turns
//    solid out of it when you walk in (the cradle simply fades in)
//  • its lanterns (the fixed light slots), its steam (the particle pool),
//    its gears and gauge, the circles you walk round
//  • its close view: E or a click glides in, the mouse is freed, the note
//    says what to click (a right click turns a wheel back); Esc, E or a step
//    glides back out
//  • its solve: a chime, its codex, the progress saved.
// Nothing is made per frame: the kit's plain-JS look writes the pieces.

// (Run 23) is this machine's puzzle done? (its cheat stops there)
function solvedOf(kit, p) {
  if (kit.fence) return p.fences[kit.fence].open
  if (kit.key === 'cradle') return p.gate.cradle >= 7
  if (kit.key === 'processor') return p.gate.ran
  if (kit.key === 'runStone') return p.power.run
  if (kit.key === 'wingStone') return p.power.fly
  return false
}
// (Run 18) the Gate's big machines: drawn only within gateLod.machine, their fine parts within gateLod.fine
const LOD = new Set(['processor', 'workbench'])

export default function FinaleScene({ which, progress, veiled, water }) {
  const kit = useMemo(() => makeGateKit(which), [which])
  const range = LOD.has(which) ? config.gateLod.machine : config.performance.cheapRange
  const lay = kit.lay
  const shows = kit.shows(progress, veiled)
  const solid = kit.solid(progress)
  const solidRef = useRef(solid)
  solidRef.current = solid
  const showsRef = useRef(shows) // (Run 31: the processor's hologram is up)
  showsRef.current = shows
  const gl = useThree((s) => s.gl)
  const camera = useThree((s) => s.camera)
  const started = useRef(false)
  if (!started.current) {
    started.current = true
    kit.start(progress)
  }
  useEffect(() => kit.sync(progress), [kit, progress])

  // (Run 21) the processor and the Workbench: their fine parts are their own draw, drawn only within gateLod.fine
  const geo = useMemo(() => {
    const [fine, body] = LOD.has(which) ? splitByPart(kit.geo, (p) => FINE_PARTS.has(p)) : [null, kit.geo]
    return { body, fine, aim: kit.aim, hits: kit.picks.map((p) => new BoxGeometry(p.w, p.h, p.d)) }
  }, [kit, which])
  const mat = useMemo(() => {
    const m = pieceMaterial(water, kit.lit[0], kit.lit[1])
    m.uniforms.uLamp.value.set(kit.lit[0]).multiplyScalar(kit.lit[1])
    m.uniforms.uEngrave.value.set(config.carve).multiplyScalar(config.machine.engraveGlow)
    groundContact(m, kit.origin.y, true, kit.lit[0]) // (Run 18) its contact with the sand, the jester's band in its lamps' colour
    return m
  }, [water, kit, which])
  // the processor's hologram (its real shape), rising at the Gate's foot
  const holo = useMemo(() => (which === 'processor' ? { ...shapeGeometry(processorShape()), mat: holoMaterial(water, config.hologram.newColor) } : null), [which, water])
  useEffect(
    () => () => {
      geo.body.dispose()
      geo.fine?.dispose()
      geo.aim.dispose()
      for (const g of geo.hits) g.dispose()
      mat.dispose()
      if (holo) {
        holo.geo.dispose()
        holo.mat.dispose()
      }
    },
    [geo, mat, holo],
  )
  useBlockers(lay.blockers, kit.height, shows)
  const lights = useLanterns(lay)
  const motion = useMemo(() => {
    const m = createMotion()
    kit.motion(m)
    return m
  }, [kit])
  useEffect(() => {
    mat.uniforms.uSpin.value = motion.spin
    mat.uniforms.uPiece.value = kit.piece
    mat.uniforms.uSel.value = kit.sel
  }, [mat, motion, kit])
  useEffect(() => {
    const P = config.particles.steam
    return addEmitters(
      lay.steam.map(([x, y, z]) => {
        const w = lay.toWorld(x, z)
        return makeEmitter({ kind: KIND.steam, x: w.x, y: kit.origin.y + y, z: w.z, dy: 1, spread: 0.45, color: P.color, group: kit.owner, on: false })
      }),
    )
  }, [lay, kit])

  const root = useRef()
  const fineRef = useRef()
  const holoRef = useRef()
  const aimRef = useRef()
  const hitRefs = useRef([])
  const fx = useRef({ dissolve: solid && shows ? 1 : 0, rise: shows ? 1 : 0, hover: false, hoverPick: -1, stepBackAt: -1, now: 0, shown: false, solve: null })

  useEffect(() => {
    const f = fx.current
    const solve = () => {
      success(config.switchboard.chime, 0.2)
      f.stepBackAt = f.now + config.act2.stepBack
      kit.solve()
    }
    f.solve = solve
    const use = (p, dir = 1) => {
      if (kit.click(p, f.now, kit.backs ? dir : 1) === 'match') solve()
    }
    const offs = [
      registerCheat(kit.owner, {
        ...kitCheat(kit, use, () => solvedOf(kit, getProgress())),
        open: () => {
          setReading({ ...kit.pose(), free: true, owner: kit.owner, hint: kit.hint, since: performance.now() })
          if (document.pointerLockElement) document.exitPointerLock?.()
        },
        ready: () => solidRef.current && f.dissolve >= 1,
      }), // (Run 23) its cheat (dev): its plan through this same click; the walkthrough opens its view as a click on it does
      addUsable({
        object: aimRef.current,
        enabled: () => solidRef.current && f.dissolve >= 1 && !live.reading && (!kit.usable || kit.usable()), // (Run 20: a gate machine only once its sector has opened, while its gate is shut)
        use: () => {
          setReading({ ...kit.pose(), free: true, owner: kit.owner, hint: kit.hint, since: performance.now() })
          if (document.pointerLockElement) document.exitPointerLock?.()
        },
        // (Run 31) its turn not come: a gate machine before the beam reaches its sector, or the processor's hologram not yet walked into
        waiting: () => !live.reading && (kit.waiting ? kit.waiting() : kit.key === 'processor' && showsRef.current && !solidRef.current),
        notYet: () => notYetFor(getProgress(), live.x, live.z, kit.fence ? { gate: kit.fence } : ASLEEP),
        hover: (on) => (f.hover = on),
      }),
      bindPicking({ gl, camera, owner: kit.owner, targets: () => hitRefs.current, hover: (p) => (f.hoverPick = p == null ? -1 : p), use, clickDelay: config.switchboard.view.clickDelay, backs: kit.backs }),
    ]
    return () => {
      f.solve = null
      offs.forEach((off) => off())
    }
  }, [gl, camera, kit])

  useFrame((state, dt) => {
    const f = fx.current
    const t0 = performance.now()
    const now = state.clock.elapsedTime + pace.drift
    f.now = now
    const near = Math.hypot(live.x - kit.near.x, live.z - kit.near.z)
    // walk into the processor's hologram and it turns solid
    if (holo && shows && !solidRef.current && Math.hypot(live.x - lay.center.x, live.z - lay.center.z) < config.processor.enterRadius) updateProgress((p) => makeSolid(p, GATE_ID))
    f.dissolve = solidRef.current && shows ? Math.min(1, f.dissolve + dt / Math.max(0.1, config.hologram.solidSeconds)) : 0
    f.rise = shows ? Math.min(1, f.rise + dt / Math.max(0.1, config.hologram.riseSeconds)) : 0
    const inRange = shows && near < range
    root.current.visible = inRange && f.dissolve > 0
    if (fineRef.current) fineRef.current.visible = Math.hypot(live.x - kit.origin.x, live.z - kit.origin.z) < config.gateLod.fine // (Run 21: its fine parts' own draw, only near)
    if (holo) {
      holoRef.current.visible = inRange && f.dissolve < 1
      holo.mat.uniforms.uHeight.value = holo.height
      holo.mat.uniforms.uRise.value = f.rise * f.rise * (3 - 2 * f.rise)
      holo.mat.uniforms.uFade.value = 1 - f.dissolve
    }
    if (kit.tick) {
      kit.t[0] = now
      kit.t[1] = dt
      kit.tick()
    }
    if (kit.poll && kit.poll() === 'match') f.solve?.()
    lightsOn(lights, root.current.visible)
    if (root.current.visible !== f.shown) {
      f.shown = root.current.visible
      setGroup(particleFx, kit.owner, f.shown)
      if (!f.shown) kit.hidden?.()
    }
    if (!root.current.visible) return
    motion.now = now
    motion.dt = dt
    kit.frame(now, dt, motion)
    stepMotion(motion)
    const u = mat.uniforms
    u.uRed.value = kit.red ? kit.red() : 0
    u.uDissolve.value = f.dissolve * 1.05
    const inView = live.reading?.owner === kit.owner
    u.uHover.value = f.hover && !live.reading ? config.interact.hoverGlow : 0
    u.uHoverLever.value = inView && f.hoverPick >= 0 ? kit.picks[f.hoverPick]?.piece ?? -1 : -1
    if (f.stepBackAt >= 0 && now >= f.stepBackAt) {
      f.stepBackAt = -1
      if (live.reading?.owner === kit.owner) {
        setReading(null)
        live.lockMouse?.()
      }
    }
    note(kit.note ?? 'world: gate', performance.now() - t0)
  })

  const o = kit.origin
  return (
    <>
      <group ref={root} position={[o.x, o.y, o.z]} rotation={[0, lay.turn, 0]} visible={false}>
        <mesh geometry={geo.body} material={mat} />
        {geo.fine && <mesh ref={fineRef} geometry={geo.fine} material={mat} visible={false} />}
        <mesh ref={aimRef} geometry={geo.aim} visible={false} />
        {kit.picks.map((p, i) => (
          <mesh key={i} ref={(m) => (hitRefs.current[i] = m)} geometry={geo.hits[i]} position={[p.x, p.y, p.z]} visible={false} userData={{ pick: p.pick }} />
        ))}
      </group>
      {holo && <mesh ref={holoRef} geometry={holo.geo} material={holo.mat} position={[o.x, o.y, o.z]} rotation={[0, lay.turn, 0]} renderOrder={45} visible={false} />}
    </>
  )
}
