import { useEffect, useRef, useState } from 'react'
import config from '../game.config.js'
import { onFrame, pace } from './loop.js'
import { live } from './live.js'

// Small frame rate meter in the corner (copied from the portal's FpsMeter).
// Press F (performance.fpsMeterKey) to show or hide it. The fuller meter is
// on from the start when the game runs on this computer (npm run local; not
// with ?play), or anywhere with ?perf in the address (engine/env.js): the target and real frame
// rate, the screen's refresh, frame pacing (how evenly the frames arrive),
// missed beats, the quality step and draw resolution, the GPU the browser
// reports, the screen's pixel ratio and the real drawn size, long tasks (the page busy for over 50 ms at a time:
// each one is a stutter) and lost 3D contexts. It updates twice a second,
// on the frame loop's own beat (no timers).
import { PERF } from './env.js'

export default function PerfMeter() {
  const [on, setOn] = useState(PERF)
  const el = useRef(null)

  useEffect(() => {
    const key = (config.performance.fpsMeterKey || 'f').toLowerCase()
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
      if (e.key.toLowerCase() === key) setOn((v) => !v)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!on) return
    let longTasks = PERF ? 0 : null
    let longest = 0
    let watch = null
    if (PERF && typeof PerformanceObserver !== 'undefined' && PerformanceObserver.supportedEntryTypes?.includes('longtask')) {
      watch = new PerformanceObserver((list) => {
        for (const t of list.getEntries()) {
          longTasks++
          longest = Math.max(longest, t.duration)
        }
      })
      watch.observe({ type: 'longtask', buffered: true })
    } else if (PERF) longTasks = 'n/a (Chrome and Edge only)'

    let shown = 0
    const show = (now) => {
      if (!el.current) return
      if (now < 0) {
        el.current.textContent = 'paused'
        return
      }
      if (now - shown < 500) return
      shown = now
      let text = `${Math.round(pace.fps)} fps · ${pace.level}`
      if (PERF) {
        const lt = typeof longTasks === 'number' ? `${longTasks}${longTasks ? ` (max ${Math.round(longest)} ms)` : ''}` : longTasks
        text =
          `target ${pace.targetFps} fps · real ${pace.fps.toFixed(1)} fps\n` +
          `screen ${Math.round(pace.refreshHz)} Hz · drawing every ${pace.divider === 1 ? 'refresh' : `${pace.divider} refreshes`}\n` +
          `pacing ${Math.round(pace.even * 100)}% on beat · jitter ${pace.jitterMs.toFixed(2)} ms\n` +
          `missed beats ${Math.round(pace.missed * 100)}% · stalls left out ${pace.stalls}\n` +
          `quality ${pace.level} at ${pace.scale}x (step ${pace.step + 1} of ${pace.ladder.length})\n` +
          `gpu ${pace.gpu} (${pace.gpuKind})\n` +
          `pixels: screen ratio ${pace.dpr} · draw scale ${pace.scale}x · drawn ${pace.drawW} × ${pace.drawH}\n` +
          `sectors near: ${live.near ? `${live.near.full.length} full · ${live.near.cheap.length} cheap` : '—'}\n` +
          `clock ${pace.time.toFixed(0)} s${pace.drift ? ` (wrapped ${pace.drift.toFixed(0)} s)` : ''}\n` +
          `long tasks >50ms: ${lt}\ncontext lost: ${pace.contextLosses}`
      }
      el.current.textContent = text
    }
    const off = onFrame(show)
    if (!pace.running) show(-1)
    return () => {
      off()
      watch?.disconnect()
    }
  }, [on])

  if (!on) return null
  return (
    <div ref={el} className={`perf-meter ${PERF ? 'is-perf' : ''}`} aria-hidden="true">
      …
    </div>
  )
}
