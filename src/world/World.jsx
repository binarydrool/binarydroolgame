import { Suspense, useMemo, useRef } from 'react'
import { Canvas, useFrame, useLoader } from '@react-three/fiber'
import { TextureLoader } from 'three'
import config from '../game.config.js'
import FrameDriver from '../engine/FrameDriver.jsx'
import ContextWatch from '../engine/ContextWatch.jsx'
import cleanUrl from '../assets/clean-desktop.jpg'
import figureUrl from '../assets/figure-desktop.png'
import { makeWaterUniforms } from './shaders.js'
import Backdrop from './Backdrop.jsx'
import Sand from './Sand.jsx'
import Orb from './Orb.jsx'
import GateColumn from './GateColumn.jsx'
import Man from './Man.jsx'
import BinaryRain from './BinaryRain.jsx'
import Rays from './Rays.jsx'
import Bits from './Bits.jsx'
import Post from './Post.jsx'
import Player from './Player.jsx'
import { detailOf } from '../sectors/nearby.js'
import { live } from '../engine/live.js'

// THE 3D WORLD: the whole disc (the Gate area and the 4 rings of sectors).
// It sits under the painted frame from the start, draws a few frames to get
// ready, then rests until the glide starts. Draw order (renderOrder): water
// backdrop, sand (with the sector seams and looks), orb, gate column, the
// man (glide only), binary, rays, floating bits.
export default function World({ quality, sectors, running, onReady, onGlideDone, onLock }) {
  return (
    <Canvas
      className="world-canvas"
      linear
      flat
      frameloop="never"
      dpr={[1, Math.min(config.performance.maxPixelRatio, quality.pixelRatio)]}
      camera={{ position: [0, config.player.eyeHeight, config.player.startDistance], fov: config.opening.endFov, near: 0.05, far: 400 }}
      gl={{ antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }}
      onCreated={({ gl }) => gl.setClearColor(config.world.water.bottom)}
    >
      <ContextWatch />
      <FrameDriver running={running} />
      <Suspense fallback={null}>
        <Scene quality={quality} sectors={sectors} onReady={onReady} onGlideDone={onGlideDone} onLock={onLock} />
      </Suspense>
    </Canvas>
  )
}

function Scene({ quality, sectors, onReady, onGlideDone, onLock }) {
  const [image, figure] = useLoader(TextureLoader, [cleanUrl, figureUrl])
  const water = useMemo(() => makeWaterUniforms(), [])
  // ready once a couple of real frames are drawn (shaders compiled)
  const frames = useRef(0)
  useFrame(() => {
    if (++frames.current === 2) onReady?.()
  })
  return (
    <>
      <Player onGlideDone={onGlideDone} onLock={onLock} />
      <Backdrop water={water} />
      <Sand quality={quality} water={water} sectors={sectors} />
      <Orb quality={quality} />
      <GateColumn quality={quality} water={water} image={image} />
      <Man water={water} figure={figure} />
      <BinaryRain quality={quality} water={water} />
      <Rays water={water} />
      <Bits quality={quality} water={water} />
      <Post quality={quality} />
      <SectorLod sectors={sectors} />
    </>
  )
}

// Which sectors are near enough for detail (sectors/nearby.js), four times
// a second. Kept in live.near for the ?perf meter and for M3's holograms.
function SectorLod({ sectors }) {
  const next = useRef(0)
  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (t < next.current && next.current - t < 1) return // (the second test: the clock was wrapped back)
    next.current = t + 0.25
    const near = { full: [], cheap: [] }
    for (const s of sectors) {
      const d = detailOf(s, live.x, live.z)
      if (d !== 'none') near[d].push(s.id)
    }
    live.near = near
  })
  return null
}
