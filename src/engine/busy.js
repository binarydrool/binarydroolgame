// WHAT MADE A FRAME LATE (for the frame meter). Known jobs are timed where
// they run (track / note): drawing a canvas (and whether that frame built
// a shader, uploaded a texture or made new geometry: gl.info), saving the
// progress, starting the sound, a quality step, the map opening ... The
// frame loop calls frameGap at every frame with the time since the last
// one; a gap over LONG_MS (a long task: a stutter you can see) is put down
// to the biggest job that ran in it, or to the last thing that happened if
// no timed job was big (React and the browser do the rest), or, when our
// own code ran only a little in it, to the browser or the GPU (it was
// waiting on drawing it had been handed, compositing, or garbage
// collection: the browser's own long animation frame list in the frame meter says
// which). Plain JS, no React; nothing is made per frame.
// Known jobs inside the world's frame are noted by name too:
// "world: switchboard" (SwitchboardScene.jsx) and "world: laser" (Laser.jsx).

export const LONG_MS = 50 // a frame gap over this is a long task (the browser's own measure)

// the jobs since the last frame: their labels, and their times in a typed
// array (a number put in a plain array next to strings would be boxed: a
// little garbage every frame)
const MAX_JOBS = 64
const jobLabels = new Array(MAX_JOBS).fill('')
const jobMs = new Float64Array(MAX_JOBS)
let jobs = 0
const events = [] // labels of things that happened since the last frame
function addJob(label, ms) {
  if (jobs >= MAX_JOBS) return
  jobLabels[jobs] = label
  jobMs[jobs] = ms
  jobs++
}
export const causes = new Map() // label → { n, max (ms) }

// Time a job and note it.
export function track(label, fn) {
  const t0 = performance.now()
  try {
    return fn()
  } finally {
    addJob(label, performance.now() - t0)
  }
}

// Note a job that was timed elsewhere (ms), or (no ms) something that
// happened and may set off more work later (a React render, say).
export function note(label, ms) {
  if (ms === undefined) events.push(label)
  else addJob(label, ms)
}

// Called by the frame loop with the gap since the last frame (ms) and how
// long a frame should take; clears what was noted.
export function frameGap(gap, beatMs = 1000 / 60) {
  if (gap > LONG_MS) {
    let best = null
    let bestMs = 0
    for (let i = 0; i < jobs; i++) {
      if (jobMs[i] > bestMs) {
        bestMs = jobMs[i]
        best = jobLabels[i]
      }
    }
    let label
    if (best && bestMs >= (gap - beatMs) * 0.4) label = best
    else if (events.length) label = `after: ${events[events.length - 1]}`
    else if (best && bestMs > 8) label = `partly ${best}`
    else label = 'the browser or the GPU (our code ran under 8 ms)'
    let c = causes.get(label)
    if (!c) causes.set(label, (c = { n: 0, max: 0 }))
    c.n++
    c.max = Math.max(c.max, gap)
  }
  jobs = 0
  if (events.length) events.length = 0
}

// The top causes, worst first: "label ×n (max ms)".
export function topCauses(k = 3) {
  return [...causes.entries()]
    .sort((a, b) => b[1].n * b[1].max - a[1].n * a[1].max)
    .slice(0, k)
    .map(([label, c]) => `${label} ×${c.n} (max ${Math.round(c.max)} ms)`)
}
