import { useCallback, useEffect, useMemo, useState } from 'react'
import config from './game.config.js'
import Frame from './frame/Frame.jsx'
import World from './world/World.jsx'
import PerfMeter from './engine/PerfMeter.jsx'
import { levelSettings } from './engine/quality.js'
import { after, grace, onStep, pace, rebase } from './engine/loop.js'
import { live } from './engine/live.js'
import { glide, solveStart } from './opening/align.js'
import { sectorsForVisit } from './sectors/sectors.js'
import { FullMap, LegendMap } from './map/Maps.jsx'

// The whole page, in three phases:
//  'frame' — the painted portal frame. The 3D world loads underneath it and
//            draws a couple of frames to get ready, then rests. Once it is
//            ready the painting holds for opening.autoStartDelay, then the
//            glide starts on its own (a click or any key starts it sooner).
//  'glide' — both draw for about 2.5 s: the camera glides into his eyes and
//            the painting melts into the live world (World → Player.jsx).
//  'world' — the painting is gone; you walk the disc. "click to look around"
//            shows until the first click (browsers lock the mouse only after
//            a click). The legend map sits bottom right; M opens the full map.
// Too small a window shows a note and nothing draws.
function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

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
  const [webgl] = useState(hasWebGL)
  const [phase, setPhase] = useState('frame')
  const [step, setStep] = useState(pace.step)
  const [frameReady, setFrameReady] = useState(false)
  const [worldReady, setWorldReady] = useState(false)
  const [wantIn, setWantIn] = useState(false) // start the glide as soon as the world is ready
  const [locked, setLocked] = useState(false)
  const [everLocked, setEverLocked] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)
  const [sectors] = useState(() => sectorsForVisit())
  const small = useTooSmall()
  const level = pace.ladder[step].level
  const quality = useMemo(() => levelSettings(level), [level])

  useEffect(() => onStep(setStep), [])
  const onFrameReady = useCallback(() => setFrameReady(true), [])
  const onWorldReady = useCallback(() => setWorldReady(true), [])
  const onGlideDone = useCallback(() => {
    pace.holdRebase = false
    grace()
    setPhase('world')
  }, [])
  const onLock = useCallback((v) => {
    setLocked(v)
    if (v) setEverLocked(true)
  }, [])

  // the auto start: once the world is ready, hold the painting, then go
  useEffect(() => {
    if (phase !== 'frame' || !worldReady || !frameReady || small || wantIn) return
    return after(config.opening.autoStartDelay, () => setWantIn(true))
  }, [phase, worldReady, frameReady, small, wantIn])

  // a click or any key while the painting holds starts the glide right away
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
    if (!wantIn || !worldReady || phase !== 'frame' || small) return
    glide.start = solveStart(window.innerWidth, window.innerHeight)
    glide.t0 = null
    glide.p = 0
    glide.phase = 'glide'
    pace.holdRebase = true // the glide times itself on the clock
    grace()
    setPhase('glide')
  }, [wantIn, worldReady, phase, small])

  // a too-small window: free the mouse, close the map, and skip a glide to its end
  useEffect(() => {
    if (small && document.pointerLockElement) document.exitPointerLock?.()
    if (small) setMapOpen(false)
    if (small && phase === 'glide') {
      glide.p = 1
      glide.phase = 'world'
      pace.holdRebase = false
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
      if (document.pointerLockElement) document.exitPointerLock?.()
      rebase() // a moment nobody watches the world: wrap the clock if it's due
    }
  }, [mapOpen])

  // one click outside the open map closes it and locks the mouse again
  const closeMapAndLook = useCallback(() => {
    setMapOpen(false)
    live.mapOpen = false
    live.lockMouse?.()
  }, [])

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
      {/* the world mounts once the painting is up, so the painting comes first */}
      {frameReady && (
        <World
          quality={quality}
          sectors={sectors}
          running={worldRunning}
          onReady={onWorldReady}
          onGlideDone={onGlideDone}
          onLock={onLock}
        />
      )}
      {phase !== 'world' && <Frame quality={quality} running={frameRunning} onReady={onFrameReady} />}
      {inWorld && !locked && !mapOpen && (
        <div className={`controls-hint ${everLocked ? 'is-short' : ''}`}>
          {everLocked ? (
            'click to look around'
          ) : (
            <>
              <span>click to look around</span>
              <span>W A S D or arrows to walk · Shift to hurry · M for the map</span>
              <span>Esc frees the mouse</span>
            </>
          )}
        </div>
      )}
      {inWorld && locked && <div className="crosshair" aria-hidden="true" />}
      {inWorld && <LegendMap sectors={sectors} hidden={mapOpen} />}
      {inWorld && mapOpen && <FullMap sectors={sectors} onClose={() => setMapOpen(false)} onLook={closeMapAndLook} />}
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
