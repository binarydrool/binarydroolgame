import config from '../game.config.js'
import { freeSpot } from '../sectors/jump.js'
import { insideBlocker } from '../levels/gates/fences.js'
import { groundAt } from '../world/ground.js'
import { DISC } from '../sectors/geometry.js'

// (Run 28) BACKING OUT OF A CLOSE VIEW (Esc, E or a step), in plain JavaScript
// (the Node tests check every machine's view). You come out straight back
// along the close view's own line: from what it looks at (r.lookX, r.lookZ)
// out through where its camera stood (r.x, r.z), ending player.backOut.distance
// in front of what it looks at, at eye height, facing it. That spot must be
// free sand by the walker's rules (off every machine's circle, the Gate column
// and every shut wall, by backOut.clear): if it is not, the spot moves on out
// along the same line (backOut.step at a time, up to backOut.far), and only
// then, if still not free, to the nearest free spot (sectors/jump.js freeSpot).
// Player.jsx puts you there when the view ends (its camera then eases back
// along the line to your eyes). Rare: once a close view, never a frame's work.
// Returns { x, z, yaw, pitch } (yaw as Player.jsx's: 0 north, + turned left;
// pitch radians, + up).
const COLUMN = { x: 0, z: 0, r: config.world.gate.radius + config.player.gateClearance }
export function backOutSpot(r, blockers) {
  const B = config.player.backOut
  const obs = [COLUMN, ...blockers]
  let dx = r.x - r.lookX
  let dz = r.z - r.lookZ
  let d = Math.hypot(dx, dz)
  if (d < 1e-3) {
    // (a view straight down on what it looks at: out to the south of it)
    dx = 0
    dz = 1
    d = 1
  }
  dx /= d
  dz /= d
  const free = (x, z) => {
    const wall = DISC.edge - config.world.wallInset - B.clear
    if (Math.hypot(x, z) > wall) return false
    for (const o of obs) if (insideBlocker(o, x, z, B.clear)) return false
    return true
  }
  let x = r.lookX + dx * B.distance
  let z = r.lookZ + dz * B.distance
  for (let s = B.distance; s <= B.far && !free(x, z); s += B.step) {
    x = r.lookX + dx * s
    z = r.lookZ + dz * s
  }
  if (!free(x, z)) {
    const q = freeSpot(x, z, obs, B.clear)
    x = q.x
    z = q.z
  }
  const ex = r.lookX - x
  const ez = r.lookZ - z
  const flat = Math.hypot(ex, ez) || 1
  const eyeY = groundAt(x, z) + config.player.eyeHeight
  return { x, z, yaw: Math.atan2(-ex, -ez), pitch: Math.atan2((r.lookY ?? eyeY) - eyeY, flat) }
}
