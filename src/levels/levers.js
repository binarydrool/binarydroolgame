// A ROW OF HEAVY BRASS LEVERS, animated in plain JavaScript (no garbage):
// the 4 lever turn dials at A, B and C use it (the Switchboard keeps its
// own copy of the same swing in switchboard.js). A flip starts slow (heavy),
// snaps over and rebounds a little. Every number lives in the fx object's
// fields or typed arrays: set fx.now, then call stepLevers(fx).

export function createLeverFx(n, upAngle, states) {
  const fx = { n, up: upAngle + 0.5, now: 0.5, ang: new Float64Array(n), from: new Float64Array(n), to: new Float64Array(n), t0: new Float64Array(n) }
  fx.up = upAngle
  fx.now = 0
  for (let i = 0; i < n; i++) setLever(fx, i, !!states[i])
  return fx
}

// Puts lever i straight at up or down (no swing).
export function setLever(fx, i, isUp) {
  const a = isUp ? fx.up : -fx.up
  fx.ang[i] = fx.from[i] = fx.to[i] = a
  fx.t0[i] = -1e9
}

// Lever i starts its swing (up or down) now.
export function swingTo(fx, i, isUp) {
  fx.from[i] = fx.ang[i]
  fx.to[i] = isUp ? fx.up : -fx.up
  fx.t0[i] = fx.now
}

// One frame: every lever's angle (radians, + = up) for fx.now, with
// `seconds` for a flip and `bounce` (share) / `bounceSeconds` for the rebound.
export function stepLevers(fx, V) {
  const fs = Math.max(0.01, V.flipSeconds)
  const bs = Math.max(0.01, V.bounceSeconds)
  for (let i = 0; i < fx.n; i++) {
    const p = (fx.now - fx.t0[i]) / fs
    const a = fx.from[i]
    const b = fx.to[i]
    let ang
    if (p <= 0) ang = a
    else if (p < 1) ang = a + (b - a) * Math.pow(p, 2.2)
    else {
      const t = (p - 1) * fs
      ang = t < bs * 1.5 ? b - (b - a) * V.bounce * Math.sin((t / bs) * Math.PI * 2) * Math.exp((-4 * t) / bs) : b
    }
    fx.ang[i] = ang
  }
}
