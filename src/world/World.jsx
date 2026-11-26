import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import { BoxGeometry, TextureLoader } from 'three'
import config from '../game.config.js'
import FrameDriver from '../engine/FrameDriver.jsx'
import ContextWatch from '../engine/ContextWatch.jsx'
import { GL_OPTIONS } from '../engine/gpu.js'
import { pace } from '../engine/loop.js'
import cleanUrl from '../assets/clean-desktop.jpg'
import { makeWaterUniforms } from './shaders.js'
import Backdrop from './Backdrop.jsx'
import Sand from './Sand.jsx'
import Orb from './Orb.jsx'
import GateColumn from './GateColumn.jsx'
// the man (and the glTF loader) load as their own chunk, in parallel, under the black
const ManModel = lazy(() => import('./ManModel.jsx'))
import BinaryRain from './BinaryRain.jsx'
import Rays from './Rays.jsx'
import Bits from './Bits.jsx'
import Post from './Post.jsx'
import Player from './Player.jsx'
import Holograms from './Holograms.jsx'
import SwitchboardScene from './SwitchboardScene.jsx'
import Laser, { laserMaterial } from './Laser.jsx'
import Interact from './Interact.jsx'
import { beamMaterial, holoMaterial, shared, solidMaterial } from './materials.js'
import { switchboardWarmUp } from './switchboardMaterials.js'
import { detailOf } from '../sectors/nearby.js'
import { sectorIdAt } from '../sectors/geometry.js'
import { makeSolid, visit } from '../progress/progress.js'
import { getProgress, updateProgress } from '../progress/store.js'
import { live } from '../engine/live.js'

// THE 3D WORLD: the whole disc (the Gate area and the 4 rings of sectors).
// It sits under the painted frame from the start. Before anything is drawn
// every shader is built (compileAsync: the whole world, the far sectors'
// holograms, the Switchboard's panel, levers, orb, cables and surge, the
// laser, the man and the glow pass), then a few hidden warm-up frames
// are drawn, all while the painting is still up, so nothing compiles after
// the glide. Only then is it "ready" (the auto start waits for that).
// The draw resolution comes from the quality ladder (scale: device pixels
// per CSS pixel). Draw order (renderOrder): water backdrop, sand (with the
// sector seams and looks), orb, lighthouse beam, gate column, the man
// (only in the opening: ManModel.jsx), binary, rays, holograms, the laser,
// floating bits. You are first person (Player.jsx).
export default function World({ quality, scale, sectors, progress, veiled, running, onReady, onGlideDone, onLock }) {
  const [compiled, setCompiled] = useState(false)
  return (
    <Canvas
      className="world-canvas"
      linear
      flat
      frameloop="never"
      dpr={scale}
      camera={{ position: [0, config.player.eyeHeight, config.player.startDistance], fov: config.opening.endFov, near: 0.05, far: 400 }}
      gl={GL_OPTIONS}
      onCreated={({ gl }) => gl.setClearColor(config.world.water.bottom)}
    >
      <ContextWatch />
      <FrameDriver running={running && compiled} name="world" />
      <Suspense fallback={null}>
        <Scene quality={quality} sectors={sectors} progress={progress} veiled={veiled} compiled={compiled} onCompiled={() => setCompiled(true)} onReady={onReady} onGlideDone={onGlideDone} onLock={onLock} />
      </Suspense>
    </Canvas>
  )
}

function Scene({ quality, sectors, progress, veiled, compiled, onCompiled, onReady, onGlideDone, onLock }) {
  const image = useLoader(TextureLoader, cleanUrl)
  const water = useMemo(() => makeWaterUniforms(), [])
  const [near, setNear] = useState(() => new Set())
  // ready once everything is compiled and a few real frames are drawn
  const frames = useRef(0)
  useFrame((state) => {
    shared.uTime.value = state.clock.elapsedTime
    if (compiled && ++frames.current === 3) onReady?.()
  })
  const switchboard = sectors.find((s) => s.level === 1 && s.ring > 0)
  return (
    <>
      <Player onGlideDone={onGlideDone} onLock={onLock} />
      <Backdrop water={water} />
      <Sand quality={quality} water={water} sectors={sectors} />
      <Orb quality={quality} />
      <GateColumn quality={quality} water={water} image={image} />
      <ManModel water={water} />
      <BinaryRain quality={quality} water={water} />
      <Rays water={water} />
      <Bits quality={quality} water={water} />
      <SwitchboardScene sector={switchboard} sectors={sectors} progress={progress} water={water} />
      <Holograms sectors={sectors} progress={progress} near={near} veiled={veiled} water={water} />
      <Laser water={water} />
      <Interact />
      <Post quality={quality} />
      <SectorLod sectors={sectors} onNear={setNear} />
      <WarmUp water={water} compiled={compiled} onCompiled={onCompiled} />
      <DrawSize />
    </>
  )
}

// Which sectors are near enough for detail (sectors/nearby.js), four times
// a second: kept in live.near for ?perf, and handed to the holograms (a new
// set only when it really changes). Also where you are for the progress:
// stepping into a new sector opens it; walking into its hologram (its
// middle) turns it solid.
function SectorLod({ sectors, onNear }) {
  const next = useRef(0)
  const last = useRef('')
  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (t < next.current && next.current - t < 1) return // (the second test: the clock was wrapped back)
    next.current = t + 0.25
    const n = { full: [], cheap: [] }
    for (const s of sectors) {
      const d = detailOf(s, live.x, live.z)
      if (d !== 'none') n[d].push(s.id)
    }
    live.near = n
    const key = [...n.full, ...n.cheap].sort((a, b) => a - b).join(',')
    if (key !== last.current) {
      last.current = key
      onNear(new Set([...n.full, ...n.cheap]))
    }
    const id = sectorIdAt(live.x, live.z)
    const st = id ? getProgress().sectors[id] : null
    if (!st || st.state === 'locked') return
    if (st.state === 'new') updateProgress((p) => visit(p, id))
    const s = sectors.find((x) => x.id === id)
    if (!st.solid && s.ring > 0 && Math.hypot(live.x - s.center.x, live.z - s.center.z) < config.hologram.enterRadius) updateProgress((p) => makeSolid(p, id))
  })
  return null
}

// The warm-up: one hidden copy of each shared material kind, so their
// shaders are built under the painting even when no such thing is near yet
// (and so the GPU keeps them: these copies never go away). Then every
// shader in the scene is compiled (in the background where the browser can)
// before the first frame is drawn.
function WarmUp({ water, compiled, onCompiled }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const group = useRef()
  const box = useMemo(() => new BoxGeometry(0.2, 0.2, 0.2), [])
  const mats = useMemo(() => [holoMaterial(water, '#ffffff'), solidMaterial(water, '#ffffff'), beamMaterial(water, 0, '#ffffff', 1, 1, 1), laserMaterial(water), ...switchboardWarmUp(water)], [water])
  useEffect(() => {
    let gone = false
    const finish = () => {
      if (!gone) onCompiled()
    }
    try {
      const p = gl.compileAsync ? gl.compileAsync(scene, camera) : (gl.compile(scene, camera), Promise.resolve())
      p.then(finish, finish)
    } catch {
      finish()
    }
    return () => {
      gone = true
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

// The world's real drawn size, for ?perf.
function DrawSize() {
  const size = useThree((s) => s.size)
  const dpr = useThree((s) => s.viewport.dpr)
  useEffect(() => {
    pace.drawW = Math.round(size.width * dpr)
    pace.drawH = Math.round(size.height * dpr)
  }, [size, dpr])
  return null
}
