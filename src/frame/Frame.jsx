import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import { TextureLoader } from 'three'
import config from '../game.config.js'
import FrameDriver from '../engine/FrameDriver.jsx'
import { GL_OPTIONS } from '../engine/gpu.js'
import ContextWatch from '../engine/ContextWatch.jsx'
import { CAMERA_FOV, CAMERA_Z, LayerContext, PortalContext, computeLayout, overscanFor, usePortal } from './layout.js'
import { glide, paintBox } from '../opening/align.js'
import cleanUrl from '../assets/clean-desktop.jpg'
import figureUrl from '../assets/figure-desktop.png'
import Scene from './layers/Scene.jsx'
import GateSky from './layers/GateSky.jsx'
import GateEdges from './layers/GateEdges.jsx'
import BinaryColumns from './layers/BinaryColumns.jsx'
import Orb from './layers/Orb.jsx'
import Figure from './layers/Figure.jsx'
import Sparkles from './layers/Sparkles.jsx'
import Finish from './layers/Finish.jsx'

// THE PAINTED FRAME: the portal from binarydrool.com in its finished state
// (the same art and live layers, copied into src/frame/ from artifacts/), drawn
// full window. It holds while the 3D world gets ready underneath, then the
// glide starts on its own (App.jsx). During the glide the 3D world
// (World.jsx) zooms and melts this whole wrapper away (glide.frameEl), so it
// stays lined up with the 3D gate.

// Layers, back to front (the portal's order, minus the opening's extras).
const LAYERS = [
  ['scene', Scene],
  ['gateSky', GateSky],
  ['gateEdges', GateEdges],
  ['binaryColumns', BinaryColumns],
  ['orb', Orb],
  ['figure', Figure],
  ['sparkles', Sparkles],
  ['finish', Finish],
]
// these never slide with the mouse: the painting, the man and the orb
const PINNED = new Set(['scene', 'figure', 'orb'])

// What the copied portal layers read as "config": the frame's knobs, with
// the opening switched off (an empty intro = every opening beat is done).
const FRAME_CONFIG = { ...config.frame, intro: {}, performance: config.performance, reducedMotion: { parallax: true, timeScale: 1 } }

// After the glide it sleeps (asleep: hidden, never drawn) until App lets it go.
export default function Frame({ quality, scale, running, asleep, onReady }) {
  const wrap = useRef(null)
  const [ready, setReady] = useState(false)
  const [vp, setVp] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }))
  const box = useMemo(() => paintBox(vp.w, vp.h), [vp])

  useEffect(() => {
    glide.frameEl = wrap.current
    const onResize = () => setVp({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      if (glide.frameEl === wrap.current) glide.frameEl = null
    }
  }, [])

  // the 3D context dropped out: hide the canvas, the still picture under it shows
  const onLost = useCallback(() => setReady(false), [])
  const sceneReady = useCallback(() => {
    setReady(true)
    onReady?.()
  }, [onReady])

  return (
    <div ref={wrap} className={`frame ${asleep ? 'is-asleep' : ''}`} aria-label="The painted gate. The way in opens on its own.">
      <div className="frame-poster" style={{ left: box.left, top: box.top, width: box.W, height: box.H }}>
        <img src={cleanUrl} alt="" draggable="false" />
        <img src={figureUrl} alt="" draggable="false" />
        <span className="frame-poster-shade" />
      </div>
      <Canvas
        className={`frame-canvas ${ready ? 'is-in' : ''}`}
        linear
        flat
        frameloop="never"
        dpr={scale}
        camera={{ position: [0, 0, CAMERA_Z], fov: CAMERA_FOV, near: 0.05, far: 100 }}
        gl={GL_OPTIONS}
        onCreated={({ gl }) => gl.setClearColor('#010a0f')}
      >
        <ContextWatch onLost={onLost} />
        <FrameDriver running={running} />
        <Suspense fallback={null}>
          <FrameWorld quality={quality} onReady={sceneReady} />
        </Suspense>
      </Canvas>
    </div>
  )
}

// Everything inside the painted frame's canvas.
function FrameWorld({ quality, onReady }) {
  const lay = FRAME_CONFIG.layout
  const [image, figure] = useLoader(TextureLoader, [cleanUrl, figureUrl])
  const size = useThree((s) => s.size)
  const imgAspect = image.image.width / image.image.height
  const overscan = overscanFor(FRAME_CONFIG, false)
  const layout = useMemo(() => computeLayout(size.width / size.height, imgAspect, lay.focus, overscan), [size.width, size.height, imgAspect, lay, overscan])
  const parallax = useParallax(FRAME_CONFIG.parallax.on)

  // ready once a few real frames are drawn (shaders compiled)
  const frames = useRef(0)
  useFrame(() => {
    if (++frames.current === 4) onReady()
  })

  const ctx = useMemo(
    () => ({
      config: FRAME_CONFIG,
      device: { art: 'desktop', low: false, reducedMotion: false },
      quality,
      lay,
      layout,
      textures: { image, figure },
      timeScale: 1,
      parallax,
      entering: false,
      intro: { current: { skip: true } },
      camZoom: { current: 1 },
    }),
    [quality, lay, layout, image, figure, parallax],
  )

  return (
    <PortalContext.Provider value={ctx}>
      {LAYERS.map(([key, Layer], i) => {
        const settings = FRAME_CONFIG[key] ?? {}
        if (settings.on === false) return null
        return (
          <LayerContext.Provider key={key} value={{ order: i * 10, settings }}>
            <ParallaxGroup depth={PINNED.has(key) ? 0 : (settings.depth ?? 0.5)}>
              <Layer />
            </ParallaxGroup>
          </LayerContext.Provider>
        )
      })}
    </PortalContext.Provider>
  )
}

function ParallaxGroup({ depth, children }) {
  const ref = useRef()
  const { parallax, layout } = usePortal()
  useFrame(() => {
    if (!depth) return
    const k = (FRAME_CONFIG.parallax.amount / 100) * layout.W * depth
    ref.current.position.set(parallax.current.x * k, 0, 0)
  })
  return <group ref={ref}>{children}</group>
}

// The mouse → a smoothed -1..1 offset (layers slide a little). It holds
// still once the glide starts, so the painting stays lined up.
function useParallax(on) {
  const value = useRef({ x: 0, y: 0 })
  const target = useRef({ x: 0, y: 0 })
  useEffect(() => {
    if (!on) return
    const clamp = (v) => Math.max(-1, Math.min(1, v))
    const onMove = (e) => {
      if (glide.phase !== 'frame') return
      target.current.x = clamp((e.clientX / window.innerWidth) * 2 - 1)
      target.current.y = clamp((e.clientY / window.innerHeight) * 2 - 1)
    }
    window.addEventListener('pointermove', onMove)
    return () => window.removeEventListener('pointermove', onMove)
  }, [on])
  useFrame((_, dt) => {
    const k = 1 - Math.pow(1 - FRAME_CONFIG.parallax.smoothing, dt * 60)
    value.current.x += (target.current.x - value.current.x) * k
    value.current.y += (target.current.y - value.current.y) * k
  })
  return value
}
