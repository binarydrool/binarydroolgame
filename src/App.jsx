import { useCallback, useEffect, useMemo, useState } from 'react'
import config from './game.config.js'
import World from './world/World.jsx'
import { levelSettings } from './engine/quality.js'
import { hold, onStep, pace, rebase, release, startAt } from './engine/loop.js'
import { note } from './engine/busy.js'
import { startStepFor } from './engine/ladder.js'
import { probeGpu } from './engine/gpu.js'
import { live, onReading, onShot, setReading } from './engine/live.js'
import { createSecret, devState, loadDevTools, onDev, secretPress, setDev } from './engine/env.js'
import { listenForMusic, startMusic } from './engine/sound.js'
import { makeSectors } from './sectors/sectors.js'
import { applyProgress } from './progress/progress.js'
import { getProgress, useProgress, useVeiled } from './progress/store.js'
import { FullMap, LegendMap } from './map/Maps.jsx'
import Codex from './codex/Codex.jsx'
import HintCard from './codex/HintCard.jsx'
import CheatSheet from './codex/CheatSheet.jsx'
import MuteButton from './codex/MuteButton.jsx'
import TouchControls from './codex/TouchControls.jsx'
import { TOUCH } from './engine/touch.js'
import { flightTo } from './engine/fly.js'
import { allObstacles } from './sectors/obstacles.js'
import { sectorIdAt } from './sectors/geometry.js'
import { hideLoader } from './engine/loader.js'
import { holdStart, landStart } from './engine/startGuard.js'

// The whole page, in two phases (Run 8: no painting, no glide):
//  'loading' — the page is black. Under the black the 3D world loads,
//              builds every shader and draws a few hidden warm-up frames
//              (World.jsx), with the camera already at the start.
//  'world'   — the black fades away (start.fadeSeconds) and you are in
//              first person at the start near the far south wall
//              (sectors/start.js), eyes player.eyeHeight up, facing north
//              toward the Gate. "click to look around" (on touch: how to play) shows until
//              the first click (browsers lock the mouse only after a click;
//              a click or a key during the fade is fine). The legend map
//              sits bottom right; M opens the full map.
// The quality ladder is held (nothing judged) while loading, until
// performance.landSettleSeconds after the fade begins, and while the full
// map is open. Too small a window shows a note and nothing draws.
//
// At start the GPU is asked for once (gpu.js): its kind picks the quality
// ladder's starting step (weak built-in graphics start at a lower resolution).

const BASE_SECTORS = makeSectors()
const JUMP_OBSTACLES = allObstacles() // (Run 17: one list, shared with the dev panel's "next step" button; here: the player's Fly flights)
// (Run 20) the hover ring's timings (styles.css reads them)
const RING = config.interact.ring
const RING_STYLE = { '--breath': `${RING.breathSeconds}s`, '--shimmer': `${RING.shimmerSeconds}s`, '--grow': `${RING.grow}s`, '--ring': `${RING.farSize}px` }

// (Run 29) only on a desktop: phones and tablets play at any size
function useTooSmall() {
  const test = () => !TOUCH && (window.innerWidth < config.performance.minWidth || window.innerHeight < config.performance.minHeight)
  const [small, setSmall] = useState(test)
  useEffect(() => {
    const on = () => setSmall(test())
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return small
}

// (Run 27) THE DEV SWITCH (engine/env.js): Shift and ? three times toggles every
// dev tool; the first time on, the dev chunk downloads (its module, once). A
// tiny brass note says "dev on" or "dev off" for dev.secret.noteSeconds.
function useDevTools() {
  const [on, setOn] = useState(devState.on)
  const [mod, setMod] = useState(null)
  const [noteKey, setNoteKey] = useState(0)
  useEffect(() => {
    const st = createSecret()
    const key = (e) => {
      if (secretPress(st, e, performance.now())) setDev(!devState.on)
    }
    const off = onDev((v) => {
      setOn(v)
      setNoteKey((n) => n + 1)
      if (v) loadDevTools().then((m) => setMod(() => m))
    })
    window.addEventListener('keydown', key, true)
    return () => {
      off()
      window.removeEventListener('keydown', key, true)
    }
  }, [])
  return { on: on && !!mod, mod, toggled: on, noteKey }
}

// (Run 29) a close view's hint on a touch screen: tap, not click, and the back arrow
const touchWords = (hint) => `${hint.trim() ? `${hint.replace(/\bclick/g, 'tap').replace(/\bClick/g, 'Tap').replace(/\bright tap\b/g, 'long press')} · ` : ''}the back arrow steps away`

function DevNote({ on, noteKey }) {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    if (!noteKey) return
    setShown(true)
  }, [noteKey])
  if (!shown) return null
  // the note fades in and out by CSS (its length a CSS variable): it leaves the page when its animation ends
  return (
    <div key={noteKey} className="dev-note" style={{ '--note': `${config.dev.secret.noteSeconds}s` }} onAnimationEnd={() => setShown(false)} aria-live="polite">
      {on ? 'dev on' : 'dev off'}
    </div>
  )
}

export default function App() {
  const [gpu] = useState(() => {
    const g = probeGpu()
    pace.gpu = g.renderer || 'not reported'
    pace.gpuKind = g.kind
    startAt(startStepFor(pace.ladder, g.kind, config.performance, TOUCH ? config.touch.start : null)) // (Run 29: a touch device starts at its ladder's first step: 1x, medium)
    hold('landing') // loading is never judged
    return g
  })
  const webgl = gpu.webgl
  const [phase, setPhase] = useState('loading')
  const [step, setStep] = useState(pace.step)
  const [locked, setLocked] = useState(false)
  const [everLocked, setEverLocked] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)
  const [codexOpen, setCodexOpen] = useState(false) // (Run 16) the Codex
  const [sheetOpen, setSheetOpen] = useState(false) // (Run 16) its cheat sheet, over it
  const progress = useProgress()
  const dev = useDevTools() // (Run 27) the dev tools: off until the secret code, never saved
  const DEV = dev.on
  const veiled = useVeiled() // sectors the surge hasn't reached yet still look locked
  const sectors = useMemo(() => {
    const list = applyProgress(BASE_SECTORS, progress)
    return veiled.length ? list.map((s) => (veiled.includes(s.id) ? { ...s, state: 'locked' } : s)) : list
  }, [progress, veiled])
  const [closeView, setCloseView] = useState(null) // a puzzle's close view (the mouse is free to click its parts): its hint
  const [reading, setReadingOn] = useState(false) // (Run 29) any close view (the touch back arrow)
  useEffect(
    () =>
      onReading((r) => {
        setCloseView(r?.free ? r.hint || 'click a lever to flip it' : null)
        setReadingOn(!!r)
      }),
    [],
  )
  const [shot, setShot] = useState(false) // (Run 15) the final shot: no map, no dot, no notes
  useEffect(() => onShot(setShot), [])
  const small = useTooSmall()
  // (Run 16) the power ups, for the player (Shift runs; Space flies; map flights)
  useEffect(() => {
    live.power.run = !!progress.power?.run
    live.power.fly = !!progress.power?.fly
  }, [progress])
  const { level, scale } = pace.ladder[step]
  const quality = useMemo(() => levelSettings(level, TOUCH), [level]) // (Run 29: on touch, the lightest fog steps and thinner props in every level)

  useEffect(() => onStep(setStep), [])
  // (Run 22) the loading animation (index.html, engine/loader.js) fades out with the black, then leaves the page
  useEffect(() => {
    if (phase === 'world' || !webgl) hideLoader(document, config.start.fadeSeconds)
  }, [phase, webgl])
  // the world is built and warmed up: the black fades and you are in
  const onWorldReady = useCallback(() => {
    live.started = true
    pace.landedAt = performance.now()
    note('landing')
    release('landing', config.performance.landSettleSeconds) // things settle a moment before the ladder judges
    setPhase('world')
    startMusic() // (Run 28) the music the moment the black lifts, if the browser allows it (else the first gesture starts it)
    landStart() // (Run 34) the start guard stops (and its note goes, if it showed)
  }, [])
  const onLock = useCallback((v) => {
    note(v ? 'mouse locked' : 'mouse freed')
    setLocked(v)
    if (v) setEverLocked(true)
  }, [])

  // sound may only start after a gesture: (Run 28) every kind, on the whole page from the start (engine/sound.js listenForMusic: it wakes the sound and starts the music)
  useEffect(() => listenForMusic(window), [])

  // a too-small window: free the mouse and close the map
  useEffect(() => {
    holdStart(small) // (Run 34) its "make the window bigger" note says why it waits: the start guard's seconds do not count
    if (!webgl) landStart() // (no WebGL: its own note says so; nothing to wait for)
    if (small && document.pointerLockElement) document.exitPointerLock?.()
    if (small) {
      setMapOpen(false)
      setCodexOpen(false)
      setSheetOpen(false)
    }
  }, [small])

  // M opens and closes the full map; Esc closes it. (Run 16) C opens and
  // closes the Codex (Esc closes it; with the cheat sheet open, Esc goes
  // back to the Codex). Never during the final shot.
  useEffect(() => {
    if (phase !== 'world') return
    const key = (config.map.key || 'm').toLowerCase()
    const cKey = (config.codex.key || 'c').toLowerCase()
    const onKey = (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || live.shot) return
      const k = e.key.toLowerCase()
      if (k === key) {
        setCodexOpen(false)
        setSheetOpen(false)
        setMapOpen((v) => !v)
      } else if (k === cKey) {
        setMapOpen(false)
        setSheetOpen(false)
        setCodexOpen((v) => !v)
      } else if (e.key === 'Escape') {
        if (live.sheetOpen) setSheetOpen(false)
        else setCodexOpen(false)
        setMapOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase])
  useEffect(() => {
    live.sheetOpen = sheetOpen
  }, [sheetOpen])
  useEffect(() => {
    live.codexOpen = codexOpen
    if (!codexOpen) setSheetOpen(false)
    if (codexOpen) {
      note('codex opened')
      hold('codex') // nobody watches the world's frame rate behind the book
      if (document.pointerLockElement) document.exitPointerLock?.()
      return () => {
        live.codexOpen = false
        release('codex')
      }
    }
  }, [codexOpen])
  const closeCodexAndLook = useCallback(() => {
    setCodexOpen(false)
    live.codexOpen = false
    live.lockMouse?.()
  }, [])
  const openCodex = useCallback(() => {
    setMapOpen(false)
    live.mapOpen = false
    setCodexOpen(true)
  }, [])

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

  // one click outside the open map closes it and locks the mouse again
  const closeMapAndLook = useCallback(() => {
    setMapOpen(false)
    live.mapOpen = false
    live.lockMouse?.()
  }, [])

  // dev: a click on the full map drops you on the exact spot under the
  // click, always facing north (the dev chunk's devJump)
  const devMod = dev.mod
  const jumpFromFullMap = useCallback(
    (s) => {
      devMod?.devJump(s)
      closeMapAndLook()
    },
    [devMod, closeMapAndLook],
  )

  // (Run 16) with Fly, a click on an unlocked sector of the full map flies you there in a smooth arc (locked ones do nothing)
  const flyTo = useCallback(
    (s) => {
      if (!live.power.fly || !s || s.state === 'locked') return false
      const f = flightTo(live.x, live.z, live.alt, s, JUMP_OBSTACLES, getProgress())
      if (!f) return false
      live.flight = f
      closeMapAndLook()
      return true
    },
    [closeMapAndLook],
  )
  // (Run 17) the big map's click (no drag): in dev, an exact jump (a Shift click flies, with Fly);
  // a player with Fly: a flight to an opened sector (a locked one does nothing)
  const pickOnFullMap = useCallback(
    (pt, shift) => {
      const id = sectorIdAt(pt.x, pt.z)
      const s = sectors.find((x) => x.id === id) ?? null
      if (DEV && !(shift && live.power.fly)) return jumpFromFullMap(pt)
      if (live.power.fly && s && s.state !== 'locked') return flyTo(s)
    },
    [sectors, flyTo, jumpFromFullMap, DEV],
  )
  const openMap = useCallback(() => {
    if (live.shot) return
    setCodexOpen(false)
    setSheetOpen(false)
    setMapOpen(true)
  }, [])
  // (Run 29) THE TOUCH SCREEN: a two finger tap opens the map (Player.jsx), the icons open the map and the Codex, the
  // back arrow steps back (the cheat sheet to the Codex, the Codex or the map closed, a close view backed out of); the
  // page never zooms on a pinch or a double tap (Safari's own gesture events too)
  useEffect(() => {
    if (!TOUCH) return
    live.openMap = openMap
    const no = (e) => e.preventDefault()
    document.addEventListener('gesturestart', no)
    document.addEventListener('dblclick', no)
    return () => {
      live.openMap = null
      document.removeEventListener('gesturestart', no)
      document.removeEventListener('dblclick', no)
    }
  }, [openMap])
  const touchBack = useCallback(() => {
    if (live.sheetOpen) setSheetOpen(false)
    else if (live.codexOpen) setCodexOpen(false)
    else if (live.mapOpen) setMapOpen(false)
    else if (live.reading) setReading(null)
  }, [])
  const toggleCodex = useCallback(() => {
    if (live.shot) return
    setMapOpen(false)
    setSheetOpen(false)
    setCodexOpen((v) => !v)
  }, [])
  const toggleMap = useCallback(() => (live.mapOpen ? setMapOpen(false) : openMap()), [openMap])
  const [touched, setTouched] = useState(false) // (Run 29) the first touch in the world (the how-to-play hint goes)
  useEffect(() => {
    if (!TOUCH || touched || phase !== 'world') return
    const on = () => setTouched(true)
    window.addEventListener('pointerdown', on, { once: true })
    return () => window.removeEventListener('pointerdown', on)
  }, [touched, phase])

  if (!webgl) {
    return (
      <div className="note">
        <p>This game needs 3D graphics (WebGL), which this browser has turned off.</p>
        <p className="note-small">Try a current Chrome, Safari or Firefox, on a computer, a phone or a tablet.</p>
      </div>
    )
  }

  const inWorld = phase === 'world' && !small

  return (
    <main className={`game phase-${phase}`}>
      {/* the world builds under the black, then the black fades away */}
      <World quality={quality} scale={scale} sectors={sectors} progress={progress} veiled={veiled} running={!small} onReady={onWorldReady} onLock={onLock} />
      <div className={`blackout ${phase === 'world' ? 'is-gone' : ''}`} style={{ transitionDuration: `${config.start.fadeSeconds}s` }} aria-hidden="true" />
      {/* (Run 23) the dev switch: in every close view a small brass "cheat" button runs its machine's click script (the dev chunk) */}
      {DEV && inWorld && closeView && !mapOpen && !codexOpen && !shot && <dev.mod.CheatButton />}
      {inWorld && closeView && !mapOpen && !codexOpen && !shot && <div className="controls-hint is-short">{TOUCH ? touchWords(closeView) : closeView.trim() ? `${closeView} · E, Esc or a step to back away` : 'E, Esc or a step to back away'}</div>}
      {/* (Run 29) a touch screen: how to play, until your first touch */}
      {inWorld && TOUCH && !touched && !mapOpen && !codexOpen && !closeView && !shot && (
        <div className="controls-hint">
          <span>drag to look around</span>
          <span>your left thumb walks · tap to use{progress.power?.fly ? ' · hold the arrow to rise' : ''} · two fingers or the map icon for the map</span>
        </div>
      )}
      {inWorld && TOUCH && (
        <TouchControls back={reading || mapOpen || codexOpen} onBack={touchBack} onMap={toggleMap} onCodex={toggleCodex} canRise={!!progress.power?.fly && !reading && !mapOpen && !codexOpen} hidden={shot} />
      )}
      {inWorld && !TOUCH && !locked && !mapOpen && !codexOpen && !closeView && !shot && (
        <div className={`controls-hint ${everLocked ? 'is-short' : ''}`}>
          {everLocked ? (
            'click to look around'
          ) : (
            <>
              <span>click to look around</span>
              <span>W A S D or arrows to walk · Shift to {progress.power?.run ? 'run' : 'jog'}{progress.power?.fly ? ' · Space to fly' : ''} · E or click to use · M for the map · C for the Codex</span>
              <span>Esc frees the mouse</span>
            </>
          )}
        </div>
      )}
      {inWorld && !TOUCH && locked && !shot && <div className="crosshair" aria-hidden="true" style={RING_STYLE} />}
      {inWorld && <LegendMap sectors={sectors} hidden={mapOpen || codexOpen || shot} onOpen={openMap} />}
      {inWorld && mapOpen && <FullMap sectors={sectors} gems={progress.gems} onClose={() => setMapOpen(false)} onLook={closeMapAndLook} onPick={DEV || progress.power?.fly ? pickOnFullMap : null} canFly={!!progress.power?.fly} dev={DEV} onCodex={openCodex} />}
      {inWorld && codexOpen && !sheetOpen && <Codex progress={progress} onClose={() => setCodexOpen(false)} onLook={closeCodexAndLook} onSheet={() => setSheetOpen(true)} />}
      {inWorld && codexOpen && sheetOpen && <CheatSheet progress={progress} onClose={() => setSheetOpen(false)} />}
      {inWorld && <HintCard hidden={mapOpen || codexOpen || shot} />}
      {inWorld && <MuteButton hidden={shot} />}
      {DEV && inWorld && !shot && !codexOpen && <dev.mod.DevPanel sectors={sectors} />}
      {small && (
        <div className="note">
          <p>Make the window bigger</p>
          <p className="note-small">
            This world needs at least {config.performance.minWidth} × {config.performance.minHeight} to walk around in.
          </p>
        </div>
      )}
      {DEV && <dev.mod.PerfMeter />}
      <DevNote on={dev.toggled} noteKey={dev.noteKey} />
    </main>
  )
}
