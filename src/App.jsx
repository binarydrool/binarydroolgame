import { useCallback, useEffect, useState } from 'react'
import config from './game.config.js'
import Frame from './frame/Frame.jsx'
import World from './world/World.jsx'
import PerfMeter from './engine/PerfMeter.jsx'
import { levelSettings, nextLevel, startLevel } from './engine/quality.js'
import { glide, solveStart } from './opening/align.js'

// The whole page, in three phases:
//  'frame' — the painted portal frame, waiting for you to click the man.
//            The 3D world loads underneath it, draws a couple of frames to
//            get ready, then rests (nothing draws but the painting).
//  'glide' — both draw for about 2.5 s: the camera glides into his eyes and
//            the painting melts into the live world (World → Player.jsx).
//  'world' — the painting is gone; you walk the Gate area.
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

export default function App() {
  const [webgl] = useState(hasWebGL)
  const [phase, setPhase] = useState('frame')
  const [level, setLevel] = useState(startLevel)
  const [frameReady, setFrameReady] = useState(false)
  const [worldReady, setWorldReady] = useState(false)
  const [wantIn, setWantIn] = useState(false) // the man was clicked (the glide starts once the world is ready)
  const [locked, setLocked] = useState(false)
  const [everLocked, setEverLocked] = useState(false)
  const small = useTooSmall()
  const quality = levelSettings(level)

  const dropLevel = useCallback(() => setLevel((l) => nextLevel(l)), [])
  const onFrameReady = useCallback(() => setFrameReady(true), [])
  const onWorldReady = useCallback(() => setWorldReady(true), [])
  const onStart = useCallback(() => setWantIn(true), [])
  const onGlideDone = useCallback(() => setPhase('world'), [])
  const onLock = useCallback((v) => {
    setLocked(v)
    if (v) setEverLocked(true)
  }, [])

  // the glide starts when the man was clicked AND the world is ready
  useEffect(() => {
    if (!wantIn || !worldReady || phase !== 'frame' || small) return
    glide.start = solveStart(window.innerWidth, window.innerHeight)
    glide.t0 = null
    glide.p = 0
    glide.phase = 'glide'
    setPhase('glide')
  }, [wantIn, worldReady, phase, small])

  // a too-small window: free the mouse, and skip a glide to its end
  useEffect(() => {
    if (small && document.pointerLockElement) document.exitPointerLock?.()
    if (small && phase === 'glide') {
      glide.p = 1
      glide.phase = 'world'
      setPhase('world')
    }
  }, [small, phase])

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

  return (
    <main className={`game phase-${phase}`}>
      {/* the world mounts once the painting is up, so the painting comes first */}
      {frameReady && (
        <World
          level={level}
          quality={quality}
          running={worldRunning}
          primary={phase !== 'frame'}
          onSlow={dropLevel}
          onReady={onWorldReady}
          onGlideDone={onGlideDone}
          onLock={onLock}
        />
      )}
      {phase !== 'world' && (
        <Frame
          level={level}
          quality={quality}
          running={frameRunning}
          primary={phase === 'frame'}
          onSlow={dropLevel}
          onReady={onFrameReady}
          onStart={onStart}
          gliding={phase === 'glide' || wantIn}
        />
      )}
      {phase === 'world' && !locked && !small && (
        <div className={`controls-hint ${everLocked ? 'is-short' : ''}`}>
          {everLocked ? (
            'click to look around'
          ) : (
            <>
              <span>click to look around</span>
              <span>W A S D or arrows to walk · Shift to hurry</span>
              <span>Esc frees the mouse</span>
            </>
          )}
        </div>
      )}
      {phase === 'world' && locked && <div className="crosshair" aria-hidden="true" />}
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
