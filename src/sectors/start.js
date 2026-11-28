import config from '../game.config.js'

// (Run 22) WHERE YOU START, in plain JavaScript (the Node tests check its
// rules): on open sand near the disc's far south wall (player.start: a
// bearing and a distance from the Gate's middle), facing north toward the
// Gate. A fresh game, the dev panel's "reset progress" and losing all 3
// lives set you here. Its own view toward the Gate (a band
// start.viewLength long, start.viewHalfWidth either side) and a circle
// round it (start.clear) stay clear of props (Run 26: the installations are long gone).
// (The Gate spot, player.startDistance south of the Gate's middle, where
// Runs 8 to 21 began, keeps its own rules: crystals.js inLandingView.)

const S = config.player.start
const B = (S.bearing * Math.PI) / 180

// { x, z (meters), yaw (radians: 0 north, + turned left: toward the Gate's middle) }
export const START = Object.freeze({
  x: Math.sin(B) * S.distance,
  z: -Math.cos(B) * S.distance,
  yaw: Math.atan2(Math.sin(B), -Math.cos(B)), // (facing the Gate: forward is (−sin yaw, −cos yaw))
})

// Is (x, z) in the start's view toward the Gate, or within start.clear of it?
export function inStartView(x, z) {
  const dx = x - START.x
  const dz = z - START.z
  if (dx * dx + dz * dz < S.clear * S.clear) return true
  const fx = -Math.sin(START.yaw)
  const fz = -Math.cos(START.yaw)
  const t = dx * fx + dz * fz
  const s = dx * fz - dz * fx
  return t > 0 && t < S.viewLength && Math.abs(s) < S.viewHalfWidth
}
