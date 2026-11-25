import { useEffect, useRef } from 'react'
import { advance, useStore, useThree } from '@react-three/fiber'
import config from '../game.config.js'
import { stats } from './quality.js'

// Draws a 3D canvas ourselves instead of on every screen refresh:
//  • at most performance.maxFps frames per second (30 by default)
//  • nothing at all while the browser tab is hidden, or while `running` is off
//  • watches the real frame rate and calls onSlow when it stays low
// (The same idea as the portal's frame driver, artifacts/src/portal/Portal.jsx.)
// `primary`: this canvas owns the frame rate meter and the auto quality check.
// `warmup`: frames to draw even while not running (so shaders compile early).
export default function FrameDriver({ running, primary, name, level, onSlow, warmup = 0 }) {
  const get = useThree((s) => s.get)
  const store = useStore()
  const clock = useRef(0)
  const graceUntil = useRef(0)
  const live = useRef({ running, primary, onSlow })
  live.current = { running, primary, onSlow }

  // after a quality change, give it a few seconds before judging again
  useEffect(() => {
    graceUntil.current = performance.now() + 3000
    if (primary) stats.level = level
  }, [level, primary])

  useEffect(() => {
    if (primary) stats.scene = name
  }, [primary, name])

  useEffect(() => {
    const perf = config.performance
    const maxFps = perf.maxFps > 0 ? perf.maxFps : 1000
    const interval = 1000 / maxFps
    const dropBelow = Math.min(perf.autoDropBelowFps ?? 24, maxFps * 0.8)
    const dropAfter = (perf.autoDropAfterSeconds ?? 2) * 1000
    let raf = 0
    let last = -1
    let sceneTime = clock.current
    let winStart = 0
    let winFrames = 0
    let slowFor = 0
    let warm = warmup

    const frame = (now) => {
      const { running: on, primary: lead } = live.current
      if (!on && warm <= 0) {
        // idle: stop asking for frames until running turns on again
        raf = 0
        return
      }
      raf = requestAnimationFrame(frame)
      // 2 ms slack so a 60 Hz screen reliably gets every other refresh at 30 fps
      if (last >= 0 && now - last < interval - 2) return
      const dt = last < 0 ? 0 : Math.min(now - last, 100) / 1000
      last = now
      sceneTime += dt
      clock.current = sceneTime
      advance(sceneTime, true, get())
      if (!on) {
        warm--
        return
      }
      if (!lead) return
      stats.frames++
      // frame rate check, once a second
      if (now < graceUntil.current) {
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
          live.current.onSlow?.()
        }
      }
    }
    const start = () => {
      if (raf || document.hidden) return
      if (!live.current.running && warm <= 0) return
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
    if (live.current.primary) stats.running = true
    start()
    return () => {
      stop()
      if (live.current.primary) stats.running = false
      document.removeEventListener('visibilitychange', onVis)
    }
    // restart the loop whenever running flips on
  }, [get, running, warmup])

  // A new canvas size or sharpness wipes the canvas to black. Draw again
  // right away instead of waiting for the next 30 fps beat.
  useEffect(
    () =>
      store.subscribe((s, prev) => {
        if (!prev || document.hidden || !live.current.running) return
        if (s.size.width === prev.size.width && s.size.height === prev.size.height && s.viewport.dpr === prev.viewport.dpr) return
        advance(clock.current, true, s)
      }),
    [store],
  )

  return null
}
