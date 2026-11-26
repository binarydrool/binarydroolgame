import config from '../game.config.js'

// THE DISC'S MATH, shared by the world (walking, the sand's seams), the
// legend map, the full map and the Node tests, so they can never disagree.
// Plain JavaScript: no React, no three.js (the tests run it in Node).
//
// Directions. North is straight ahead of where you land: world −z (the glide
// ends facing it, across the Gate). A bearing is an angle clockwise from
// north as seen from the dome looking down, so east (90°) is world +x.
// Slice 1 is centered on north; slices 2, 3 ... follow clockwise.
// Rings count from the outer edge in: Ring 1 is the edge, Ring 4 is next to
// the Gate area (sector 33).

export const TAU = Math.PI * 2
const d = config.world.disc

export const DISC = {
  gateR: d.gateRadius,
  ringW: d.ringWidth,
  rings: d.rings,
  slices: d.slices,
  edge: d.gateRadius + d.rings * d.ringWidth,
  sliceAngle: TAU / d.slices,
}
export const GATE_ID = DISC.rings * DISC.slices + 1 // 33

export const mod = (a, n) => ((a % n) + n) % n

// Bearing of a point on the sand (0 ≤ bearing < 2π).
export function bearingOf(x, z) {
  return mod(Math.atan2(x, -z), TAU)
}

// The point at a bearing and a distance from the center.
export function pointAt(bearing, r) {
  return { x: Math.sin(bearing) * r, z: -Math.cos(bearing) * r }
}

// Ring k's inner and outer radius (k = 1 is the outer edge).
export function ringBounds(ring) {
  const inner = DISC.gateR + (DISC.rings - ring) * DISC.ringW
  return { inner, outer: inner + DISC.ringW }
}

// Slice s's bearings: centered on (s − 1) × 45°, from center − 22.5° up to
// (not including) center + 22.5°. Slice 1's `from` is negative (it straddles north).
export function sliceBounds(slice) {
  const center = (slice - 1) * DISC.sliceAngle
  return { from: center - DISC.sliceAngle / 2, to: center + DISC.sliceAngle / 2, center }
}

export function sliceAt(bearing) {
  return (Math.floor(mod(bearing + DISC.sliceAngle / 2, TAU) / DISC.sliceAngle) % DISC.slices) + 1
}

// 0 = the Gate area, 1..4 = a ring, -1 = past the disc's edge.
export function ringAt(r) {
  if (r < DISC.gateR) return 0
  if (r >= DISC.edge) return -1
  const fromCenter = Math.min(DISC.rings - 1, Math.floor((r - DISC.gateR) / DISC.ringW))
  return DISC.rings - fromCenter
}

export function sectorIdOf(ring, slice) {
  return ring === 0 ? GATE_ID : (ring - 1) * DISC.slices + slice
}

// Which sector a point on the sand is in (an id 1..33), or null past the edge.
export function sectorIdAt(x, z) {
  const ring = ringAt(Math.hypot(x, z))
  if (ring < 0) return null
  if (ring === 0) return GATE_ID
  return sectorIdOf(ring, sliceAt(bearingOf(x, z)))
}

// The player turns by yaw (radians): 0 faces north, positive turns left.
export function forwardOf(yaw) {
  return { x: -Math.sin(yaw), z: -Math.cos(yaw) }
}
export function rightOf(yaw) {
  return { x: Math.cos(yaw), z: -Math.sin(yaw) }
}
export function facingBearing(yaw) {
  return mod(-yaw, TAU)
}

// ── THE MAPS (legend and full): north up ───────────────────────────────
// Map units: the disc's edge is radius MAP_R around (0, 0); x to the right,
// y down (SVG). World x → map x, world z → map y, so north (−z) is up.
export const MAP_R = 100
export const mapScale = MAP_R / DISC.edge

export function worldToMap(x, z) {
  return { x: x * mapScale, y: z * mapScale }
}
// A point on the map at a bearing and a map radius.
export function mapPoint(bearing, r) {
  return { x: Math.sin(bearing) * r, y: -Math.cos(bearing) * r }
}
// The bearing of a map point (the map's own inverse).
export function mapBearing(x, y) {
  return mod(Math.atan2(x, -y), TAU)
}
// SVG rotate() (degrees, clockwise on screen) for an arrow drawn pointing up.
export function mapArrowDegrees(yaw) {
  return (facingBearing(yaw) * 180) / Math.PI
}

const f = (v) => +v.toFixed(3)

// The SVG path of one sector's wedge on the map (the Gate: a circle).
export function wedgePath(s) {
  if (s.ring === 0) {
    const r = s.bounds.outer * mapScale
    return `M ${f(-r)} 0 A ${f(r)} ${f(r)} 0 1 0 ${f(r)} 0 A ${f(r)} ${f(r)} 0 1 0 ${f(-r)} 0 Z`
  }
  const r0 = s.bounds.inner * mapScale
  const r1 = s.bounds.outer * mapScale
  const a = mapPoint(s.bounds.from, r1)
  const b = mapPoint(s.bounds.to, r1)
  const c = mapPoint(s.bounds.to, r0)
  const e = mapPoint(s.bounds.from, r0)
  // bearings grow clockwise on screen = SVG sweep flag 1
  return `M ${f(a.x)} ${f(a.y)} A ${f(r1)} ${f(r1)} 0 0 1 ${f(b.x)} ${f(b.y)} L ${f(c.x)} ${f(c.y)} A ${f(r0)} ${f(r0)} 0 0 0 ${f(e.x)} ${f(e.y)} Z`
}
