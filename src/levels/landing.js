import config from '../game.config.js'

// THE BRANCH'S LANDING CUE (Run 16), in plain JavaScript (no garbage): a
// branch often lands on the next sector's receiver behind you or high
// over your head. When it lands, that receiver's rim pulses gold until you
// look at it once (within landing.seeAngle of the middle of your view and
// landing.seeReach of it), and a faint gold glow runs along the sand under
// the branch's last leg for landing.seconds, so you know to look up and
// behind. Laser.jsx calls landed() (an event) and stepLanding() every
// frame; the receivers (BranchScene.jsx, BranchExtras.jsx) read
// pulseOf(); the sand reads the leg and the glow (Sand.jsx).

export const landing = { stop: -1, seen: 1, t: 0.5, ax: 0.5, az: 0.5, bx: 0.5, bz: 0.5, rx: 0.5, ry: 0.5, rz: 0.5, glow: 0.5, run: 0.5, dt: 0.5, camX: 0.5, camY: 0.5, camZ: 0.5, fx: 0.5, fy: 0.5, fz: 0.5, pulse: 0.5 }
reset(landing)
export function reset(L) {
  L.stop = -1
  L.seen = 1
  L.t = 1e6
  L.ax = L.az = L.bx = L.bz = 0
  L.rx = L.ry = L.rz = 0
  L.glow = 0
  L.run = 0
  L.dt = 0
  L.camX = L.camY = L.camZ = 0
  L.fx = L.fy = 0
  L.fz = -1
  L.pulse = 0
}
// The branch just landed on stop `stop`'s receiver at the end of its last leg (a → b, at height y).
export function landed(L, stop, ax, az, bx, bz, y) {
  L.stop = stop
  L.seen = 0
  L.t = 0
  L.ax = ax
  L.az = az
  L.bx = bx
  L.bz = bz
  L.rx = bx
  L.ry = y
  L.rz = bz
}
// One frame: set dt, camX, camY, camZ (your eyes) and fx, fy, fz (where you look: a unit vector) first.
export function stepLanding(L) {
  const C = config.landing
  L.t += L.dt
  if (L.t > 1e6) L.t = 1e6
  // the glow along the sand: it fades in, runs along the leg (a bright band from its start to the receiver, again and again), and fades out
  const s = Math.max(0.1, C.seconds)
  L.glow = L.t < s ? Math.min(1, L.t / 0.4) * (1 - (L.t / s) * (L.t / s)) : 0
  L.run = (L.t / Math.max(0.1, C.runSeconds)) % 1
  // the receiver's rim pulses until you have looked at it once
  if (!L.seen) {
    const dx = L.rx - L.camX
    const dy = L.ry - L.camY
    const dz = L.rz - L.camZ
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz)
    if (d < C.seeReach && d > 1e-3 && (dx * L.fx + dy * L.fy + dz * L.fz) / d > Math.cos((C.seeAngle * Math.PI) / 180)) L.seen = 1
  }
  L.pulse = L.seen ? 0 : 0.5 + 0.5 * Math.sin((L.t * Math.PI * 2) / Math.max(0.1, C.pulseSeconds))
}
// How strongly stop `stop`'s receiver pulses gold now (0..1).
export const pulseOf = (L, stop) => (L.stop === stop ? L.pulse : 0)
