import config from '../game.config.js'
import { DISC } from '../sectors/geometry.js'
import { inWedge } from '../levels/gates/fences.js'

// (Run 30) THE DEAD END POCKETS AND THE SPIDER'S WAY, in plain JavaScript
// (no three.js: the Node tests build them, walk them and chase the spider
// into them).
//  THE POCKETS: free sand closed on three sides (behind, left and right: a
//  quarter of the way round each) by shut walls of light, the disc's wall,
//  the Gate column's keep or the machines, open at its front (its mouth):
//  the walls' inside corners, where two walled sectors meet at a corner,
//  where a wall meets the disc's wall or the column's keep. Worked out on a
//  spider.pockets.cell grid (its mask: the walls, the column's keep, the
//  disc's wall and the machines grown by the spider's radius; the beam legs
//  and the views north, which it never crosses but which close nothing) from
//  rays cast round each candidate on a lattice near the walls, each pocket's
//  end spot deep in it (spider.pockets.clear off every side), reachable on
//  foot, off every beam leg and machine front, its mouth where its sides
//  open out. At least spider.pockets.wall of what closes a pocket is a shut
//  wall, so a drained wall's pockets are gone: the plan is built again when
//  the walls change (Spider.jsx; a click's work, typed arrays made once; its
//  cold build under the black). Seeded by nothing random: the same walls,
//  the same pockets.
//  THE WAY: a shortest walk over the same grid from where the spider stands
//  (Dijkstra from the cells round it it can step to straight, 8 neighbours,
//  no corner cut), worked out a few thousand cells a frame while it is
//  chased (stepWay: never a long frame), out to spider.lead.cap meters;
//  then the way to a pocket's end spot as a list of points (wayTo). The
//  dart past you uses it too (at once: dart.cap meters, never into a circle
//  round you, W.ar; walled in, past a beam leg's cells, W.under). No garbage
//  once made.

const K = () => config.spider.pockets
const MAX_POCKETS = 48
const MAX_WAY = 240 // (the way's points at most: 2 m cells, 150 m of it with room to spare)
const WALLED = 1 // a mask cell under a shut wall (grown by the spider's radius)
const SOLID = 2 // ...the column's keep, the disc's wall or a machine
const LINE = 4 // ...a beam leg or a view north (it never crosses one but darting under one, walled in; it closes nothing)
const NOEND = 8 // ...no end spot here (near a machine, a beam leg or a view north, on a machine's front: it may walk there)
const BLOCK = WALLED | SOLID | LINE // (what it never walks on)
const NR = 32 // rays round a candidate (a quarter: 8)
const Q = NR / 4
const DIRX = new Float64Array(NR)
const DIRZ = new Float64Array(NR)
for (let j = 0; j < NR; j++) {
  DIRX[j] = Math.sin((j * Math.PI * 2) / NR)
  DIRZ[j] = Math.cos((j * Math.PI * 2) / NR)
}
const MAXC = 14000
// each ray's cells, as whole cell steps from the candidate's own cell (worked out once: a cast is integer adds; its first
// meeting within a cell of the true one), and how far along each is (meters)
// (the grid reaches a ray's length past the disc's wall, so a ray never needs a bounds check)
let RPER = 0
let ROFF = null // (each step's cell, as an index offset on a grid n cells across)
let RAT = null
let RCOUNT = null
let RN = 0
function rays(n) {
  if (RN === n) return
  const C = K()
  const per = Math.ceil(C.reach / C.step) + 1
  const off = new Int32Array(NR * per)
  const at = new Float64Array(NR * per)
  const count = new Int32Array(NR)
  for (let j = 0; j < NR; j++) {
    let m = 0
    let la = 0
    let lb = 0
    for (let t = C.step; t <= C.reach + 1e-9; t += C.step) {
      const a = Math.round((DIRX[j] * t) / C.cell)
      const b = Math.round((DIRZ[j] * t) / C.cell)
      if ((m > 0 && la === a && lb === b) || (a === 0 && b === 0)) continue
      off[j * per + m] = b * n + a
      at[j * per + m] = t
      la = a
      lb = b
      m++
    }
    count[j] = m
  }
  RPER = per
  ROFF = off
  RAT = at
  RCOUNT = count
  RN = n
}

// the plan (typed arrays made once): circles (the machines' keep outs), lines (spider.js spyLines: the beam legs and the
// views north, as capsules), fronts (the machines' footprints: an end spot is never on one's front), seed (a spot on the
// open sand: what you can reach on foot from it counts)
export function createPocketPlan(circles, lines, fronts, seed) {
  const cell = K().cell
  const half = DISC.edge + K().reach + 2 * cell // (a ray's length past the disc's wall: rays need no bounds check)
  const n = Math.ceil((2 * half) / cell)
  const P = { n: 0, cell: 0.5, half: 0.5, count: 0, ms: 0.5, builds: 0, cands: 0, um: 0, sx: 0.5, sz: 0.5, mask: null, flood: null, queue: null, ex: null, ez: null, mx: null, mz: null, ux: null, uz: null, depth: null, score: null, rd: null, rw: null, cs: null, cand: null, casts: 0, full: 0, circles: null, lines: null, fronts: null, walls: null }
  P.n = n
  P.cell = cell
  P.half = half
  P.ms = 0
  P.sx = seed.x
  P.sz = seed.z
  P.mask = new Uint8Array(n * n)
  P.flood = new Uint8Array(n * n)
  P.queue = new Int32Array(n * n)
  P.ex = new Float64Array(MAX_POCKETS) // its end spot
  P.ez = new Float64Array(MAX_POCKETS)
  P.mx = new Float64Array(MAX_POCKETS) // its mouth
  P.mz = new Float64Array(MAX_POCKETS)
  P.ux = new Float64Array(MAX_POCKETS) // the way out of it (a unit direction: the end spot toward the mouth)
  P.uz = new Float64Array(MAX_POCKETS)
  P.depth = new Float64Array(MAX_POCKETS) // the end spot to the mouth (meters)
  P.score = new Float64Array(MAX_POCKETS)
  P.rd = new Float64Array(NR) // (a candidate's rays: where each meets something, Infinity if nothing within reach...)
  P.rw = new Uint8Array(NR) // (...and whether that is a shut wall)
  P.cs = new Int32Array(3 * NR + 1) // (...how many are closed, counted round three times)
  P.cand = new Float64Array(MAXC * 4)
  P.circles = circles
  P.lines = lines
  P.fronts = fronts
  P.walls = []
  return P
}
function cellOf(P, x, z) {
  const i = Math.floor((x + P.half) / P.cell)
  const k = Math.floor((z + P.half) / P.cell)
  if (i < 0 || k < 0 || i >= P.n || k >= P.n) return -1
  return k * P.n + i
}
// (x, z) clear for an end spot: off every machine's circle by `clear`, off every beam leg and view north by legClear,
// never on a machine's front
function spotClear(P, x, z) {
  const C = K()
  const Y = config.spider.spy
  for (let i = 0; i < P.circles.length; i++) {
    const b = P.circles[i]
    const dx = x - b.x
    const dz = z - b.z
    const R = b.r + C.clear
    if (dx * dx + dz * dz < R * R) return false
  }
  for (let i = 0; i < P.lines.length; i++) {
    const b = P.lines[i]
    const vx = b.bx - b.ax
    const vz = b.bz - b.az
    let t = ((x - b.ax) * vx + (z - b.az) * vz) / (vx * vx + vz * vz || 1)
    t = t < 0 ? 0 : t > 1 ? 1 : t
    const dx = x - (b.ax + vx * t)
    const dz = z - (b.az + vz * t)
    const R = b.r + Y.legClear - Y.legPad
    if (dx * dx + dz * dz < R * R) return false
  }
  for (let i = 0; i < P.fronts.length; i++) {
    const m = P.fronts[i]
    const dx = x - m.x
    const dz = z - m.z
    const reach = (m.hw > m.hd ? m.hw : m.hd) + Y.front
    if (dx * dx + dz * dz > reach * reach) continue
    if (dx * m.s + dz * m.c > 0) return false
  }
  return true
}
// the rays round (x, z): how closed it is (−1: not a pocket); P.um its mouth's ray
function closedAt(P, x, z) {
  const C = K()
  const M = P.mask
  P.casts++
  const n = P.n
  rays(n)
  const q0 = Math.floor((z + P.half) / P.cell) * n + Math.floor((x + P.half) / P.cell)
  const per = RPER
  const off = ROFF
  let hits = 0
  let wallHits = 0
  // (too many rays open to close three sides: not a pocket, no need to cast the rest; P.full 1: every ray, for sidesAt)
  const most = NR - 3 * Math.ceil(C.side * Q - 1e-9)
  for (let j = 0; j < NR; j++) {
    if (P.full === 0 && j - hits > most) return -1
    P.rd[j] = Infinity
    P.rw[j] = 0
    const o = j * per
    const e = o + RCOUNT[j]
    for (let s = o; s < e; s++) {
      const m = M[q0 + off[s]] & (WALLED | SOLID)
      if (m === 0) continue
      P.rd[j] = RAT[s]
      P.rw[j] = (m & WALLED) !== 0 ? 1 : 0
      hits++
      wallHits += P.rw[j]
      break
    }
  }
  // the rays closed, counted round three times (cs[j]: how many of the first j are closed), so each quarter is a difference
  const cs = P.cs
  cs[0] = 0
  for (let j = 0; j < 3 * NR; j++) cs[j + 1] = cs[j] + (P.rd[j % NR] !== Infinity ? 1 : 0)
  const side = Math.ceil(C.side * Q - 1e-9)
  if (hits < 3 * side || wallHits < C.wall * hits) return -1
  const open = Math.ceil(C.mouth * Q - 1e-9)
  let best = -1
  let bs = -1
  for (let mm = 0; mm < NR; mm++) {
    const a = mm - Q / 2 + NR // (its front quarter's first ray, counted from NR on)
    const fo = Q - (cs[a + Q] - cs[a])
    const ri = cs[a + 2 * Q] - cs[a + Q]
    const ba = cs[a + 3 * Q] - cs[a + 2 * Q]
    const le = cs[a + 4 * Q] - cs[a + 3 * Q]
    if (ri < side || ba < side || le < side || fo < open) continue
    const sc = (ri + ba + le) / (3 * Q) + (0.5 * fo) / Q
    if (sc > bs) {
      bs = sc
      best = mm
    }
  }
  if (best < 0) return -1
  P.um = best
  return bs + hits / NR
}
// is (x, z) a fine end spot? (on the lattice or refined: free on the grid, reachable on foot, clear of every side, of the
// beam legs and the machines' fronts)
// (quick: its cell on the grid first; exact: spotClear too)
function endOk(P, walls, x, z, exact) {
  const C = K()
  const q = cellOf(P, x, z)
  if (q < 0 || P.mask[q] !== 0 || P.flood[q] !== 1) return false
  const r = Math.sqrt(x * x + z * z)
  if (r < config.spider.gateKeep + C.clear || r > DISC.edge - config.world.wallInset - C.clear) return false
  for (let w = 0; w < walls.length; w++) if (inWedge(walls[w], x, z, C.clear)) return false
  return exact === 0 || spotClear(P, x, z)
}

// THE PLAN for these shut walls (the wedge zones: fences.js fenceBlockers): a click's work. Returns P.
export function buildPocketPlan(P, walls) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0
  const C = K()
  const Sp = config.spider
  const n = P.n
  const cell = P.cell
  const half = P.half
  const pad = Sp.radius
  // (a cell counts as under something when its middle is within C.grow of a cell of it: what it walks on keeps its narrow
  // ways open, its exact keep outs slide it along what it grazes; no end spot within a half diagonal)
  const g = cell * C.grow
  const ge = cell * 0.71
  const gk = Sp.gateKeep + pad
  const rim = DISC.edge - config.world.wallInset - pad
  const M = P.mask
  P.walls = walls
  const Y = Sp.spy
  // THE MASK: the column's keep and the disc's wall...
  for (let k = 0; k < n; k++) {
    const z = -half + (k + 0.5) * cell
    for (let i = 0; i < n; i++) {
      const x = -half + (i + 0.5) * cell
      const r = Math.sqrt(x * x + z * z)
      M[k * n + i] = r < gk + g || r > rim - g ? SOLID : 0
    }
  }
  // ...every shut wall (only the cells round its bounding circle)...
  for (let w = 0; w < walls.length; w++) {
    const b = walls[w]
    const R = b.r + pad + g
    const i0 = Math.max(0, Math.floor((b.x - R + half) / cell))
    const i1 = Math.min(n - 1, Math.floor((b.x + R + half) / cell))
    const k0 = Math.max(0, Math.floor((b.z - R + half) / cell))
    const k1 = Math.min(n - 1, Math.floor((b.z + R + half) / cell))
    for (let k = k0; k <= k1; k++)
      for (let i = i0; i <= i1; i++) {
        const q = k * n + i
        if ((M[q] & WALLED) !== 0) continue
        if (inWedge(b, -half + (i + 0.5) * cell, -half + (k + 0.5) * cell, pad + g)) M[q] |= WALLED
      }
  }
  // ...every machine (and, past its keep out, where no end spot may be: NOEND)...
  for (let c = 0; c < P.circles.length; c++) {
    const b = P.circles[c]
    const R = b.r + pad + g
    const R2 = b.r + C.clear + ge
    const RR = R > R2 ? R : R2
    const i0 = Math.max(0, Math.floor((b.x - RR + half) / cell))
    const i1 = Math.min(n - 1, Math.floor((b.x + RR + half) / cell))
    const k0 = Math.max(0, Math.floor((b.z - RR + half) / cell))
    const k1 = Math.min(n - 1, Math.floor((b.z + RR + half) / cell))
    for (let k = k0; k <= k1; k++)
      for (let i = i0; i <= i1; i++) {
        const dx = -half + (i + 0.5) * cell - b.x
        const dz = -half + (k + 0.5) * cell - b.z
        const d2 = dx * dx + dz * dz
        if (d2 < R * R) M[k * n + i] |= SOLID
        if (d2 < R2 * R2) M[k * n + i] |= NOEND
      }
  }
  // ...every beam leg and view north (and its spots' wider berth)...
  for (let c = 0; c < P.lines.length; c++) {
    const b = P.lines[c]
    const R = b.r + g
    const R2 = b.r + Y.legClear - Y.legPad + ge
    const vx = b.bx - b.ax
    const vz = b.bz - b.az
    const l2 = vx * vx + vz * vz || 1
    const i0 = Math.max(0, Math.floor((Math.min(b.ax, b.bx) - R2 + half) / cell))
    const i1 = Math.min(n - 1, Math.floor((Math.max(b.ax, b.bx) + R2 + half) / cell))
    const k0 = Math.max(0, Math.floor((Math.min(b.az, b.bz) - R2 + half) / cell))
    const k1 = Math.min(n - 1, Math.floor((Math.max(b.az, b.bz) + R2 + half) / cell))
    for (let k = k0; k <= k1; k++)
      for (let i = i0; i <= i1; i++) {
        const x = -half + (i + 0.5) * cell
        const z = -half + (k + 0.5) * cell
        let t = ((x - b.ax) * vx + (z - b.az) * vz) / l2
        t = t < 0 ? 0 : t > 1 ? 1 : t
        const dx = x - (b.ax + vx * t)
        const dz = z - (b.az + vz * t)
        const d2 = dx * dx + dz * dz
        if (d2 < R * R) M[k * n + i] |= LINE
        if (d2 < R2 * R2) M[k * n + i] |= NOEND
      }
  }
  // ...and every machine's front (its usable side, within its reach)
  for (let c = 0; c < P.fronts.length; c++) {
    const m = P.fronts[c]
    const R = (m.hw > m.hd ? m.hw : m.hd) + Y.front + ge
    const i0 = Math.max(0, Math.floor((m.x - R + half) / cell))
    const i1 = Math.min(n - 1, Math.floor((m.x + R + half) / cell))
    const k0 = Math.max(0, Math.floor((m.z - R + half) / cell))
    const k1 = Math.min(n - 1, Math.floor((m.z + R + half) / cell))
    for (let k = k0; k <= k1; k++)
      for (let i = i0; i <= i1; i++) {
        const dx = -half + (i + 0.5) * cell - m.x
        const dz = -half + (k + 0.5) * cell - m.z
        if (dx * dx + dz * dz < R * R && dx * m.s + dz * m.c > -ge) M[k * n + i] |= NOEND
      }
  }
  // WHAT YOU CAN REACH ON FOOT from the seed (you cross the beam legs: only the walls and the solids count)
  const F = P.flood
  F.fill(0)
  const Qu = P.queue
  let head = 0
  let tail = 0
  const s0 = cellOf(P, P.sx, P.sz)
  if (s0 >= 0 && (M[s0] & (WALLED | SOLID)) === 0) {
    F[s0] = 1
    Qu[tail++] = s0
  }
  while (head < tail) {
    const c = Qu[head++]
    const ci = c % n
    const ck = (c - ci) / n
    for (let d = 0; d < 4; d++) {
      const i = ci + (d === 0 ? 1 : d === 1 ? -1 : 0)
      const k = ck + (d === 2 ? 1 : d === 3 ? -1 : 0)
      if (i < 0 || k < 0 || i >= n || k >= n) continue
      const q = k * n + i
      if (F[q] === 1 || (M[q] & (WALLED | SOLID)) !== 0) continue
      F[q] = 1
      Qu[tail++] = q
    }
  }
  // THE CANDIDATES: a lattice over the sand near a shut wall (within reach of one, clear of all)
  const lat = C.lattice
  const A = P.cand
  let nc = 0
  if (walls.length > 0) {
    for (let z = -DISC.edge; z <= DISC.edge; z += lat)
      for (let x = -DISC.edge; x <= DISC.edge; x += lat) {
        let near = 0
        for (let w = 0; w < walls.length; w++) if (inWedge(walls[w], x, z, C.reach)) near = 1
        if (near === 0 || nc >= MAXC) continue
        if (!endOk(P, walls, x, z, 0)) continue
        const sc = closedAt(P, x, z)
        if (sc < 0 || !spotClear(P, x, z)) continue
        A[nc * 4] = x
        A[nc * 4 + 1] = z
        A[nc * 4 + 2] = sc
        A[nc * 4 + 3] = 1
        nc++
      }
  }
  P.cands = nc
  // THE POCKETS: the most closed candidate first, its end spot refined on a finer lattice round it, the others near it dropped
  let count = 0
  const fine = C.fine
  const steps = Math.round(lat / 2 / fine)
  while (count < MAX_POCKETS) {
    let best = -1
    let bs = -1
    for (let c = 0; c < nc; c++)
      if (A[c * 4 + 3] === 1 && A[c * 4 + 2] > bs) {
        bs = A[c * 4 + 2]
        best = c
      }
    if (best < 0) break
    const cx = A[best * 4]
    const cz = A[best * 4 + 1]
    let ex = cx
    let ez = cz
    let es = -1
    for (let a = -steps; a <= steps; a++)
      for (let b = -steps; b <= steps; b++) {
        const x = cx + a * fine
        const z = cz + b * fine
        if (!endOk(P, walls, x, z, 0)) continue
        const sc = closedAt(P, x, z)
        if (sc > es && spotClear(P, x, z)) {
          es = sc
          ex = x
          ez = z
        }
      }
    // drop every candidate near it (and itself)
    for (let c = 0; c < nc; c++) {
      const dx = A[c * 4] - ex
      const dz = A[c * 4 + 1] - ez
      if (dx * dx + dz * dz < C.apart * C.apart) A[c * 4 + 3] = 0
    }
    A[best * 4 + 3] = 0
    if (es < 0) continue
    closedAt(P, ex, ez) // (its rays again: its mouth)
    // the way out: the open rays of its front quarter, averaged
    let ux = 0
    let uz = 0
    for (let o = 0; o < Q; o++) {
      const j = (P.um - Q / 2 + o + NR) % NR
      if (P.rd[j] !== Infinity) continue
      ux += DIRX[j]
      uz += DIRZ[j]
    }
    const ul = Math.sqrt(ux * ux + uz * uz) || 1
    ux /= ul
    uz /= ul
    // its mouth: out along the way out until its sides open (or something stands in the way)
    const um = P.um
    let depth = C.maxMouth
    for (let t = C.mouthStep; t <= C.maxMouth; t += C.mouthStep) {
      const x = ex + ux * t
      const z = ez + uz * t
      const q = cellOf(P, x, z)
      if (q < 0 || (M[q] & (WALLED | SOLID)) !== 0) {
        depth = t - C.mouthStep
        break
      }
      if (sidesAt(P, x, z, um) < C.mouthOpen) {
        depth = t
        break
      }
    }
    if (depth < C.minDepth) continue // (too shallow to be a dead end: its sides open out at once)
    P.ex[count] = ex
    P.ez[count] = ez
    P.ux[count] = ux
    P.uz[count] = uz
    P.depth[count] = depth
    P.mx[count] = ex + ux * depth
    P.mz[count] = ez + uz * depth
    P.score[count] = es
    count++
  }
  P.count = count
  P.builds++
  P.ms = typeof performance !== 'undefined' ? performance.now() - t0 : 0
  return P
}
// how closed (x, z) is on its left and right (the lesser: a share), for the mouth's ray um (the pocket's end spot's)
function sidesAt(P, x, z, um) {
  P.full = 1
  closedAt(P, x, z)
  P.full = 0
  const cs = P.cs
  const a = um - Q / 2 + NR
  const ri = cs[a + 2 * Q] - cs[a + Q]
  const le = cs[a + 4 * Q] - cs[a + 3 * Q]
  return (le < ri ? le : ri) / Q
}

// ── THE WAY (from where the spider stands, a few thousand cells a frame) ──
export function createWay(P) {
  const N = P.n * P.n
  const W = { state: 0, size: 0, cap: 0.5, np: 0, len: 0.5, pops: 0, ax: 0.5, az: 0.5, ar: 0.5, under: 0, dist: null, seeds: null, hk: null, hv: null, path: null, arc: null, tried: null }
  W.cap = 0
  W.len = 0
  W.ax = 0 // (a circle it never enters: you, while it darts past you; ar 0: none)
  W.az = 0
  W.ar = 0
  W.under = 0 // (1: it may cross a beam leg's or a view's cells, under the beam: a pinned dart's last way out)
  W.dist = new Float32Array(N)
  W.seeds = new Uint8Array(N) // (its start cells)
  W.hk = new Float32Array(N * 2) // (the queue: lazy entries)
  W.hv = new Int32Array(N * 2)
  W.path = new Float64Array(MAX_WAY * 2)
  W.arc = new Float64Array(MAX_WAY)
  W.tried = new Uint8Array(MAX_POCKETS)
  return W
}
function push(W, key, v) {
  let i = W.size++
  const hk = W.hk
  const hv = W.hv
  while (i > 0) {
    const p = (i - 1) >> 1
    if (hk[p] <= key) break
    hk[i] = hk[p]
    hv[i] = hv[p]
    i = p
  }
  hk[i] = key
  hv[i] = v
}
function pop(W) {
  const hk = W.hk
  const hv = W.hv
  const top = hv[0]
  const n = --W.size
  const key = hk[n]
  const v = hv[n]
  let i = 0
  for (;;) {
    let c = 2 * i + 1
    if (c >= n) break
    if (c + 1 < n && hk[c + 1] < hk[c]) c++
    if (hk[c] >= key) break
    hk[i] = hk[c]
    hv[i] = hv[c]
    i = c
  }
  hk[i] = key
  hv[i] = v
  return top
}
// the walkable cell nearest (x, z) within 3 cells (−1 if none)
function freeNear(P, x, z) {
  const c = cellOf(P, x, z)
  if (c < 0) return -1
  if ((P.mask[c] & BLOCK) === 0) return c
  const n = P.n
  const ci = c % n
  const ck = (c - ci) / n
  let best = -1
  let bd = 1e9
  for (let dk = -3; dk <= 3; dk++)
    for (let di = -3; di <= 3; di++) {
      const i = ci + di
      const k = ck + dk
      if (i < 0 || k < 0 || i >= n || k >= n) continue
      const q = k * n + i
      if ((P.mask[q] & BLOCK) !== 0) continue
      const d = di * di + dk * dk
      if (d < bd) {
        bd = d
        best = q
      }
    }
  return best
}
// begin a way with no start yet (seedWay adds them: the cells round the spider it can step to straight from where it
// stands: spider.js seedAround), out to cap meters along it
export function beginWay(W, cap) {
  W.dist.fill(Infinity)
  W.seeds.fill(0)
  W.size = 0
  W.np = 0
  W.pops = 0
  W.ar = 0
  W.under = 0
  W.cap = cap
  W.state = 1
}
// ...a start cell q, d meters from where it stands (a click's work)
export function seedWay(W, q, d) {
  if (d >= W.dist[q]) return
  W.dist[q] = d
  W.seeds[q] = 1
  push(W, d, q)
}
// what the way may walk on (its under flag: past a beam leg's cells too)
export function wayFree(W, P, q) {
  return (P.mask[q] & (W.under === 1 ? WALLED | SOLID : BLOCK)) === 0
}
// on with it, at most `budget` cells this frame (W.state 2: done); never into the circle W.ar round (W.ax, W.az)
export function stepWay(W, P, budget) {
  if (W.state !== 1) return
  const n = P.n
  const M = P.mask
  const cell = P.cell
  const half = P.half
  const diag = cell * Math.SQRT2
  const ar2 = W.ar * W.ar
  const B = W.under === 1 ? WALLED | SOLID : BLOCK
  let done = 0
  while (W.size > 0 && done < budget) {
    const key = W.hk[0]
    if (key > W.cap) {
      W.size = 0
      break
    }
    const c = pop(W)
    done++
    if (key > W.dist[c]) continue
    const ci = c % n
    const ck = (c - ci) / n
    for (let dk = -1; dk <= 1; dk++)
      for (let di = -1; di <= 1; di++) {
        if (di === 0 && dk === 0) continue
        const i = ci + di
        const k = ck + dk
        if (i < 0 || k < 0 || i >= n || k >= n) continue
        const q = k * n + i
        if ((M[q] & B) !== 0) continue
        if (di !== 0 && dk !== 0 && ((M[ck * n + i] & B) !== 0 || (M[k * n + ci] & B) !== 0)) continue
        if (ar2 > 0) {
          const ax = -half + (i + 0.5) * cell - W.ax
          const az = -half + (k + 0.5) * cell - W.az
          if (ax * ax + az * az < ar2) continue
        }
        const nd = key + (di !== 0 && dk !== 0 ? diag : cell)
        if (nd < W.dist[q]) {
          W.dist[q] = nd
          if (W.size < W.hk.length) push(W, nd, q)
        }
      }
  }
  W.pops += done
  if (W.size === 0) W.state = 2
}
// how far along the way (x, z) is from its start (Infinity: not reached)
export function wayDist(W, P, x, z) {
  const q = freeNear(P, x, z)
  return q < 0 ? Infinity : W.dist[q]
}
// the way from its start to (gx, gz) as points (W.path, W.arc: meters along it; W.np of them, W.len long): 0 if unreached
export function wayTo(W, P, gx, gz) {
  W.np = 0
  let c = freeNear(P, gx, gz)
  if (c < 0 || W.dist[c] === Infinity) return 0
  const n = P.n
  const half = P.half
  const cell = P.cell
  const pt = W.path
  let np = 0
  pt[0] = gx
  pt[1] = gz
  np = 1
  for (let s = 0; s < MAX_WAY - 2; s++) {
    if (W.seeds[c] === 1) break
    const ci = c % n
    const ck = (c - ci) / n
    let best = c
    let bd = W.dist[c]
    for (let dk = -1; dk <= 1; dk++)
      for (let di = -1; di <= 1; di++) {
        const i = ci + di
        const k = ck + dk
        if (i < 0 || k < 0 || i >= n || k >= n) continue
        const q = k * n + i
        if (W.dist[q] < bd) {
          bd = W.dist[q]
          best = q
        }
      }
    if (best === c) return 0
    c = best
    pt[np * 2] = -half + ((c % n) + 0.5) * cell
    pt[np * 2 + 1] = -half + ((c - (c % n)) / n + 0.5) * cell
    np++
  }
  if (W.seeds[c] !== 1) return 0
  // from its start to the goal, and how far along each point is
  for (let a = 0, b = np - 1; a < b; a++, b--) {
    const x = pt[a * 2]
    const z = pt[a * 2 + 1]
    pt[a * 2] = pt[b * 2]
    pt[a * 2 + 1] = pt[b * 2 + 1]
    pt[b * 2] = x
    pt[b * 2 + 1] = z
  }
  W.arc[0] = 0
  for (let i = 1; i < np; i++) {
    const dx = pt[i * 2] - pt[i * 2 - 2]
    const dz = pt[i * 2 + 1] - pt[i * 2 - 1]
    W.arc[i] = W.arc[i - 1] + Math.sqrt(dx * dx + dz * dz)
  }
  W.np = np
  W.len = W.arc[np - 1]
  return np
}
