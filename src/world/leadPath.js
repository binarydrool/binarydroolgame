import config from '../game.config.js'
import { DISC } from '../sectors/geometry.js'
import { fenceBlockers, inWedge } from '../levels/gates/fences.js'

// (Run 26) THE JESTER'S WAY TO THE NEXT STEP, in plain JavaScript (the Node
// tests run its frame 10,000 times for garbage). Chased, the big jester
// leads you to the next step's machine (or its gate machine while its wall
// stands) along the way you can really walk: a distance field over the disc
// on a jester.lead.cell grid, the length of the shortest walk from every
// free cell to the goal, round every shut wall of light (its whole wedge,
// grown by lead.wallPad), the column and the disc's wall (Dijkstra, 8
// neighbours, no corner cut past a blocked cell). It is worked out once a
// goal (buildLeadField: a click's work, never a frame's; typed arrays made
// once). Each frame leadAlong walks it downhill from you: the point
// lead.ahead meters along the way (where he skips to) and how far the whole
// way is. No garbage.

const L = () => config.jester.lead
export function createLeadField() {
  const cell = L().cell
  const half = DISC.edge + cell
  const n = Math.ceil((2 * half) / cell)
  const F = { n: 0, cell: 0.5, half: 0.5, dist: null, free: null, hk: null, hv: null, size: 0, gx: 0.5, gz: 0.5, ready: 0, key: '', builds: 0 }
  F.n = n
  F.cell = cell
  F.half = half
  F.dist = new Float32Array(n * n)
  F.free = new Uint8Array(n * n)
  F.hk = new Float32Array(n * n * 4) // (the queue: lazy entries, at most a few per cell)
  F.hv = new Int32Array(n * n * 4)
  return F
}
// the cell a point falls in (−1: off the grid)
function cellOf(F, x, z) {
  const i = Math.floor((x + F.half) / F.cell)
  const k = Math.floor((z + F.half) / F.cell)
  if (i < 0 || k < 0 || i >= F.n || k >= F.n) return -1
  return k * F.n + i
}
function push(F, key, v) {
  let i = F.size++
  const hk = F.hk
  const hv = F.hv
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
function pop(F) {
  const hk = F.hk
  const hv = F.hv
  const top = hv[0]
  const n = --F.size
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
// THE FIELD for a goal (gx, gz) at progress p (its shut walls): a click's work. Returns F.
export function buildLeadField(F, gx, gz, p) {
  const C = L()
  const n = F.n
  const cell = F.cell
  const walls = fenceBlockers(p)
  const rim = DISC.edge - config.world.wallInset - config.jester.walker.radius
  const col = config.world.gate.radius + config.player.gateClearance + config.jester.walker.radius
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < n; i++) {
      const x = -F.half + (i + 0.5) * cell
      const z = -F.half + (k + 0.5) * cell
      const r = Math.sqrt(x * x + z * z)
      let free = r < rim && r > col ? 1 : 0
      for (let w = 0; free === 1 && w < walls.length; w++) if (inWedge(walls[w], x, z, C.wallPad)) free = 0
      F.free[k * n + i] = free
      F.dist[k * n + i] = Infinity
    }
  }
  F.gx = gx
  F.gz = gz
  F.size = 0
  const g = cellOf(F, gx, gz)
  F.ready = 0
  if (g < 0) return F
  // seeded from the free cells round the goal (the machine itself, or a wall's pad, may cover its own cell)
  const gi = g % n
  const gk = (g - gi) / n
  const R = Math.ceil(C.seed / cell)
  for (let dk = -R; dk <= R; dk++)
    for (let di = -R; di <= R; di++) {
      const i = gi + di
      const k = gk + dk
      if (i < 0 || k < 0 || i >= n || k >= n) continue
      const q = k * n + i
      if (F.free[q] === 0) continue
      const ex = -F.half + (i + 0.5) * cell - gx
      const ez = -F.half + (k + 0.5) * cell - gz
      const d = Math.sqrt(ex * ex + ez * ez)
      if (d > C.seed) continue
      F.dist[q] = d
      push(F, d, q)
    }
  const diag = cell * Math.SQRT2
  while (F.size > 0) {
    const key = F.hk[0]
    const c = pop(F)
    if (key > F.dist[c]) continue
    const ci = c % n
    const ck = (c - ci) / n
    for (let dk = -1; dk <= 1; dk++) {
      for (let di = -1; di <= 1; di++) {
        if (di === 0 && dk === 0) continue
        const i = ci + di
        const k = ck + dk
        if (i < 0 || k < 0 || i >= n || k >= n) continue
        const q = k * n + i
        if (F.free[q] === 0) continue
        // a diagonal only past two free cells (never cutting a wall's corner)
        if (di !== 0 && dk !== 0 && (F.free[ck * n + i] === 0 || F.free[k * n + ci] === 0)) continue
        const nd = key + (di !== 0 && dk !== 0 ? diag : cell)
        if (nd < F.dist[q]) {
          F.dist[q] = nd
          if (F.size < F.hk.length) push(F, nd, q)
        }
      }
    }
  }
  F.ready = 1
  F.builds++
  return F
}
// the walk from you: o.x, o.z the point `ahead` meters along it (or the goal, nearer), o.total how long the whole walk is
// (meters), o.ok 1 if there is one. Set o.fromX, o.fromZ, o.ahead first. (Each frame, no garbage.)
export function leadAlong(F, o) {
  o.ok = 0
  if (F.ready !== 1) return
  const n = F.n
  let c = cellOf(F, o.fromX, o.fromZ)
  if (c < 0) return
  // you on a blocked cell (pressed against a wall's pad): from the nearest free one round you
  if (F.dist[c] === Infinity) {
    let best = -1
    const ci = c % n
    const ck = (c - ci) / n
    for (let dk = -2; dk <= 2; dk++)
      for (let di = -2; di <= 2; di++) {
        const i = ci + di
        const k = ck + dk
        if (i < 0 || k < 0 || i >= n || k >= n) continue
        const q = k * n + i
        if (F.dist[q] < Infinity && (best < 0 || F.dist[q] < F.dist[best])) best = q
      }
    if (best < 0) return
    c = best
  }
  o.total = F.dist[c]
  let left = o.ahead
  let x = o.fromX
  let z = o.fromZ
  for (let s = 0; s < 64 && left > 0; s++) {
    const d0 = F.dist[c]
    if (d0 <= 0) break
    const ci = c % n
    const ck = (c - ci) / n
    let best = c
    let bd = d0
    for (let dk = -1; dk <= 1; dk++)
      for (let di = -1; di <= 1; di++) {
        const i = ci + di
        const k = ck + dk
        if (i < 0 || k < 0 || i >= n || k >= n) continue
        const q = k * n + i
        if (F.dist[q] < bd) {
          bd = F.dist[q]
          best = q
        }
      }
    if (best === c) break
    const bi = best % n
    const bk = (best - bi) / n
    const nx = -F.half + (bi + 0.5) * F.cell
    const nz = -F.half + (bk + 0.5) * F.cell
    const ex = nx - x
    const ez = nz - z
    const el = Math.sqrt(ex * ex + ez * ez)
    if (el > left) {
      x += (ex / el) * left
      z += (ez / el) * left
      left = 0
      break
    }
    left -= el
    x = nx
    z = nz
    c = best
  }
  // the last stretch to the goal itself
  if (left > 0) {
    const ex = F.gx - x
    const ez = F.gz - z
    const el = Math.sqrt(ex * ex + ez * ez)
    if (el > 1e-6) {
      const k = el > left ? left / el : 1
      x += ex * k
      z += ez * k
    }
  }
  o.x = x
  o.z = z
  o.ok = 1
}
