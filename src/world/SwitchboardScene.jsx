import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Color, Raycaster, Vector2 } from 'three'
import config from '../game.config.js'
import { pace } from '../engine/loop.js'
import { note } from '../engine/busy.js'
import { live, onReading, setReading } from '../engine/live.js'
import { TAP, nearestPick, pressOf } from '../engine/touch.js'
import { clack, chime } from '../engine/sound.js'
import { BYTE, BYTE2, TIMING, TIMING2, boostOf, createSwitchboard, createSwitchboardFx, sequenceOf, stepSwitchboardFx, swingLever } from '../levels/switchboard.js'
import { HIT_HOME, machine } from '../levels/act1.js'
import { switchboardLayout } from '../levels/layout.js'
import { surgePath } from '../sectors/surge.js'
import { act1Stage, opensOf } from '../progress/progress.js'
import { getProgress, unveil, veil } from '../progress/store.js'
import { ASLEEP, LATER, notYetFor } from '../progress/hints.js'
import { beamMaterial } from './materials.js'
import { cableMaterial, orbMaterial, panelMaterial, surgeMaterial, groundContact } from './switchboardMaterials.js'
import { SWITCHBOARD_GEARS, buildCables, buildHits, buildLevers, buildPanel, buildSmall, buildSurge, switchboardSteam } from './switchboardParts.js'
import { createMotion, driven, gearAt, needle, stepMotion } from './motion.js'
import { KIND, addEmitters, makeEmitter, particleFx, setGroup } from './particles.js'
import { addUsable } from './usables.js'
import { groundAt } from './ground.js'
import { lightsOn, useLanterns } from './useLanterns.js'
import { switchboardClick, switchboardPlan } from './act1Clicks.js'
import { registerCheat } from '../dev/cheats.js'

// LEVEL 1, THE SWITCHBOARD, in 3D (its rules and per-frame look:
// levels/switchboard.js; where its pieces stand: levels/layout.js; its
// shapes: switchboardParts.js; its shaders: switchboardMaterials.js).
// A tall dark stone and brass relay panel on the sector's sand pad. On top,
// the LANTERN: a glass orb of living light that is also the LIGHTHOUSE (its
// tall beam shows from the Gate). It shows one byte on the Gate's heartbeat:
// a green blink, then yellow (1) and blue (0) slots, over and over. Its
// light falls on the sand and the panel.
// Before you walk into the sector's hologram only the orb and its beam are
// here; then the panel turns solid out of the hologram.
// Look at the panel and press E (or click): the camera glides in close, the
// mouse is freed, and a click flips a lever (a heavy clack). Esc, E or a
// step glides back out. When the levers match (one play): a rising chime,
// the one lamp turns green, the orb locks green, the close view glides out,
// and a surge of light runs out of the cables, straight along the sand
// through the Gate to Sector A, whose hologram rises where it lands (the
// store's veil holds it back until then).
// THE SECOND BYTE (Run 8): once B and C are both solved (and the surge
// from the second of them has landed here) the machine wakes: its levers
// drop with a heavy clatter, the lamp goes dark and the orb shows a second,
// faster byte (L, one beat a slot, the same green start). Matching it fires
// the laser from the small center light in the middle of the face (the
// emitter: it glows red while the laser fires, and brighter when the beam
// comes home into it). The loop turns the whole machine red (Laser.jsx).
// Phases: 'first' (the byte I) → 'firstDone' (green) → 'second' (the byte
// L) → 'secondDone' (green, the laser fires).
// Nothing is made per frame: the frame's numbers come from the plain-JS
// update (stepSwitchboardFx) and are copied into the uniforms.

const ID = 1 // sector 1 = level 1
const smooth = (v) => {
  const t = Math.max(0, Math.min(1, v))
  return t * t * (3 - 2 * t)
}

// Which phase the machine is in, from the saved progress (and the veil: it
// wakes only once the surge from B or C has landed).
function phaseOf(progress, veiled) {
  const stage = act1Stage(progress)
  if (stage === 'switchboard') return 'first'
  if (stage === 'pulley' || stage === 'mirrors' || (stage === 'wake' && veiled.includes('wake'))) return 'firstDone'
  return stage === 'wake' ? 'second' : 'secondDone'
}
const firstPhase = (ph) => ph === 'first' || ph === 'firstDone'
const SEQ1 = sequenceOf(TIMING, BYTE)
const SEQ2 = sequenceOf(TIMING2, BYTE2)

export default function SwitchboardScene({ sector, sectors, progress, veiled, water }) {
  const B = config.switchboard
  const LH = config.lighthouse
  const P = B.panel
  const V = B.levers
  const O = B.orb
  const st = progress.sectors[ID]
  const solvedNow = st.state === 'solved'
  const solid = st.solid || solvedNow
  const solidRef = useRef(solid)
  solidRef.current = solid
  const gl = useThree((s) => s.gl)
  const camera = useThree((s) => s.camera)
  const phase = phaseOf(progress, veiled)

  // the puzzle and its look (the look keeps every per-frame number)
  const game = useRef(null)
  const look = useRef(null)
  const phaseRef = useRef(phase) // the phase the machine shows now
  const seqRef = useRef(firstPhase(phase) ? SEQ1 : SEQ2)
  if (!game.current) {
    game.current = createSwitchboard(phase === 'firstDone' || phase === 'secondDone', firstPhase(phase) ? BYTE : BYTE2)
    look.current = createSwitchboardFx(game.current)
  }

  // (memoized on the numbers, not the sector object: the sector list is
  // rebuilt on every progress change, and that must not rebuild the machine)
  const cx = sector.center.x
  const cz = sector.center.z
  const layout = useMemo(() => switchboardLayout({ x: cx, z: cz }), [cx, cz])
  // the sector it opens (where the surge runs): Sector A; its place never changes
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const next = useMemo(() => sectors.find((s) => s.id === opensOf(ID)[0]) ?? null, [])
  const path = useMemo(() => (next ? surgePath(layout.panel, next, B.surge.step) : null), [layout, next, B])
  const geo = useMemo(() => ({ panel: buildPanel(layout), levers: buildLevers(layout), cables: buildCables(layout), surge: path ? buildSurge(path) : null, hits: buildHits(), ...buildSmall() }), [layout, path])
  const mats = useMemo(
    () => ({
      panel: groundContact(panelMaterial(water), layout.panel.y), // (Run 18: its contact with the sand, the jester's band)
      levers: panelMaterial(water, true),
      orb: orbMaterial(water),
      cable: cableMaterial(water),
      surge: surgeMaterial(water),
      beam: beamMaterial(water, 0, LH.color, LH.width, LH.height, LH.fogLeft),
      halo: beamMaterial(water, 1, LH.color, B.haloSize, B.haloSize, LH.fogLeft),
      head: beamMaterial(water, 1, B.surge.color, 2.2, 2.2, B.surge.fogLeft),
    }),
    [water, LH, B],
  )
  useEffect(
    () => () => {
      for (const g of [geo.panel, geo.levers, geo.cables, geo.surge, geo.orb, geo.plane, geo.hits.lever, geo.hits.face]) g?.dispose()
      for (const m of Object.values(mats)) m.dispose()
    },
    [geo, mats],
  )

  // its two lanterns (lit while the panel shows)
  const lights = useLanterns(layout)
  // its living parts (motion.js): the left gauge reads the orb's light, the
  // right one the loop; a clockwork of three gears turns on the left pillar
  const motion = useMemo(() => {
    const m = createMotion()
    needle(m, 0, 0.1)
    needle(m, 1, 0.05)
    gearAt(m, 2, 20)
    driven(m, 3, 2, -SWITCHBOARD_GEARS[0] / SWITCHBOARD_GEARS[1])
    driven(m, 4, 2, -SWITCHBOARD_GEARS[0] / SWITCHBOARD_GEARS[2])
    return m
  }, [])
  useEffect(() => {
    mats.panel.uniforms.uSpin.value = motion.spin
  }, [mats, motion])
  // its steam valve puffs while the panel shows
  useEffect(() => {
    const st = switchboardSteam()
    const p = layout.toWorld(st[0], st[2])
    return addEmitters([makeEmitter({ kind: KIND.steam, x: p.x, y: layout.panel.y + st[1], z: p.z, dy: 1, spread: 0.45, color: config.particles.steam.color, group: 'switchboard', on: false })])
  }, [layout])

  // the panel: you walk around it, not through it (four circles along it)
  useEffect(() => {
    const bs = layout.blockers.map((b) => ({ x: b.x, z: b.z, r: b.r, h: P.pillarHeight + 0.4 }))
    live.blockers.push(...bs)
    return () => {
      for (const b of bs) {
        const i = live.blockers.indexOf(b)
        if (i >= 0) live.blockers.splice(i, 1)
      }
    }
  }, [layout, P])

  const body = useRef()
  const faceRef = useRef()
  const cablesRef = useRef()
  const hitRefs = useRef([])
  const surgeRef = useRef()
  const headRef = useRef()
  const fx = useRef({ now: 0, dissolve: solid ? 1 : 0, lampAt: game.current.solved ? -1e9 : Infinity, stepBackAt: -1, surgeAt: -1, landed: false, hoverPanel: false, hoverLever: -1, shown: false })

  // the phase changed: it wakes for the second byte (the levers drop), or
  // the save changed from outside (the dev panel's reset, solve or skip): start again from it
  useEffect(() => {
    const from = phaseRef.current
    if (from === phase) return
    phaseRef.current = phase
    const f = fx.current
    const solved = phase === 'firstDone' || phase === 'secondDone'
    seqRef.current = firstPhase(phase) ? SEQ1 : SEQ2
    const before = game.current
    game.current = createSwitchboard(solved, firstPhase(phase) ? BYTE : BYTE2)
    if (from === 'firstDone' && phase === 'second') {
      // it wakes: every lever that's up drops with a heavy clatter, the lamp goes dark, the new byte starts on the next beat
      let n = 0
      for (let i = 0; i < 8; i++) {
        if (!before.switches[i]) continue
        swingLever(look.current, i, false, f.now + n * V.wakeStagger)
        n++
      }
      if (n) clack(V.clackVolume, V.flipSeconds, n)
      look.current.showStart = -1
      f.lampAt = Infinity
      return
    }
    look.current = createSwitchboardFx(game.current)
    f.lampAt = solved ? -1e9 : Infinity
  }, [phase, V])

  // the panel's close view and the levers
  useEffect(() => {
    const f = fx.current
    // (Run 23) its lever click: plain JS (act1Clicks.js), shared with its cheat
    const c = { game, look, phase: phaseRef, f, hasNext: !!next, id: ID }
    const flipLever = (k) => switchboardClick(c, k)

    const offs = []
    const openPanel = () => {
      const face = P.depth / 2
      const cam = layout.toWorld(0, face + B.view.distance)
      const at = layout.toWorld(0, face)
      const y0 = layout.panel.y
      setReading({ x: cam.x, y: y0 + B.view.height, z: cam.z, lookX: at.x, lookY: y0 + B.view.lookHeight, lookZ: at.z, free: true, owner: 'switchboard', seconds: B.view.seconds, since: performance.now() })
      if (document.pointerLockElement) document.exitPointerLock?.()
    }
    offs.push(registerCheat('switchboard', { use: (k) => flipLever(k), plan: () => switchboardPlan(c), solved: () => phaseRef.current === 'firstDone' || phaseRef.current === 'secondDone', open: openPanel, ready: () => solidRef.current && f.dissolve >= 1 })) // (Run 23) its cheat (dev)
    // the panel: E or a click glides the camera in close and frees the mouse
    offs.push(
      addUsable({
        object: faceRef.current,
        enabled: () => solidRef.current && f.dissolve >= 1 && !live.reading && !game.current.solved,
        use: openPanel,
        // (Run 31) its turn not come: its hologram not yet walked into, or its first byte done and the second not woken yet
        waiting: () => !live.reading && (!solidRef.current || (game.current.solved && phaseRef.current === 'firstDone')),
        notYet: () => notYetFor(getProgress(), live.x, live.z, solidRef.current ? LATER : ASLEEP),
        hover: (on) => (f.hoverPanel = on),
      }),
    )

    // the close view: the mouse points; a click flips the lever under it
    const el = gl.domElement
    const ray = new Raycaster()
    const ndc = new Vector2()
    const hits = []
    const inView = () => live.reading?.owner === 'switchboard' && !document.pointerLockElement
    const press = { id: -1, x: 0, y: 0, t: 0, far: 0 } // (Run 29) a finger's press, worked at its lift (closeView.js does the same)
    const pick = (e) => pickXY(e.clientX, e.clientY)
    const pickXY = (x, y) => {
      const r = el.getBoundingClientRect()
      ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1)
      ray.setFromCamera(ndc, camera)
      let best = -1
      let bd = Infinity
      for (let k = 0; k < hitRefs.current.length; k++) {
        const m = hitRefs.current[k]
        if (!m) continue
        hits.length = 0
        ray.intersectObject(m, false, hits)
        if (hits.length && hits[0].distance < bd) {
          bd = hits[0].distance
          best = k
        }
      }
      return best
    }
    const onMove = (e) => {
      if (!inView()) return
      const b = game.current.solved ? -1 : pick(e)
      f.hoverLever = b
      el.style.cursor = b < 0 ? '' : 'pointer'
    }
    const onDown = (e) => {
      if (e.button !== 0 || !inView()) return
      if (performance.now() - live.reading.since < B.view.clickDelay * 1000) return // the click that brought you here
      if (e.pointerType === 'touch') {
        press.id = e.pointerId
        press.x = e.clientX
        press.y = e.clientY
        press.t = performance.now()
        press.far = 0
        return
      }
      const b = pick(e)
      if (b >= 0) flipLever(b)
    }
    // (Run 29) a finger: a tap flips the lever under it, or the nearest within touch.tolerance pixels
    const onTouchMove = (e) => {
      if (e.pointerId === press.id) press.far = Math.max(press.far, Math.hypot(e.clientX - press.x, e.clientY - press.y))
    }
    const onUp = (e) => {
      if (e.pointerId !== press.id) return
      press.id = -1
      if (!inView() || game.current.solved || pressOf(performance.now() - press.t, press.far) !== TAP) return
      const b = nearestPick((x, y) => {
        const k = pickXY(x, y)
        return k >= 0 ? k : null
      }, press.x, press.y)
      if (b != null) flipLever(b)
    }
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointermove', onTouchMove)
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointerup', onUp)
    offs.push(
      onReading((r) => {
        if (r?.owner === 'switchboard') return
        f.hoverLever = -1
        el.style.cursor = ''
      }),
    )
    return () => {
      offs.forEach((off) => off())
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointermove', onTouchMove)
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointerup', onUp)
      el.style.cursor = ''
      if (live.reading?.owner === 'switchboard') setReading(null)
    }
  }, [B, P, V, gl, camera, layout, next])
  // (only when the machine goes away: never lift the veil on a re-render)
  useEffect(() => () => unveil(opensOf(ID)), [])

  // every color the frame needs, made once
  const C = useMemo(
    () => ({ one: new Color(B.oneColor), zero: new Color(B.zeroColor), start: new Color(B.startColor), laser: new Color(config.beam.color), black: new Color(0, 0, 0), red: new Color(config.loop.red), tmp: new Color() }),
    [B],
  )
  const orbAt = useMemo(() => {
    const w = layout.toWorld(0, O.out)
    return { x: w.x, y: layout.panel.y + O.height, z: w.z }
  }, [layout, O])
  useEffect(() => {
    mats.orb.uniforms.uCenter.value.set(orbAt.x, orbAt.y, orbAt.z)
  }, [mats, orbAt])
  const head = useMemo(() => ({ x: 0, y: 0, z: 0 }), [])

  useFrame((state, dt) => {
    const t0 = performance.now()
    const f = fx.current
    const now = state.clock.elapsedTime + pace.drift // never wraps (so the showing can't jump)
    f.now = now
    const g = game.current
    const lk = look.current
    const near = Math.hypot(live.x - cx, live.z - cz)

    // the orb's light: the byte on a loop, or locked green once solved
    lk.now = now
    lk.dt = dt
    stepSwitchboardFx(lk, g, seqRef.current)
    // the loop turns its light red with the rest of the machine
    const col = C.tmp.copy(C[lk.color]).lerp(C.red, machine.red)
    const boost = boostOf(lk.color) * lk.wob
    const level = lk.level
    const u = mats.orb.uniforms
    u.uColor.value.copy(col)
    u.uLevel.value = level * boost
    mats.beam.uniforms.uColor.value.copy(col)
    mats.beam.uniforms.uIntensity.value = LH.strength * (LH.darkGlow + (1 - LH.darkGlow) * level * boostOf(lk.color)) * lk.wob
    mats.halo.uniforms.uColor.value.copy(col)
    mats.halo.uniforms.uIntensity.value = (0.08 + B.haloGlow * level * boostOf(lk.color)) * lk.wob
    // its light on the sand and the panel
    water.uLampPos.value.set(orbAt.x, orbAt.y, orbAt.z)
    water.uLampColor.value.copy(col).multiplyScalar(B.darkLight + (B.lampLight * boostOf(lk.color) - B.darkLight) * level * lk.wob)

    // turning solid out of the hologram; the machine is drawn only near
    f.dissolve = solid ? Math.min(1, f.dissolve + dt / Math.max(0.1, config.hologram.solidSeconds)) : 0
    body.current.visible = f.dissolve > 0 && near < config.performance.cheapRange
    lightsOn(lights, body.current.visible)
    if (body.current.visible !== f.shown) {
      f.shown = body.current.visible
      setGroup(particleFx, 'switchboard', f.shown)
    }
    mats.panel.uniforms.uDissolve.value = f.dissolve * 1.05
    mats.levers.uniforms.uDissolve.value = f.dissolve * 1.05
    cablesRef.current.visible = f.dissolve >= 1

    if (body.current.visible) {
      motion.now = now
      motion.dt = dt
      motion.target[0] = 0.1 + 0.8 * level
      motion.target[1] = machine.locked ? 0.97 : machine.on ? 0.25 + 0.7 * machine.red : 0.05
      stepMotion(motion)
      const angles = mats.levers.uniforms.uAngle.value
      for (let i = 0; i < 8; i++) angles[i] = lk.ang[i]
      const inView = live.reading?.owner === 'switchboard'
      mats.levers.uniforms.uHoverLever.value = inView ? f.hoverLever : -1
      mats.panel.uniforms.uHover.value = f.hoverPanel && !live.reading ? config.interact.hoverGlow : 0
      // the one lamp: dark until solved, then steady green (red once the loop turns it)
      mats.panel.uniforms.uLamp.value.copy(now >= f.lampAt ? C.start : C.black).lerp(now >= f.lampAt ? C.red : C.black, machine.red).multiplyScalar(B.lamp.glow)
      // the laser emitter (the center light): lit while the laser fires, brighter while the beam comes home into it
      const home = machine.on && (machine.hits & HIT_HOME) !== 0
      mats.panel.uniforms.uEmitter.value.copy(machine.on ? C.laser : C.black).multiplyScalar(home ? config.beam.receiverGlow : B.emitter.glow)
    }

    // after the solve, glide back out of the close view so you see the surge
    if (f.stepBackAt >= 0 && now >= f.stepBackAt) {
      f.stepBackAt = -1
      if (live.reading?.owner === 'switchboard') {
        setReading(null)
        live.lockMouse?.()
      }
    }

    // the surge: out of the cables, straight along the sand through the Gate to Sector A
    if (f.surgeAt >= 0 && path) {
      const U = B.surge
      const t = now - f.surgeAt
      const dist = t * U.speed
      const fade = dist < path.length ? 1 : Math.max(0, 1 - (t - path.length / U.speed) / Math.max(0.1, U.fade))
      mats.cable.uniforms.uSurge.value = t >= 0 && dist < B.cables.length + U.tail ? dist : -1
      surgeRef.current.visible = t >= 0 && fade > 0
      headRef.current.visible = t >= 0 && dist < path.length
      mats.surge.uniforms.uHead.value = dist
      mats.surge.uniforms.uFade.value = fade
      if (headRef.current.visible) {
        pointAlong(path, dist, head)
        headRef.current.position.set(head.x, head.y + 0.45, head.z)
        mats.head.uniforms.uIntensity.value = 1.3
      }
      if (!f.landed && dist >= path.length) {
        f.landed = true
        unveil() // Sector A's hologram rises right here, and it pulses on the map
        chime(B.chime * 0.5)
      }
      if (f.landed && fade <= 0) {
        f.surgeAt = -1
        mats.cable.uniforms.uSurge.value = -1
        surgeRef.current.visible = false
      }
    }
    note('world: switchboard', performance.now() - t0) // (for the frame meter's long frame causes)
  })

  // the scene faces the Gate (+z toward it); it stands on the sand pad (layout.js)
  const y0 = layout.panel.y
  const face = P.depth / 2
  return (
    <>
      <group position={[cx, y0, cz]} rotation={[0, layout.turn, 0]}>
        <group ref={body} visible={solid}>
          <mesh geometry={geo.panel} material={mats.panel} />
          <mesh geometry={geo.levers} material={mats.levers} />
          <mesh ref={cablesRef} geometry={geo.cables} material={mats.cable} />
          {/* what the center dot aims at (never drawn) */}
          <mesh ref={faceRef} geometry={geo.hits.face} visible={false} />
          {layout.levers.map((lv, k) => (
            <mesh key={k} ref={(m) => (hitRefs.current[k] = m)} geometry={geo.hits.lever} position={[lv.lx, V.height, face + 0.03]} visible={false} />
          ))}
        </group>
        <mesh geometry={geo.orb} material={mats.orb} position={[0, O.height, O.out]} />
        <mesh geometry={geo.plane} material={mats.halo} position={[0, O.height, O.out]} renderOrder={44} frustumCulled={false} />
        {/* drawn before the Gate column (20) so a little of it shows through the clouds */}
        <mesh geometry={geo.plane} material={mats.beam} position={[0, O.height + O.radius * 0.6, O.out]} renderOrder={15} frustumCulled={false} />
      </group>
      {geo.surge && <mesh ref={surgeRef} geometry={geo.surge} material={mats.surge} visible={false} frustumCulled={false} renderOrder={46} />}
      <mesh ref={headRef} geometry={geo.plane} material={mats.head} visible={false} frustumCulled={false} renderOrder={47} />
    </>
  )
}

// The point `d` meters along the surge's straight path (on the sand), into `out`.
function pointAlong(path, d, out) {
  const pts = path.points
  const a = pts[0]
  const b = pts[pts.length - 1]
  const u = path.length > 0 ? Math.max(0, Math.min(1, d / path.length)) : 1
  out.x = a.x + (b.x - a.x) * u
  out.z = a.z + (b.z - a.z) * u
  out.y = groundAt(out.x, out.z)
  return out
}
