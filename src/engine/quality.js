import config from '../game.config.js'

// Quality levels, best first. The game starts at the first one allowed and
// (in 'auto') steps down when the frame rate drops. It never steps back up
// in the same visit, so it can't flicker between levels.
export const LEVELS = ['high', 'medium', 'low']

export function startLevel() {
  const q = config.performance.quality
  return LEVELS.includes(q) ? q : 'high'
}

export function nextLevel(level) {
  if (config.performance.quality !== 'auto') return level
  return LEVELS[Math.min(LEVELS.length - 1, LEVELS.indexOf(level) + 1)]
}

export function levelSettings(level) {
  return config.qualityLevels[level] ?? config.qualityLevels.high
}

// Live numbers for the frame rate meter (written by the frame driver that is
// in charge, read by PerfMeter). A plain object: no React re-renders per frame.
export const stats = { frames: 0, level: '', running: false, contextLosses: 0, scene: '' }
