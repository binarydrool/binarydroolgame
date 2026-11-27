import { useEffect, useRef, useState } from 'react'
import config from '../game.config.js'
import { onFrame, pace } from './loop.js'
import { live } from './live.js'
import { topCauses } from './busy.js'
import { late } from './warmup.js'

// Small frame rate meter in the corner (copied from the portal's FpsMeter).
// Press F (performance.fpsMeterKey) to show or hide it. The fuller meter is
// on from the start when the game runs on this computer (npm run local; not
// with ?play), or anywhere with ?perf in the address (engine/env.js): the target and real frame
// rate, the screen's refresh, frame pacing (how evenly the frames arrive),
// missed beats, the quality step and draw resolution, the GPU the browser
// reports, the screen's pixel ratio and the real drawn size, long tasks (the page busy for over 50 ms at a time:
// each one is a stutter: while loading, and since landing) and lost 3D
// contexts. Run 5 added: the last step down (its reason and when), the
// typical frame rate the ladder judges by, whether the ladder is held, and
// the top causes of long frames (busy.js: what ran in them), plus what the
// browser itself names (Chromium's long animation frames). It updates
// twice a second, on the frame loop's own beat (no timers).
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
    // long tasks, counted apart: before landing (loading, building every
    // shader under the painting: expected) and since landing (stutters)
    const lt = { pre: 0, preMax: 0, post: 0, postMax: 0 }
    let longTasks = PERF ? 0 : null
    let watch = null
    let frames = null
    const browserSays = new Map() // what Chromium names as the work in a long frame → count
    const types = typeof PerformanceObserver !== 'undefined' ? PerformanceObserver.supportedEntryTypes || [] : []
    if (PERF && types.includes('longtask')) {
      watch = new PerformanceObserver((list) => {
        for (const t of list.getEntries()) {
          longTasks++
          if (pace.landedAt && t.startTime >= pace.landedAt) {
            lt.post++
            lt.postMax = Math.max(lt.postMax, t.duration)
          } else {
            lt.pre++
            lt.preMax = Math.max(lt.preMax, t.duration)
          }
        }
      })
      watch.observe({ type: 'longtask', buffered: true })
    } else if (PERF) longTasks = 'n/a (Chrome and Edge only)'
    if (PERF && types.includes('long-animation-frame')) {
      frames = new PerformanceObserver((list) => {
        for (const f of list.getEntries()) {
          if (!pace.landedAt || f.startTime < pace.landedAt || f.duration < 100) continue
          let top = null
          for (const sc of f.scripts || []) if (!top || sc.duration > top.duration) top = sc
          const file = top?.sourceURL ? top.sourceURL.split('/').pop().replace(/-[\w-]{6,}\.js$/, '.js') : ''
          const what = top ? `${top.invoker || top.invokerType}${file ? ` (${file})` : ''}` : 'rendering or the GPU (no script)'
          browserSays.set(what, (browserSays.get(what) || 0) + 1)
        }
      })
      frames.observe({ type: 'long-animation-frame', buffered: true })
    }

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
        const ltText =
          typeof longTasks === 'number'
            ? `loading ${lt.pre}${lt.pre ? ` (max ${Math.round(lt.preMax)} ms)` : ''} · since landing ${lt.post}${lt.post ? ` (max ${Math.round(lt.postMax)} ms)` : ''}`
            : longTasks
        const d = pace.lastDrop
        const drop = d ? `last step down at ${d.at.toFixed(0)} s: ${d.from} → ${d.to}, ${d.why}` : 'no step down yet'
        const causes = topCauses(3)
        const browser = [...browserSays.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([w, n]) => `${w} ×${n}`)
        text =
          `target ${pace.targetFps} fps · real ${pace.fps.toFixed(1)} fps\n` +
          `screen ${Math.round(pace.refreshHz)} Hz · drawing every ${pace.divider === 1 ? 'refresh' : `${pace.divider} refreshes`}\n` +
          `pacing ${Math.round(pace.even * 100)}% on beat · jitter ${pace.jitterMs.toFixed(2)} ms\n` +
          `missed beats ${Math.round(pace.missed * 100)}% · stalls left out ${pace.stalls}\n` +
          `quality ${pace.level} at ${pace.scale}x (step ${pace.step + 1} of ${pace.ladder.length})${pace.held ? ' · held' : ''} · typical ${pace.typicalFps.toFixed(0)} fps\n` +
          `${drop}\n` +
          `gpu ${pace.gpu} (${pace.gpuKind})\n` +
          `webgl renderer: ${pace.webglRenderer || '—'}\n` +
          `pixels: screen ratio ${pace.dpr} · draw scale ${pace.scale}x · drawn ${pace.drawW} × ${pace.drawH}\n` +
          `sectors near: ${live.near ? `${live.near.full.length} full · ${live.near.cheap.length} cheap` : '—'}\n` +
          `spider: ${live.spider.state} · ${live.spider.speed.toFixed(1)} m/s · ${Math.round(live.spider.dist)} m from you · finds you within ${live.spider.sight >= 1e4 ? 'the whole disc' : live.spider.sight > 0 ? `${Math.round(live.spider.sight)} m` : 'never'} · lock ${live.spider.lockSeconds.toFixed(1)} s · caught you ${live.spider.catches}×\n` +
          `laser: ${live.laser.on ? `ends at ${live.laser.end}${live.laser.locked ? ' · LOCKED' : live.laser.held > 0 ? ` · loop held ${live.laser.held.toFixed(1)} s` : ''}${live.laser.reaimed ? ` · re-aimed ${live.laser.reaimed}×` : ''}` : 'off'}\n` +
          `clock ${pace.time.toFixed(0)} s${pace.drift ? ` (wrapped ${pace.drift.toFixed(0)} s)` : ''}\n` +
          `long tasks >50ms: ${ltText}\n` +
          `long frames came from: ${causes.length ? causes.join(' · ') : 'none yet'}\n` +
          `since landing: late compiles: ${late.compiles}${late.names.length ? ` (${late.names.join(', ')})` : ''} · late uploads: ${late.uploads}${late.on ? '' : ' (not landed yet)'}\n` +
          (browser.length ? `browser says: ${browser.join(' · ')}\n` : '') +
          `context lost: ${pace.contextLosses}`
      }
      el.current.textContent = text
    }
    const off = onFrame(show)
    if (!pace.running) show(-1)
    return () => {
      off()
      watch?.disconnect()
      frames?.disconnect()
    }
  }, [on])

  if (!on) return null
  return (
    <div ref={el} className={`perf-meter ${PERF ? 'is-perf' : ''}`} aria-hidden="true">
      …
    </div>
  )
}
