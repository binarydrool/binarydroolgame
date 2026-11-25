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

// THE 3D WORLD (Milestone 1: the area around the Gate). It sits under the
// painted frame from the start, draws a few frames to get ready, then waits
// until the man is clicked. Draw order (renderOrder): water backdrop, sand,
// orb, gate column, the man (glide only), binary, rays, floating bits.
export default function World({ level, quality, running, primary, onSlow, onReady, onGlideDone, onLock }) {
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
      <FrameDriver running={running} primary={primary} name="world" level={level} onSlow={onSlow} />
      <Suspense fallback={null}>
        <Scene quality={quality} onReady={onReady} onGlideDone={onGlideDone} onLock={onLock} />
      </Suspense>
    </Canvas>
  )
}

function Scene({ quality, onReady, onGlideDone, onLock }) {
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
      <Sand quality={quality} water={water} />
      <Orb quality={quality} />
      <GateColumn quality={quality} water={water} image={image} />
      <Man water={water} figure={figure} />
      <BinaryRain quality={quality} water={water} />
      <Rays water={water} />
      <Bits quality={quality} water={water} />
      <Post quality={quality} />
    </>
  )
}
