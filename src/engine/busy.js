// WHAT MADE A FRAME LATE (for the ?perf meter). Known jobs are timed where
// they run (track / note): drawing a canvas (and whether that frame built
// a shader, uploaded a texture or made new geometry: gl.info), saving the
// progress, starting the sound, a quality step, the map opening ... The
// frame loop calls frameGap at every frame with the time since the last
// one; a gap over LONG_MS (a long task: a stutter you can see) is put down
// to the biggest job that ran in it, or to the last thing that happened if
// no timed job was big (React and the browser do the rest), or to
// "untracked" (garbage collection, the browser). Plain JS, no React.

export const LONG_MS = 50 // a frame gap over this is a long task (the browser's own measure)

const work = [] // label, ms, label, ms ... since the last frame
const events = [] // labels of things that happened since the last frame
export const causes = new Map() // label → { n, max (ms) }

// Time a job and note it.
export function track(label, fn) {
  const t0 = performance.now()
  try {
    return fn()
  } finally {
    work.push(label, performance.now() - t0)
  }
}

// Note a job that was timed elsewhere (ms), or (no ms) something that
// happened and may set off more work later (a React render, say).
export function note(label, ms) {
  if (ms === undefined) events.push(label)
  else work.push(label, ms)
}

// Called by the frame loop with the gap since the last frame (ms) and how
// long a frame should take; clears what was noted.
export function frameGap(gap, beatMs = 1000 / 60) {
  if (gap > LONG_MS) {
    let best = null
    let bestMs = 0
    for (let i = 0; i < work.length; i += 2) {
      if (work[i + 1] > bestMs) {
        bestMs = work[i + 1]
        best = work[i]
      }
    }
    let label
    if (best && bestMs >= (gap - beatMs) * 0.4) label = best
    else if (events.length) label = `after: ${events[events.length - 1]}`
    else label = best && bestMs > 8 ? `partly ${best}` : 'untracked (garbage collection or the browser)'
    const c = causes.get(label) || { n: 0, max: 0 }
    c.n++
    c.max = Math.max(c.max, gap)
    causes.set(label, c)
  }
  work.length = 0
  events.length = 0
}

// The top causes, worst first: "label ×n (max ms)".
export function topCauses(k = 3) {
  return [...causes.entries()]
    .sort((a, b) => b[1].n * b[1].max - a[1].n * a[1].max)
    .slice(0, k)
    .map(([label, c]) => `${label} ×${c.n} (max ${Math.round(c.max)} ms)`)
}
