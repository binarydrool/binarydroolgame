import config from '../game.config.js'
import { DISC } from '../sectors/geometry.js'

// (Run 23) A WAY ROUND THINGS, in plain JavaScript (no three.js: the Node
// tests walk the spider and the big jester with it, and their frames run
// 10,000 times for garbage). A grid over the whole disc (`cell` meters a
// side) marks what a walker can't stand in: the wall, the column (or the
// Gate's whole area for the spider: `keep`), every machine's circle and
// every shut wall's wedge, grown by the walker's own `pad`. From a goal it
// works out how far every free cell is (Dial's buckets: 10 a side step, 14
// a diagonal, never cutting a blocked corner), and a walker then steers for
// the cell `ahead` steps down that way. It is worked out only now and then
// (a new goal, or a few seconds on), and only when the straight line to the
// goal is blocked; the blocked cells again only when the keep outs changed.
// Everything is typed arrays made once and numbers in the grid's own fields
// (set them, then call: a number handed to a call would be boxed).

const INF = 0x3fffffff
const COST = 10
const DIAG = 14
const BUCKETS = 16

// keep: nothing within this far of the middle (meters: the column, or the Gate's area); pad: the walker's own room
export function createGrid(cell, keep, pad) {
  const half = DISC.edge + cell * 2
  const n = Math.ceil((half * 2) / cell)
  const g = { cell: 0.5, n: 0, half: 0.5, keep: 0.5, pad: 0.5, sig: 0.5, built: 0, ok: 0, gx: 0.5, gz: 0.5, goal: -1, qx: 0.5, qz: 0.5, wx: 0.5, wz: 0.5, ahead: 0, clear: 0, fields: 0, builds: 0, blocked: null, dist: null, next: null, cellOf: null, head: null, overflow: 0 }
  g.cell = cell
  g.n = n
  g.half = (n * cell) / 2
  g.keep = keep
  g.pad = pad
  g.sig = NaN
  g.gx = 0
  g.gz = 0
  g.qx = 0
  g.qz = 0
  g.wx = 0
  g.wz = 0
  g.blocked = new Uint8Array(n * n)
  g.dist = new Int32Array(n * n)
  g.next = new Int32Array(n * n * 4) // (a pool of queue entries: a cell may be queued again when a shorter way to it turns up)
  g.cellOf = new Int32Array(n * n * 4)
  g.head = new Int32Array(BUCKETS)
  return g
}

// the blocked cells, from the keep outs (only when they changed)
export function buildGrid(g, blockers) {
  // a signature of the keep outs (inline: a number returned from a call would be boxed)
  let sig = blockers.length * 1000.5
  for (let i = 0; i < blockers.length; i++) {
    const b = blockers[i]
    sig += b.x * 0.37 + b.z * 0.11 + b.r * 1.3 + (b.wedge === 1 ? 7 : 0)
  }
  if (g.built === 1 && sig === g.sig) return
  g.sig = sig
  g.built = 1
  g.builds++
  const n = g.n
  const cell = g.cell
  const B = g.blocked
  const pad = g.pad
  const wall = DISC.edge - config.world.wallInset - pad
  const keep = g.keep + pad
  for (let iz = 0; iz < n; iz++) {
    const z = (iz + 0.5) * cell - g.half
    for (let ix = 0; ix < n; ix++) {
      const x = (ix + 0.5) * cell - g.half
      const r2 = x * x + z * z
      B[iz * n + ix] = r2 > wall * wall || r2 < keep * keep ? 1 : 0
    }
  }
  for (let i = 0; i < blockers.length; i++) {
    const b = blockers[i]
    const R = b.r + pad
    const x0 = Math.max(0, Math.floor((b.x - R + g.half) / cell))
    const x1 = Math.min(n - 1, Math.floor((b.x + R + g.half) / cell))
    const z0 = Math.max(0, Math.floor((b.z - R + g.half) / cell))
    const z1 = Math.min(n - 1, Math.floor((b.z + R + g.half) / cell))
    for (let iz = z0; iz <= z1; iz++) {
      const z = (iz + 0.5) * cell - g.half
      for (let ix = x0; ix <= x1; ix++) {
        const x = (ix + 0.5) * cell - g.half
        const dx = x - b.x
        const dz = z - b.z
        if (dx * dx + dz * dz > R * R) continue
        if (b.wedge === 1) {
          // inside its wedge, grown by pad (fences.js wedgeZone)
          if (x * b.c0 + z * b.s0 <= b.lo - pad || -(x * b.c1 + z * b.s1) <= b.lo - pad) continue
          const rr = Math.sqrt(x * x + z * z)
          if (rr <= b.rIn - pad || rr >= b.rOut + pad) continue
        }
        B[iz * n + ix] = 1
      }
    }
  }
  g.goal = -1
}

// the cell under (g.qx, g.qz) (−1: off the grid)
function cellAt(g) {
  const ix = Math.floor((g.qx + g.half) / g.cell)
  const iz = Math.floor((g.qz + g.half) / g.cell)
  if (ix < 0 || iz < 0 || ix >= g.n || iz >= g.n) return -1
  return iz * g.n + ix
}
// the nearest free cell to cell c (within a few rings), or −1
function freeNear(g, c) {
  if (c < 0) return -1
  if (g.blocked[c] === 0) return c
  const n = g.n
  const cx = c % n
  const cz = (c - cx) / n
  for (let ring = 1; ring < 24; ring++) {
    let best = -1
    let bd = INF
    for (let dz = -ring; dz <= ring; dz++) {
      for (let dx = -ring; dx <= ring; dx++) {
        if (Math.abs(dx) !== ring && Math.abs(dz) !== ring) continue
        const x = cx + dx
        const z = cz + dz
        if (x < 0 || z < 0 || x >= n || z >= n) continue
        const k = z * n + x
        if (g.blocked[k] !== 0) continue
        const d = dx * dx + dz * dz
        if (d < bd) {
          bd = d
          best = k
        }
      }
    }
    if (best >= 0) return best
  }
  return -1
}

// HOW FAR EVERY FREE CELL IS from the goal (g.gx, g.gz): Dial's buckets, no garbage
export function fieldTo(g) {
  g.qx = g.gx
  g.qz = g.gz
  const start = freeNear(g, cellAt(g))
  g.goal = start
  g.fields++
  const D = g.dist
  const N = g.next
  const H = g.head
  const B = g.blocked
  const n = g.n
  const E = g.cellOf
  const cap = E.length
  D.fill(INF)
  H.fill(-1)
  if (start < 0) return
  D[start] = 0
  E[0] = start
  N[0] = -1
  H[0] = 0
  let used = 1
  let pending = 1
  let cur = 0
  while (pending > 0) {
    const bk = cur % BUCKETS
    const e = H[bk]
    if (e < 0) {
      cur++
      continue
    }
    H[bk] = N[e]
    pending--
    const c = E[e]
    if (D[c] !== cur) continue // (an older, longer entry)
    const cx = c % n
    const cz = (c - cx) / n
    for (let dz = -1; dz <= 1; dz++) {
      const z = cz + dz
      if (z < 0 || z >= n) continue
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dz === 0) continue
        const x = cx + dx
        if (x < 0 || x >= n) continue
        const k = z * n + x
        if (B[k] !== 0) continue
        let step = COST
        if (dx !== 0 && dz !== 0) {
          if (B[cz * n + x] !== 0 || B[z * n + cx] !== 0) continue // (never cutting a blocked corner)
          step = DIAG
        }
        const nd = cur + step
        if (nd >= D[k]) continue
        if (used >= cap) {
          g.overflow++
          continue
        }
        D[k] = nd
        const nb = nd % BUCKETS
        E[used] = k
        N[used] = H[nb]
        H[nb] = used
        used++
        pending++
      }
    }
  }
}

// is the straight line from (g.qx, g.qz) to (g.wx, g.wz) clear of blocked cells? → g.clear (1 or 0)
export function lineClear(g) {
  const dx = g.wx - g.qx
  const dz = g.wz - g.qz
  const L = Math.sqrt(dx * dx + dz * dz)
  let steps = Math.ceil(L / (g.cell * 0.5))
  if (!(steps < g.n * 4)) steps = g.n * 4 // (never a runaway: off the disc is off the grid)
  const n = g.n
  g.clear = 1
  for (let i = 1; i < steps; i++) {
    const t = i / steps
    const ix = Math.floor((g.qx + dx * t + g.half) / g.cell)
    const iz = Math.floor((g.qz + dz * t + g.half) / g.cell)
    if (ix < 0 || iz < 0 || ix >= n || iz >= n) continue
    if (g.blocked[iz * n + ix] !== 0) {
      g.clear = 0
      return
    }
  }
}

// FROM (g.qx, g.qz): the way to steer, the cell g.ahead steps down the field → (g.wx, g.wz); g.ok 0 if no way (cut off)
export function steerOn(g) {
  const D = g.dist
  const n = g.n
  let c = freeNear(g, cellAt(g))
  if (c < 0 || D[c] >= INF) {
    g.ok = 0
    return
  }
  for (let s = 0; s < g.ahead; s++) {
    const cx = c % n
    const cz = (c - cx) / n
    let best = c
    let bd = D[c]
    for (let dz = -1; dz <= 1; dz++) {
      const z = cz + dz
      if (z < 0 || z >= n) continue
      for (let dx = -1; dx <= 1; dx++) {
        const x = cx + dx
        if (x < 0 || x >= n) continue
        const k = z * n + x
        if (D[k] < bd) {
          bd = D[k]
          best = k
        }
      }
    }
    if (best === c) break
    c = best
  }
  const cx = c % n
  g.wx = (cx + 0.5) * g.cell - g.half
  g.wz = ((c - cx) / n + 0.5) * g.cell - g.half
  g.ok = 1
}

// how far (in steps of the field, meters) the cell under (g.qx, g.qz) is from the goal (INF: no way) → g.wx
export function fieldDistance(g) {
  const c = freeNear(g, cellAt(g))
  g.wx = c < 0 || g.dist[c] >= INF ? Infinity : (g.dist[c] / COST) * g.cell
}
export { INF }
