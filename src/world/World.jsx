import { Suspense, use, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { BoxGeometry, DataTexture, TextureLoader } from 'three'
import { failStart, limitMs, startStep, timed } from '../engine/startGuard.js'
import config from '../game.config.js'
import FrameDriver from '../engine/FrameDriver.jsx'
import ContextWatch from '../engine/ContextWatch.jsx'
import { GL_OPTIONS, rendererOf } from '../engine/gpu.js'
import { pace } from '../engine/loop.js'
import cleanUrl from '../assets/clean-desktop.jpg'
import { makeWaterUniforms } from './shaders.js'
import Backdrop from './Backdrop.jsx'
import Sand from './Sand.jsx'
import Orb from './Orb.jsx'
import GateColumn from './GateColumn.jsx'
import BinaryRain from './BinaryRain.jsx'
import Rays from './Rays.jsx'
import Bits from './Bits.jsx'
import Post from './Post.jsx'
import Player from './Player.jsx'
import Holograms from './Holograms.jsx'
import SwitchboardScene from './SwitchboardScene.jsx'
import Laser, { laserMaterial } from './Laser.jsx'
import PulleyScene from './PulleyScene.jsx'
import TurntableScene from './TurntableScene.jsx'
import Surges from './Surges.jsx'
import BranchScene from './BranchScene.jsx'
import { Prism, Receiver, Relay } from './BranchExtras.jsx'
import { hasKit } from './act2Kits.js'
import GateBands from './GateBands.jsx'
import FinaleScene from './FinaleScene.jsx'
import Finale from './Finale.jsx'
import Fences from './Fences.jsx'
import { FENCED } from '../levels/gates/fences.js'
import { loadNote, noteMaterial } from './note.js'
import { loadDigitFont } from './digits.js'
import { BRANCH_IDS, MIRRORS, RELAYS, middleOfSector } from '../beam/branch.js'
import { mirrorMaterial } from './mirrorMaterial.js'
import { SPINE_IDS } from '../beam/spine.js'
import { machine, syncMachine } from '../levels/act1.js'
import Interact from './Interact.jsx'
import Particles from './Particles.jsx'
import Crystals from './Crystals.jsx'
import Furniture from './Furniture.jsx'
import Props, { propsWarmUp } from './Props.jsx'
import Critters from './Critters.jsx'
import Spider from './Spider.jsx'
import Sky from './Sky.jsx'
import { elementEmitters, propPlan } from './props.js'
import { clusterLights, gardenPlan } from './crystalGarden.js'
import { createFog, setFogSteps, stepFog } from './fog.js'
import { FURNITURE } from './furniture.js'
import { ambientEmitters } from './ambient.js'
import { KIND, addEmitters, makeEmitter } from './particles.js'
import { allBeamLegs } from '../beam/legs.js'
import { LIGHT_UNIFORMS, addLights, lanterns, stepLights } from './lights.js'
import { contact, setClusters, stepContact } from './drifts.js'
import { note } from '../engine/busy.js'
import { beamMaterial, holoMaterial, shared, solidMaterial } from './materials.js'
import { switchboardWarmUp } from './switchboardMaterials.js'
import { detailOf } from '../sectors/nearby.js'
import { sectorIdAt } from '../sectors/geometry.js'
import { makeSolid, visit } from '../progress/progress.js'
import { getProgress, updateProgress } from '../progress/store.js'
import { live } from '../engine/live.js'
import { loadAssets, setTextureDetail, uploadAssets, useAssets } from './assets.js'
import { late, warmScene } from '../engine/warmup.js'
import { shaderName } from './shaderNames.js'
import { hillsPicture } from '../map/mapLayers.js'
import { START } from '../sectors/start.js'
import { devState } from '../engine/env.js'

// THE 3D WORLD: the whole disc (the Gate area and the 4 rings of sectors).
// The page is black while it loads. Before anything is drawn every shader
// is built (compileAsync: the whole world, the far sectors' holograms, the
// Switchboard's panel, levers, orb, cables and surge, Act 1's mirror cubes,
// the laser and the glow pass), then a few hidden warm-up frames are drawn,
// all under the black, so nothing compiles later. Only then is it "ready"
// (App.jsx fades the black away: you are already standing at the start
// near the far south wall in first person, facing north toward the Gate:
// sectors/start.js). Act 1's machines (the Pulley, the two turntables) and
// their surges are built at load too, and only shown once their sectors
// unlock.
// The draw resolution comes from the quality ladder (scale: device pixels
// per CSS pixel). Draw order (renderOrder): water backdrop, sand (with the
// sector seams and looks), orb, lighthouse beam, gate column, binary, rays,
// floating bits (40), the sun and the moon (44), holograms (45), surges
// (46), the lasers (48), particles (50). You are first person (Player.jsx).
export default function World({ quality, scale, sectors, progress, veiled, running, onReady, onLock }) {
  const [compiled, setCompiled] = useState(false)
  useState(startLoads) // (Run 22) every download at once, before the scene first suspends
  return (
    <Canvas
      className="world-canvas"
      linear
      flat
      frameloop="never"
      dpr={scale}
      camera={{ position: [START.x, config.player.eyeHeight, START.z], fov: config.player.fov, near: 0.05, far: 400 }}
      gl={GL_OPTIONS}
      onCreated={({ gl }) => {
        gl.setClearColor(config.world.water.bottom)
        pace.webglRenderer = rendererOf(gl.getContext()) // (Run 19) for the frame meter: which GPU really draws
      }}
    >
      <ContextWatch onLost={lostBeforeLanding} />
      <FrameDriver running={running && compiled} name="world" />
      <Suspense fallback={null}>
        <Scene quality={quality} sectors={sectors} progress={progress} veiled={veiled} compiled={compiled} onCompiled={() => setCompiled(true)} onReady={onReady} onLock={onLock} />
      </Suspense>
    </Canvas>
  )
}

// (Run 34) the 3D context taken away under the black: the start cannot finish, so the guard's note shows at once
const lostBeforeLanding = () => {
  if (!live.started) failStart('gpu', 'the WebGL context was lost')
}

// (Run 22) THE LOADS, ALL AT ONCE: the scene suspends on each in turn (the
// desktop picture, the textures and the HDR, the note's font, the digits'
// font), so each used to start only once the one before it had arrived.
// Started together here, they download side by side.
function startLoads() {
  loadPicture()
  loadAssets()
  loadNote()
  loadDigitFont()
  return true
}

// (Run 34) the Gate column's desktop picture, within config.start.guard.pictureSeconds (useLoader waited for ever, and a
// failed load threw out of the whole tree): past it, or failed, a plain one pixel stand-in, and the start goes on
let picture = null
function loadPicture() {
  if (picture) return picture
  const standIn = () => {
    const t = new DataTexture(new Uint8Array(config.start.guard.pictureStandIn), 1, 1)
    t.needsUpdate = true
    return t
  }
  picture = startStep('the column picture', timed(new TextureLoader().loadAsync(cleanUrl), limitMs('pictureSeconds'), null, 'the column picture').then((t) => t ?? standIn()))
  return picture
}

function Scene({ quality, sectors, progress, veiled, compiled, onCompiled, onReady, onLock }) {
  const image = use(loadPicture())
  useAssets() // the CC0 textures and the HDR (assets.js): the scene waits for them, under the black
  use(loadNote()) // (Run 15) the note in the jar: its font loaded and drawn once, under the black
  use(loadDigitFont()) // (Run 21) the binary's and the bits' digits: their font before their atlas is drawn (no redraw after landing)
  // Act 1's machine takes the saved settings before its scenes first draw
  useState(() => syncMachine(machine, progress))
  const water = useMemo(() => makeWaterUniforms(), [])
  const [near, setNear] = useState(() => new Set())
  // ready once everything is compiled and a few real frames are drawn
  const frames = useRef(0)
  useFrame((state) => {
    shared.uTime.value = state.clock.elapsedTime
    if (compiled && ++frames.current === 3) onReady?.()
  })
  const byId = (id) => sectors.find((s) => s.id === id)
  // the crystals' places (and the clusters the motes rise over), once: the sectors never move; out of every beam's legs (Act 1's and the branch's)
  // (Run 25: the garden, crystalGarden.js: the base clusters and 2 or 3 more a sector)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const plan = useMemo(() => gardenPlan(sectors, allBeamLegs()), [])
  // (Run 26) the base clusters (the props, the gate machines and the rabbit read only these), sliced ONCE: Run 25 sliced
  // them in the render, a new list every render, so every re-render (a new sector near) re-planned every prop and threw
  // away its materials and buffers: the late compiles and long frames Run 25's browser test saw
  const baseClusters = useMemo(() => plan.clusters.slice(0, plan.base), [plan])
  // (Run 25) every cluster's soft breathing light, in the lanterns' list (the slot count never changes)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => addLights(clusterLights(plan)), [])
  // (Run 25) the fog banks: drifting every frame; their samples by quality (a uniform)
  const fog = useMemo(() => createFog(), [])
  useEffect(() => setFogSteps(water.uFogDrift.value, quality.fogSteps), [water, quality.fogSteps])
  useFrame((_, dt) => {
    const t0 = performance.now()
    fog.dt = dt
    stepFog(fog, water.uFogDrift.value)
    note('world: fog banks', performance.now() - t0)
  })
  // (Run 18) the crystal clusters' soft dark spots on the sand (drifts.js)
  useState(() => setClusters(plan.clusters))
  // every sector's ambient life (wisps, bubbles, motes), registered once
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => addEmitters(ambientEmitters(sectors, plan.clusters, FURNITURE.ruins)), [])
  // (Run 18) the four elements' life (current motes, silt, vent bubbles, heat shimmer and sparks), registered once
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => addEmitters(elementEmitters(propPlan(baseClusters)).map((e) => makeEmitter({ ...e, kind: KIND[e.kind] }))), [])
  // the quality ladder's texture detail (a uniform: no recompile)
  useEffect(() => setTextureDetail(quality.texBias ?? 0), [quality.texBias])
  return (
    <>
      <Player onLock={onLock} />
      <Backdrop water={water} />
      <Sand quality={quality} water={water} sectors={sectors} />
      <Orb quality={quality} />
      <GateColumn quality={quality} water={water} image={image} />
      <BinaryRain quality={quality} water={water} />
      <Rays water={water} />
      <Bits quality={quality} water={water} />
      <Crystals quality={quality} water={water} plan={plan} />
      <Furniture quality={quality} water={water} />
      <Props quality={quality} water={water} clusters={baseClusters} />
      <Critters water={water} progress={progress} />
      <DevDriver />
      <Spider water={water} progress={progress} />
      {/* (Run 25) the sun and the moon over Ring 2, on the game's clock (their light: two fixed slots of their own) */}
      <Sky water={water} />
      <SwitchboardScene sector={byId(SPINE_IDS.switchboard)} sectors={sectors} progress={progress} veiled={veiled} water={water} />
      <PulleyScene sector={byId(SPINE_IDS.A)} progress={progress} veiled={veiled} water={water} />
      <TurntableScene sector={byId(SPINE_IDS.B)} which="B" progress={progress} veiled={veiled} water={water} />
      <TurntableScene sector={byId(SPINE_IDS.C)} which="C" progress={progress} veiled={veiled} water={water} />
      {MIRRORS.filter(hasKit).map((k) => (
        <BranchScene key={k} stop={k} sector={byId(BRANCH_IDS[k])} progress={progress} veiled={veiled} water={water} />
      ))}
      <Prism progress={progress} water={water} />
      <Receiver progress={progress} veiled={veiled} water={water} />
      {RELAYS.map((r) => (
        <Relay key={r.id} relay={r} progress={progress} veiled={veiled} water={water} />
      ))}
      <GateBands progress={progress} veiled={veiled} />
      <FinaleScene which="cradle" progress={progress} veiled={veiled} water={water} />
      <FinaleScene which="processor" progress={progress} veiled={veiled} water={water} />
      <FinaleScene which="runStone" progress={progress} veiled={veiled} water={water} />
      <FinaleScene which="wingStone" progress={progress} veiled={veiled} water={water} />
      <FinaleScene which="workbench" progress={progress} veiled={veiled} water={water} />
      {/* the sector gates: their walls of light and their gate machines */}
      <Fences progress={progress} water={water} />
      {FENCED.map((k) => (
        <FinaleScene key={`fence ${k}`} which={`fence:${k}`} progress={progress} veiled={veiled} water={water} />
      ))}
      <Finale progress={progress} water={water} />
      <Holograms sectors={sectors} progress={progress} near={near} veiled={veiled} water={water} />
      <Surges sectors={sectors} water={water} />
      <Laser progress={progress} water={water} />
      <Particles quality={quality} water={water} />
      <Lights />
      <Interact />
      <Post quality={quality} />
      <SectorLod sectors={sectors} onNear={setNear} />
      <WarmUp water={water} compiled={compiled} onCompiled={onCompiled} />
      <DrawSize />
    </>
  )
}

// Which sectors are near enough for detail (sectors/nearby.js), four times
// a second: kept in live.near for the frame meter, and handed to the
// holograms (a new set only when it really changes). Also where you are for
// the progress: stepping into a new sector opens it; walking into its
// hologram (its middle) turns it solid. (Run 29) Garbage free: the near
// lists are kept and refilled, which sectors are near is one number (a bit
// a sector), and a new Set is made only when that changes.
const BIT = Array.from({ length: 40 }, (_, i) => 2 ** i)
function SectorLod({ sectors, onNear }) {
  const next = useRef(0)
  const last = useRef(-1)
  const near = useMemo(() => ({ full: [], cheap: [] }), [])
  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (t < next.current && next.current - t < 1) return // (the second test: the clock was wrapped back)
    next.current = t + 0.25
    near.full.length = 0
    near.cheap.length = 0
    let key = 0
    for (let i = 0; i < sectors.length; i++) {
      const s = sectors[i]
      const d = detailOf(s, live.x, live.z)
      if (d === 'none') continue
      near[d].push(s.id)
      key += BIT[s.id]
    }
    live.near = near
    if (key !== last.current) {
      last.current = key
      onNear(new Set([...near.full, ...near.cheap]))
    }
    const id = sectorIdAt(live.x, live.z)
    const st = id ? getProgress().sectors[id] : null
    if (!st || st.state === 'locked') return
    if (st.state === 'new') updateProgress((p) => visit(p, id))
    let s = null
    for (let i = 0; i < sectors.length && !s; i++) if (sectors[i].id === id) s = sectors[i]
    const mid = middleOfSector(id) ?? s.center // (Take Away's machine stands off its sector's middle)
    if (!st.solid && s.ring > 0 && Math.hypot(live.x - mid.x, live.z - mid.z) < config.hologram.enterRadius) updateProgress((p) => makeSolid(p, id))
  })
  return null
}

// The warm-up: one hidden copy of each shared material kind, so their
// shaders are built under the black even when no such thing is near yet
// (and so the GPU keeps them: these copies never go away). Then (Run 21:
// engine/warmup.js) EVERYTHING mounted is compiled, hidden or not (three's
// own compile skips what is hidden: the fences, the gate machines, the
// props' kinds...), every texture the
// materials hold and every skeleton's bone texture is uploaded, and it is
// all drawn once, culling off, before the first frame is drawn: nothing
// compiles or uploads after the black lifts (the frame meter's late guard counts it).
// The big map's shaded hills (40,000 heights) are worked out here too.
function WarmUp({ water, compiled, onCompiled }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const group = useRef()
  const box = useMemo(() => new BoxGeometry(0.2, 0.2, 0.2), [])
  const mats = useMemo(() => [holoMaterial(water, '#ffffff'), solidMaterial(water, '#ffffff'), beamMaterial(water, 0, '#ffffff', 1, 1, 1), laserMaterial(water), mirrorMaterial(water), noteMaterial(water), ...propsWarmUp(water), ...switchboardWarmUp(water)], [water])
  useEffect(() => {
    let gone = false
    let w = null
    const finish = () => {
      if (gone) return
      try {
        w?.draw() // everything once, under the black
      } finally {
        w?.restore()
        onCompiled()
      }
    }
    try {
      hillsPicture() // (Run 21) the big map's hills, now rather than at its first open
      uploadAssets(gl) // every texture to the GPU now, before anything is drawn
      w = warmScene(gl, scene, camera, shaderName)
      // (Run 34) never longer than config.start.guard.compileSeconds: three's compileAsync polls every program until it
      // says it is ready, and with the 3D context lost it never does (WebGLRenderer.js checkMaterialsReady)
      startStep('the shaders', timed(w.promise, limitMs('compileSeconds'), null, 'the shaders')).then(finish, finish)
      // (Run 26) a program ever built late is named by the material drawing with it (rare: only then is the scene walked)
      late.nameOf = (prog) => {
        let name = ''
        scene.traverse((o) => {
          if (name || !o.material) return
          for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (!name && gl.properties.get(m).currentProgram === prog) name = shaderName(m)
        })
        return name
      }
    } catch {
      finish()
    }
    return () => {
      gone = true
      w?.restore()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const drawn = useRef(0)
  useFrame(() => {
    if (compiled) drawn.current++
    if (group.current) group.current.visible = drawn.current < 4
  })
  // under the sand: drawn during the warm-up frames, never seen
  return (
    <group ref={group} position={[0, -3, 0]}>
      {mats.map((m, i) => (
        <mesh key={i} geometry={box} material={m} frustumCulled={false} />
      ))}
    </group>
  )
}

// The fixed lights (lights.js): every frame the nearest lit lanterns go
// into the shaders' few light slots, flickering (never a changing light count).
function Lights() {
  useFrame((state, dt) => {
    const t0 = performance.now()
    lanterns.now = state.clock.elapsedTime
    LIGHT_UNIFORMS.uWorldTime.value = state.clock.elapsedTime
    lanterns.camX = state.camera.position.x
    lanterns.camZ = state.camera.position.z
    stepLights(lanterns)
    // (Run 18) the nearest footprints into the sand's slots (the drifts, the contact shadows)
    contact.camX = lanterns.camX
    contact.camZ = lanterns.camZ
    contact.dt = dt
    stepContact(contact)
    note('world: lights', performance.now() - t0)
  })
  return null
}

// The world's real drawn size, for the frame meter.
function DrawSize() {
  const size = useThree((s) => s.size)
  const dpr = useThree((s) => s.viewport.dpr)
  useEffect(() => {
    pace.drawW = Math.round(size.width * dpr)
    pace.drawH = Math.round(size.height * dpr)
  }, [size, dpr])
  return null
}

// (Run 23) the dev tools: the cheat button's click script and "play the whole game", stepped on the frame loop's beat
// (Run 27: only while the dev switch is on and its chunk has loaded: devState.step is the dev chunk's own; nothing otherwise)
function DevDriver() {
  useFrame((_, dt) => {
    if (devState.on && devState.step) devState.step(dt)
  })
  return null
}
