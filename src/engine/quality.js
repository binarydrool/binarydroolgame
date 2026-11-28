import config from '../game.config.js'

// What each quality level does (config.qualityLevels). The ladder that picks
// the level (and the 30 fps fallback) lives in loop.js.
// (Run 29) On a touch device (`touch` true) every level takes the lightest fog
// steps and thinner props (config.touch.start: uniforms and instance counts
// only, nothing compiles); made once a level. A desktop gets the level itself.
const TOUCH_LEVELS = {}
export function levelSettings(level, touch = false) {
  const base = config.qualityLevels[level] ?? config.qualityLevels.high
  if (!touch) return base
  const S = config.touch.start
  return (TOUCH_LEVELS[level] ??= { ...base, fogSteps: Math.min(base.fogSteps, S.fogSteps), props: Math.min(base.props, S.props) })
}
