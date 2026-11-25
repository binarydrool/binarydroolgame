import { useEffect, useRef, useState } from 'react'
import config from '../game.config.js'
import { stats } from './quality.js'

// Small frame rate meter in the corner (copied from the portal's FpsMeter).
// Press F (performance.fpsMeterKey) to show or hide it. Add ?perf to the
// address for the fuller meter, on from the start: frame rate, quality
// level, long tasks (the page busy for over 50 ms at a time: each one is a
// stutter) and lost 3D contexts. Without ?perf none of that is set up.
const PERF = typeof location !== 'undefined' && /[?&]perf\b/.test(location.search)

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

    // updates twice a second on a timer (no extra animation loop)
    let t0 = performance.now()
    let f0 = stats.frames
    const id = setInterval(() => {
      const now = performance.now()
      const secs = (now - t0) / 1000
      let text = stats.running ? `${Math.round((stats.frames - f0) / secs)} fps · ${stats.level} · ${stats.scene}` : 'paused'
      if (PERF) {
        const lt = typeof longTasks === 'number' ? `${longTasks}${longTasks ? ` (max ${Math.round(longest)} ms)` : ''}` : longTasks
        text += `\nlong tasks >50ms: ${lt}\ncontext lost: ${stats.contextLosses}`
      }
      if (el.current) el.current.textContent = text
      t0 = now
      f0 = stats.frames
    }, 500)
    return () => {
      clearInterval(id)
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
