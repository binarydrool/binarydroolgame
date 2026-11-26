import config from '../game.config.js'

// THE FRAME LOOP: one requestAnimationFrame loop for the whole page. Every
// 3D canvas (the painted frame, the world) registers here and is drawn on the
// same beat. Never setTimeout: frames follow the display's own refresh.
//
// Pacing. The loop measures the screen's refresh (60 Hz, 120 Hz ProMotion,
// 144 Hz ...) from the rAF timestamps and draws every Nth refresh, so the
// frames are evenly spaced: 60 Hz → every refresh, 120 Hz → every other one.
// Each drawn frame advances the animation clock by exactly N refreshes (a
// late frame by however many refreshes really passed), so motion is smooth
// and runs on real elapsed time.
//
// Quality ladder (performance.quality = 'auto'): high → medium → low at 60
// fps, and only then low at 30 fps. A step down when frames stay slow for
// dropAfterSeconds. A step up only after a long smooth stretch, on trial:
// if it gets slow again soon, it is undone and that step waits much longer
// next time (and after a few failures it is never tried again).
//
// The clock is wrapped back by whole 300 s loops when that can't be seen
// (the tab coming back, the map opening) so shader times stay small.
// Nothing runs while the tab is hidden, or when no canvas wants frames.

const P = config.performance
const LEVELS = ['high', 'medium', 'low']
const LOOP_SECONDS = 300 // the clock wraps by whole multiples of this (the gate pulse, orb float and caustics all loop on it)

export function buildLadder() {
  const q = P.quality
  if (q !== 'auto') return [{ level: LEVELS.includes(q) ? q : 'high', fps: P.targetFps }]
  return [
    { level: 'high', fps: P.targetFps },
    { level: 'medium', fps: P.targetFps },
    { level: 'low', fps: P.targetFps },
    { level: 'low', fps: P.fallbackFps },
  ]
}

// How many refreshes per drawn frame, for a target rate on this screen.
// 60 Hz → 1, 120 Hz → 2, 144 Hz → 2 (72 fps, still even), 90 Hz → 1.
export function dividerFor(refreshHz, fps) {
  return Math.max(1, Math.floor(refreshHz / fps + 0.25))
}

const ladder = buildLadder()
const drivers = new Set()
const listeners = new Set()
const stepListeners = new Set()

// Live numbers (read by the ?perf meter; plain object, no React renders).
export const pace = {
  time: 0, // the animation clock (seconds)
  refreshMs: 1000 / 60,
  refreshHz: 60,
  divider: 1,
  step: 0,
  ladder,
  targetFps: ladder[0].fps,
  level: ladder[0].level,
  fps: 0, // drawn frames per second, last second
  jitterMs: 0, // how uneven the gaps between frames are (standard deviation)
  even: 1, // share of frames that arrived right on their beat
  running: false,
  holdRebase: false, // set during the glide (it times itself on the clock)
  contextLosses: 0,
  drift: 0, // seconds the clock was wrapped back, in total
}

let raf = 0
let lastRaf = -1
let lastDraw = -1
let winStart = 0
let winFrames = 0
let graceUntil = 0
let slowFor = 0
let smoothFor = 0
let trial = null // { target, until }
const tries = ladder.map(() => 0)
const waitMul = ladder.map(() => 1)
const rafGaps = []
const drawGaps = []
let pendingSlow = 0
let known = false // the refresh has been measured once
let maxGap = 0 // the longest gap between frames in this judging window

function anyWants() {
  for (const d of drivers) if (d.wants()) return true
  return false
}

function setDivider() {
  pace.targetFps = ladder[pace.step].fps
  pace.level = ladder[pace.step].level
  pace.divider = dividerFor(pace.refreshHz, pace.targetFps)
}

// The screen's refresh, from the gaps between rAF calls: the fastest
// steady cluster. A faster refresh is believed at once (rAF can't beat the
// screen). A slower one only if it holds for about 3 s and is a real screen
// rate (47 Hz or more): a slow GPU doesn't fool it into thinking the screen
// itself is slow.
function sampleRefresh(gap) {
  if (gap <= 2 || gap > 100) return
  rafGaps.push(gap)
  if (rafGaps.length < (known ? 40 : 12)) return
  const sorted = rafGaps.slice().sort((a, b) => a - b)
  rafGaps.length = 0
  const p20 = sorted[Math.floor(sorted.length * 0.2)]
  let sum = 0
  let n = 0
  for (const g of sorted) {
    if (Math.abs(g - p20) < p20 * 0.12) {
      sum += g
      n++
    }
  }
  if (n < 8) return
  const est = sum / n
  const cur = pace.refreshMs
  if (est < cur * 0.94 || Math.abs(est - cur) < cur * 0.06) {
    pendingSlow = 0
    adoptRefresh(est)
  } else if (1000 / est >= 47) {
    if (++pendingSlow >= 4) {
      pendingSlow = 0
      adoptRefresh(est)
    }
  } else pendingSlow = 0
}

function adoptRefresh(ms) {
  const changed = Math.abs(ms - pace.refreshMs) > pace.refreshMs * 0.06
  known = true
  pace.refreshMs = ms
  pace.refreshHz = 1000 / ms
  setDivider()
  if (changed) grace()
}

export function grace(seconds = P.graceSeconds) {
  graceUntil = Math.max(graceUntil, performance.now() + seconds * 1000)
  slowFor = 0
  smoothFor = 0
}

function setStep(i, now) {
  if (i === pace.step) return
  pace.step = i
  setDivider()
  graceUntil = now + P.graceSeconds * 1000
  slowFor = 0
  smoothFor = 0
  for (const fn of stepListeners) fn(i)
}

// Once a second: the real frame rate, how even it is, and the ladder.
function judge(now) {
  const secs = (now - winStart) / 1000
  const fps = winFrames / secs
  winStart = now
  winFrames = 0
  pace.fps = fps
  const beat = pace.refreshMs * pace.divider
  if (drawGaps.length > 2) {
    let m = 0
    for (const g of drawGaps) m += g
    m /= drawGaps.length
    let v = 0
    let on = 0
    for (const g of drawGaps) {
      v += (g - m) * (g - m)
      if (Math.abs(g - beat) < pace.refreshMs * 0.5) on++
    }
    pace.jitterMs = Math.sqrt(v / drawGaps.length)
    pace.even = on / drawGaps.length
  }
  drawGaps.length = 0
  const hitch = maxGap > 250 // one long stall (a shader compiling): not a slow machine
  maxGap = 0
  if (ladder.length < 2 || now < graceUntil || hitch) return
  const expected = pace.refreshHz / pace.divider
  const slow = fps < expected * (P.dropBelowFps / 60)
  if (slow) {
    slowFor += secs
    smoothFor = 0
  } else {
    slowFor = 0
    smoothFor = fps >= expected * 0.97 ? smoothFor + secs : 0
  }
  if (trial && now > trial.until) trial = null // it held: keep it
  if (slowFor >= P.dropAfterSeconds && pace.step < ladder.length - 1) {
    if (trial && trial.target === pace.step) {
      tries[pace.step]++
      waitMul[pace.step] *= P.stepUpBackoff
    }
    trial = null
    setStep(pace.step + 1, now)
    return
  }
  const up = pace.step - 1
  if (up >= 0 && !trial && tries[up] < P.stepUpTries && smoothFor >= P.stepUpAfterSeconds * waitMul[up]) {
    trial = { target: up, until: now + P.stepUpTrial * 1000 }
    setStep(up, now)
  }
}

function draw(now, ms) {
  const dt = Math.min(0.1, ms / 1000)
  pace.time += dt
  if (pace.time > P.rebaseForceSeconds) rebase(true)
  for (const d of drivers) if (d.wants()) d.tick(pace.time, dt)
  if (lastDraw >= 0) {
    maxGap = Math.max(maxGap, now - lastDraw)
    drawGaps.push(now - lastDraw)
    if (drawGaps.length > 240) drawGaps.shift()
  }
  lastDraw = now
  winFrames++
  if (now - winStart >= 1000) judge(now)
  for (const fn of listeners) fn(now)
}

function frame(now) {
  raf = 0
  if (document.hidden) return
  if (!anyWants()) {
    stopped()
    return
  }
  raf = requestAnimationFrame(frame)
  if (lastRaf >= 0) sampleRefresh(now - lastRaf)
  lastRaf = now
  if (lastDraw < 0) {
    draw(now, 0)
    return
  }
  // refreshes since the last drawn frame; draw on every Nth one. The clock
  // moves by whole refreshes (perfectly even steps), unless the gap doesn't
  // look like whole refreshes (the screen's rate not known yet): then by the real gap.
  const gap = now - lastDraw
  const beatsF = gap / pace.refreshMs
  const beats = Math.round(beatsF)
  if (beats < pace.divider) return
  draw(now, Math.abs(beatsF - beats) < 0.2 ? beats * pace.refreshMs : gap)
}

function stopped() {
  if (raf) cancelAnimationFrame(raf)
  raf = 0
  lastRaf = -1
  lastDraw = -1
  if (pace.running) {
    pace.running = false
    for (const fn of listeners) fn(-1)
  }
}

// Start the loop if any canvas wants frames (call when something turns on).
export function wake() {
  if (raf || document.hidden || !anyWants()) return
  pace.running = true
  lastRaf = -1
  lastDraw = -1
  winStart = performance.now()
  winFrames = 0
  grace(1.5) // the first frames after a pause are never typical
  raf = requestAnimationFrame(frame)
}

// Wrap the clock back by whole loops. `force`: even if it might be seen
// (only after rebaseForceSeconds; the gate pulse, orb and caustics still
// loop seamlessly, slow noise drifts may shift once).
export function rebase(force = false) {
  if (pace.holdRebase) return
  if (pace.time < (force ? P.rebaseForceSeconds : P.rebaseAfterSeconds)) return
  const shift = Math.floor(pace.time / LOOP_SECONDS) * LOOP_SECONDS
  pace.time -= shift
  pace.drift += shift
}

// A canvas: { wants(): bool, tick(time, dt) }. Returns the remove function.
export function addDriver(d) {
  drivers.add(d)
  wake()
  return () => {
    drivers.delete(d)
    if (!anyWants()) stopped()
  }
}

// Called after every drawn frame with its timestamp (or -1 when the loop stops).
export function onFrame(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

// Called with the new ladder step when quality changes.
export function onStep(fn) {
  stepListeners.add(fn)
  return () => stepListeners.delete(fn)
}

// Runs fn after `seconds` of visible time, counted on the loop's frames
// (so it waits while the tab is hidden). Returns a cancel function.
export function after(seconds, fn) {
  let left = seconds * 1000
  let prev = -1
  let raf2 = 0
  const step = (now) => {
    raf2 = 0
    if (prev >= 0) left -= Math.min(100, now - prev)
    prev = now
    if (left <= 0) return fn()
    raf2 = requestAnimationFrame(step)
  }
  const onVis = () => {
    if (document.hidden) {
      cancelAnimationFrame(raf2)
      raf2 = 0
    } else if (!raf2 && left > 0) {
      prev = -1
      raf2 = requestAnimationFrame(step)
    }
  }
  document.addEventListener('visibilitychange', onVis)
  if (!document.hidden) raf2 = requestAnimationFrame(step)
  return () => {
    cancelAnimationFrame(raf2)
    document.removeEventListener('visibilitychange', onVis)
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopped()
    else {
      rebase()
      wake()
    }
  })
}
