import config from '../game.config.js'

// THE LASER'S STRIPS (Run 10), in plain JavaScript so the Node heap test
// runs it: the laser mesh (Laser.jsx) is STRIPS flat strips, 4 corners
// each (position: a strip's start, aB: its end): the Act 1 loop's
// beam.maxBounces, then the branch's branch.maxLegs (Run 11: 16, it runs
// 13 legs to Doors). Fixed: made once.
export const LOOP_STRIPS = config.beam.maxBounces
export const BRANCH_STRIPS = config.branch.maxLegs
export const STRIPS = LOOP_STRIPS + BRANCH_STRIPS
// Writes a trace's pieces into one half of the strips (`half` 0: the Act 1
// loop, 1: the branch), only the first `clip.shown` meters of it if a clip
// is given (an object: no number handed over); the half's unused strips are
// folded to nothing (zero length). Only when it changes.
export function writeLaser(geo, trace, half = 0, on = true, clip = null) {
  const pos = geo.attributes.position.array
  const b = geo.attributes.aB.array
  const y = trace.y
  const count = half === 0 ? LOOP_STRIPS : BRANCH_STRIPS
  const first = half === 0 ? 0 : LOOP_STRIPS
  const n = on ? Math.min(trace.n, count) : 0
  let left = clip === null ? 1e9 : clip.shown
  for (let i = 0; i < count; i++) {
    const s = trace.segs[i]
    let k = 0
    if (i < n && left > 0) {
      const dx = s.bx - s.ax
      const dz = s.bz - s.az
      const len = Math.sqrt(dx * dx + dz * dz)
      k = len > left ? left / len : 1
      left -= len
    }
    for (let c = 0; c < 4; c++) {
      const j = ((first + i) * 4 + c) * 3
      if (k <= 0) {
        pos[j] = b[j] = 0
        pos[j + 1] = b[j + 1] = -500
        pos[j + 2] = b[j + 2] = 0
        continue
      }
      pos[j] = s.ax
      pos[j + 1] = y
      pos[j + 2] = s.az
      b[j] = s.ax + (s.bx - s.ax) * k
      b[j + 1] = y
      b[j + 2] = s.az + (s.bz - s.az) * k
    }
  }
  geo.attributes.position.needsUpdate = true
  geo.attributes.aB.needsUpdate = true
}

