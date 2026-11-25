import config from './portal.config.js'

// Quality levels, best first. The portal starts at the first one allowed
// and (in 'auto') steps down when the frame rate drops. It never steps back
// up in the same visit, so it can't flicker between levels.
export const LEVELS = ['high', 'medium', 'low']

export function startLevel(device) {
  const q = config.performance.quality
  if (LEVELS.includes(q)) return q
  return device.low ? 'medium' : 'high'
}

export function levelSettings(level) {
  return config.qualityLevels[level] ?? config.qualityLevels.high
}

// Live numbers for the frame rate meter (written by the portal's frame
// driver, read by FpsMeter). Plain object: no React re-renders per frame.
export const stats = { frames: 0, level: '', running: false, contextLosses: 0 }
