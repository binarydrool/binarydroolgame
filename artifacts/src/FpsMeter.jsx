import { useEffect, useRef, useState } from 'react'
import config from './portal/portal.config.js'
import { stats } from './portal/quality.js'

// Small frame rate meter in the corner. Press F (performance.fpsMeterKey
// in portal.config.js) to show or hide it. On the portal it shows how many
// frames the 3D scene draws per second and the quality level; in the store
// it shows the browser's own frame rate.
//
// Add ?perf to the address (binarydrool.com/?perf, or home.html?perf) for
// the fuller meter, on from the start: frame rate, quality level, long tasks
// (the page's script busy for over 50 ms at a time: each one is a stutter)
// and how many times the 3D context was lost. Without ?perf none of that
// is set up, so it costs nothing.
const PERF = typeof location !== 'undefined' && /[?&]perf\b/.test(location.search)

export default function FpsMeter() {
  const [on, setOn] = useState(PERF)
  const el = useRef(null)

  useEffect(() => {
    const key = (config.performance.fpsMeterKey || 'f').toLowerCase()
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
      if (/^(input|textarea|select)$/i.test(e.target?.tagName ?? '')) return
      if (e.key.toLowerCase() === key) setOn((v) => !v)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!on) return
    // long tasks (Chrome and Edge report them; other browsers show "n/a")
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
    } else longTasks = PERF ? 'n/a' : null

    let raf = 0
    let browserFrames = 0
    let t0 = performance.now()
    let f0 = stats.frames
    const tick = (now) => {
      raf = requestAnimationFrame(tick)
      browserFrames++
      if (now - t0 < 500) return
      const secs = (now - t0) / 1000
      let text = stats.running
        ? `${Math.round((stats.frames - f0) / secs)} fps · ${stats.level}`
        : `${Math.round(browserFrames / secs)} fps · page`
      if (PERF) {
        const lt = typeof longTasks === 'number' ? `${longTasks}${longTasks ? ` (max ${Math.round(longest)} ms)` : ''}` : longTasks
        text += `\nlong tasks >50ms: ${lt}\ncontext lost: ${stats.contextLosses}`
      }
      if (el.current) el.current.textContent = text
      t0 = now
      f0 = stats.frames
      browserFrames = 0
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      watch?.disconnect()
    }
  }, [on])

  if (!on) return null
  return (
    <div ref={el} className={`fps-meter ${PERF ? 'is-perf' : ''}`} aria-hidden="true">
      …
    </div>
  )
}
