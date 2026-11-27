import config from '../../game.config.js'
import { makeSectors, actOf } from '../../sectors/sectors.js'
import { DISC, pointAt, ringBounds, sliceBounds } from '../../sectors/geometry.js'
import { BRANCH_IDS, branchLayouts, branchLegs } from '../../beam/branch.js'
import { allBeamLegs, beamLegs, legDistance } from '../../beam/legs.js'
import { crownPath } from '../finale.js'
import { footprint, frameToward, lanternAt, lanternBlocks, placer } from '../act2Layout.js'
import { groundAt } from '../../world/ground.js'
import { crystalPlan } from '../../world/crystals.js'

// (Run 20) THE SECTOR GATES' FENCES, in plain JavaScript (no three.js):
// where each one stands, worked out once, so the scenes, the walker, the
// jumps, the maps and the Node tests agree.
// (Run 21) EACH FENCE RUNS ROUND ITS WHOLE SECTOR: along its wedge's
// outline (sectors/geometry.js), fences.inset inside it, so two fenced
// neighbours (One Crystal and Loops share an edge) stand side by side: its
// two slice lines and its ring edges; a Ring 1 wedge has no fence on the
// wall side (the disc's wall closes it). Posts about every fences.postEvery,
// never within fences.legClear (in plan) of any held loop, branch or
// finale leg (the beams pass over: posts 1.6 m, strands up to 1.5 m, the
// loop at 1.92 m, the branch at 2.9 m), nor within rodClear of Addresses'
// glass rods (they run under the lowest strand). Its brass arch stands on
// the wedge's edge where the branch comes in (fences.arch.offset along the
// edge from where the branch's last leg in crosses it, so the arch is clear
// of the beam), the gate machine just outside it on one side, the little
// jester on the other (and where he sits on the sand once solved).
//  path    the fence's line: [{ x, z, s (meters along it) }], every 0.25 m
//  posts   every post in order along the line: { x, y, z, s, arch, corner }
//  spans   between each pair of neighbouring posts: { a, b (post indexes), group (its fade's piece) }
//  closed  the keep out while it stands shut: the wedge (a polar shape: wedgeOut, inWedge)
//  open    the posts' circles once it is open (you walk in through the arch)
// The fence stands only once its sector is open (state not 'locked'): it
// rises then (and if you stand inside it then, you are set outside its
// arch: riseCheck), and stays shut until its gate machine is solved.

const F = () => config.fences
export const FENCED = config.fences.keys
export const fenceSector = (key) => BRANCH_IDS[key]
export const isFenced = (id) => FENCED.some((k) => BRANCH_IDS[k] === id)
export const fenceOfSector = (id) => FENCED.find((k) => BRANCH_IDS[k] === id) ?? null
const STEP = 0.25 // the path's sampling (meters)

// ── THE WEDGE ───────────────────────────────────────────────────────────
// A sector's wedge: its ring's radii, its slice's bearings (geometry.js)
export function wedgeOf(id) {
  const ring = Math.floor((id - 1) / DISC.slices) + 1
  const slice = ((id - 1) % DISC.slices) + 1
  const rb = ringBounds(ring)
  const sb = sliceBounds(slice)
  return { id, ring, slice, r0: rb.inner, r1: rb.outer, a0: sb.from, a1: sb.to, wall: ring === 1 }
}
// The keep out of a fence on wedge w: inside its fence line (inset), grown by keep (meters). One object, numbers only (the frame's walkers read it).
export function wedgeZone(w, inset, keep) {
  const mid = (w.a0 + w.a1) / 2
  const rm = (w.r0 + (w.wall ? DISC.edge : w.r1)) / 2
  const c = pointAt(mid, rm)
  const far = Math.max(...[w.a0, w.a1].flatMap((a) => [pointAt(a, w.r0), pointAt(a, w.wall ? DISC.edge : w.r1)]).map((p) => Math.hypot(p.x - c.x, p.z - c.z)))
  return {
    wedge: 1,
    x: c.x,
    z: c.z,
    r: far + keep + 1, // a bounding circle (a quick no)
    c0: Math.cos(w.a0),
    s0: Math.sin(w.a0),
    c1: Math.cos(w.a1),
    s1: Math.sin(w.a1),
    lo: inset - keep, // inside: farther than this from each slice edge (signed, inward)
    rIn: w.r0 + inset - keep, // ...past this radius
    rOut: w.wall ? 1e9 : w.r1 - inset + keep, // ...and inside this one (Ring 1: the wall)
    h: F().top,
  }
}
// Is (x, z) inside zone b (grown by pad)? (No garbage: numbers only.)
export function inWedge(b, x, z, pad) {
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
// (the frame's walkers: numbers never handed over, V8 would box them) is walker w (its x, z) inside zone b, grown by its pad (w.pad, 0 if it has none)?
export function wedgeHas(b, w) {
  const pad = w.pad === undefined ? 0 : w.pad
  const x = w.x
  const z = w.z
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
// (the rabbit and the jester: critters.js; you have your own copy in engine/fly.js) Slides walker w (its x, z; vx, vz if it has them) out of zone b (grown by its pad, w.pad: 0 if it has none) by the shortest way: 1 if it moved.
export function wedgeOut(w, b) {
  const pad = w.pad === undefined ? 0 : w.pad
  const x = w.x
  const z = w.z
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
  const e = 1e-4
  let nx = 0
  let nz = 0
  if (p0 <= p1 && p0 <= pi && p0 <= po) {
    nx = -b.c0
    nz = -b.s0
    w.x = x + nx * (p0 + e)
    w.z = z + nz * (p0 + e)
  } else if (p1 <= pi && p1 <= po) {
    nx = b.c1
    nz = b.s1
    w.x = x + nx * (p1 + e)
    w.z = z + nz * (p1 + e)
  } else if (pi <= po) {
    const k = rr > 1e-6 ? 1 / rr : 0
    nx = -x * k
    nz = -z * k
    w.x = x + nx * (pi + e)
    w.z = z + nz * (pi + e)
  } else {
    const k = rr > 1e-6 ? 1 / rr : 0
    nx = x * k
    nz = z * k
    w.x = x + nx * (po + e)
    w.z = z + nz * (po + e)
  }
  // its velocity into the fence goes (a walker)
  if (w.vx !== undefined) {
    const inward = w.vx * nx + w.vz * nz
    if (inward < 0) {
      w.vx -= nx * inward
      w.vz -= nz * inward
    }
  }
  return 1
}
// (rare: jumps, flights) the nearest point outside zone b (grown by pad) to (x, z): a new { x, z }
export function outOfWedge(b, x, z, pad) {
  let best = null
  for (const [nx, nz, d] of [[-b.c0, -b.s0, x * b.c0 + z * b.s0 - (b.lo - pad)], [b.c1, b.s1, -(x * b.c1 + z * b.s1) - (b.lo - pad)]]) if (!best || d < best.d) best = { nx, nz, d }
  const rr = Math.hypot(x, z) || 1e-6
  const ri = rr - (b.rIn - pad)
  const ro = b.rOut + pad - rr
  if (ri < best.d) best = { nx: -x / rr, nz: -z / rr, d: ri }
  if (ro < best.d) best = { nx: x / rr, nz: z / rr, d: ro }
  if (best.d <= 0) return { x, z }
  return { x: x + best.nx * (best.d + 1e-4), z: z + best.nz * (best.d + 1e-4) }
}
// a circle or a wedge: (x, z) within it (circles: their r plus pad)
export function insideBlocker(b, x, z, pad = 0) {
  if (b.wedge === 1) return inWedge(b, x, z, pad)
  return Math.hypot(x - b.x, z - b.z) < b.r + pad - 1e-9
}

// ── THE FENCE'S LINE ────────────────────────────────────────────────────
// Its wedge's outline, inset: a Ring 1 wedge an open line from the wall
// down its first slice line, round the inner arc and back up to the wall;
// the others a closed loop (inner arc, the second slice line out, the
// outer arc back, the first slice line in). Corners marked.
function fenceLine(w) {
  const i = F().inset
  const wallR = DISC.edge - config.world.wallInset - F().wallGap
  const R0 = w.r0 + i
  const R1 = w.wall ? wallR : w.r1 - i
  const onFrom = (r) => pointAt(w.a0 + Math.asin(i / r), r)
  const onTo = (r) => pointAt(w.a1 - Math.asin(i / r), r)
  const pts = []
  const corners = []
  const push = (p) => pts.push(p)
  const radial = (on, ra, rb) => {
    const n = Math.max(1, Math.ceil(Math.abs(rb - ra) / STEP))
    for (let k = 0; k <= n; k++) push(on(ra + ((rb - ra) * k) / n))
  }
  const arc = (R, from, to) => {
    const a0 = from === 'from' ? w.a0 + Math.asin(i / R) : w.a1 - Math.asin(i / R)
    const a1 = from === 'from' ? w.a1 - Math.asin(i / R) : w.a0 + Math.asin(i / R)
    const n = Math.max(1, Math.ceil((Math.abs(a1 - a0) * R) / STEP))
    for (let k = 0; k <= n; k++) push(pointAt(a0 + ((a1 - a0) * k) / n, R))
  }
  const corner = () => corners.push(pts.length - 1)
  if (w.wall) {
    radial(onFrom, R1, R0)
    corner()
    arc(R0, 'from', 'to')
    corner()
    radial(onTo, R0, R1)
  } else {
    arc(R0, 'from', 'to')
    corner()
    radial(onTo, R0, R1)
    corner()
    arc(R1, 'to', 'from')
    corner()
    radial(onFrom, R1, R0)
  }
  // drop the doubled points where the pieces meet, then measure it
  const out = []
  for (const p of pts) {
    const q = out[out.length - 1]
    if (q && Math.hypot(p.x - q.x, p.z - q.z) < 1e-6) continue
    out.push({ x: p.x, z: p.z, s: q ? q.s + Math.hypot(p.x - q.x, p.z - q.z) : 0 })
  }
  // the corners' arc lengths (by the nearest point to each corner's place)
  const cs = corners.map((ci) => {
    const c = pts[ci]
    let best = 0
    for (let k = 1; k < out.length; k++) if (Math.hypot(out[k].x - c.x, out[k].z - c.z) < Math.hypot(out[best].x - c.x, out[best].z - c.z)) best = k
    return out[best].s
  })
  const closed = !w.wall
  if (closed) cs.push(0) // the loop's start is a corner too (the first slice line meets the inner arc)
  return { path: out, length: out[out.length - 1].s, closed, corners: cs.sort((a, b) => a - b) }
}
// the point at s along the line (and its unit direction)
function along(line, s) {
  const P = line.path
  const L = line.length
  let t = line.closed ? ((s % L) + L) % L : Math.max(0, Math.min(L, s))
  let lo = 0
  let hi = P.length - 1
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1
    if (P[m].s <= t) lo = m
    else hi = m
  }
  const a = P[lo]
  const b = P[hi]
  const k = b.s > a.s ? (t - a.s) / (b.s - a.s) : 0
  const len = Math.hypot(b.x - a.x, b.z - a.z) || 1
  return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, s: t, tx: (b.x - a.x) / len, tz: (b.z - a.z) / len }
}

// ── WHAT THE POSTS KEEP OFF ─────────────────────────────────────────────
let LEGS = null
// every beam's legs in plan: the held loop's, the branch's (all of it), the finale beam's (the crown mirror's path)
export function fenceLegs() {
  if (LEGS) return LEGS
  const crown = crownPath(60)
  const fin = []
  for (let i = 1; i < crown.length; i++) fin.push({ ax: crown[i - 1].x, az: crown[i - 1].z, bx: crown[i].x, bz: crown[i].z })
  LEGS = { loop: beamLegs(), branch: branchLegs(), finale: fin }
  LEGS.all = [...LEGS.loop, ...LEGS.branch, ...LEGS.finale]
  return LEGS
}
function rodLegs(lays) {
  const r = lays.stops.Y?.rodPath ?? []
  const out = []
  for (let i = 1; i < r.length; i++) out.push({ ax: r[i - 1].x, az: r[i - 1].z, bx: r[i].x, bz: r[i].z })
  return out
}
// where a leg crosses the line (arc lengths), nearest its end b first
function crossings(line, leg) {
  const out = []
  const P = line.path
  for (let k = 1; k < P.length; k++) {
    const a = P[k - 1]
    const b = P[k]
    const d1x = b.x - a.x
    const d1z = b.z - a.z
    const d2x = leg.bx - leg.ax
    const d2z = leg.bz - leg.az
    const den = d1x * d2z - d1z * d2x
    if (Math.abs(den) < 1e-12) continue
    const t = ((leg.ax - a.x) * d2z - (leg.az - a.z) * d2x) / den
    const u = ((leg.ax - a.x) * d1z - (leg.az - a.z) * d1x) / den
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) out.push({ s: a.s + t * (b.s - a.s), u })
  }
  return out.sort((p, q) => q.u - p.u)
}

let PLAN = null
export function fencePlan() {
  if (PLAN) return PLAN
  const sectors = makeSectors()
  const lays = branchLayouts(sectors)
  const crystals = crystalPlan(sectors, allBeamLegs()).clusters
  const zones = FENCED.map((k) => wedgeZone(wedgeOf(BRANCH_IDS[k]), F().inset, F().keep))
  const out = {}
  for (const key of FENCED) out[key] = fenceOf(key, lays, sectors, crystals, zones)
  PLAN = out
  return out
}
export const fenceAt = (key) => fencePlan()[key]

function fenceOf(key, lays, sectors, crystals, zones) {
  const C = F()
  const A = C.arch
  const id = BRANCH_IDS[key]
  const sector = sectors.find((s) => s.id === id)
  const act = actOf(sector.level)
  const w = wedgeOf(id)
  const line = fenceLine(w)
  const legs = fenceLegs()
  const rods = rodLegs(lays)
  const lay = lays.stops[key]
  // a spot on the line no post may stand on: within legClear of a beam, within rodClear of the rods
  const free = (p) => legDistance(legs.all, p.x, p.z) > C.legClear && (!rods.length || legDistance(rods, p.x, p.z) > C.rodClear)
  // THE ARCH: where the branch's last leg in crosses the line, moved along the edge until the arch (its whole width) is clear of every beam
  const m = lay.mirror
  const inLeg = legs.branch.find((l) => Math.hypot(l.bx - m.x, l.bz - m.z) < 0.3)
  const cross = inLeg ? crossings(line, inLeg)[0] : null
  const sc = cross ? cross.s : line.length / 2
  const half = A.width / 2 + A.post
  const nearCorner = (s) => line.corners.some((c) => Math.abs(c - s) < half + C.cornerClear) || (!line.closed && (s < half + C.cornerClear || s > line.length - half - C.cornerClear))
  const outward = (p) => {
    // the outward normal: perpendicular to the line, pointing out of the wedge
    let nx = -p.tz
    let nz = p.tx
    const zone = wedgeZone(w, C.inset, 0)
    if (inWedge(zone, p.x + nx * 0.4, p.z + nz * 0.4, 0)) {
      nx = -nx
      nz = -nz
    }
    return { nx, nz }
  }
  let arch = null
  let pick = null
  for (const d of A.offset) {
    for (const sg of [1, -1]) {
      const s = sc + sg * d
      if (!line.closed && (s < 0 || s > line.length)) continue
      if (nearCorner(s)) continue
      const p = along(line, s)
      let ok = true
      for (let k = -half - 0.2; k <= half + 0.2 && ok; k += 0.2) {
        const q = along(line, s + k)
        if (legDistance(legs.all, q.x, q.z) < C.legClear + 0.2) ok = false
      }
      if (!ok) continue
      const n = outward(p)
      const spot = machineSpot(p, n, crystals, zones, legs)
      if (!spot) continue
      arch = { ...p, ...n }
      pick = spot
      break
    }
    if (arch) break
  }
  if (!arch) throw new Error(`${key}: no place for its arch`)
  const aS = arch.s
  // THE POSTS: the arch's two, the corners, the line's ends, then about every postEvery between, each moved off a beam
  const fixed = [aS - half, aS + half]
  for (const c of line.corners) if (!fixed.some((f) => Math.abs(f - c) < 1.2)) fixed.push(c)
  if (!line.closed) fixed.push(0, line.length)
  const norm = (s) => (line.closed ? ((s % line.length) + line.length) % line.length : s)
  const ss = [...new Set(fixed.map((s) => +norm(s).toFixed(4)))].sort((a, b) => a - b)
  // the stretches between fixed posts (the arch's own gap is no stretch)
  const archA = norm(aS - half)
  const archB = norm(aS + half)
  const posts = []
  const addPost = (s, kind) => {
    const p = along(line, s)
    posts.push({ x: p.x, z: p.z, y: groundAt(p.x, p.z), s: p.s, arch: kind === 'arch', corner: kind === 'corner' })
  }
  // walk the line from the arch's far post round to its near post (both directions meet at the arch)
  const order = []
  const startS = +archB.toFixed(4)
  const total = line.closed ? line.length : null
  const rel = (s) => {
    if (!line.closed) return s
    const r = (((s - startS) % total) + total) % total
    return r > total - 1e-3 ? 0 : r // (the arch's far post itself: 0, not the whole way round)
  }
  const fixedRel = ss.map((s) => ({ s, r: rel(s) })).sort((a, b) => a.r - b.r)
  if (line.closed) {
    // fixed posts in order from the arch's far post (r 0) round to its near post (the last)
    for (const f of fixedRel) order.push(f)
  } else {
    for (const f of ss.map((s) => ({ s, r: s }))) order.push(f)
  }
  const kindOf = (s) => (Math.abs(s - archA) < 1e-3 || Math.abs(s - archB) < 1e-3 ? 'arch' : line.corners.some((c) => Math.abs(c - s) < 1e-3) ? 'corner' : 'post')
  const archGap = (a, b) => (Math.abs(a - archA) < 1e-3 && Math.abs(b - archB) < 1e-3) || (Math.abs(a - archB) < 1e-3 && Math.abs(b - archA) < 1e-3)
  for (let k = 0; k < order.length; k++) {
    const a = order[k]
    let ks = kindOf(a.s)
    // a fixed post on a beam moves off it (along the line, the nearest free spot)
    let s0 = a.s
    if (!free(along(line, s0)) && ks !== 'arch') s0 = nearestFree(line, s0, free, 3)
    addPost(s0, ks)
    const b = order[k + 1] ?? (line.closed ? { s: order[0].s, r: line.length } : null)
    if (!b) break
    if (archGap(a.s, b.s)) continue
    const len = (b.r ?? rel(b.s)) - a.r
    const n = Math.max(1, Math.round(len / C.postEvery))
    for (let j = 1; j < n; j++) {
      let s = norm(a.s + (len * j) / n)
      if (!free(along(line, s))) s = nearestFree(line, s, free, (len / n) * 0.8)
      if (s == null) continue
      addPost(s, 'post')
    }
  }
  // drop a post doubled by the moves
  for (let k = posts.length - 1; k > 0; k--) if (Math.hypot(posts[k].x - posts[k - 1].x, posts[k].z - posts[k - 1].z) < 0.8) posts.splice(k, 1)
  // THE SPANS: between neighbours (on a closed line the last post back to the first: that is the arch's own gap, no span)
  const spans = []
  for (let k = 0; k + 1 < posts.length; k++) if (!(posts[k].arch && posts[k + 1].arch)) spans.push({ a: k, b: k + 1 })
  // where each span is from the arch, both ways round: its fade's order (the two nearest it first)
  const dist = (sp) => {
    const m = (posts[sp.a].s + posts[sp.b].s) / 2
    const d = Math.abs(m - aS)
    return line.closed ? Math.min(d, line.length - d) : d
  }
  const ranked = [...spans].sort((p, q) => dist(p) - dist(q))
  ranked.forEach((sp, k) => (sp.order = k >> 1))
  const orders = Math.max(...spans.map((sp) => sp.order)) + 1
  const groups = Math.min(orders, C.fadeGroups)
  for (const sp of spans) sp.group = Math.min(groups - 1, Math.floor((sp.order * groups) / orders))
  // THE GATE MACHINE, THE LITTLE JESTER, WHERE HE SITS, WHERE A JUMP LANDS: just outside the arch
  const t = { x: arch.tx, z: arch.tz }
  const nrm = { x: arch.nx, z: arch.nz }
  const at = (along, out) => {
    const x = arch.x + t.x * along + nrm.x * out
    const z = arch.z + t.z * along + nrm.z * out
    return { x, z, y: groundAt(x, z) }
  }
  const other = -pick.side
  const turnOut = Math.atan2(nrm.x, nrm.z) // facing out of the arch (three's rotation.y: +z out)
  const dwarf = { ...at(other * C.dwarf.along, C.dwarf.out), turn: turnOut }
  const seat = { ...at(other * C.seat.along, C.seat.out), turn: turnOut }
  const stand = at(0, C.stand)
  const machine = gateMachineLayout(key, pick.c, nrm, pick.side, t)
  const zone = wedgeZone(w, C.inset, C.keep)
  // the fence's own frame: the wedge's middle on the sand (the mesh sits there, its pieces in world meters round it)
  const mid = pointAt((w.a0 + w.a1) / 2, (w.r0 + (w.wall ? DISC.edge : w.r1)) / 2)
  return {
    key,
    id,
    act,
    lamp: C.lamp[act],
    wedge: w,
    center: { x: mid.x, z: mid.z, y: 0 },
    line: { path: line.path, length: line.length, closed: line.closed, corners: line.corners },
    posts,
    spans,
    groups,
    arch: { x: arch.x, z: arch.z, y: groundAt(arch.x, arch.z), s: aS, tx: t.x, tz: t.z, nx: nrm.x, nz: nrm.z, turn: turnOut },
    stand,
    dwarf,
    seat,
    side: pick.side,
    machine,
    closed: zone,
    open: posts.map((p) => ({ x: p.x, z: p.z, r: (p.arch ? A.post : C.post.foot) + C.postKeep })),
  }
}
// the nearest spot along the line within reach of s that `free` allows (null: none)
function nearestFree(line, s, free, reach) {
  for (let d = 0.1; d <= reach; d += 0.1) {
    for (const sg of [1, -1]) {
      const q = s + sg * d
      if (!line.closed && (q < 0 || q > line.length)) continue
      if (free(along(line, q))) return line.closed ? ((q % line.length) + line.length) % line.length : q
    }
  }
  return null
}
// the gate machine's spot beside the arch: the first clear of the crystals, the held loop, every fenced wedge and the wall
function machineSpot(arch, n, crystals, zones, legs) {
  const C = F()
  const M = C.machine
  const B = config.circuit.base
  const wall = DISC.edge - config.world.wallInset - 2
  for (const side of M.side) {
    for (const al of M.along) {
      for (const ou of M.out) {
        const out = ou + B.depth / 2
        const x = arch.x + arch.tx * side * al + n.nx * out
        const z = arch.z + arch.tz * side * al + n.nz * out
        let near = Infinity
        for (const c of crystals) near = Math.min(near, Math.hypot(c.x - x, c.z - z))
        if (near < config.crystals.spread + B.width / 2 + 0.9) continue
        if (legDistance(legs.loop, x, z) < C.clearLoop + B.width / 2) continue
        if (zones.some((zn) => inWedge(zn, x, z, B.width / 2 + 0.3))) continue
        if (Math.hypot(x, z) > wall || Math.hypot(x, z) < DISC.gateR + 3) continue
        // his jester and his seat on the other side: clear of the held loop too
        const ox = arch.x - arch.tx * side * C.seat.along + n.nx * C.seat.out
        const oz = arch.z - arch.tz * side * C.seat.along + n.nz * C.seat.out
        if (legDistance(legs.loop, ox, oz) < C.clearLoop) continue
        if (zones.some((zn) => inWedge(zn, ox, oz, 0.3))) continue
        return { c: { x, z }, side }
      }
    }
  }
  return null
}

// THE GATE MACHINE's layout: a small stone and brass machine standing just
// outside the arch, facing out (the way you come to it), with one lantern.
// Like the other layouts: { turn, toWorld, center, place, lanterns, foot, blockers, steam, view }.
function gateMachineLayout(key, c, n, side, t) {
  const B = config.circuit.base
  const f = frameToward(c, { x: c.x + n.x * 10, z: c.z + n.z * 10 })
  const place = placer(f)
  const center = place(0, 0)
  const [llx, llz] = config.circuit.lantern
  // its lantern on the side away from the arch
  const lsx = Math.sign(side * (t.x * Math.cos(f.turn) - t.z * Math.sin(f.turn))) || 1
  const lanterns = [lanternAt(place, lsx * Math.abs(llx), llz)]
  return {
    key,
    turn: f.turn,
    toWorld: f.toWorld,
    place,
    center,
    lanterns,
    steam: [],
    foot: footprint(place, 0, 0, B.width / 2, B.depth / 2),
    blockers: [-0.42, 0.42].map((x) => ({ ...place(x, 0), r: 0.42 })).concat(lanternBlocks(lanterns)),
    view: config.circuit.view,
  }
}

// ── THE GATES' STATE, from the progress (progress.js keeps it: p.fences) ──
export const fenceOpen = (p, key) => !!p.fences?.[key]?.open
// a fence that stands shut (its sector is fenced and its gate not yet solved)
export const fenceClosed = (p, key) => !fenceOpen(p, key)
// (Run 21) a fence stands once its sector is open (it rises then)
export const fenceUp = (p, key) => !!p.sectors?.[BRANCH_IDS[key]] && p.sectors[BRANCH_IDS[key]].state !== 'locked'
// ...and keeps you out while it stands shut
export const fenceShut = (p, key) => fenceUp(p, key) && fenceClosed(p, key)

// What the walker (you), the rabbit and the jester can't pass, for these
// gates as the progress has them: a shut fence is one keep out (its whole
// wedge); an open one, its posts; one not risen yet, nothing.
export function fenceBlockers(p) {
  const out = []
  for (const key of FENCED) {
    if (!fenceUp(p, key)) continue
    const fc = fenceAt(key)
    if (fenceClosed(p, key)) out.push(fc.closed)
    else out.push(...fc.open)
  }
  return out
}
// The shut fence (x, z) is inside (grown by extra), or null.
export function closedFenceAt(p, x, z, extra = 0) {
  for (const key of FENCED) {
    if (!fenceShut(p, key)) continue
    const fc = fenceAt(key)
    if (inWedge(fc.closed, x, z, extra)) return fc
  }
  return null
}
// A map jump or a flight to (x, z): inside a shut fence, it lands outside the arch instead.
export function outsideFences(p, x, z, extra = 0) {
  const fc = closedFenceAt(p, x, z, extra)
  return fc ? { x: fc.stand.x, z: fc.stand.z, fence: fc.key } : { x, z, fence: null }
}
// (Run 21) A fence rose (its sector opened) with you inside it: where you are set (outside its arch, facing it), or null.
export function riseCheck(p, x, z) {
  const fc = closedFenceAt(p, x, z, 0.05)
  if (!fc) return null
  const a = fc.arch
  return { x: fc.stand.x, z: fc.stand.z, yaw: Math.atan2(fc.stand.x - a.x, fc.stand.z - a.z), fence: fc.key }
}

// (the tests) every fence piece's distance from the held loop's legs (the gate machine's too)
export function loopClearance(key) {
  const fc = fenceAt(key)
  const legs = beamLegs()
  let best = Infinity
  for (const p of fc.posts) best = Math.min(best, legDistance(legs, p.x, p.z))
  for (const b of fc.machine.blockers) best = Math.min(best, legDistance(legs, b.x, b.z) - b.r)
  return best
}
// (the tests, the props and the installations) how far (x, z) is from any fence's line (meters)
export function fenceLineDistance(x, z) {
  let best = Infinity
  for (const key of FENCED) {
    const P = fenceAt(key).line.path
    for (let k = 0; k < P.length; k += 2) {
      const dx = P[k].x - x
      const dz = P[k].z - z
      const d = dx * dx + dz * dz
      if (d < best) best = d
    }
  }
  return Math.sqrt(best)
}
// (the props and the installations) is (x, z) within `clear` of any fence's line? (its wedge's band: quick, no sampling)
let LINES = null
export function nearFenceLine(x, z, clear) {
  if (!LINES) LINES = FENCED.map((k) => wedgeZone(wedgeOf(BRANCH_IDS[k]), F().inset, 0))
  for (const zn of LINES) if (inWedge(zn, x, z, clear) && !inWedge(zn, x, z, -clear)) return true
  return false
}
export const groundOf = (p) => groundAt(p.x, p.z)
