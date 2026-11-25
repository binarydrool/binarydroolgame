import { createContext, useContext } from 'react'
import { Color } from 'three'

// The camera sits this far from the picture. Everything is laid out on the
// flat plane z = 0 so percentages of the picture map straight to positions.
export const CAMERA_Z = 10
export const CAMERA_FOV = 35

// Size of the visible area (in 3D units) at the picture plane.
export function visibleSize(aspect) {
  const h = 2 * CAMERA_Z * Math.tan((CAMERA_FOV * Math.PI) / 360)
  return { vw: h * aspect, vh: h }
}

// "Cover" the screen with the picture (like CSS background-size: cover),
// keeping the focus point as close to the middle as the crop allows.
// Works in any units. Returns the picture's size and its center offset (y up).
export function coverBox(vw, vh, imgAspect, focus, overscan = 1) {
  let W, H
  if (vw / vh > imgAspect) {
    W = vw
    H = vw / imgAspect
  } else {
    H = vh
    W = vh * imgAspect
  }
  W *= overscan
  H *= overscan
  const clamp = (v, m) => Math.max(-m, Math.min(m, v))
  const cx = clamp((0.5 - focus.x / 100) * W, (W - vw) / 2)
  const cy = clamp((focus.y / 100 - 0.5) * H, (H - vh) / 2)
  return { W, H, cx, cy }
}

// Extra zoom so parallax sliding never shows the picture's edges.
export function overscanFor(config, reducedMotion) {
  const on = config.parallax.on && !(reducedMotion && !config.reducedMotion.parallax)
  return 1 + (on ? (config.parallax.amount * 2.4) / 100 : 0)
}

// Same box in screen pixels (for the HTML poster and the no-3D fallback).
export function pixelBox(vw, vh, imgAspect, focus, overscan) {
  const { W, H, cx, cy } = coverBox(vw, vh, imgAspect, focus, overscan)
  return { W, H, left: vw / 2 + cx - W / 2, top: vh / 2 - cy - H / 2 }
}

// 3D layout: helpers that turn picture percentages into 3D positions.
export function computeLayout(aspect, imgAspect, focus, overscan) {
  const { vw, vh } = visibleSize(aspect)
  const { W, H, cx, cy } = coverBox(vw, vh, imgAspect, focus, overscan)
  const pt = (px, py) => [cx + (px / 100 - 0.5) * W, cy + (0.5 - py / 100) * H]
  const rect = (r) => {
    const [x0, y0] = pt(r.left, r.top)
    const [x1, y1] = pt(r.right, r.bottom)
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y0 - y1 }
  }
  // picture-uv rectangle (0..1, y up) for a percent rect — for sampling the picture in shaders
  const uvRect = (r) => [r.left / 100, 1 - r.bottom / 100, (r.right - r.left) / 100, (r.bottom - r.top) / 100]
  return { W, H, cx, cy, vw, vh, pt, rect, uvRect }
}

export const PortalContext = createContext(null)
export const usePortal = () => useContext(PortalContext)

// Per-layer info: its draw order (back to front) and its settings section.
export const LayerContext = createContext({ order: 0, settings: {} })
export const useLayer = () => useContext(LayerContext)

export const color = (hex) => new Color(hex)

// The gate's slow breathing, shared by the gate clouds and the man's rim light.
export function gatePulse(t, seconds, amount) {
  if (!seconds) return 1
  return 1 + amount * Math.sin((t / seconds) * Math.PI * 2)
}

// ── the opening (config.intro) ────────────────────────────────────────
export const clamp01 = (v) => Math.max(0, Math.min(1, v))
export const smooth = (p) => p * p * (3 - 2 * p)
// How far along an intro beat is (0 = not started, 1 = done) at intro time t.
export function beat(t, b) {
  if (!b) return 1
  return clamp01((t - b.start) / Math.max(0.001, b.length))
}
// Seconds into the opening (already multiplied by intro.speed). Huge when the
// opening is skipped, so every beat reads as done.
export const INTRO_DONE = 1e5
export function introTime(intro, clockT) {
  const r = intro.current
  if (r.skip) return INTRO_DONE
  if (r.start == null) return 0
  return (clockT - r.start) * (r.speed > 0 ? r.speed : 1)
}

// The gold thread (intro "line" beat), shared by the gate and the picture
// under it. It ignites at the orb's spot (the block is gone by then) and shoots both ways:
// up out of the top of the screen and down to the sand. grow: how far it
// has reached (0..1, both ends arrive together). glow: its brightness, with
// a soft flicker and hum; it hands over to the gate as the gate opens.
export function introLine(t, ic) {
  const p = beat(t, ic.line)
  const open = beat(t, ic.open)
  if (p <= 0 || open >= 1) return { grow: p > 0 ? 1 : 0, glow: 0 }
  const flicker = 0.82 + 0.1 * Math.sin(t * 23.0) * Math.sin(t * 7.3) + 0.08 * Math.sin(t * 61.0)
  return { grow: smooth(clamp01(p * 1.6)), glow: clamp01(p * 4) * (1 - smooth(open)) * flicker }
}

// The opening's shared plan (intro seconds), worked out from config.intro.
// Everything that has to line up reads it from here, so retiming one beat
// keeps the rest together:
//  block: it plays ALONE on black first. It fades in at block.start,
//    scrambles, and is fully locked in at lockTo (block.lockIn after it
//    appears). It holds still for block.hold so it reads (to blockOutAt),
//    then fades out completely over block.fadeOut. It's gone at blockEnd:
//    that's when the line fires and the camera starts pulling back.
//  gather: the bits fly in and the orb forms from them (its ring closing
//    in), all on ONE eased curve (gatherAt) lasting gather.length seconds.
//    It runs WHILE the gate opens and ends exactly when the gate is fully
//    open (never before the block is gone). The orb is empty: nothing in it.
//  landed: the last bit lands = the orb has formed = the gate is fully open.
//  arrowAt: after a quiet beat (intro.quiet) with the empty orb, the up
//    arrow fades in (the 3D orb tells the words, see Orb.jsx) and the orb is
//    clickable. end: the arrow is fully in (arrow.length later).
export function introPlan(ic) {
  const b = ic?.block ?? {}
  const b0 = b.start ?? 0
  const lockTo = b0 + Math.max(0.6, b.lockIn ?? 1.4)
  // all bits flip at first, then lock in one by one until lockTo
  const lockFrom = b0 + Math.max(0.3, (lockTo - b0) * 0.25)
  const blockOutAt = lockTo + Math.max(0, b.hold ?? 0.4)
  const fadeOut = Math.max(0.05, b.fadeOut ?? 0.4)
  const blockEnd = blockOutAt + fadeOut
  const gateOpen = ic?.open ? ic.open.start + ic.open.length : blockEnd + 1.6
  const want = Math.max(0.3, ic?.gather?.length ?? 1.6)
  // the orb finishes forming exactly when the gate finishes opening
  const landed = Math.max(blockEnd + 0.3, gateOpen)
  const gatherStart = Math.max(blockEnd, landed - want)
  const gather = landed - gatherStart
  const quiet = Math.max(0, ic?.quiet ?? 0.4)
  const arrowAt = landed + quiet
  const arrowLength = Math.max(0.05, ic?.arrow?.length ?? 0.5)
  return { lockFrom, lockTo, blockOutAt, fadeOut, blockEnd, gateOpen, gatherStart, gather, landed, quiet, arrowAt, arrowLength, end: arrowAt + arrowLength }
}

// When the whole opening ends (the last beat's end), in intro seconds.
export function introEnd(ic) {
  let end = introPlan(ic).end
  for (const k of ['block', 'darkness', 'line', 'open', 'pillars']) if (ic?.[k]?.length != null) end = Math.max(end, (ic[k].start ?? 0) + ic[k].length)
  return end
}

// Ease in and out with an adjustable strength: k = 1 steady, 2 gentle,
// 3+ holds at both ends longer. Starts and lands with no jerk.
export function easeInOut(p, k = 2) {
  const a = Math.pow(clamp01(p), k)
  const b = Math.pow(1 - clamp01(p), k)
  return a / Math.max(1e-6, a + b)
}
// The other way round: at what share of the time easeInOut reaches g.
export function easeInOutInverse(g, k = 2) {
  const v = clamp01(g)
  if (v <= 0) return 0
  if (v >= 1) return 1
  const r = Math.pow(v / (1 - v), 1 / k)
  return r / (1 + r)
}

// The camera's zoom in the opening at intro time t (1 = normal view). It
// holds still, close in, while the block plays alone. The moment the block
// is gone (and the line fires) it pulls back in one slow eased move that
// lasts the rest of the opening (intro.camera).
export function cameraZoomAt(t, ic) {
  const c = ic?.camera ?? {}
  const Z = Math.max(1, c.zoom ?? 1)
  const end = introEnd(ic ?? {})
  if (Z <= 1.001 || !(t < end)) return 1
  const from = Math.min(introPlan(ic ?? {}).blockEnd, end - 0.1)
  if (t <= from) return Z
  return Math.pow(Z, 1 - easeInOut((t - from) / (end - from), c.curve ?? 2))
}

// The gather (0 = not started, 1 = done): the ONE curve the orb forming,
// its ring closing in and the bits landing all follow.
export function gatherAt(t, ic) {
  const P = introPlan(ic)
  return easeInOut((t - P.gatherStart) / P.gather, ic?.gather?.curve ?? 2.2)
}

// The forming orb's size compared with its normal size: its ring starts
// a little wider and closes in on the gather curve (1 = formed).
export const ORB_RING = 0.35
export function orbRingAt(t, ic) {
  return 1 + ORB_RING * (1 - gatherAt(t, ic))
}

// How big the opening's binary block is drawn, compared with its normal
// size in the orb: its width is intro.block.size times its orb's width. It
// doesn't change while it plays (it fades out at that size). widthShare:
// the block's width ÷ its orb's width (from OrbLabel's measuring; about 0.88).
export function blockScale(ic, widthShare = 0.88) {
  return Math.max(1, (ic?.block?.size ?? ic?.block?.startSize ?? 3) / Math.max(0.2, widthShare || 0.88))
}

// Where the gate's light really ends in the clean picture, left and right
// (percent of the picture width, layout → gateLight). The paint-out of the
// baked digits eats a little into the gate, so its light stops short of the
// gate box. The edge binary, its drips and the inner edge sit on these lines.
export function gateLightEdges(lay) {
  const g = lay.gate
  const L = lay.gateLight ?? {}
  return { left: L.left ?? g.left, right: L.right ?? g.right }
}

// The live gate: the painted gate's sides and foot, but running up past the
// top of the picture (gateSky.top), so it reads as ONE gate all the way up.
export function liveGate(lay, config) {
  const top = config.gateSky?.top
  return { ...lay.gate, top: typeof top === 'number' ? Math.min(top, lay.gate.top) : lay.gate.top }
}

// How far the gate's opening has reached its own side edges (0 = not yet,
// 1 = the frame is fully open). Things that live on the gate's frame (the
// inner edge, the edge binary, the drips) only appear once the line has
// opened the gate out to them.
export function edgesOpen(t, ic) {
  return smooth(clamp01((beat(t, ic.open) - 0.6) / 0.35))
}

// Up/down parallax: only far layers (light rays, the gate's clouds, the
// back row of pillars) move up and down, by parallax.vertical of their
// sideways slide. The picture and the man never move at all.
export function verticalShift(config, parallax, layout, depth) {
  return -parallax.current.y * (config.parallax.amount / 100) * layout.W * depth * (config.parallax.vertical ?? 0.35)
}
