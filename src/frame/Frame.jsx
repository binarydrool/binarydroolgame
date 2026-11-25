import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import { TextureLoader } from 'three'
import config from '../game.config.js'
import FrameDriver from '../engine/FrameDriver.jsx'
import ContextWatch from '../engine/ContextWatch.jsx'
import { CAMERA_FOV, CAMERA_Z, LayerContext, PortalContext, computeLayout, overscanFor, usePortal } from './layout.js'
import { glide, paintBox, paintToScreen } from '../opening/align.js'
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
// full window. The man is the button: his click area follows his real shape
// (the cutout picture's see-through pixels). A soft "click him" sits nearby.
// During the glide the 3D world (World.jsx) zooms and melts this whole
// wrapper away (glide.frameEl), so it stays lined up with the 3D gate.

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

// The man's shape, for clicks: his cutout's see-through-ness, a third of
// full size (plenty for a mouse), loaded once.
function useManMask() {
  const [mask, setMask] = useState(null)
  useEffect(() => {
    const img = new Image()
    img.onload = () => {
      const n = Math.round(img.naturalWidth / 3)
      const c = document.createElement('canvas')
      c.width = c.height = n
      const g = c.getContext('2d', { willReadFrequently: true })
      g.drawImage(img, 0, 0, n, n)
      const d = g.getImageData(0, 0, n, n).data
      const a = new Uint8Array(n * n)
      for (let i = 0; i < n * n; i++) a[i] = d[i * 4 + 3]
      setMask({ n, a })
    }
    img.src = figureUrl
  }, [])
  return mask
}

function hitsMan(mask, box, x, y) {
  if (!mask) return false
  const { n, a } = mask
  const o = config.opening
  const px = ((x - box.left) / box.W) * n
  const py = ((y - box.top) / box.H) * n
  const pad = Math.max(1, Math.round((o.clickPadding / 100) * n))
  const need = o.clickAlpha * 255
  for (let j = -pad; j <= pad; j++) {
    for (let i = -pad; i <= pad; i++) {
      if (i * i + j * j > pad * pad) continue
      const u = Math.round(px + i)
      const v = Math.round(py + j)
      if (u < 0 || v < 0 || u >= n || v >= n) continue
      if (a[v * n + u] >= need) return true
    }
  }
  return false
}

export default function Frame({ level, quality, running, primary, onSlow, onReady, onStart, gliding }) {
  const wrap = useRef(null)
  const manHover = useRef(0)
  const [ready, setReady] = useState(false)
  const [hover, setHover] = useState(false)
  const [hintOn, setHintOn] = useState(false)
  const [vp, setVp] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }))
  const mask = useManMask()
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

  // the hint fades in a moment after the painting is up
  useEffect(() => {
    if (!ready) return
    const id = setTimeout(() => setHintOn(true), config.opening.hintDelay * 1000)
    return () => clearTimeout(id)
  }, [ready])

  const onMove = (e) => {
    if (gliding) return
    const h = hitsMan(mask, box, e.clientX, e.clientY)
    if (h !== hover) setHover(h)
  }
  const onClick = (e) => {
    if (gliding) return
    if (hitsMan(mask, box, e.clientX, e.clientY)) onStart()
  }
  // keyboard: Enter or Space also steps in (the man is the page's one button)
  useEffect(() => {
    const onKey = (e) => {
      if (gliding || e.repeat) return
      if (e.key === 'Enter' || e.key === ' ') onStart()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [gliding, onStart])

  // his rim light warms up while the mouse is over him (eased in the layer)
  useEffect(() => {
    manHover.current = hover && !gliding ? config.opening.hoverGlow : 0
  }, [hover, gliding])

  const [hx, hy] = paintToScreen(box, config.opening.hintAt.x, config.opening.hintAt.y)
  const hintSize = Math.max(14, box.W * 0.0125)

  return (
    <div
      ref={wrap}
      className={`frame ${hover && !gliding ? 'is-hover' : ''}`}
      onPointerMove={onMove}
      onClick={onClick}
      role="button"
      aria-label="The man at the gate. Click him to step in."
    >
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
        dpr={[1, Math.min(config.performance.maxPixelRatio, quality.pixelRatio)]}
        camera={{ position: [0, 0, CAMERA_Z], fov: CAMERA_FOV, near: 0.05, far: 100 }}
        gl={{ antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }}
        onCreated={({ gl }) => gl.setClearColor('#010a0f')}
      >
        <ContextWatch onLost={onLost} />
        <FrameDriver running={running} primary={primary} name="frame" level={level} onSlow={onSlow} />
        <Suspense fallback={null}>
          <FrameWorld quality={quality} onReady={sceneReady} manHover={manHover} />
        </Suspense>
      </Canvas>
      <div
        className={`frame-hint ${hintOn && !gliding ? 'is-in' : ''} ${hover ? 'is-hover' : ''}`}
        style={{ left: hx, top: hy, fontSize: hintSize }}
        aria-hidden="true"
      >
        {config.opening.hint}
      </div>
    </div>
  )
}

// Everything inside the painted frame's canvas.
function FrameWorld({ quality, onReady, manHover }) {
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
      manHover,
    }),
    [quality, lay, layout, image, figure, parallax, manHover],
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
