import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { BoxGeometry } from 'three'
import config from '../game.config.js'
import { pace } from '../engine/loop.js'
import { note } from '../engine/busy.js'
import { live, setReading } from '../engine/live.js'
import { clack, click, success } from '../engine/sound.js'
import { CODEX_ENTRY, GOAL, WEIGHTS, createPulley, createPulleyFx, moveWeight, stepPulleyFx, toggleWeight, totalOf } from '../levels/pulley.js'
import { createDial, dialLevers, flipDial, createTurnFx, stepTurn } from '../levels/dial.js'
import { createLeverFx, setLever, stepLevers, swingTo } from '../levels/levers.js'
import { HIT_A, machine, setSettings } from '../levels/act1.js'
import { finaleMachine } from '../levels/finale.js'
import { pulleyLayout } from '../levels/layout.js'
import { addCodex, finishLayer, opensOf, setAct1 } from '../progress/progress.js'
import { updateProgress, veil } from '../progress/store.js'
import { panelMaterial, groundContact } from './switchboardMaterials.js'
import { mirrorMaterial } from './mirrorMaterial.js'
import { PULLEY_GEARS, PULLEY_STEAM, buildAim, buildChain, buildDialHit, buildDialLevers, buildPulleyBody, buildWeight, buildYoke, weightHeight } from './act1Parts.js'
import { createMotion, driven, needle, setAngle, stepMotion } from './motion.js'
import { KIND, addEmitters, makeEmitter, particleFx, setGroup } from './particles.js'
import { addUsable } from './usables.js'
import { bindPicking, enterView } from './closeView.js'
import { startSurge } from './Surges.jsx'
import { useBlockers } from './useBlockers.js'
import { lightsOn, useLanterns, workLampLight } from './useLanterns.js'

// SECTOR A, THE PULLEY, in 3D (its rules and per-frame look:
// levels/pulley.js; where its pieces stand: levels/layout.js; its shapes:
// act1Parts.js). A tall brass frame on a stone plinth holds a polished
// mirror cube on a chain, 15 notch marks up its left post (every 5th
// longer). On the right a brass bar holds 4 hooks for weights 8, 4, 2 and 1
// (stacks of 8, 4, 2 and 1 brass discs); a stone in front has 11 carved in
// it. Look at the frame and press E (or click): the camera glides in, the
// mouse is freed, and a click hangs a weight on its hook or lifts it onto
// the shelf; the cube rides to the notch the hung weights add up to. At 11
// (8 + 2 + 1) it is solved: a chime, and surges run to B and C. Later the
// same weights and the 4 lever dial on the left (the cube's turn) aim the
// laser (levels/act1.js): the beam moves as you change them.
// Nothing is made per frame: the plain-JS updates keep every number and
// the frame copies them into positions and uniforms.

const OWNER = 'pulley'
const HINT = 'click a weight to hang or lift it, or a lever to flip it'

export default function PulleyScene({ sector, progress, veiled, water }) {
  const U = config.pulley
  const K = config.beam.cube
  const D = config.dial
  const V = config.switchboard.levers
  const id = sector.id
  const st = progress.sectors[id]
  const unlocked = st.state !== 'locked' && !veiled.includes(id)
  const solvedNow = st.state === 'solved'
  const solid = st.solid || solvedNow
  const solidRef = useRef(solid)
  solidRef.current = solid
  const gl = useThree((s) => s.gl)
  const camera = useThree((s) => s.camera)

  const cx = sector.center.x
  const cz = sector.center.z
  const layout = useMemo(() => pulleyLayout({ x: cx, z: cz }), [cx, cz])
  const cubeA = machine.spine.cubes.A
  const up = (V.angle * Math.PI) / 180
  const turnStep = (Math.PI * 2) / K.turnSteps
  // where each weight's base hangs on its hook (meters above the sand)
  const hungY = useMemo(() => Float64Array.from(WEIGHTS, (w) => U.barHeight - U.hookDrop - (weightHeight(w) - 0.03)), [U])

  // the puzzle (the weights) and the dial, and their looks
  const game = useRef(null)
  const dial = useRef(null)
  const look = useRef(null)
  if (!game.current) {
    game.current = createPulley(machine.s.weights, solvedNow)
    dial.current = createDial(machine.s.turnA)
    look.current = { pulley: createPulleyFx(game.current), levers: createLeverFx(4, up, dialLevers(machine.s.turnA)), turn: createTurnFx(machine.s.turnA) }
  }

  const geo = useMemo(
    () => ({
      body: buildPulleyBody(layout, GOAL),
      levers: buildDialLevers(layout.dial),
      weights: WEIGHTS.map((n) => buildWeight(n)),
      chain: buildChain(),
      yoke: buildYoke(),
      cube: new BoxGeometry(K.size, K.size, K.size),
      aim: buildAim(2 * U.postX + 3.2, U.height, 1.6, U.height / 2, 0),
      leverHit: buildDialHit(),
    }),
    [layout, U, K],
  )
  const mats = useMemo(() => {
    const m = { body: groundContact(panelMaterial(water), layout.center.y), levers: panelMaterial(water, true), chain: panelMaterial(water), weights: WEIGHTS.map(() => panelMaterial(water)), mirror: mirrorMaterial(water) }
    // the plaque's engraved 11 glows softly; the backstop's plate is burnt where the beam strikes it
    m.body.uniforms.uEngrave.value.set(config.carve).multiplyScalar(U.plaque.glow)
    const hit = layout.toWorld(0, layout.backFace)
    m.body.uniforms.uScorch.value = [hit.x, layout.center.y + config.switchboard.emitter.height, hit.z, config.machine.scorch]
    return m
  }, [water, U, layout])
  useEffect(
    () => () => {
      for (const g of [geo.body, geo.levers, geo.chain, geo.yoke, geo.cube, geo.aim, geo.leverHit, ...geo.weights]) g.dispose()
      for (const m of [mats.body, mats.levers, mats.chain, mats.mirror, ...mats.weights]) m.dispose()
    },
    [geo, mats],
  )
  useBlockers(layout.blockers, U.height, unlocked)
  // its two lanterns and the work lamp (lit while it shows)
  const lampExtra = useMemo(() => workLampLight(layout), [layout])
  const lights = useLanterns(layout, lampExtra)
  // its living parts (motion.js): the wheel follows the chain, two gears mesh with it, the gauge reads the weights hung
  const motion = useMemo(() => {
    const m = createMotion()
    setAngle(m, 0)
    driven(m, 1, 0, -PULLEY_GEARS[0] / PULLEY_GEARS[1])
    driven(m, 2, 0, -PULLEY_GEARS[0] / PULLEY_GEARS[2])
    needle(m, 3, machine.s.weights / 15)
    return m
  }, [])
  useEffect(() => {
    mats.body.uniforms.uSpin.value = motion.spin
  }, [mats, motion])
  // its steam valve puffs while it shows (the particle pool, particles.js)
  useEffect(() => {
    const p = layout.toWorld(PULLEY_STEAM[0], PULLEY_STEAM[2])
    const P = config.particles.steam
    return addEmitters([makeEmitter({ kind: KIND.steam, x: p.x, y: layout.center.y + PULLEY_STEAM[1], z: p.z, dx: 0, dy: 1, dz: 0, spread: 0.45, color: P.color, group: OWNER, on: false })])
  }, [layout])

  const root = useRef()
  const body = useRef()
  const aimRef = useRef()
  const cubeRef = useRef()
  const chainRef = useRef()
  const yokeRef = useRef()
  const weightRefs = useRef([])
  const leverHits = useRef([])
  const fx = useRef({ dissolve: solid ? 1 : 0, hover: false, hoverWeight: -1, hoverLever: -1, stepBackAt: -1, now: 0, shown: false })

  // the save changed from outside (?dev reset, solve or skip): start again from it
  useEffect(() => {
    if (game.current.solved === solvedNow) return
    game.current = createPulley(machine.s.weights, solvedNow)
  }, [solvedNow])

  useEffect(() => {
    const f = fx.current
    const lk = look.current
    const save = (change) => {
      setSettings(machine, change)
      updateProgress((p) => setAct1(p, change), true) // (saved, without redrawing everything)
    }
    const hangOrLift = (i) => {
      if (machine.locked) return click(config.loop.lockedClick) // the loop holds it: nothing moves
      const before = game.current
      const r = toggleWeight(before, i)
      if (r.state === before) return
      game.current = r.state
      const total = totalOf(r.state.hung)
      moveWeight(lk.pulley, i, r.state.hung[i], total)
      clack(U.clackVolume, U.moveSeconds * 0.9)
      save({ weights: total })
      if (!r.events.includes('match')) return
      // solved: the chime, the codex, and surges to B and C (veiled until they land)
      success(config.switchboard.chime, U.moveSeconds + Math.abs(total - lk.pulley.shown) / U.riseSpeed)
      f.stepBackAt = f.now + U.stepBack
      const opens = opensOf(id)
      veil(opens)
      startSurge('A-B', [opens[0]])
      startSurge('A-C', [opens[1]])
      updateProgress((p) => addCodex(finishLayer(p, id, 'prove'), CODEX_ENTRY))
    }
    const flipLever = (i) => {
      if (machine.locked) return click(config.loop.lockedClick)
      const r = flipDial(dial.current, i)
      dial.current = r.state
      swingTo(lk.levers, i, ((r.state.value >> (3 - i)) & 1) === 1)
      lk.turn.target = r.state.value
      clack(D.clackVolume, V.flipSeconds)
      save({ turnA: r.state.value })
    }
    const offs = []
    offs.push(
      addUsable({
        object: aimRef.current,
        enabled: () => solidRef.current && f.dissolve >= 1 && !live.reading,
        use: () => enterView(layout, layout.center.y, U.view, OWNER, HINT),
        hover: (on) => (f.hover = on),
      }),
    )
    offs.push(
      bindPicking({
        gl,
        camera,
        owner: OWNER,
        targets: () => [...weightRefs.current, ...leverHits.current],
        hover: (p) => {
          f.hoverWeight = p?.kind === 'w' ? p.i : -1
          f.hoverLever = p?.kind === 'l' ? p.i : -1
        },
        use: (p) => (p.kind === 'w' ? hangOrLift(p.i) : flipLever(p.i)),
        clickDelay: config.switchboard.view.clickDelay,
      }),
    )
    return () => offs.forEach((off) => off())
  }, [gl, camera, layout, id, U, V])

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
      setGroup(particleFx, OWNER, f.shown) // its steam sleeps while it's hidden
    }
    if (!root.current.visible) return

    // the settings changed from outside (?dev aim, skip or reset): follow them
    const s = machine.s
    if (s.weights !== lk.pulley.target) {
      game.current = createPulley(s.weights, game.current.solved)
      for (let i = 0; i < 4; i++) moveWeight(lk.pulley, i, game.current.hung[i], s.weights)
    }
    if (s.turnA !== dial.current.value) {
      dial.current = createDial(s.turnA)
      for (let i = 0; i < 4; i++) setLever(lk.levers, i, ((s.turnA >> (3 - i)) & 1) === 1)
      lk.turn.target = s.turnA
    }

    lk.pulley.now = now
    lk.pulley.dt = dt
    stepPulleyFx(lk.pulley)
    lk.levers.now = now
    stepLevers(lk.levers, V)
    lk.turn.dt = dt
    stepTurn(lk.turn)

    const k = f.dissolve * 1.05
    mats.body.uniforms.uDissolve.value = k
    mats.levers.uniforms.uDissolve.value = k
    mats.mirror.uniforms.uDissolve.value = k
    mats.chain.uniforms.uDissolve.value = k
    const inView = live.reading?.owner === OWNER
    mats.body.uniforms.uHover.value = f.hover && !live.reading ? config.interact.hoverGlow : 0
    for (let i = 0; i < 4; i++) {
      const m = weightRefs.current[i]
      m.position.y = U.shelf + (hungY[i] - U.shelf) * lk.pulley.place[i]
      const wm = mats.weights[i].uniforms
      wm.uDissolve.value = k
      wm.uHover.value = inView && f.hoverWeight === i ? config.interact.hoverGlow : 0
    }
    const angles = mats.levers.uniforms.uAngle.value
    for (let i = 0; i < 4; i++) angles[i] = lk.levers.ang[i]
    mats.levers.uniforms.uHoverLever.value = inView ? f.hoverLever : -1
    // the cube rides on its chain and turns with the dial
    const cy = K.base + lk.pulley.shown * K.step + K.size / 2
    cubeRef.current.position.y = cy
    cubeRef.current.rotation.y = cubeA.angle0 + lk.turn.shown * turnStep - layout.turn // (faceAngle, written out: no number handed over)
    const top = cy + K.size / 2
    yokeRef.current.position.y = top
    // the chain rides with the cube; it is clipped where it winds onto the wheel
    const wheelY = U.height - 0.07 - U.wheel
    chainRef.current.position.y = top
    mats.chain.uniforms.uClipY.value = wheelY - top
    // the wheel turns as the chain moves (its gears with it); the gauge reads the weights hung
    motion.now = now
    motion.dt = dt
    motion.target[0] = -(cy + finaleMachine.travel) / U.wheel // (Run 15: it turns as the crown mirror rides too)
    motion.target[3] = lk.pulley.shown / 15
    stepMotion(motion)
    mats.mirror.uniforms.uHit.value = machine.on && (machine.hits & HIT_A) !== 0 ? 1 : 0

    // after the solve, glide back out of the close view so you see the surges
    if (f.stepBackAt >= 0 && now >= f.stepBackAt) {
      f.stepBackAt = -1
      if (live.reading?.owner === OWNER) {
        setReading(null)
        live.lockMouse?.()
      }
    }
    note('world: pulley', performance.now() - t0)
  })

  // the scene faces the Gate (+z toward it); it stands on the sand pad (layout.js)
  const y0 = layout.center.y
  return (
    <group ref={root} position={[cx, y0, cz]} rotation={[0, layout.turn, 0]} visible={false}>
      <group ref={body}>
        <mesh geometry={geo.body} material={mats.body} />
        <mesh geometry={geo.levers} material={mats.levers} />
        <mesh ref={chainRef} geometry={geo.chain} material={mats.chain} />
        <mesh ref={yokeRef} geometry={geo.yoke} material={mats.body} />
        <mesh ref={cubeRef} geometry={geo.cube} material={mats.mirror} />
        {WEIGHTS.map((w, i) => (
          <mesh key={w} ref={(m) => (weightRefs.current[i] = m)} geometry={geo.weights[i]} material={mats.weights[i]} position={[U.hooks[i], U.shelf, 0]} userData={{ pick: { kind: 'w', i } }} />
        ))}
        {/* what the center dot and the clicks aim at (never drawn) */}
        <mesh ref={aimRef} geometry={geo.aim} visible={false} />
        {layout.dial.levers.map((lv, i) => (
          <mesh key={i} ref={(m) => (leverHits.current[i] = m)} geometry={geo.leverHit} position={[lv.lx, D.lever, layout.dial.face + 0.02]} visible={false} userData={{ pick: { kind: 'l', i } }} />
        ))}
      </group>
    </group>
  )
}
