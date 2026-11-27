import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { BoxGeometry, Color } from 'three'
import config from '../game.config.js'
import { pace } from '../engine/loop.js'
import { note } from '../engine/busy.js'
import { live, setReading } from '../engine/live.js'
import { clack, click, success } from '../engine/sound.js'
import { createDial, createTurnFx, dialLevers, flipDial, stepTurn } from '../levels/dial.js'
import { createLeverFx, setLever, stepLevers, swingTo } from '../levels/levers.js'
import { CODEX_IDS, HIT_B, HIT_C, machine, setSettings } from '../levels/act1.js'
import { ARROW_TURNS, SPINE_IDS, faceAngle } from '../beam/spine.js'
import { cubeBottom } from '../beam/beam.js'
import { turntableLayout } from '../levels/layout.js'
import { addCodex, finishLayer, setAct1 } from '../progress/progress.js'
import { getProgress, updateProgress, veil } from '../progress/store.js'
import { panelMaterial, groundContact } from './switchboardMaterials.js'
import { mirrorMaterial } from './mirrorMaterial.js'
import { buildAim, buildDialHit, buildDialLevers, buildTurntableBody, turntableSteam } from './act1Parts.js'
import { createMotion, needle, setAngle, stepMotion } from './motion.js'
import { KIND, addEmitters, makeEmitter, particleFx, setGroup } from './particles.js'
import { addUsable } from './usables.js'
import { bindPicking, enterView } from './closeView.js'
import { startSurge } from './Surges.jsx'
import { useBlockers } from './useBlockers.js'
import { lightsOn, useLanterns } from './useLanterns.js'

// SECTORS B AND C, THE MIRRORS, in 3D (rules: levels/dial.js; where its
// pieces stand: levels/layout.js; shapes: act1Parts.js). A polished mirror
// cube on a brass spindle over a stone drum, with 16 turn marks round the
// drum's top (step 0's longer and glowing) and a glass receiver band that
// glows red and rings softly when the beam reaches the cube. A carved arrow
// in the sand points out from the drum. A 4 lever dial on a small pedestal
// (up = 1, left = 8) turns the cube: the number is the turn, 22.5 degrees a
// step. Set it so the mirror faces along the arrow (B: 3, C: 10) and it is
// solved; the second of the two solved sends a surge to the Switchboard,
// which wakes. Later the same dial aims the laser (B: 9 sends it to C, C:
// 14 sends it home).

const HINT = 'click a lever to flip it'

export default function TurntableScene({ sector, which, progress, veiled, water }) {
  const T = config.turntable
  const K = config.beam.cube
  const D = config.dial
  const V = config.switchboard.levers
  const id = sector.id
  const owner = `turntable ${which}`
  const key = which === 'B' ? 'turnB' : 'turnC'
  const other = which === 'B' ? SPINE_IDS.C : SPINE_IDS.B
  const st = progress.sectors[id]
  const unlocked = st.state !== 'locked' && !veiled.includes(id)
  const solvedNow = st.state === 'solved'
  const solid = st.solid || solvedNow
  const solidRef = useRef(solid)
  solidRef.current = solid
  const gl = useThree((s) => s.gl)
  const camera = useThree((s) => s.camera)

  const cube = machine.spine.cubes[which]
  const cx = sector.center.x
  const cz = sector.center.z
  const layout = useMemo(() => turntableLayout({ x: cx, z: cz }, cube.angle0, faceAngle(cube, ARROW_TURNS[which])), [cx, cz, cube, which])
  const bottom = cubeBottom(cube) - cube.y // the cube's bottom above the sand (it never moves up or down)
  const up = (V.angle * Math.PI) / 180
  const turnStep = (Math.PI * 2) / K.turnSteps

  const dial = useRef(null)
  const look = useRef(null)
  if (!dial.current) {
    dial.current = createDial(machine.s[key], ARROW_TURNS[which], solvedNow)
    look.current = { levers: createLeverFx(4, up, dialLevers(machine.s[key])), turn: createTurnFx(machine.s[key]) }
  }

  const geo = useMemo(
    () => ({
      body: buildTurntableBody(layout, bottom),
      levers: buildDialLevers(layout.dial),
      cube: new BoxGeometry(K.size, K.size, K.size),
      aim: buildAim(3.2, 2.4, 2.6, 1.2, 0.2),
      leverHit: buildDialHit(),
    }),
    [layout, bottom, K],
  )
  const mats = useMemo(() => {
    const m = { body: groundContact(panelMaterial(water), layout.center.y), levers: panelMaterial(water, true), mirror: mirrorMaterial(water) }
    m.body.uniforms.uEngrave.value.set(config.carve).multiplyScalar(T.arrow.glow) // the arrow: brighter, easy to read
    return m
  }, [water, T])
  useEffect(
    () => () => {
      for (const g of Object.values(geo)) g.dispose()
      for (const m of Object.values(mats)) m.dispose()
    },
    [geo, mats],
  )
  useBlockers(layout.blockers, bottom + K.size, unlocked)
  const lights = useLanterns(layout)
  // its living parts (motion.js): the ring gear turns with the cube; the gauge reads the light reaching it
  const motion = useMemo(() => {
    const m = createMotion()
    setAngle(m, 0)
    needle(m, 2, 0.05)
    return m
  }, [])
  useEffect(() => {
    mats.body.uniforms.uSpin.value = motion.spin
  }, [mats, motion])
  // its steam valve puffs while it shows
  useEffect(() => {
    const st = turntableSteam(layout)
    const p = layout.toWorld(st[0], st[2])
    return addEmitters([makeEmitter({ kind: KIND.steam, x: p.x, y: layout.center.y + st[1], z: p.z, dy: 1, spread: 0.45, color: config.particles.steam.color, group: owner, on: false })])
  }, [layout, owner])

  const root = useRef()
  const aimRef = useRef()
  const cubeRef = useRef()
  const leverHits = useRef([])
  const fx = useRef({ dissolve: solid ? 1 : 0, hover: false, hoverLever: -1, stepBackAt: -1, now: 0, shown: false })

  // the save changed from outside (?dev reset, solve or skip): start again from it
  useEffect(() => {
    if (dial.current.solved === solvedNow) return
    dial.current = createDial(machine.s[key], ARROW_TURNS[which], solvedNow)
  }, [solvedNow, key, which])

  useEffect(() => {
    const f = fx.current
    const lk = look.current
    const flipLever = (i) => {
      if (machine.locked) return click(config.loop.lockedClick) // the loop holds it: nothing moves
      const r = flipDial(dial.current, i)
      dial.current = r.state
      swingTo(lk.levers, i, ((r.state.value >> (3 - i)) & 1) === 1)
      lk.turn.target = r.state.value
      clack(D.clackVolume, V.flipSeconds)
      const change = { [key]: r.state.value }
      setSettings(machine, change)
      updateProgress((p) => setAct1(p, change), true)
      if (!r.events.includes('match')) return
      // solved: the chime, the codex; the second of B and C wakes the Switchboard (once the surge lands)
      success(config.switchboard.chime, config.turntable.turnSeconds)
      f.stepBackAt = f.now + T.stepBack
      const bothDone = getProgress().sectors[other].state === 'solved'
      if (bothDone) {
        veil(['wake'])
        startSurge(which === 'B' ? 'B-home' : 'C-home', ['wake'])
      }
      updateProgress((p) => addCodex(finishLayer(p, id, 'prove'), CODEX_IDS[which]))
    }
    const offs = []
    offs.push(
      addUsable({
        object: aimRef.current,
        enabled: () => solidRef.current && f.dissolve >= 1 && !live.reading,
        use: () => enterView(layout, layout.center.y, T.view, owner, HINT),
        hover: (on) => (f.hover = on),
      }),
    )
    offs.push(
      bindPicking({
        gl,
        camera,
        owner,
        targets: () => leverHits.current,
        hover: (p) => (f.hoverLever = p == null ? -1 : p),
        use: (p) => flipLever(p),
        clickDelay: config.switchboard.view.clickDelay,
      }),
    )
    return () => offs.forEach((off) => off())
  }, [gl, camera, layout, id, key, which, other, owner, T, V])

  const hitBit = which === 'B' ? HIT_B : HIT_C
  const beamColor = useMemo(() => new Color(config.beam.color), [])
  const black = useMemo(() => new Color(0, 0, 0), [])
  useFrame((state, dt) => {
    const f = fx.current
    const lk = look.current
    const t0 = performance.now()
    const now = state.clock.elapsedTime + pace.drift
    f.now = now
    const near = Math.hypot(live.x - cx, live.z - cz)
    f.dissolve = solid ? Math.min(1, f.dissolve + dt / Math.max(0.1, config.hologram.solidSeconds)) : 0
    root.current.visible = unlocked && f.dissolve > 0 && near < config.performance.cheapRange
    lightsOn(lights, root.current.visible)
    if (root.current.visible !== f.shown) {
      f.shown = root.current.visible
      setGroup(particleFx, owner, f.shown)
    }
    if (!root.current.visible) return

    // the setting changed from outside (?dev aim, skip or reset): follow it
    const v = machine.s[key]
    if (v !== dial.current.value) {
      dial.current = createDial(v, ARROW_TURNS[which], dial.current.solved)
      for (let i = 0; i < 4; i++) setLever(lk.levers, i, ((v >> (3 - i)) & 1) === 1)
      lk.turn.target = v
    }
    lk.levers.now = now
    stepLevers(lk.levers, V)
    lk.turn.dt = dt
    stepTurn(lk.turn)

    const k = f.dissolve * 1.05
    mats.body.uniforms.uDissolve.value = k
    mats.levers.uniforms.uDissolve.value = k
    mats.mirror.uniforms.uDissolve.value = k
    const inView = live.reading?.owner === owner
    mats.body.uniforms.uHover.value = f.hover && !live.reading ? config.interact.hoverGlow : 0
    const angles = mats.levers.uniforms.uAngle.value
    for (let i = 0; i < 4; i++) angles[i] = lk.levers.ang[i]
    mats.levers.uniforms.uHoverLever.value = inView ? f.hoverLever : -1
    cubeRef.current.rotation.y = cube.angle0 + lk.turn.shown * turnStep - layout.turn // (faceAngle, written out: no number handed over)
    motion.now = now
    motion.dt = dt
    motion.target[0] = cubeRef.current.rotation.y
    // the receiver: the glass band glows red while the beam reaches the cube
    const hit = machine.on && (machine.hits & hitBit) !== 0
    mats.body.uniforms.uEmitter.value.copy(hit ? beamColor : black).multiplyScalar(config.beam.receiverGlow)
    mats.mirror.uniforms.uHit.value = hit && machine.trace.nBounced > (which === 'B' ? 1 : 2) ? 1 : hit ? 0.5 : 0
    motion.target[2] = hit ? 0.86 : 0.05
    stepMotion(motion)

    if (f.stepBackAt >= 0 && now >= f.stepBackAt) {
      f.stepBackAt = -1
      if (live.reading?.owner === owner) {
        setReading(null)
        live.lockMouse?.()
      }
    }
    note('world: mirrors', performance.now() - t0)
  })

  const y0 = layout.center.y
  return (
    <group ref={root} position={[cx, y0, cz]} rotation={[0, layout.turn, 0]} visible={false}>
      <mesh geometry={geo.body} material={mats.body} />
      <mesh geometry={geo.levers} material={mats.levers} />
      <mesh ref={cubeRef} geometry={geo.cube} material={mats.mirror} position={[0, bottom + K.size / 2, 0]} />
      <mesh ref={aimRef} geometry={geo.aim} visible={false} />
      {layout.dial.levers.map((lv, i) => (
        <mesh key={i} ref={(m) => (leverHits.current[i] = m)} geometry={geo.leverHit} position={[lv.lx, D.lever, layout.dial.face + 0.02]} visible={false} userData={{ pick: i }} />
      ))}
    </group>
  )
}
