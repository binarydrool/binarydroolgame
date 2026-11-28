import config from '../../game.config.js'
import { DISC, pointAt } from '../../sectors/geometry.js'
import { FENCED, fenceAt, fenceLegs, wedgeOf } from './fences.js'
import { groundAt } from '../../world/ground.js'

// (Run 22) THE WALLS OF LIGHT, in plain JavaScript (no three.js: the Node
// tests check every rule; world/wallParts.js builds the draws from it).
// A shut sector gate is a wall of light standing exactly on its sector's
// seams, in its act's lamp color, over small flush brass emitter studs
// (fences.studs). (Run 25) It stands from the start, and it is one thin
// continuous sheet (fences.wall: Run 22's separate rays are gone).
//  THE SEAMS: each fenced wedge's outline in pieces (its inner arc, its
//    slice lines, its outer arc; a Ring 1 wedge none along the disc's
//    wall), in the same order as its line (fences.js fenceLine), so a
//    point's place along its line (s) is known. A piece two fenced
//    neighbours share (One Crystal's inner arc is Loops' outer arc) is ONE
//    piece with two owners: drawn once, lit while either is shut.
//  THE SHEET: each piece cut into columns about wall.segment apart (both
//    ends included, so the sheet runs unbroken along the piece), each its
//    own height (fences.top, kept wall.beamGap under every beam that
//    crosses within wall.beamReach: the held loop at 1.92 m, the branch at
//    2.9 m), and its place along the seam (u, meters: the streaks and the
//    ripple). Neighbouring columns make the sheet's quads.
//  THE DRAIN: solved, a wall's light drains into the sand in a ripple
//    running both ways from its gate spot (where the gate machine stands)
//    along the whole wall: every column knows its owners' ripple places (0
//    at the gate spot, 1 at the far end of the ripple's way round).
//  THE STUDS: about every studs.every along every piece; each owner set
//    (a single wall, or a shared seam's two) is one of the pieces shader's
//    slots: its studs sink once no owner is shut.

const W = () => config.fences.wall
const TAU = Math.PI * 2

// a tiny seeded random (the same every visit)
function rand(seed) {
  let s = seed >>> 0 || 1
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

// One wedge's seam pieces in its line's order: { kind 'arc' | 'radial', R or a, from, to (angles or radii, in the line's direction), s0 (where it starts along the line), len, key }
function seamPieces(w) {
  const wallR = DISC.edge - config.world.wallInset - config.fences.wallGap
  const out = []
  let s = 0
  const arc = (R, a0, a1) => {
    const len = Math.abs(a1 - a0) * R
    out.push({ kind: 'arc', R, from: a0, to: a1, s0: s, len, key: `arc ${R.toFixed(3)} ${Math.min(a0, a1).toFixed(5)} ${Math.max(a0, a1).toFixed(5)}` })
    s += len
  }
  const radial = (a, r0, r1) => {
    const len = Math.abs(r1 - r0)
    const am = (((a % TAU) + TAU) % TAU).toFixed(5)
    out.push({ kind: 'radial', a, from: r0, to: r1, s0: s, len, key: `radial ${am} ${Math.min(r0, r1).toFixed(3)} ${Math.max(r0, r1).toFixed(3)}` })
    s += len
  }
  if (w.wall) {
    radial(w.a0, wallR, w.r0)
    arc(w.r0, w.a0, w.a1)
    radial(w.a1, w.r0, wallR)
  } else {
    arc(w.r0, w.a0, w.a1)
    radial(w.a1, w.r0, w.r1)
    arc(w.r1, w.a1, w.a0)
    radial(w.a0, w.r1, w.r0)
  }
  return out
}
// the point at t (0..1) along a piece, in its own direction, and its unit tangent
function pieceAt(pc, t) {
  if (pc.kind === 'arc') {
    const a = pc.from + (pc.to - pc.from) * t
    const p = pointAt(a, pc.R)
    const sg = pc.to > pc.from ? 1 : -1
    return { x: p.x, z: p.z, tx: Math.cos(a) * sg, tz: Math.sin(a) * sg }
  }
  const r = pc.from + (pc.to - pc.from) * t
  const p = pointAt(pc.a, r)
  const sg = pc.to > pc.from ? 1 : -1
  return { x: p.x, z: p.z, tx: Math.sin(pc.a) * sg, tz: -Math.cos(pc.a) * sg }
}

// the ripple's place (0 at the gate spot .. 1 at the far end of its way round) of point s along fence fc's line
function rippleAt(fc, s) {
  const L = fc.line.length
  const g = fc.arch.s
  if (fc.line.closed) {
    const d = Math.abs(s - g) % L
    return Math.min(d, L - d) / (L / 2)
  }
  return Math.abs(s - g) / Math.max(g, L - g)
}

let PLAN = null
// THE PLAN, once: { pieces, cols, quads, studs, slots (each an owner set: fence indexes), length (meters of wall), bounds (each wall's circle round it: the culling) }
// a column: { x, z, y (the sand), tx, tz (along the seam), h (the sheet's height there), u (meters along the seams: the streaks, the ripple), seed, own [a, b (−1: none)], rip [a's, b's], piece }
// a quad: [column a, column b] (neighbours along one piece)
// a stud: { x, z, y, slot, own, rip, seed }
export function wallPlan() {
  if (PLAN) return PLAN
  const A = W()
  const S = config.fences.studs
  const legs = fenceLegs()
  const beams = [...legs.loop, ...legs.branch].filter((l) => Number.isFinite(l.y))
  // every piece, merged by key (a shared seam: two owners)
  const byKey = new Map()
  FENCED.forEach((k, fi) => {
    const fc = fenceAt(k)
    for (const pc of seamPieces(wedgeOf(fc.id))) {
      const had = byKey.get(pc.key)
      if (had) had.owners.push({ fi, pc })
      else byKey.set(pc.key, { key: pc.key, base: pc, owners: [{ fi, pc }] })
    }
  })
  const pieces = [...byKey.values()]
  const slotOf = new Map()
  const slots = []
  const cols = []
  const quads = []
  const studs = []
  let length = 0
  let u0 = 0
  pieces.forEach((P, pi) => {
    const pc = P.base
    length += pc.len
    const r = rand(9001 + pi * 131)
    // where a point at t along this piece is along each owner's own line (its piece may run the other way)
    const sOf = (o, t) => {
      const same = Math.abs(o.pc.from - pc.from) < 1e-6
      return o.pc.s0 + o.pc.len * (same ? t : 1 - t)
    }
    const own = [P.owners[0].fi, P.owners[1]?.fi ?? -1]
    const setKey = own.filter((i) => i >= 0).join(',')
    if (!slotOf.has(setKey)) {
      slotOf.set(setKey, slots.length)
      slots.push(own.filter((i) => i >= 0))
    }
    const slot = slotOf.get(setKey)
    const n = Math.max(1, Math.ceil(pc.len / A.segment))
    const first = cols.length
    for (let k = 0; k <= n; k++) {
      const t = k / n
      const q = pieceAt(pc, t)
      const y = groundAt(q.x, q.z)
      let h = config.fences.top
      // under a beam that crosses near: kept beamGap under it
      for (const l of beams) {
        const vx = l.bx - l.ax
        const vz = l.bz - l.az
        const tt = Math.max(0, Math.min(1, ((q.x - l.ax) * vx + (q.z - l.az) * vz) / (vx * vx + vz * vz || 1)))
        const d = Math.hypot(q.x - (l.ax + vx * tt), q.z - (l.az + vz * tt))
        if (d < A.beamReach) h = Math.min(h, l.y - y - A.beamGap)
      }
      h = Math.max(0.05, h)
      const rip = P.owners.map((o) => rippleAt(fenceAt(FENCED[o.fi]), sOf(o, t)))
      cols.push({ x: q.x, z: q.z, y, tx: q.tx, tz: q.tz, h, u: u0 + pc.len * t, seed: r(), own, rip: [rip[0], rip[1] ?? 0], piece: pi })
    }
    for (let k = 0; k < n; k++) quads.push([first + k, first + k + 1])
    const ns = Math.max(1, Math.round(pc.len / S.every))
    for (let k = 0; k < ns; k++) {
      const q = pieceAt(pc, (k + 0.5) / ns)
      const rip = P.owners.map((o) => rippleAt(fenceAt(FENCED[o.fi]), sOf(o, (k + 0.5) / ns)))
      studs.push({ x: q.x, z: q.z, y: groundAt(q.x, q.z), slot, own, rip: [rip[0], rip[1] ?? 0], seed: r() })
    }
    u0 += pc.len
  })
  // each wall's bounding circle (its seams' points): a wall wholly past wall.range is not drawn (Fences.jsx)
  const bounds = FENCED.map((k, fi) => {
    const pts = cols.filter((c) => c.own[0] === fi || c.own[1] === fi)
    const cx = pts.reduce((a, c) => a + c.x, 0) / pts.length
    const cz = pts.reduce((a, c) => a + c.z, 0) / pts.length
    return { x: cx, z: cz, r: Math.max(...pts.map((c) => Math.hypot(c.x - cx, c.z - cz))) }
  })
  PLAN = { pieces: pieces.map((P) => ({ key: P.key, kind: P.base.kind, len: P.base.len, owners: P.owners.map((o) => o.fi), at: (t) => pieceAt(P.base, t) })), cols, quads, studs, slots, length, bounds }
  return PLAN
}

// ── A WALL'S LOOK (one a fence: Fences.jsx steps them every frame; no garbage) ──
// Set L.now, L.open (1 once solved), L.near (1: within wall.range of you),
// then stepWallLook(L): L.rise (1: it stands; Run 25: from the start, L.up
// always 1), L.front (the drain's front, 0 shut .. past 1 + drainSoft:
// gone), L.sunk (its studs: 0 standing .. 1 sunk). A gate already open at
// load: gone at once.
export function createWallLook(open, up = true) {
  const L = { open: open ? 1 : 0, up: up ? 1 : 0, near: 1, now: 0.5, since: 0.5, upSince: 0.5, was: open ? 1 : 0, wasUp: up ? 1 : 0, done: open ? 1 : 0, rise: up ? 1 : 0, front: open ? 9 : 0, sunk: open ? 1 : 0 }
  L.now = 0
  L.since = -1e9
  L.upSince = -1e9 // (Run 25: standing from the start: never seen rising)
  return L
}
export function stepWallLook(L) {
  const F = config.fences
  L.rise = L.up === 1 ? 1 : 0 // (Run 25: it stands from the start; it never rises)
  if (L.open === 1 && L.was === 0) {
    L.was = 1
    L.since = L.now
  }
  if (L.open === 0) {
    L.front = 0
    L.sunk = 0
    L.was = 0 // (a reset: shut again; solved again, it drains again)
    L.done = 0
    return
  }
  if (L.done === 1) {
    L.front = 9
    L.sunk = 1
    return
  }
  const t = L.now - L.since
  L.front = t / F.wall.drainSeconds
  const k = Math.max(0, Math.min(1, (t - F.wall.drainSeconds) / F.studs.sinkSeconds))
  L.sunk = k * k * (3 - 2 * k)
}
// a column's light share for one owner's look (0: gone), as the shader works it out (the tests use it)
export function sheetLevel(L, rip) {
  if (L.up === 0) return 0
  const s = W().drainSoft
  const lv = L.front <= 0 ? 1 : Math.max(0, Math.min(1, (rip - L.front + s) / s))
  return L.rise * lv * lv * (3 - 2 * lv)
}
// the uniforms from the looks: per fence (rise, front, up, near) into u (a Float32Array of 4 a fence)
// and each stud slot's slide (how far down, meters) into the pieces array (slot's .y)
export function writeWalls(looks, u, piece, slots) {
  const S = config.fences.studs
  let any = 0
  for (let i = 0; i < looks.length; i++) {
    const L = looks[i]
    u[i * 4] = L.rise
    u[i * 4 + 1] = L.front
    u[i * 4 + 2] = L.up
    u[i * 4 + 3] = L.near
    if (L.up === 1 && L.near === 1 && L.front < 1 + W().drainSoft * 2) any = 1
  }
  let studs = 0
  for (let k = 0; k < slots.length; k++) {
    const own = slots[k]
    let stand = 0
    for (let j = 0; j < own.length; j++) {
      const L = looks[own[j]]
      const v = L.rise * (1 - L.sunk)
      if (v > stand) stand = v
    }
    piece[k * 4 + 1] = stand >= 1 ? 0 : (stand - 1) * (S.sink + S.height)
    if (stand > 0) studs = 1
  }
  return any + studs * 2 // (1: some light to draw; 2: some studs standing)
}

// the crackle: how near you are to a live fence's line (meters), into o.d (Infinity: none near; a quick bound by its wedge, then the line)
// (the result goes into a field, never returned: V8 would box the number)
// (o: { x, z (you), pad (the crackle's reach + 1), d (out) })
export function nearLiveRing(fc, open, o) {
  o.d = Infinity
  if (open) return
  const x = o.x
  const z = o.z
  // (inside its wedge grown by the reach: its own copy of fences.js wedgeHas, one shape only, so it never turns megamorphic)
  const b = fc.closed
  const pad = o.pad
  const qx = x - b.x
  const qz = z - b.z
  if (qx * qx + qz * qz > (b.r + pad) * (b.r + pad)) return
  if (x * b.c0 + z * b.s0 <= b.lo - pad || -(x * b.c1 + z * b.s1) <= b.lo - pad) return
  const rr = Math.sqrt(x * x + z * z)
  if (rr <= b.rIn - pad || rr >= b.rOut + pad) return
  const P = fc.line.path
  let best = Infinity
  for (let k = 0; k < P.length; k += 4) {
    const dx = P[k].x - x
    const dz = P[k].z - z
    const d = dx * dx + dz * dz
    if (d < best) best = d
  }
  o.d = Math.sqrt(best)
}
