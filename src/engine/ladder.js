// THE QUALITY LADDER and the GPU check. Plain JavaScript (no browser, no
// three.js), so the Node tests can check the ladder's order and the start.
//
// Each step is { scale, level, fps }:
//  scale: the draw resolution, in device pixels per CSS pixel (never above
//         the screen's own pixel ratio)
//  level: what the effects do (config.qualityLevels: high, medium, low)
//  fps:   the frame rate aimed for
// Resolution comes first: every render scale at 'high', then the effect
// steps at the lowest scale, and 30 fps only as the very last step.
// (Run 19) One more step before 30 fps: low at perf.lowScale (0.7x), still
// at the target rate (uniforms and the draw size only, as every other step).

export const LEVELS = ['high', 'medium', 'low']

const round = (v) => Math.round(v * 1000) / 1000

// (Run 29) `touch` (a phone or a tablet: { scale, level }, config.touch.start): the ladder starts at that draw size
// (never the phone's full pixel ratio) and level, then the same steps down from there (the desktop ladder's steps at
// or below both). Without it, exactly the desktop ladder.
export function buildLadder(perf, dpr = 1, touch = null) {
  if (touch) {
    const desk = buildLadder(perf, dpr)
    const fitT = round(Math.min(touch.scale, Math.max(0.5, dpr)))
    const lv = LEVELS.indexOf(touch.level)
    const rest = desk.filter((s) => s.scale <= fitT + 1e-9 && LEVELS.indexOf(s.level) >= lv && !(s.scale === fitT && s.level === touch.level && s.fps === perf.targetFps))
    return [{ scale: fitT, level: touch.level, fps: perf.targetFps }, ...rest]
  }
  const fit = (s) => round(Math.min(s, Math.max(0.5, dpr)))
  const scales = perf.renderScales?.length ? perf.renderScales : [1]
  if (perf.quality !== 'auto') {
    const level = LEVELS.includes(perf.quality) ? perf.quality : 'high'
    return [{ scale: fit(scales[0]), level, fps: perf.targetFps }]
  }
  const steps = []
  for (const s of scales) {
    const scale = fit(s)
    if (!steps.length || steps[steps.length - 1].scale !== scale) steps.push({ scale, level: 'high', fps: perf.targetFps })
  }
  const last = steps[steps.length - 1].scale
  steps.push({ scale: last, level: 'medium', fps: perf.targetFps })
  steps.push({ scale: last, level: 'low', fps: perf.targetFps })
  const lowest = perf.lowScale ? fit(perf.lowScale) : last
  if (lowest < last) steps.push({ scale: lowest, level: 'low', fps: perf.targetFps })
  steps.push({ scale: Math.min(last, lowest), level: 'low', fps: perf.fallbackFps })
  return steps
}

// What kind of GPU the browser reports: 'strong' (a separate graphics card,
// Apple's M chips), 'weak' (Intel and other built-in graphics, software
// drawing) or 'unknown' (a name we can't read, e.g. Safari's "Apple GPU").
export function classifyGpu(renderer) {
  const r = String(renderer || '').toLowerCase()
  if (!r.trim()) return 'unknown'
  if (/swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic/.test(r)) return 'weak'
  // AMD's built-in graphics (APUs) are weak, its cards are strong
  if (/radeon\(tm\) graphics|radeon graphics|vega \d+ graphics|radeon vega \d/.test(r)) return 'weak'
  if (/nvidia|geforce|quadro|rtx|gtx|radeon|\bamd\b|\brx ?\d{3,4}|apple m\d/.test(r)) return 'strong'
  if (/intel|uhd|iris|hd graphics|mali|adreno|powervr|videocore/.test(r)) return 'weak'
  return 'unknown'
}

// The step to start on: the first 'high' step whose scale is at or below
// the GPU kind's starting scale (perf.gpuStart).
export function startStepFor(ladder, kind, perf, touch = null) {
  if (touch) return 0 // (Run 29: a touch ladder starts at its own first step, whatever the GPU)
  const target = perf.gpuStart?.[kind] ?? perf.gpuStart?.unknown ?? Infinity
  const i = ladder.findIndex((s) => s.level === 'high' && s.scale <= target + 1e-6)
  return i < 0 ? 0 : i
}
