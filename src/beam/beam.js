// THE BEAM ENGINE: the laser and the mirror cubes, in plain JavaScript (no
// React, no three.js), so the Node tests trace it and the 3D side only
// draws what it says (world/Laser.jsx).
//
// A laser starts at a point on the sand's map (x, z) with a direction and a
// height (y). It keeps that height and runs in straight lines until it hits
// something or leaves the disc:
//  • a MIRROR CUBE: a cube on a pulley (its height in steps, 0 to 15) that
//    turns in 16 steps of 22.5°. Only its front face has a mirror, and only
//    a window of it (cube.mirror tall). The beam bounces off that window if
//    the window spans the beam's height; any other part of the cube absorbs
//    it. Above or below the cube the beam simply passes.
//  • a BLOCKER (a pillar, a rock, a post): stops it, if it is tall enough
//    there (every shape has a bottom and a top, y0 and y1).
//  • a TARGET (a receiver, the Switchboard itself): stops it and reports
//    the hit.
//  • a PASS (the Gate column): lets it through (noted, never stopping it).
//  • the disc's edge: it leaves the disc.
// Shapes: { kind: 'circle', x, z, r, y0, y1 } (an upright cylinder) or
// { kind: 'box', x, z, hx, hz, angle, y0, y1 } (an upright box turned by
// `angle` about the up axis, like three.js rotation.y: local x → world
// (cos, −sin), local z → world (sin, cos)).
// A cube: { id, x, z, y (the sand under it), size, mirror, step, base,
// angle0 (its turn 0), turn (0..15), height (0..15), turnSteps }. Its
// front face is its local +z face: the mirror faces (sin a, cos a) with
// a = angle0 + turn × 2π / turnSteps.
//
// NO GARBAGE: traceBeam writes into a trace made once by createTrace, and
// stepLoop changes its loop in place, so the game can run them every frame
// (a Node test runs them 10,000 times and checks the heap).

export const TAU = Math.PI * 2
const EPS = 1e-7

// Every shape and every cube is made by these two, so they all share one
// layout (V8 then reads their numbers straight, with no boxing; shapes
// written as plain object literals still work, just a little slower).
// Every number field starts as a fraction, so it is kept as a double in place.
export function makeShape({ id = '', kind = 'circle', x = 0, z = 0, r = 0, hx = 0, hz = 0, angle = 0, y0 = -1e3, y1 = 1e3 }) {
  const s = { id, kind, x: 0.5, z: 0.5, r: 0.5, hx: 0.5, hz: 0.5, angle: 0.5, y0: 0.5, y1: 0.5 }
  s.x = x
  s.z = z
  s.r = r
  s.hx = hx
  s.hz = hz
  s.angle = angle
  s.y0 = y0
  s.y1 = y1
  return s
}
// `depth` (Run 10): a mirror PLATE is thinner than it is wide (the
// branch's mirrors: a beam striking at a grazing angle still meets the
// front); a cube's depth is its size.
export function makeCube({ id = '', sector = 0, x = 0, z = 0, y = 0, size = 0.5, depth = size, mirror = 0.15, step = 0.15, base = 0, angle0 = 0, turn = 0, height = 0, turnSteps = 16 }) {
  const c = { id, sector, x: 0.5, z: 0.5, y: 0.5, size: 0.5, depth: 0.5, mirror: 0.5, step: 0.5, base: 0.5, angle0: 0.5, turn, height, turnSteps }
  c.x = x
  c.z = z
  c.y = y
  c.size = size
  c.depth = depth
  c.mirror = mirror
  c.step = step
  c.base = base
  c.angle0 = angle0
  return c
}

// A reusable result: up to `max` straight pieces.
//  n: pieces in use; segs[i]: { ax, az, bx, bz } (meters); y: the height
//  end: what stopped it (a shape or cube object; null if it left the disc)
//  endKind: 'edge' | 'blocker' | 'target' | 'cube' (absorbed) | 'max' (too many bounces)
//  bounced[0..nBounced): the cubes it bounced off, in order
//  passed[0..nPassed): the passes (the Gate) it went through
export function createTrace(max = 8) {
  const segs = []
  for (let i = 0; i < max; i++) segs.push({ ax: 0.5, az: 0.5, bx: 0.5, bz: 0.5 }) // (fractions: stored as doubles in place)
  return { max, n: 0, segs, y: 0.5, end: null, endKind: 'edge', bounced: new Array(max).fill(null), nBounced: 0, passed: new Array(max * 2).fill(null), nPassed: 0 }
}

// The cube's mirror bearing (radians) for its turn.
export function cubeAngle(c) {
  return c.angle0 + (c.turn * TAU) / c.turnSteps
}
// The cube's bottom above the world's zero (meters).
export function cubeBottom(c) {
  return c.y + c.base + c.height * c.step
}
// Does the cube's mirror window span height y? (half open: exactly one step fits)
export function windowSpans(c, y) {
  const lo = cubeBottom(c) + (c.size - c.mirror) / 2
  return y >= lo && y < lo + c.mirror
}

// The ray being traced, kept in one object so the helpers below take no
// number arguments and return none: a number passed to or returned from a
// function that isn't inlined is boxed (a small piece of garbage), and a
// trace makes dozens of these tests. Every field starts as a fraction so
// it is stored as a plain double in place.
const R = { px: 0.5, pz: 0.5, dx: 0.5, dz: 0.5, y: 0.5, t: 0.5, hx: 0.5, hz: 0.5, c: 0.5, s: 0.5, face: -1, best: 0.5, what: null, kind: 0, bestFace: -1 }
const KINDS = ['edge', 'blocker', 'target', 'cube']

// R's ray against an upright circle: R.t = the entering t (Infinity: no hit).
function hitCircle(sh) {
  R.t = Infinity
  const ox = R.px - sh.x
  const oz = R.pz - sh.z
  const b = ox * R.dx + oz * R.dz
  const c = ox * ox + oz * oz - sh.r * sh.r
  if (c <= 0) return // starting inside: not a hit
  const disc = b * b - c
  if (disc < 0) return
  const t = -b - Math.sqrt(disc)
  if (t > EPS) R.t = t
}

// R's ray against an upright box (half sizes R.hx, R.hz; turned by the
// angle whose cos and sin are R.c, R.s): R.t = the entering t, and R.face
// the face it enters by: 0 = local +z (the front), 1 = −z, 2 = +x, 3 = −x.
function hitBox(sh) {
  R.t = Infinity
  const c = R.c
  const sn = R.s
  const ox = R.px - sh.x
  const oz = R.pz - sh.z
  // world → local (the inverse turn)
  const lx = c * ox - sn * oz
  const lz = sn * ox + c * oz
  const ldx = c * R.dx - sn * R.dz
  const ldz = sn * R.dx + c * R.dz
  const hx = R.hx
  const hz = R.hz
  let tIn = -Infinity
  let tOut = Infinity
  let face = -1
  if (Math.abs(ldx) < 1e-12) {
    if (Math.abs(lx) > hx) return
  } else {
    const ta = (-hx - lx) / ldx
    const tb = (hx - lx) / ldx
    const t1 = ta < tb ? ta : tb
    const t2 = ta < tb ? tb : ta
    if (t1 > tIn) {
      tIn = t1
      face = ldx > 0 ? 3 : 2
    }
    if (t2 < tOut) tOut = t2
  }
  if (Math.abs(ldz) < 1e-12) {
    if (Math.abs(lz) > hz) return
  } else {
    const ta = (-hz - lz) / ldz
    const tb = (hz - lz) / ldz
    const t1 = ta < tb ? ta : tb
    const t2 = ta < tb ? tb : ta
    if (t1 > tIn) {
      tIn = t1
      face = ldz > 0 ? 1 : 0
    }
    if (t2 < tOut) tOut = t2
  }
  if (tIn > tOut || tIn <= EPS) return // a miss, or starting inside
  R.face = face
  R.t = tIn
}

// R's ray against a blocker or target shape (if it is tall enough at R.y).
function hitShape(sh) {
  R.t = Infinity
  if (R.y < sh.y0 || R.y >= sh.y1) return
  if (sh.kind === 'circle') return hitCircle(sh)
  R.hx = sh.hx
  R.hz = sh.hz
  R.c = Math.cos(sh.angle)
  R.s = Math.sin(sh.angle)
  hitBox(sh)
}

// R.t = how far along R's ray to the disc's edge (from inside).
function toEdge(edge) {
  const b = R.px * R.dx + R.pz * R.dz
  const c = R.px * R.px + R.pz * R.pz - edge * edge
  const disc = b * b - c
  R.t = disc < 0 ? 0 : Math.max(0, -b + Math.sqrt(disc))
}

// Tests every shape in `list` against R's ray; the nearest so far is kept
// in R.best / R.what / R.kind.
function scanShapes(list, kind) {
  for (let k = 0; k < list.length; k++) {
    hitShape(list[k])
    if (R.t < R.best) {
      R.best = R.t
      R.what = list[k]
      R.kind = kind
    }
  }
}
// ...and every cube (but the one it just left): over or under one it passes.
function scanCubes(cubes, from) {
  const y = R.y
  for (let k = 0; k < cubes.length; k++) {
    const c = cubes[k]
    if (c === from) continue
    const bottom = c.y + c.base + c.height * c.step
    if (y < bottom || y >= bottom + c.size) continue
    R.hx = c.size / 2
    R.hz = (c.depth > 0 ? c.depth : c.size) / 2 // (a cube written as a plain object has no depth: its size)
    const a = c.angle0 + (c.turn * TAU) / c.turnSteps
    R.c = Math.cos(a)
    R.s = Math.sin(a)
    hitBox(c)
    if (R.t < R.best) {
      R.best = R.t
      R.what = c
      R.kind = 3
      R.bestFace = R.face
    }
  }
}
// ...and notes the passes (the Gate) it goes through before R.best.
function scanPasses(passes, out) {
  for (let k = 0; k < passes.length; k++) {
    hitCircle(passes[k])
    if (R.t < R.best && out.nPassed < out.passed.length) out.passed[out.nPassed++] = passes[k]
  }
}
// If R's ray met a cube's front face within its mirror window, turns R's
// ray into the bounced one (from the hit point) and says yes.
function bounce(c) {
  const lo = c.y + c.base + c.height * c.step + (c.size - c.mirror) / 2
  if (R.y < lo || R.y >= lo + c.mirror) return false
  // r = d − 2 (d·n) n
  const a = c.angle0 + (c.turn * TAU) / c.turnSteps
  const nx = Math.sin(a)
  const nz = Math.cos(a)
  const dot = R.dx * nx + R.dz * nz
  const rx = R.dx - 2 * dot * nx
  const rz = R.dz - 2 * dot * nz
  const m = Math.sqrt(rx * rx + rz * rz) || 1
  R.px += R.dx * R.best
  R.pz += R.dz * R.best
  R.dx = rx / m
  R.dz = rz / m
  return true
}

// Traces a laser { x, z, y, dx, dz } through a world { edge, passes,
// blockers, targets, cubes } into `out` (createTrace). Returns out.
export function traceBeam(world, laser, out) {
  R.px = laser.x
  R.pz = laser.z
  const l = Math.sqrt(laser.dx * laser.dx + laser.dz * laser.dz) || 1
  R.dx = laser.dx / l
  R.dz = laser.dz / l
  R.y = laser.y
  out.y = laser.y
  out.n = 0
  out.nBounced = 0
  out.nPassed = 0
  out.end = null
  out.endKind = 'max'
  let from = null // the cube it just left (a convex cube is never hit again straight away)
  for (let i = 0; i < out.max; i++) {
    toEdge(world.edge)
    R.best = R.t
    R.what = null
    R.kind = 0
    R.bestFace = -1
    scanShapes(world.blockers, 1)
    scanShapes(world.targets, 2)
    scanCubes(world.cubes, from)
    scanPasses(world.passes, out) // the Gate (and any pass) lets it through: only noted
    const sg = out.segs[out.n++]
    sg.ax = R.px
    sg.az = R.pz
    sg.bx = R.px + R.dx * R.best
    sg.bz = R.pz + R.dz * R.best
    const what = R.what
    if (R.kind === 3 && R.bestFace === 0 && bounce(what)) {
      out.bounced[out.nBounced++] = what
      from = what
      continue
    }
    out.end = what
    out.endKind = KINDS[R.kind]
    return out
  }
  return out
}

// Did the beam end in this target (by id)?
export function endsIn(trace, id) {
  return trace.endKind === 'target' && trace.end != null && trace.end.id === id
}

// THE LOOP: when the beam returns into the Switchboard a hold timer runs;
// held `hold` seconds it reports locked. Breaking the beam resets it.
export const LOOP_NONE = 0
export const LOOP_LOCKED = 1
export const LOOP_BROKEN = 2
export function createLoop(hold) {
  const loop = { hold, held: 0.5, locked: false } // (a fraction first: stored as a double in place)
  loop.held = 0
  return loop
}
// One frame: `closed` = the beam comes back into the Switchboard now.
// Returns LOOP_LOCKED the frame it locks, LOOP_BROKEN the frame a held (or
// locked) beam breaks, else LOOP_NONE.
export function stepLoop(loop, dt, closed) {
  if (!closed) {
    const was = loop.held > 0 || loop.locked
    if (loop.held !== 0) loop.held = 0
    loop.locked = false
    return was ? LOOP_BROKEN : LOOP_NONE
  }
  loop.held += dt
  if (!loop.locked && loop.held >= loop.hold) {
    loop.locked = true
    return LOOP_LOCKED
  }
  return LOOP_NONE
}
