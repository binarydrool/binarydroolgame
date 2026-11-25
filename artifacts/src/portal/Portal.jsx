import { Component, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, advance, useFrame, useLoader, useStore, useThree } from '@react-three/fiber'
import { TextureLoader, Vector3 } from 'three'
import config from './portal.config.js'
import { layers } from './layers/index.js'
import { CAMERA_FOV, CAMERA_Z, LayerContext, PortalContext, computeLayout, overscanFor, pixelBox, usePortal, introTime, introEnd, introPlan, cameraZoomAt } from './layout.js'
import { useDevice, webglAvailable } from './device.js'
import { LEVELS, levelSettings, startLevel, stats } from './quality.js'
import StaticPortal from './StaticPortal.jsx'
import OrbLabel from './OrbLabel.jsx'
import './portal.css'

const POSTER_FADE = 1.2 // seconds: black → still picture (only when 3D fails or is slow)
const LIVE_FADE = 1.6 // seconds: still picture → live scene (only after a slow start)
const SKIP_FADE = 0.6 // seconds: black → live loop when the opening is skipped (Back from the store)
const REBUILD_WAIT = 2.5 // seconds: after a lost 3D context, rebuild the scene this soon even if the browser doesn't hand it back
const MAX_REBUILDS = 3 // after this many lost contexts in one visit, settle on the still version

// When the HTML words do their part of the opening (ms after it starts).
// The block's fade-out and the arrow's arrival have NO timers of their own:
// the 3D orb calls cue.onBlockOut the frame the line fires, and cue.onArrive
// the frame the quiet beat after the last bit's landing is over (Orb.jsx),
// so they always stay with the scene however the opening is retimed.
// (fallbackAt is only a safety net, well after that, in case the 3D scene
// stops drawing.)
function introTimeline(cue) {
  const ic = config.intro
  const sp = ic.speed > 0 ? ic.speed : 1
  const ms = (sec) => (sec / sp) * 1000
  const P = introPlan(ic)
  return {
    blockAt: ms(ic.block?.start ?? 0), // the first thing on screen
    blockIn: (ic.block?.length ?? 0.5) / sp, // how long it takes to fade in
    lockFrom: ms(P.lockFrom), // the block's bits start locking in...
    lockTo: ms(P.lockTo), // ...and are all locked here (then it holds, then fades out)
    blockOut: P.fadeOut / sp, // the block fading out completely
    arrowIn: P.arrowLength / sp, // the up arrow fading into the empty orb
    fallbackAt: ms(P.arrowAt + 3),
    cue,
  }
}

// The landing page: a 3D canvas that stacks the layers listed in
// layers/index.js (back to front), plus the gold-white flash on enter.
//
// Opening: the canvas starts black and the scene builds itself up live
// (config.intro). It's skipped (straight to the live loop) when coming Back
// from the store, and "reduce motion" gets a simple fade instead. The still
// picture only shows if 3D fails, or if the scene isn't drawing within
// intro.fallbackSeconds; then the live scene fades over it once it's ready.
export default function Portal({ onEnter, onEntering, skipIntro = false }) {
  const device = useDevice()
  const [entering, setEntering] = useState(false)
  const [sceneReady, setSceneReady] = useState(false) // live scene has drawn its first frames
  const [slow, setSlow] = useState(false) // not ready in time: the still picture shows meanwhile
  const [intro, setIntro] = useState(null) // the words' opening timeline (null = no opening)
  const [glFailed, setGlFailed] = useState(() => !webglAvailable())
  const [level, setLevel] = useState(() => startLevel(device))
  // The still picture always sits under the canvas (see Poster). These hide
  // the canvas so it shows instead of black: the 3D context was lost (the
  // GPU dropped it), the scene is being rebuilt after that, or the scene is
  // reloading its pictures (a new screen shape).
  const [lost, setLost] = useState(false)
  const [glKey, setGlKey] = useState(0) // bumped to rebuild the 3D scene from scratch
  const [rebuilding, setRebuilding] = useState(false)
  const [waiting, setWaiting] = useState(false) // the scene's pictures are reloading
  const [settled, setSettled] = useState(false) // the live scene is fully faded in
  const rebuilds = useRef(0)
  const calm = device.reducedMotion
  const ic = config.intro
  // shared with every layer: when the opening started (scene clock), or skip it
  const introRef = useRef({ start: null, skip: !ic?.on || skipIntro || calm, speed: ic?.speed ?? 1, blockOut: false, onBlockOut: null, arrived: false, onArrive: null })
  const readyRef = useRef(false)
  const armed = useRef(false) // the orb can be clicked (after it lights up in the opening)
  const onArm = useCallback(() => (armed.current = true), [])
  // the orb's HTML button lives out here; the 3D orb moves it into place every frame
  const orbEl = useRef(null)
  const orbHover = useRef(0)
  const orbFit = useRef({ d: 6, block: null }) // current word's orb diameter (in base text sizes) + the binary block's size, from OrbLabel
  const onFit = useCallback((v) => Object.assign(orbFit.current, v, { ready: true }), [])
  const t = config.transition

  const enter = useCallback(() => {
    if (entering || (!armed.current && !glFailed)) return
    setEntering(true)
    onEntering?.()
    const total = calm ? t.flashSeconds : t.pushSeconds
    setTimeout(onEnter, total * 1000 + 60)
  }, [entering, calm, onEnter, onEntering, t, glFailed])

  useEffect(() => {
    const onKey = (e) => e.key === 'Enter' && document.activeElement === document.body && enter()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enter])

  // the still picture is only a backup: show it if the live scene is late
  useEffect(() => {
    if (glFailed) return
    const id = setTimeout(() => {
      if (readyRef.current) return
      introRef.current.skip = true
      setSlow(true)
    }, (ic?.fallbackSeconds ?? 4) * 1000)
    return () => clearTimeout(id)
  }, [glFailed, ic])

  const onReady = useCallback(() => {
    // a rebuilt scene (after a lost context): just show it again; the
    // opening and the orb's words carry on as they were
    if (readyRef.current) return setRebuilding(false)
    readyRef.current = true
    setSceneReady(true)
    setIntro(introRef.current.skip ? null : introTimeline(introRef.current))
  }, [])

  // The GPU dropped the 3D context (driver reset, memory pressure, sleep).
  // The canvas hides at once, so the still picture under it shows instead
  // of black. When the browser hands the context back (or after a short
  // wait) the scene is rebuilt from scratch with no opening, and fades in.
  const onLost = useCallback(() => {
    stats.contextLosses++
    setLost(true)
  }, [])
  const rebuild = useCallback(() => {
    introRef.current.skip = true
    rebuilds.current++
    if (rebuilds.current > MAX_REBUILDS) return setGlFailed(true)
    setRebuilding(true)
    setLost(false)
    setGlKey((k) => k + 1)
  }, [])
  useEffect(() => {
    if (!lost) return
    const id = setTimeout(rebuild, REBUILD_WAIT * 1000)
    return () => clearTimeout(id)
  }, [lost, rebuild])

  // once the live scene has faded in, put the still picture under it (it
  // stays hidden until then, so the opening still starts from black)
  useEffect(() => {
    if (!sceneReady) return
    const id = setTimeout(() => setSettled(true), liveFadeRef.current * 1000 + 50)
    return () => clearTimeout(id)
  }, [sceneReady])

  // auto quality: step down one level (never back up during this visit)
  const dropLevel = useCallback(() => {
    if (config.performance.quality !== 'auto') return
    setLevel((l) => LEVELS[Math.min(LEVELS.length - 1, LEVELS.indexOf(l) + 1)])
  }, [])

  const lay = config.layout[device.art]
  const isPhone = device.art === 'phone'
  const flashDelay = calm ? 0 : Math.max(0, t.pushSeconds - t.flashSeconds)
  const q = levelSettings(level)
  const dpr = [1, Math.min(config.performance.maxPixelRatio ?? 1.5, q.pixelRatio ?? 1.5)]
  // the canvas is on from the start (black) when the opening plays; it fades
  // in instead when there's no opening (Back from the store, calm mode) or
  // after a slow start
  const noOpening = introRef.current.skip
  const canvasHidden = ((noOpening || slow) && !sceneReady) || rebuilding
  const canvasGone = lost || (waiting && sceneReady) // hidden at once, no fade
  const liveFade = rebuilds.current ? SKIP_FADE : slow ? LIVE_FADE : calm ? (ic?.calmFadeSeconds ?? 1.2) : noOpening ? SKIP_FADE : 0
  const liveFadeRef = useRef(liveFade)
  liveFadeRef.current = liveFade
  // The still picture under the canvas. During the opening it stays hidden
  // (the opening builds up from black) and slips in once the scene is live.
  // Back from the store it shows at once, so the screen never goes black
  // while the scene gets ready. If 3D fails or is slow it fades in as before.
  const posterIn = glFailed || slow || skipIntro || settled || lost || rebuilding || (waiting && sceneReady)
  const posterFade = glFailed || slow ? POSTER_FADE : 0

  return (
    <main
      className={`portal ${entering ? 'is-entering' : ''}`}
      aria-label="Binary Drool portal"
      style={{ '--poster-fade': `${posterFade}s`, '--live-fade': `${liveFade}s` }}
    >
      {/* the still picture, always under the canvas: the backdrop if 3D
          fails or is slow, and what shows (never black) if the canvas drops out */}
      <Poster
        clean={isPhone ? config.images.cleanPhone : config.images.cleanDesktop}
        figure={isPhone ? config.images.figurePhone : config.images.figureDesktop}
        lay={lay}
        device={device}
        show={posterIn}
      >
        {(box) => glFailed && <StaticPortal box={box} lay={lay} device={device} onEnter={enter} entering={entering} />}
      </Poster>
      {glFailed ? null : (
        <GLBoundary key={glKey} onError={() => setGlFailed(true)}>
          <Canvas
            className={`portal-canvas ${canvasHidden ? 'is-hidden' : ''} ${canvasGone ? 'is-gone' : ''}`}
            linear
            flat
            frameloop="never"
            dpr={dpr}
            camera={{ position: [0, 0, CAMERA_Z], fov: CAMERA_FOV, near: 0.05, far: 100 }}
            gl={{ antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }}
            onCreated={({ gl }) => gl.setClearColor('#010a0f')}
          >
            <FrameDriver level={level} paused={entering ? 'entering' : ''} onSlow={dropLevel} />
            <ContextWatch onLost={onLost} onRestored={rebuild} />
            <Suspense fallback={<Waiting onWait={setWaiting} />}>
              <World
                device={device}
                quality={q}
                entering={entering}
                onEnter={enter}
                onReady={onReady}
                introRef={introRef}
                orbEl={orbEl}
                orbHover={orbHover}
                orbFit={orbFit}
              />
            </Suspense>
          </Canvas>
        </GLBoundary>
      )}
      {!glFailed && sceneReady && config.orb.on !== false && (
        <div ref={orbEl} className={`orb-anchor ${intro ? '' : 'is-fade'}`}>
          <OrbLabel
            onEnter={enter}
            onFit={onFit}
            onArm={onArm}
            intro={intro}
            onHover={(v) => (orbHover.current = v ? 1 : 0)}
            entering={entering}
            calm={calm}
          />
        </div>
      )}
      <div
        className="portal-flash"
        style={{
          background: `radial-gradient(circle at 50% 50%, #ffffff 0%, ${t.flashColor} 45%, #f2c15f 100%)`,
          transitionDuration: `${t.flashSeconds}s`,
          transitionDelay: entering ? `${flashDelay}s` : '0s',
        }}
      />
      <h1 className="sr-only">Binary Drool</h1>
    </main>
  )
}

// Draws the 3D scene ourselves instead of every screen refresh:
//  • at most performance.maxFps frames per second (30 by default)
//  • nothing at all while the browser tab is hidden
//  • watches the real frame rate and asks for lower quality when it sags
function FrameDriver({ level, paused, onSlow }) {
  const get = useThree((s) => s.get)
  const store = useStore()
  const clock = useRef(0) // the scene time of the last frame drawn
  const pausedRef = useRef(paused)
  pausedRef.current = paused
  const graceUntil = useRef(0)

  // after a quality change, give it a few seconds before judging again
  useEffect(() => {
    graceUntil.current = performance.now() + 3000
    stats.level = level
  }, [level])

  useEffect(() => {
    const perf = config.performance
    const maxFps = perf.maxFps > 0 ? perf.maxFps : 1000
    const interval = 1000 / maxFps
    const dropBelow = Math.min(perf.autoDropBelowFps ?? 24, maxFps * 0.8)
    const dropAfter = (perf.autoDropAfterSeconds ?? 2) * 1000
    let raf = 0
    let last = -1
    let sceneTime = 0
    let winStart = 0
    let winFrames = 0
    let slowFor = 0

    const frame = (now) => {
      raf = requestAnimationFrame(frame)
      // 2ms slack so a 60Hz screen reliably gets every other refresh at 30fps
      if (last >= 0 && now - last < interval - 2) return
      const dt = last < 0 ? 0 : Math.min(now - last, 100) / 1000
      last = now
      sceneTime += dt
      clock.current = sceneTime
      advance(sceneTime, true, get())
      stats.frames++

      // frame rate check, once a second
      if (now < graceUntil.current || pausedRef.current) {
        winStart = now
        winFrames = 0
        slowFor = 0
        return
      }
      winFrames++
      if (now - winStart >= 1000) {
        const fps = (winFrames * 1000) / (now - winStart)
        slowFor = fps < dropBelow ? slowFor + (now - winStart) : 0
        winStart = now
        winFrames = 0
        if (slowFor >= dropAfter) {
          slowFor = 0
          graceUntil.current = now + 3000
          onSlow()
        }
      }
    }
    const start = () => {
      if (raf || document.hidden) return
      last = -1
      graceUntil.current = performance.now() + 1500 // the first frames after a pause are never typical
      raf = requestAnimationFrame(frame)
    }
    const stop = () => {
      cancelAnimationFrame(raf)
      raf = 0
    }
    const onVis = () => (document.hidden ? stop() : start())
    document.addEventListener('visibilitychange', onVis)
    stats.running = true
    start()
    return () => {
      stop()
      stats.running = false
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [get, onSlow])

  // A new canvas size or sharpness (a window resize, or auto quality
  // stepping down) wipes the canvas to black. Draw again right away, in the
  // same moment, instead of waiting up to two screen refreshes for the 30 fps
  // beat: that wait is what let a black frame flash on screen.
  useEffect(
    () =>
      store.subscribe((s, prev) => {
        if (!prev || document.hidden) return
        if (s.size.width === prev.size.width && s.size.height === prev.size.height && s.viewport.dpr === prev.viewport.dpr) return
        advance(clock.current, true, s)
      }),
    [store],
  )

  return null
}

// Listens for the browser taking the 3D context away (and giving it back).
// The listeners go when the scene unmounts, before R3F releases the context
// on purpose, so leaving for the store never counts as a loss.
function ContextWatch({ onLost, onRestored }) {
  const gl = useThree((s) => s.gl)
  useEffect(() => {
    const canvas = gl.domElement
    const lost = (e) => {
      e.preventDefault() // tells the browser we want it back
      onLost()
    }
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', onRestored)
    return () => {
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', onRestored)
    }
  }, [gl, onLost, onRestored])
  return null
}

// Shown (inside the canvas) while the scene's pictures load. After the first
// load it hides the canvas, so a reload shows the still picture, not black.
function Waiting({ onWait }) {
  useLayoutEffect(() => {
    onWait(true)
    return () => onWait(false)
  }, [onWait])
  return null
}

// The still picture (clean plate + the man on top, the same two images the
// 3D scene uses, so nothing extra to download), placed exactly where the 3D
// scene draws it. It's always there under the canvas (shown once `show` is
// on): the backdrop if 3D fails, the stand-in while a slow 3D scene gets
// ready, and what shows if the canvas ever drops out.
function Poster({ clean, figure, lay, device, show, children }) {
  const [aspect, setAspect] = useState(null)
  const [loaded, setLoaded] = useState(0)
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight })
  useEffect(() => {
    const onResize = () => setVp({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  const shown = show && aspect && loaded >= 2
  const box = aspect ? pixelBox(vp.w, vp.h, aspect, lay.focus, overscanFor(config, device.reducedMotion)) : null
  return (
    <>
      <div className={`portal-poster ${shown ? 'is-in' : ''}`} style={box ? { left: box.left, top: box.top, width: box.W, height: box.H } : undefined}>
        <img
          src={clean}
          alt=""
          draggable="false"
          onLoad={(e) => {
            setAspect(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)
            setLoaded((n) => n + 1)
          }}
        />
        <img src={figure} alt="" draggable="false" onLoad={() => setLoaded((n) => n + 1)} />
        <span className="portal-poster-shade" />
      </div>
      {box && children(box)}
    </>
  )
}

// Everything inside the 3D canvas.
function World({ device, quality, entering, onEnter, onReady, introRef, orbEl, orbHover, orbFit }) {
  const lay = config.layout[device.art]
  const isPhone = device.art === 'phone'
  // the 3D scene uses the "clean plate" (picture with the man painted out)
  // and draws him separately on his own layer
  const [image, figure] = useLoader(TextureLoader, [
    isPhone ? config.images.cleanPhone : config.images.cleanDesktop,
    isPhone ? config.images.figurePhone : config.images.figureDesktop,
  ])
  const size = useThree((s) => s.size)
  const imgAspect = image.image.width / image.image.height
  const parallaxOn = config.parallax.on && !(device.reducedMotion && !config.reducedMotion.parallax)
  const overscan = overscanFor(config, device.reducedMotion)
  const layout = useMemo(() => computeLayout(size.width / size.height, imgAspect, lay.focus, overscan), [size.width, size.height, imgAspect, lay, overscan])
  // how far the camera is zoomed in (the opening starts close): 1 = normal
  const camZoom = useRef(1)
  const parallax = useParallax(parallaxOn, camZoom)

  // ready once a few real frames are drawn (shaders compiled, no hitch
  // left). The opening's clock starts right then.
  const frames = useRef(0)
  useFrame((state) => {
    if (++frames.current !== 4) return
    if (!introRef.current.skip) introRef.current.start = state.clock.elapsedTime
    onReady()
  })

  const ctx = useMemo(
    () => ({
      config,
      device,
      quality,
      lay,
      layout,
      textures: { image, figure },
      timeScale: device.reducedMotion ? config.reducedMotion.timeScale : 1,
      parallax,
      entering,
      enter: onEnter,
      orbEl,
      orbHover,
      orbFit,
      intro: introRef,
      camZoom,
    }),
    [device, quality, lay, layout, image, figure, parallax, entering, onEnter, orbEl, orbHover, orbFit, introRef],
  )

  return (
    <PortalContext.Provider value={ctx}>
      {/* first, so every layer sees this frame's camera */}
      <CameraDive />
      <group key={device.art}>
      {layers.map(({ name, settingsKey, Component: LayerComponent }, i) => (
        <LayerShell key={name} index={i} settingsKey={settingsKey} LayerComponent={LayerComponent} />
      ))}
      </group>
    </PortalContext.Provider>
  )
}

// Wraps one layer: on/off switch, draw order, and parallax sliding.
// Sideways only: no layer group moves up or down (far layers add their own
// small up/down, see verticalShift). The picture (Scene), the man
// (Figure) and the orb with its words never move at all; the light rays slide on their own (Scene.jsx).
const PINNED = new Set(['scene', 'figure', 'orb']) // the orb, its words and the block never move either
function LayerShell({ index, settingsKey, LayerComponent }) {
  const settings = config[settingsKey] ?? {}
  const { device } = usePortal()
  if (settings.on === false) return null
  if (settingsKey === 'sparkles' && device.reducedMotion && !config.reducedMotion.sparkles) return null
  return (
    <LayerContext.Provider value={{ order: index * 10, settings }}>
      <ParallaxGroup depth={PINNED.has(settingsKey) ? 0 : (settings.depth ?? 0.5)}>
        <LayerComponent />
      </ParallaxGroup>
    </LayerContext.Provider>
  )
}

function ParallaxGroup({ depth, children }) {
  const ref = useRef()
  const { parallax, layout } = usePortal()
  useFrame(() => {
    if (!depth) return
    const k = (config.parallax.amount / 100) * layout.W * depth
    ref.current.position.set(parallax.current.x * k, 0, 0)
  })
  return <group ref={ref}>{children}</group>
}

// Mouse position (desktop) or phone tilt → a smoothed -1..1 offset.
// Calmer while the camera is zoomed in (the opening), so it doesn't swing.
function useParallax(on, camZoom) {
  const value = useRef({ x: 0, y: 0 })
  const smoothed = useRef({ x: 0, y: 0 })
  const target = useRef({ x: 0, y: 0 })
  useEffect(() => {
    if (!on) return
    const clamp = (v) => Math.max(-1, Math.min(1, v))
    const onMove = (e) => {
      if (e.pointerType === 'touch') return
      target.current.x = clamp((e.clientX / window.innerWidth) * 2 - 1)
      target.current.y = clamp((e.clientY / window.innerHeight) * 2 - 1)
    }
    const onTilt = (e) => {
      if (e.gamma == null) return
      target.current.x = clamp(e.gamma / 25)
      target.current.y = clamp((e.beta - 45) / 25)
    }
    let asked = false
    const askTilt = (e) => {
      // iPhones need permission for the tilt sensor, and only after a tap.
      // Don't ask on the orb tap itself (that tap is for entering).
      if (asked || !config.parallax.phoneTilt || e.target?.closest?.('.orb-button')) return
      asked = true
      const DOE = window.DeviceOrientationEvent
      if (DOE?.requestPermission) DOE.requestPermission().then((r) => r === 'granted' && window.addEventListener('deviceorientation', onTilt)).catch(() => {})
    }
    window.addEventListener('pointermove', onMove)
    if (config.parallax.phoneTilt && !window.DeviceOrientationEvent?.requestPermission) window.addEventListener('deviceorientation', onTilt)
    window.addEventListener('pointerdown', askTilt)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('deviceorientation', onTilt)
      window.removeEventListener('pointerdown', askTilt)
    }
  }, [on])
  useFrame((_, dt) => {
    const k = 1 - Math.pow(1 - config.parallax.smoothing, dt * 60)
    const sm = smoothed.current
    sm.x += (target.current.x - sm.x) * k
    sm.y += (target.current.y - sm.y) * k
    const z = Math.max(1, camZoom.current)
    value.current.x = sm.x / z
    value.current.y = sm.y / z
  })
  return value
}

// The opening: the camera holds close on the block while it plays alone,
// then pulls back to the normal view in one slow zoom over the rest of the
// opening (config.intro.camera). It's a pure zoom around one fixed point,
// so nothing slides sideways on its own.
// On enter: the camera dives into the gate, toward the orb.
function CameraDive() {
  const { entering, layout, lay, device, intro, camZoom } = usePortal()
  const camera = useThree((s) => s.camera)
  const start = useRef(null)
  const from = useMemo(() => new Vector3(0, 0, CAMERA_Z), [])
  const to = useMemo(() => {
    const [x, y] = layout.pt(lay.orb.x, lay.orb.y)
    return new Vector3(x, y, CAMERA_Z * (1 - config.transition.pushDepth))
  }, [layout, lay])
  const zc = config.intro?.camera ?? {}
  const Z = Math.max(1, zc.zoom ?? 1)
  // the zoom's fixed point: at full zoom the focus sits dead center
  const anchor = useMemo(() => {
    const [fx, fy] = layout.pt(zc.focus?.x ?? lay.orb.x, zc.focus?.y ?? 67)
    const k = Z > 1.001 ? Z / (Z - 1) : 0
    return [fx * k, fy * k]
  }, [layout, lay, zc.focus?.x, zc.focus?.y, Z])
  const end = useMemo(() => introEnd(config.intro ?? {}), [])
  useFrame((state) => {
    if (!entering || device.reducedMotion) {
      start.current = null
      const it = introTime(intro, state.clock.elapsedTime)
      if (Z > 1.001 && it < end) {
        const zoom = cameraZoomAt(it, config.intro)
        const k = 1 - 1 / zoom
        camera.position.set(anchor[0] * k, anchor[1] * k, CAMERA_Z / zoom)
        camZoom.current = zoom
      } else {
        camera.position.copy(from)
        camZoom.current = 1
      }
      return
    }
    if (start.current === null) start.current = state.clock.elapsedTime
    const p = Math.min(1, (state.clock.elapsedTime - start.current) / config.transition.pushSeconds)
    const e = p * p * p * (p * (p * 6 - 15) + 10) * 0.35 + Math.pow(p, 3) * 0.65 // slow start, rushing finish
    camera.position.lerpVectors(from, to, e)
  })
  return null
}

class GLBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(err) {
    console.warn('Portal 3D scene failed, showing the still version instead.', err)
    this.props.onError?.()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}
