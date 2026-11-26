import config from '../game.config.js'
import { pixelBox, overscanFor } from '../frame/layout.js'

// Where the painting sits on screen (CSS pixels): the same "cover" crop the
// painted frame uses, so clicks, the hint and the 3D line-up all agree.
export function paintBox(vw = window.innerWidth, vh = window.innerHeight) {
  const f = config.frame
  return pixelBox(vw, vh, f.imageAspect, f.layout.focus, overscanFor({ parallax: f.parallax, reducedMotion: { parallax: true } }, false))
}

// Picture percent → screen pixels.
export function paintToScreen(box, x, y) {
  return [box.left + (x / 100) * box.W, box.top + (y / 100) * box.H]
}

// The 3D camera pose at the start of the glide, worked out so the 3D world
// lines up with the painting on this screen: the gate column's width and
// foot, and the man's soles and eyes, all land where they are painted.
//
// The camera looks straight ahead (no tilt) along -z at the gate (center at
// the origin). Its "principal point" (where straight ahead lands on screen)
// is moved with a view offset, which is how a painting's horizon can sit
// anywhere. Unknowns: the focal length f (so the field of view), the camera's
// distance zc and height hc, and the principal point (px0, py0). The man
// stands at z = zm (player.startDistance) with his eyes eyeH up.
//   his eyes and soles:   f·eyeH / (zc − zm) = soles − eyes        → zc = zm + f·k
//   the gate's width:     2·f·R / √(zc² − R²) = painted width     → a quadratic in f
//   the gate's foot:      py0 + f·hc / (zc − R)  = painted foot
//   his soles:            py0 + f·hc / (zc − zm) = painted soles  → hc and py0
export function solveStart(vw = window.innerWidth, vh = window.innerHeight) {
  const P = config.opening.paint
  const R = config.world.gate.radius
  const zm = config.player.startDistance
  const eyeH = config.player.eyeHeight
  const box = paintBox(vw, vh)
  const [gL] = paintToScreen(box, P.gateLeft, 0)
  const [gR] = paintToScreen(box, P.gateRight, 0)
  const w = gR - gL
  const gx = (gL + gR) / 2
  const [, Yg] = paintToScreen(box, 0, P.gateFoot)
  const [, Yf] = paintToScreen(box, 0, P.soles)
  const [ex, Ye] = paintToScreen(box, P.eyes.x, P.eyes.y)

  const k = eyeH / Math.max(1, Yf - Ye)
  const a = k * k - (4 * R * R) / (w * w)
  const b = 2 * zm * k
  const c = zm * zm - R * R
  let f = 0
  if (Math.abs(a) > 1e-12) {
    const disc = b * b - 4 * a * c
    if (disc >= 0) {
      const r1 = (-b - Math.sqrt(disc)) / (2 * a)
      const r2 = (-b + Math.sqrt(disc)) / (2 * a)
      // normally exactly one root is positive (a < 0 < c); take it
      f = Math.max(r1, r2)
    }
  }
  // a sane field of view either way (a very odd window shape could break the solve)
  const fovOf = (ff) => (2 * Math.atan(vh / 2 / ff) * 180) / Math.PI
  if (!(f > 0)) f = vh / 2 / Math.tan((55 * Math.PI) / 360)
  let fov = fovOf(f)
  if (fov < 25 || fov > 95) {
    fov = Math.min(95, Math.max(25, fov))
    f = vh / 2 / Math.tan((fov * Math.PI) / 360)
  }
  const zc = zm + f * k
  const near = 1 / Math.max(0.01, zc - zm)
  const far = 1 / Math.max(0.01, zc - R)
  const hc = Math.max(0.12, (Yf - Yg) / (f * Math.max(1e-6, near - far)))
  const py0 = Yf - f * hc * near
  const px0 = gx
  // the man's sideways spot, so his painted head and his 3D head agree
  const manX = (ex - px0) / f / near
  return {
    w: vw,
    h: vh,
    fov,
    position: [0, hc, zc],
    offset: [vw / 2 - px0, vh / 2 - py0], // the view offset that puts the principal point at (px0, py0)
    man: { x: manX, z: zm },
    // meters per percent of the picture at the man's distance (for his cutout)
    manScale: eyeH / Math.max(0.1, P.soles - P.eyes.y),
    paint: { gateX: gx, gateFoot: Yg, gateWidth: w },
  }
}

// Shared, per-frame state of the opening: written by the 3D world each frame
// during the glide, read by the painted frame's wrapper (no React renders).
export const glide = {
  phase: 'frame', // 'frame' → 'glide' → 'world'
  t0: null, // scene time the glide started
  p: 0, // 0..1 progress
  start: null, // solveStart() result for this glide
  pre: null, // the same, kept fresh while waiting under the painting
  frameEl: null, // the painted frame's wrapper element (gets the zoom and the melt)
}

// Ease in and out with an adjustable strength (1 = steady, 2 = gentle, 3+ = longer holds).
export function easeInOut(p, k = 2) {
  const x = Math.min(1, Math.max(0, p))
  const a = Math.pow(x, k)
  const b = Math.pow(1 - x, k)
  return a / Math.max(1e-6, a + b)
}
