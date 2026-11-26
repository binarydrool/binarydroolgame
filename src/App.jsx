import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import config from './game.config.js'
import Frame from './frame/Frame.jsx'
import World from './world/World.jsx'
import PerfMeter from './engine/PerfMeter.jsx'
import { levelSettings } from './engine/quality.js'
import { after, hold, onStep, pace, rebase, release, startAt } from './engine/loop.js'
import { note } from './engine/busy.js'
import { startStepFor } from './engine/ladder.js'
import { probeGpu } from './engine/gpu.js'
import { live, onReading } from './engine/live.js'
import { DEV } from './engine/dev.js'
import { wakeAudio } from './engine/sound.js'
import { glide, solveStart } from './opening/align.js'
import { applyStates, makeSectors, statesMode } from './sectors/sectors.js'
import { applyProgress } from './progress/progress.js'
import { useProgress, useVeiled } from './progress/store.js'
import { FullMap, LegendMap } from './map/Maps.jsx'
import DevPanel from './DevPanel.jsx'

// The whole page, in three phases:
//  'frame' — the page starts black. Under the black, the live painted frame
//            and the 3D world both load, build every shader and draw a few
//            frames to get ready (the world then rests). Once both are
//            ready, the live painting fades in (opening.fadeInSeconds; no
//            still picture ever shows), and opening.autoStartDelay later the
//            glide starts on its own (a click or any key starts it sooner).
//  'glide' — both draw for about 3 s: the camera glides forward and up into
//            the man's eyes (first person) and the painting melts into the
//            live world, where the 3D man stands right where he was painted
//            and dissolves as the camera reaches him (Player.jsx).
//  'world' — you walk the disc. "click to look around" shows until the
//            first click (browsers lock the mouse only after a click). The
//            legend map sits bottom right; M opens the full map. The painted
//            frame stays asleep (hidden, not drawn) until the tab is hidden,
//            and only then is let go (tearing down a 3D canvas can take a
//            moment: Run 5 stopped doing it when the map opens).
// The quality ladder is held (nothing judged) while loading and through the
// opening, until performance.landSettleSeconds after landing, and while the
// full map is open; the painting keeps the quality it opened with.
// Too small a window shows a note and nothing draws.
//
// At start the GPU is asked for once (gpu.js): its kind picks the quality
// ladder's starting step (weak built-in graphics start at a lower resolution).

const PREVIEW = DEV && typeof location !== 'undefined' ? statesMode(location.search) : 'normal' // ?states previews: dev only
const BASE_SECTORS = makeSectors()

function useTooSmall() {
  const test = () => window.innerWidth < config.performance.minWidth || window.innerHeight < config.performance.minHeight
  const [small, setSmall] = useState(test)
  useEffect(() => {
    const on = () => setSmall(test())
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return small
}

// keys that never count as "start now" (they are only modifiers)
const MODIFIER = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Fn'])

export default function App() {
  const [gpu] = useState(() => {
    const g = probeGpu()
    pace.gpu = g.renderer || 'not reported'
    pace.gpuKind = g.kind
    startAt(startStepFor(pace.ladder, g.kind, config.performance))
    hold('landing') // loading and the opening are never judged
    return g
  })
  const webgl = gpu.webgl
  const [phase, setPhase] = useState('frame')
  const [step, setStep] = useState(pace.step)
  const [frameReady, setFrameReady] = useState(false)
  const [worldReady, setWorldReady] = useState(false)
  const [wantIn, setWantIn] = useState(false) // start the glide as soon as the world is ready
  const [locked, setLocked] = useState(false)
  const [everLocked, setEverLocked] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)
  const [frameGone, setFrameGone] = useState(false)
  const shown = frameReady && worldReady // the live painting fades in from black
  const progress = useProgress()
  const veiled = useVeiled() // sectors the surge hasn't reached yet still look locked
  const sectors = useMemo(() => {
    if (PREVIEW !== 'normal') return applyStates(BASE_SECTORS.map((s) => ({ ...s })), PREVIEW)
    const list = applyProgress(BASE_SECTORS, progress)
    return veiled.length ? list.map((s) => (veiled.includes(s.id) ? { ...s, state: 'locked' } : s)) : list
  }, [progress, veiled])
  const [closeView, setCloseView] = useState(false) // the Switchboard's close view (the mouse is free to click levers)
  useEffect(() => onReading((r) => setCloseView(!!r?.free)), [])
  const small = useTooSmall()
  const { level, scale } = pace.ladder[step]
  const quality = useMemo(() => levelSettings(level), [level])
  // the painting keeps the quality it opened with (a step later would rebuild its shaders)
  const frameLook = useRef(null)
  if (phase !== 'world' || !frameLook.current) frameLook.current = { quality, scale }

  useEffect(() => onStep(setStep), [])
  const onFrameReady = useCallback(() => setFrameReady(true), [])
  const onWorldReady = useCallback(() => setWorldReady(true), [])
  const onGlideDone = useCallback(() => {
    pace.holdRebase = false
    pace.landedAt = performance.now()
    note('landing')
    release('landing', config.performance.landSettleSeconds) // things settle a moment before the ladder judges
    setPhase('world')
  }, [])
  const onLock = useCallback((v) => {
    note(v ? 'mouse locked' : 'mouse freed')
    setLocked(v)
    if (v) setEverLocked(true)
  }, [])

  // sound may only start after a click or a key
  useEffect(() => {
    window.addEventListener('pointerdown', wakeAudio)
    window.addEventListener('keydown', wakeAudio)
    return () => {
      window.removeEventListener('pointerdown', wakeAudio)
      window.removeEventListener('keydown', wakeAudio)
    }
  }, [])

  // the auto start: once both are ready, fade in, hold a moment, then go
  useEffect(() => {
    if (phase !== 'frame' || !shown || small || wantIn) return
    return after(config.opening.fadeInSeconds + config.opening.autoStartDelay, () => setWantIn(true))
  }, [phase, shown, small, wantIn])

  // a click or any key during the fade (or the hold) starts the glide right away
  useEffect(() => {
    if (phase !== 'frame') return
    const go = () => setWantIn(true)
    const onKey = (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || MODIFIER.has(e.key)) return
      go()
    }
    window.addEventListener('pointerdown', go)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', go)
      window.removeEventListener('keydown', onKey)
    }
  }, [phase])

  // the glide starts when it's wanted AND the world is ready
  useEffect(() => {
    if (!wantIn || !shown || phase !== 'frame' || small) return
    glide.start = solveStart(window.innerWidth, window.innerHeight)
    glide.t0 = null
    glide.p = 0
    glide.phase = 'glide'
    pace.holdRebase = true // the glide times itself on the clock
    setPhase('glide')
  }, [wantIn, shown, phase, small])

  // a too-small window: free the mouse, close the map, and skip a glide to its end
  useEffect(() => {
    if (small && document.pointerLockElement) document.exitPointerLock?.()
    if (small) setMapOpen(false)
    if (small && phase === 'glide') {
      glide.p = 1
      glide.phase = 'world'
      pace.holdRebase = false
      pace.landedAt = performance.now()
      release('landing', config.performance.landSettleSeconds)
      setPhase('world')
    }
  }, [small, phase])

  // M opens and closes the full map; Esc closes it
  useEffect(() => {
    if (phase !== 'world') return
    const key = (config.map.key || 'm').toLowerCase()
    const onKey = (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key.toLowerCase() === key) setMapOpen((v) => !v)
      else if (e.key === 'Escape') setMapOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase])

  useEffect(() => {
    live.mapOpen = mapOpen
    if (mapOpen) {
      note('map opened')
      hold('map') // nobody watches the world's frame rate behind the map
      if (document.pointerLockElement) document.exitPointerLock?.()
      rebase() // a moment nobody watches the world: wrap the clock if it's due
      return () => release('map')
    }
  }, [mapOpen])

  // the tab hidden is another quiet moment to let the painted frame go
  useEffect(() => {
    if (phase !== 'world' || frameGone) return
    const onVis = () => document.hidden && setFrameGone(true)
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [phase, frameGone])

  // one click outside the open map closes it and locks the mouse again
  const closeMapAndLook = useCallback(() => {
    setMapOpen(false)
    live.mapOpen = false
    live.lockMouse?.()
  }, [])

  // ?dev: clicking a sector on a map drops you there, facing the Gate
  // (the Gate area: the landing spot)
  const jump = useCallback((s) => {
    let x = live.landing.x
    let z = live.landing.z
    if (s.ring > 0) {
      const r = Math.hypot(s.center.x, s.center.z)
      const k = Math.max(0, r - config.dev.dropOffset) / r
      x = s.center.x * k
      z = s.center.z * k
    }
    live.teleport = { x, z, yaw: Math.atan2(x, z) }
  }, [])
  const jumpFromFullMap = useCallback(
    (s) => {
      jump(s)
      closeMapAndLook()
    },
    [jump, closeMapAndLook],
  )

  if (!webgl) {
    return (
      <div className="note">
        <p>This game needs 3D graphics (WebGL), which this browser has turned off.</p>
        <p className="note-small">Try a current Chrome, Safari or Firefox on a desktop computer.</p>
      </div>
    )
  }

  const worldRunning = !small && (!worldReady || phase !== 'frame')
  const frameRunning = !small && phase !== 'world'
  const inWorld = phase === 'world' && !small

  return (
    <main className={`game phase-${phase}`}>
      {/* the world and the painting both load under the black at once */}
      <World quality={quality} scale={scale} sectors={sectors} progress={progress} veiled={veiled} running={worldRunning} onReady={onWorldReady} onGlideDone={onGlideDone} onLock={onLock} />

      {(phase !== 'world' || !frameGone) && <Frame quality={frameLook.current.quality} scale={frameLook.current.scale} running={frameRunning} asleep={phase === 'world'} onReady={onFrameReady} />}
      {phase !== 'world' && <div className={`blackout ${shown ? 'is-gone' : ''}`} style={{ transitionDuration: `${config.opening.fadeInSeconds}s` }} aria-hidden="true" />}
      {inWorld && closeView && !mapOpen && <div className="controls-hint is-short">click a lever to flip it · E, Esc or a step to back away</div>}
      {inWorld && !locked && !mapOpen && !closeView && (
        <div className={`controls-hint ${everLocked ? 'is-short' : ''}`}>
          {everLocked ? (
            'click to look around'
          ) : (
            <>
              <span>click to look around</span>
              <span>W A S D or arrows to walk · Shift to jog · E or click to use · M for the map</span>
              <span>Esc frees the mouse</span>
            </>
          )}
        </div>
      )}
      {inWorld && locked && <div className="crosshair" aria-hidden="true" />}
      {inWorld && <LegendMap sectors={sectors} hidden={mapOpen} onPick={DEV ? jump : null} />}
      {inWorld && mapOpen && <FullMap sectors={sectors} gems={progress.gems} onClose={() => setMapOpen(false)} onLook={closeMapAndLook} onPick={DEV ? jumpFromFullMap : null} />}
      {DEV && inWorld && <DevPanel sectors={sectors} />}
      {small && (
        <div className="note">
          <p>Make the window bigger</p>
          <p className="note-small">
            This world needs at least {config.performance.minWidth} × {config.performance.minHeight} to walk around in.
          </p>
        </div>
      )}
      <PerfMeter />
    </main>
  )
}
