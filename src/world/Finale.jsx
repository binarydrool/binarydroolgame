import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { BoxGeometry, PlaneGeometry } from 'three'
import config from '../game.config.js'
import { pace } from '../engine/loop.js'
import { note } from '../engine/busy.js'
import { live, onReading, setReading } from '../engine/live.js'
import { chime, deepChord, success } from '../engine/sound.js'
import { setGate, winGate } from '../progress/progress.js'
import { registerCheat } from '../dev/cheats.js'
import { getProgress, updateProgress } from '../progress/store.js'
import { JAR_OWNER, LANDED, TAKEN, finalShot, finaleGeometry, finaleMachine, jarFrameOf, jarReading, shotOn, startShot, stepFinale, syncFinale } from '../levels/finale.js'
import { laserGeometry, laserMaterial } from './Laser.jsx'
import { beamMaterial } from './materials.js'
import { pieceMaterial } from './switchboardMaterials.js'
import { CUBE_PIECES, JAR_PIECES, buildCube, buildJar } from './gateParts.js'
import { noteMaterial } from './note.js'
import { KIND, addEmitters, makeEmitter, particleFx, setGroup } from './particles.js'
import { addUsable } from './usables.js'
import { useBlockers } from './useBlockers.js'

// THE GATE FINALE, drawn (Run 15; its rules: levels/finale.js):
//  • THE FINALE BEAM: once the processor is solved, the word (L, O, V, E, a
//    beat a bit: lit 1 bright, dark 0 faint) runs as light from the column
//    toward the Pulley at finale.beamY. Until the crown mirror is up it
//    burns a red spot (a hot glow and sparks) on the Pulley's top beam;
//    with it up it bounces up into the cube. ONE draw (the laser's shader:
//    its own material, two strips; no light slots: it lights nothing).
//  • THE CUBE at the top of the dome: black, its edges glowing faintly,
//    spinning; when it has taken the whole word, a deep chord: it slows
//    to a stop and its faces open like petals, its core glowing. ONE draw.
//  • THE JAR: it sinks slowly through the water (bubbles from the particle
//    pool), swaying a little, and lands on the sand at the Gate spot's
//    side of the Gate, glowing softly. Click it: a close view; its lid
//    lifts and the rolled note rises and opens: a hand drawn ♥, no words. ONE draw (and
//    the note's own, only in its close view).
//  • THE FINAL SHOT: when the note's close view is closed (the first time),
//    the camera rises to the top of the dome and looks straight down
//    (Player.jsx flies it; Sand.jsx and the fog follow how far up it is).
// Nothing is made per frame.

// (the jar's close view: levels/finale.js jarReading, owner JAR_OWNER; no words: the note is a heart)

export default function Finale({ progress, water }) {
  const F = config.finale
  const g = finaleGeometry()
  const f = finaleMachine
  const camera = useThree((s) => s.camera)
  // the save: at load all at once, later live (a gem set, the processor solved, the dev panel's replay)
  const first = useRef(true)
  const ran = useRef(progress.gate.ran)
  useEffect(() => {
    syncFinale(finaleMachine, progress.gate, first.current)
    first.current = false
    // (Run 19) the processor just solved: a soft gold chime (and the corner map's Gate pulses until the cube opens: Maps.jsx)
    if (progress.gate.ran && !ran.current && !progress.gate.won) success(F.cue.chime, F.cue.chimeDelay)
    ran.current = progress.gate.ran
  }, [progress, F])

  // the beam: two strips (the column to the top beam or the crown; the crown to the cube)
  const beam = useMemo(() => {
    const geo = laserGeometry(2)
    const mat = laserMaterial(water)
    mat.uniforms.uColor.value.set(F.beamColor)
    mat.uniforms.uCoreColor.value.set(F.beamCore)
    return { geo, mat }
  }, [water, F])
  const spot = useMemo(() => beamMaterial(water, 1, F.spot, F.spotSize, F.spotSize, config.beam.fogLeft), [water, F])
  const spotGeo = useMemo(() => new PlaneGeometry(1, 1), [])
  // the cube: its own thin fog (it hangs 236 m up)
  const cube = useMemo(() => {
    const geo = buildCube()
    const mat = pieceMaterial(water, F.cube.glow, F.cube.edgeGlow)
    mat.uniforms.uFogDensity = { value: config.world.fog.density * F.cube.fogLeft }
    mat.uniforms.uLamp.value.set(F.cube.glow).multiplyScalar(F.cube.edgeGlow * 1.5)
    // (Run 25) its edges iridescent (a thin film), not yellow
    const I = F.cube.iris
    mat.uniforms.uIris = { value: new Float32Array([I.strength, I.view, I.along, I.drift]) }
    return { geo, mat, piece: mat.uniforms.uPiece.value }
  }, [water, F])
  // the jar and its note
  const jar = useMemo(() => {
    const geo = buildJar()
    const mat = pieceMaterial(water, config.cradle.gem, F.jar.glow)
    mat.uniforms.uLanternGlass.value.set(config.cradle.gem)
    const aim = new BoxGeometry(0.6, F.jar.height + 0.3, 0.6).translate(0, (F.jar.height + 0.3) / 2, 0)
    const N = F.note
    const noteGeo = new PlaneGeometry(N.width, N.height)
    return { geo, mat, aim, noteGeo, note: noteMaterial(water), piece: mat.uniforms.uPiece.value, sel: mat.uniforms.uSel.value }
  }, [water, F])
  useEffect(
    () => () => {
      for (const x of [beam.geo, beam.mat, spot, spotGeo, cube.geo, cube.mat, jar.geo, jar.mat, jar.aim, jar.noteGeo, jar.note]) x.dispose()
    },
    [beam, spot, spotGeo, cube, jar],
  )
  // the jar's frame: its close view looks at it from the landing spot's side
  const jf = jarFrameOf()
  // sparks where the beam burns the top beam, bubbles off the sinking jar (the particle pool)
  const em = useMemo(() => {
    const s = makeEmitter({ kind: KIND.spark, x: g.spot.x, y: g.spot.y, z: g.spot.z + 0.03, dx: 0, dy: 0.25, dz: 1, spread: 0.85, color: config.particles.spark.color, group: 'gate spot', on: false })
    const b = makeEmitter({ kind: KIND.bubble, x: F.jar.at[0], y: 0, z: F.jar.at[1], dy: 1, spread: 0.25, color: config.particles.bubble.color, strength: 1.4, group: 'gate jar', on: false })
    return { s, b }
  }, [g, F])
  useEffect(() => addEmitters([em.s, em.b]), [em])
  // you walk round the jar's spot from the moment the cube takes the word (so you are never where it lands)
  const jarBlock = useMemo(() => [{ x: F.jar.at[0], z: F.jar.at[1], r: F.jar.block }], [F])
  useBlockers(jarBlock, F.jar.height, progress.gate.won)

  const beamRef = useRef()
  const spotRef = useRef()
  const cubeRef = useRef()
  const jarRef = useRef()
  const jarAimRef = useRef()
  const noteRef = useRef()
  const st = useRef({ up: -1, lid: 0, open: 0, reading: false, wasReading: false, burn: false, bubbles: false })

  // writes the beam's two strips (only when the crown comes up or goes down)
  const writeStrips = (up) => {
    const pos = beam.geo.attributes.position.array
    const b = beam.geo.attributes.aB.array
    const to = up ? g.crown : g.spot
    for (let c = 0; c < 4; c++) {
      const j = c * 3
      pos[j] = g.from.x
      pos[j + 1] = g.from.y
      pos[j + 2] = g.from.z
      b[j] = to.x
      b[j + 1] = to.y
      b[j + 2] = to.z
      const k = (4 + c) * 3
      pos[k] = g.crown.x
      pos[k + 1] = up ? g.crown.y : -500
      pos[k + 2] = g.crown.z
      b[k] = g.bottom.x
      b[k + 1] = up ? g.bottom.y : -500
      b[k + 2] = g.bottom.z
    }
    beam.geo.attributes.position.needsUpdate = true
    beam.geo.attributes.aB.needsUpdate = true
  }

  // the jar: E or a click on it (once it has landed) glides into its close view; the note opens.
  // Its close view closed (the first time): the final shot.
  useEffect(() => {
    const s = st.current
    const openNote = () => {
      setReading(jarReading(performance.now()))
      if (document.pointerLockElement) document.exitPointerLock?.()
    }
    live.openNote = openNote // (Run 17: the dev panel's "next step" button opens it too)
    const off = addUsable({
      object: jarAimRef.current,
      enabled: () => f.landed && !live.reading && !shotOn(finalShot),
      use: openNote,
      hover: () => {},
    })
    const off2 = onReading((r) => {
      const was = s.reading
      s.reading = r?.owner === JAR_OWNER
      if (was && !s.reading && f.won && !getProgress().gate.shot) startShot(finalShot, camera.position.x, camera.position.y, camera.position.z) // (from where the camera is: it ends there, then eases back to your eyes)
    })
    // (Run 23) the note's cheat (dev): close it (the final shot plays)
    const off3 = registerCheat(JAR_OWNER, { use: () => setReading(null), plan: () => [{ pick: 0 }], solved: () => getProgress().gate.shot || shotOn(finalShot), open: openNote, ready: () => f.landed })
    return () => {
      off()
      off2()
      off3()
      if (live.openNote === openNote) live.openNote = null
      if (live.reading?.owner === JAR_OWNER) setReading(null)
    }
  }, [f, camera])

  useFrame((state, dt) => {
    const t0 = performance.now()
    const s = st.current
    const now = state.clock.elapsedTime + pace.drift
    f.now = now
    f.dt = dt
    const ev = stepFinale(f)
    // (the final shot thins the fog as it rises, so the floor reads from the dome)
    water.uFogDensity.value = config.world.fog.density * (1 - (1 - config.shot.fog) * finalShot.k)
    if (ev === TAKEN) {
      deepChord(config.loop.toneVolume, F.chordSeconds)
      updateProgress(winGate)
    } else if (ev === LANDED) chime(config.branch.landChime)
    // the final shot played: saved once
    if (finalShot.done) {
      finalShot.done = false
      updateProgress((q) => setGate(q, { shot: true }), true)
    }
    // THE BEAM
    const on = f.ran && f.beam > 0
    beamRef.current.visible = on
    const up = f.up ? 1 : 0
    if (up !== s.up) {
      s.up = up
      writeStrips(up === 1)
    }
    beam.mat.uniforms.uStrength.value = f.beam
    // (a pixel's size 1 m away, so the beam is never thinner than a few pixels: as the laser's)
    beam.mat.uniforms.uPixel.value = (2 * Math.tan((state.camera.fov * Math.PI) / 360)) / Math.max(1, state.size.height * state.viewport.dpr)
    const burn = on && !f.up
    spotRef.current.visible = burn
    if (burn) spot.uniforms.uIntensity.value = config.beam.hitGlow * (f.bit === 1 ? 1 : 0.35) * (0.85 + 0.15 * Math.sin(now * 29))
    const sparks = burn && f.bit === 1
    if (sparks !== s.burn) {
      s.burn = sparks
      setGroup(particleFx, 'gate spot', sparks)
    }
    // THE CUBE: spinning, then still and open, its core lit by the word
    const cr = cubeRef.current
    cr.rotation.y = f.spin
    const P = cube.piece
    const open = f.open
    for (let i = 0; i < 4; i++) {
      const j = CUBE_PIECES.sides[i] * 4
      P[j] = open * F.petal
      P[j + 3] = F.cube.edgeGlow * (1 + open)
    }
    P[CUBE_PIECES.lid * 4 + 1] = open * F.cube.size * 0.9
    P[CUBE_PIECES.lid * 4 + 3] = F.cube.edgeGlow * (1 + open)
    P[CUBE_PIECES.bottom * 4 + 3] = F.cube.edgeGlow
    P[CUBE_PIECES.core * 4] = (now * 0.4) % (Math.PI * 2)
    P[CUBE_PIECES.core * 4 + 3] = (f.up && f.bit === 1 ? 1.2 : 0.25) + open * 1.6
    // THE JAR: sinking, then on the sand; its lid and note in its close view
    const jr = jarRef.current
    const shown = f.won && f.t >= F.jarAt
    jr.visible = shown
    const bubbles = shown && !f.landed
    if (bubbles !== s.bubbles) {
      s.bubbles = bubbles
      setGroup(particleFx, 'gate jar', bubbles)
    }
    if (shown) {
      jr.position.set(f.jarX, f.jarY, f.jarZ)
      jr.rotation.z = f.jarTilt
      em.b.x = f.jarX
      em.b.y = f.jarY + F.jar.height
      em.b.z = f.jarZ
      const k = Math.min(1, dt / Math.max(0.1, F.lidSeconds))
      s.lid += ((s.reading ? 1 : 0) - s.lid) * k * 3
      const ready = s.reading && s.lid > 0.9
      s.open = Math.max(0, Math.min(1, s.open + (ready ? 1 : -2.5) * (dt / Math.max(0.1, F.unrollSeconds))))
      const JP = jar.piece
      JP[JAR_PIECES.lid * 4 + 1] = s.lid * F.lidLift
      // (Run 19) landed and its note not read yet: its glow pulses (the cue: no words)
      const cue = f.landed && !getProgress().gate.shot ? F.cue.jarPulse * (0.5 + 0.5 * Math.sin((now * Math.PI * 2) / F.cue.jarPulseSeconds)) : 0
      JP[JAR_PIECES.glow * 4 + 3] = 1 + 0.15 * Math.sin(now * 1.3) + cue
      jar.sel[0] = s.open > 0.02 ? 1 : 0 // (the rolled note is out of the jar)
      const nr = noteRef.current
      nr.visible = s.open > 0.02
      if (nr.visible) {
        const e = s.open * s.open * (3 - 2 * s.open)
        nr.position.y = F.jar.height + 0.05 + F.note.rise * e
        jar.note.uniforms.uOpen.value = e
        jar.note.uniforms.uLight.value = 0.75 + 0.25 * e
      }
    }
    note('world: finale', performance.now() - t0)
  })

  return (
    <>
      <mesh ref={beamRef} geometry={beam.geo} material={beam.mat} visible={false} frustumCulled={false} renderOrder={48} />
      <mesh ref={spotRef} geometry={spotGeo} material={spot} position={[g.spot.x, g.spot.y, g.spot.z]} visible={false} frustumCulled={false} renderOrder={49} />
      <mesh ref={cubeRef} geometry={cube.geo} material={cube.mat} position={[g.cube.x, g.cube.y, g.cube.z]} frustumCulled={false} />
      <group ref={jarRef} position={[F.jar.at[0], -100, F.jar.at[1]]} rotation={[0, jf.turn, 0]} visible={false}>
        <mesh geometry={jar.geo} material={jar.mat} />
        <mesh ref={jarAimRef} geometry={jar.aim} visible={false} />
        <mesh ref={noteRef} geometry={jar.noteGeo} material={jar.note} position={[0, F.jar.height, 0.02]} visible={false} />
      </group>
    </>
  )
}
