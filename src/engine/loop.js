import config from '../game.config.js'
import { buildLadder } from './ladder.js'

// THE FRAME LOOP: one requestAnimationFrame loop for the whole page. Every
// 3D canvas (the painted frame, the world) registers here and is drawn on the
// same beat. Never setTimeout: frames follow the display's own refresh.
//
// Pacing. The loop measures the screen's refresh (60 Hz, 120 Hz ProMotion,
// 144 Hz ...) from the rAF timestamps, snapped to a real screen rate, and
// draws every Nth refresh so the frames are evenly spaced and never over
// 60 fps: 60 Hz → every refresh, 120 Hz → every other one, 75 Hz → every other.
// Each drawn frame advances the animation clock by exactly N refreshes (a
// late frame by however many refreshes really passed), so motion is smooth
// and runs on real elapsed time.
//
// Quality ladder (performance.quality = 'auto', steps in ladder.js): the
// draw resolution first (1.5x → 1.25x → 1x → 0.85x of CSS pixels, never
// above the screen's own), then the effects (high → medium → low), and
// only then low at 30 fps. It starts on a step picked from the GPU (gpu.js).
// A second is slow when too many frames missed their beat (took 2+
// refreshes) or the frame rate is under dropBelowFps, and never when hardly
// a beat was missed at the full rate (steadyMissedShare); dropAfterSeconds of
// slow seconds in a row → a step down. A single stall (a shader compiling)
// is left out of the count, never the whole second. A step up only after a
// long smooth stretch, on trial: if it gets slow again soon, it is undone
// and that step waits much longer next time (and after a few failures it
// is never tried again).
//
// The clock is wrapped back by whole 300 s loops when that can't be seen
// (the tab coming back, the map opening) so shader times stay small.
// Nothing runs while the tab is hidden, or when no canvas wants frames.

const P = config.performance
const LOOP_SECONDS = 300 // the clock wraps by whole multiples of this (the gate pulse, orb float and caustics all loop on it)
const SCREEN_DPR = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1

// How many refreshes per drawn frame, for a target rate on this screen:
// the fewest that keep the frame rate at or under the target (60 fps at
// most), allowing performance.maxOverTarget above it. 60 Hz → 1, 120 Hz → 2,
// 75 Hz → 2 (37.5 fps), 144 Hz → 3 (48 fps), 165 Hz → 3 (55 fps).
export function dividerFor(refreshHz, fps) {
  return Math.max(1, Math.ceil(refreshHz / (fps * (1 + (P.maxOverTarget ?? 0))) - 1e-9))
}

const ladder = buildLadder(P, SCREEN_DPR)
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
  scale: ladder[0].scale, // the draw resolution (device pixels per CSS pixel)
  dpr: SCREEN_DPR, // the screen's own pixel ratio
  missed: 0, // share of frames that missed their beat, last second
  stalls: 0, // single long stalls left out of the judging, in total
  gpu: '', // the GPU name the browser reports (gpu.js)
  gpuKind: 'unknown',
  drawW: 0, // the world's real drawn size in pixels (World.jsx)
  drawH: 0,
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

function anyWants() {
  for (const d of drivers) if (d.wants()) return true
  return false
}

function setDivider() {
  const before = pace.divider
  pace.targetFps = ladder[pace.step].fps
  pace.level = ladder[pace.step].level
  pace.scale = ladder[pace.step].scale
  pace.divider = dividerFor(pace.refreshHz, pace.targetFps)
  return pace.divider !== before
}

// The step to start on (picked from the GPU before anything draws).
export function startAt(i) {
  pace.step = Math.max(0, Math.min(ladder.length - 1, i))
  setDivider()
}

// The screen's refresh, from the gaps between rAF calls, in windows of
// refreshWindow gaps. Each window's MEDIAN gap (the rate frames really
// arrive at, not its fast edge) is snapped to a real screen rate
// (screenRates: 48, 50, 60, 72 ... 165 Hz) when it is within refreshSnap of
// one, and most of the window's gaps sit on that beat. Only then is it
// evidence, and the guess changes only after several windows in a row
// agree: refreshConfirm (a faster or a first rate) or refreshConfirmSlow (a
// slower one, which must also be as tight as a real screen's beat, so a GPU
// that steadily needs 20 ms is never taken for a 50 Hz screen). So a screen
// faster than the frames really arriving is never assumed.
// (Run 3's "66 Hz": it took the fast edge of the gaps (the 20th percentile)
// and believed a faster rate at once; Brave's timestamps wobble about 1 ms,
// so it read 64 to 75 Hz on a 60 Hz screen, and then real 60 fps looked slow.)
let pending = null // { hz, n }: a different rate seen in n windows in a row
function sampleRefresh(gap) {
  if (gap <= 2 || gap > 100) return
  rafGaps.push(gap)
  if (rafGaps.length < P.refreshWindow) return
  const sorted = rafGaps.slice().sort((a, b) => a - b)
  rafGaps.length = 0
  const hz = snapRate(1000 / sorted[sorted.length >> 1])
  if (!hz) return void (pending = null)
  const beat = 1000 / hz
  const on = sorted.filter((g) => Math.abs(g - beat) < beat * 0.1)
  if (on.length < sorted.length * P.refreshAgree) return void (pending = null)
  if (hz === pace.refreshHz) {
    pending = null
    return
  }
  const slower = hz < pace.refreshHz
  if (slower) {
    const m = on.reduce((a, g) => a + g, 0) / on.length
    const sd = Math.sqrt(on.reduce((a, g) => a + (g - m) * (g - m), 0) / on.length)
    if (sd > beat * P.refreshTight) return void (pending = null)
  }
  pending = pending?.hz === hz ? { hz, n: pending.n + 1 } : { hz, n: 1 }
  if (pending.n >= (slower ? P.refreshConfirmSlow : P.refreshConfirm)) {
    pending = null
    adoptRefresh(1000 / hz)
  }
}

// The real screen rate nearest to hz, or 0 if none is close enough.
export function snapRate(hz) {
  let best = 0
  for (const r of P.screenRates) if (Math.abs(hz - r) <= r * P.refreshSnap && (!best || Math.abs(hz - r) < Math.abs(hz - best))) best = r
  return best
}

function adoptRefresh(ms) {
  pace.refreshMs = ms
  pace.refreshHz = Math.round(1000 / ms)
  if (setDivider()) grace()
}

// Hold the judging for a moment (after a change or a pause). Counted on
// the same clock as the frames (the rAF timestamps), so the two never drift.
export function grace(seconds = P.graceSeconds) {
  const base = lastRaf >= 0 ? lastRaf : performance.now()
  graceUntil = Math.max(graceUntil, base + seconds * 1000)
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
// Missed beats are counted directly: a frame that took 1.5 beats or more
// (the beat = one refresh, or N on a fast screen) missed at least one.
// A single stall over hitchMs is left out of the numbers (and the second
// is judged on the rest), so one compile can't hide a slow machine.
function judge(now) {
  const secs = (now - winStart) / 1000
  pace.fps = winFrames / secs
  winStart = now
  winFrames = 0
  const beat = pace.refreshMs * pace.divider
  let n = 0
  let total = 0
  let missed = 0
  let on = 0
  let stall = 0
  for (const g of drawGaps) {
    if (g > P.hitchMs) {
      stall++
      continue
    }
    n++
    total += g
    if (g >= beat * 1.5) missed++
    if (Math.abs(g - beat) < pace.refreshMs * 0.5) on++
  }
  if (n > 2) {
    const m = total / n
    let v = 0
    for (const g of drawGaps) if (g <= P.hitchMs) v += (g - m) * (g - m)
    pace.jitterMs = Math.sqrt(v / n)
    pace.even = on / n
    pace.missed = missed / n
  }
  drawGaps.length = 0
  pace.stalls += stall
  if (ladder.length < 2 || now < graceUntil || total < 400) return
  const fps = (n * 1000) / total // the rate without the stall
  const expected = pace.refreshHz / pace.divider
  // steady (hardly a beat missed, the rate on target) is never slow, whatever else
  const steady = missed / n <= P.steadyMissedShare && fps >= expected * 0.97
  const slow = !steady && (fps < expected * (P.dropBelowFps / 60) || missed / n > P.missedBeatShare)
  if (slow) {
    slowFor += total / 1000
    smoothFor = 0
  } else {
    slowFor = 0
    smoothFor = fps >= expected * 0.97 && missed / n < P.missedBeatShare * 0.25 ? smoothFor + total / 1000 : 0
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
  // (drawing every refresh, a gap that looks short is only a wobbly
  // timestamp: never skip that frame, it would show as a missed beat)
  const beats = Math.max(pace.divider === 1 ? 1 : 0, Math.round(beatsF))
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
