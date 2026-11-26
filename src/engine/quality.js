import config from '../game.config.js'

// What each quality level does (config.qualityLevels). The ladder that picks
// the level (and the 30 fps fallback) lives in loop.js.
export function levelSettings(level) {
  return config.qualityLevels[level] ?? config.qualityLevels.high
}
