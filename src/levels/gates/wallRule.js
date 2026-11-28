// (Run 27) THE ONE WALL RULE, for you, the rabbit, the jester and the spider
// alike (engine/fly.js, world/critters.js, world/spider.js): a shut wall of
// light (fences.js wedgeZone: its whole wedge, grown by fences.keep) is
//  • a keep out: a walker inside the zone (grown by its pad) slides out of it
//    the shortest way, its velocity into it gone (wallPush), and
//  • a line no step crosses: a step whose line from where it was to where it
//    lands crosses the wall itself (its seams: the two slice lines and the
//    ring edges, fences.js sIn, sOut) is not taken (wallsCrossed): the walker
//    stops where it was. (A step that starts inside a shut wedge never counts:
//    whatever stands there may walk out.)
// One scratch of one shape (WALL) carries every walker's numbers in and out,
// so these functions see one object shape only (never megamorphic: CLAUDE.md
// "shapes a frame function sees") and no number is handed to a call (V8
// would box it). Plain JavaScript, no garbage.

export const WALL = { x: 0.5, z: 0.5, vx: 0.5, vz: 0.5, pad: 0.5, extra: 0.5, ox: 0.5, oz: 0.5, u: 0.5 }
WALL.pad = 0
WALL.extra = 0

// is (WALL.x, WALL.z) inside zone b, grown by WALL.pad + WALL.extra?
export function wallHas(b) {
  const pad = WALL.pad + WALL.extra
  const x = WALL.x
  const z = WALL.z
  const dx = x - b.x
  const dz = z - b.z
  const R = b.r + pad
  if (dx * dx + dz * dz > R * R) return false
  const lo = b.lo - pad
  if (x * b.c0 + z * b.s0 <= lo) return false
  if (-(x * b.c1 + z * b.s1) <= lo) return false
  const rr = Math.sqrt(x * x + z * z)
  return rr > b.rIn - pad && rr < b.rOut + pad
}

// slides (WALL.x, WALL.z) out of zone b (grown by WALL.pad) the shortest way, its velocity (WALL.vx, vz) into it gone: 1 if it moved
export function wallPush(b) {
  const pad = WALL.pad
  const x = WALL.x
  const z = WALL.z
  const dx = x - b.x
  const dz = z - b.z
  const R = b.r + pad
  if (dx * dx + dz * dz > R * R) return 0
  const lo = b.lo - pad
  const p0 = x * b.c0 + z * b.s0 - lo
  if (p0 <= 0) return 0
  const p1 = -(x * b.c1 + z * b.s1) - lo
  if (p1 <= 0) return 0
  const rr = Math.sqrt(x * x + z * z)
  const pi = rr - (b.rIn - pad)
  if (pi <= 0) return 0
  const po = b.rOut + pad - rr
  if (po <= 0) return 0
  let nx = 0
  let nz = 0
  let d = 0
  if (p0 <= p1 && p0 <= pi && p0 <= po) {
    nx = -b.c0
    nz = -b.s0
    d = p0
  } else if (p1 <= pi && p1 <= po) {
    nx = b.c1
    nz = b.s1
    d = p1
  } else {
    const k = rr > 1e-6 ? 1 / rr : 0
    nx = pi <= po ? -x * k : x * k
    nz = pi <= po ? -z * k : z * k
    d = pi <= po ? pi : po
  }
  WALL.x = x + nx * (d + 1e-4)
  WALL.z = z + nz * (d + 1e-4)
  const inward = WALL.vx * nx + WALL.vz * nz
  if (inward < 0) {
    WALL.vx -= nx * inward
    WALL.vz -= nz * inward
  }
  return 1
}

// does the step from (WALL.ox, WALL.oz) to (WALL.x, WALL.z) cross zone b's wall (its seams)? 1 if it does, with
// WALL.u the share of the step where it first meets it (0..1); 0 if not (or if the step starts inside the wedge)
export function wallCrossed(b) {
  const ax = WALL.ox
  const az = WALL.oz
  const ex = WALL.x - ax
  const ez = WALL.z - az
  const len2 = ex * ex + ez * ez
  if (len2 < 1e-14) return 0
  // a quick no: the whole step far from the wedge's bounding circle
  const qx = b.x - ax
  const qz = b.z - az
  let t = (qx * ex + qz * ez) / len2
  t = t < 0 ? 0 : t > 1 ? 1 : t
  const cx = ax + ex * t - b.x
  const cz = az + ez * t - b.z
  if (cx * cx + cz * cz > b.r * b.r) return 0
  // a step that starts inside the wedge itself never counts (it may walk out)
  const ra = Math.sqrt(ax * ax + az * az)
  if (ax * b.c0 + az * b.s0 > 0 && -(ax * b.c1 + az * b.s1) > 0 && ra > b.sIn && ra < b.sOut) return 0
  let best = 2
  // the two slice lines: rays from the middle along the wedge's side (unit d0, d1), between its seam radii
  for (let k = 0; k < 2; k++) {
    const dx = k === 0 ? b.d0x : b.d1x
    const dz = k === 0 ? b.d0z : b.d1z
    const den = ex * dz - ez * dx // cross(e, d)
    if (den > -1e-12 && den < 1e-12) continue
    const u = -(ax * dz - az * dx) / den // A + u e on the line through the middle along d
    if (u < 0 || u > 1) continue
    const r = (ax * ez - az * ex) / -den // ...at r along d (cross(A, e) / cross(d, e))
    if (r < b.sIn || r > b.sOut) continue
    if (u < best) best = u
  }
  // the ring edges (arcs between the two slice lines): Ring 1 has no outer one (the disc's wall)
  const ae = ax * ex + az * ez
  const aa = ax * ax + az * az
  for (let k = 0; k < 2; k++) {
    const R = k === 0 ? b.sIn : b.sOut
    if (R > 1e8) continue
    const qb = 2 * ae
    const qc = aa - R * R
    const disc = qb * qb - 4 * len2 * qc
    if (disc < 0) continue
    const sq = Math.sqrt(disc)
    for (let m = 0; m < 2; m++) {
      const u = (-qb + (m === 0 ? -sq : sq)) / (2 * len2)
      if (u < 0 || u > 1 || u >= best) continue
      const px = ax + ex * u
      const pz = az + ez * u
      if (px * b.c0 + pz * b.s0 >= -1e-9 && -(px * b.c1 + pz * b.s1) >= -1e-9) best = u
    }
  }
  if (best > 1) return 0
  WALL.u = best
  return 1
}

// any shut wall in the list (the wedges among blockers) crossed by the step? 1 with WALL.u the first meeting (0..1)
export function wallsCrossed(blockers) {
  let hit = 0
  let u = 2
  for (let i = 0; i < blockers.length; i++) {
    const b = blockers[i]
    if (b.wedge !== 1) continue
    if (wallCrossed(b) === 1 && WALL.u < u) {
      u = WALL.u
      hit = 1
    }
  }
  if (hit === 1) WALL.u = u
  return hit
}
