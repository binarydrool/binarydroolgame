import { bearingOf, pointAt, TAU } from './geometry.js'

// THE SURGE'S PATH: when a sector is solved, a surge of light leaves its
// puzzle and runs across the sand along the seams to the next sector in the
// chain, where that sector's hologram rises. Plain JavaScript from the
// sector geometry (the tests check it starts at the puzzle and ends at the
// next sector's middle). Three legs:
//  1. straight toward the Gate (or away) to the seam circle between the rings,
//  2. along that seam circle, the shorter way round, to the next sector's bearing,
//  3. straight out (or in) to the next sector's middle.
// The seam: for two sectors in the same ring, the ring's inner edge; for
// neighboring rings, the edge they share. To the Gate: straight in.

export function surgeSeam(from, to) {
  if (to.ring === 0) return 0
  if (to.ring === from.ring) return from.bounds.inner
  return to.ring > from.ring ? from.bounds.inner : from.bounds.outer // a higher ring number lies further in
}

// Points every `step` meters (at most), from `start` (the puzzle, {x, z}) to
// the next sector's middle: { points: [{ x, z, s }], length } (s = meters along).
export function surgePath(start, from, to, step = 0.5) {
  const out = []
  let s = 0
  let last = null
  const push = (p) => {
    if (last) s += Math.hypot(p.x - last.x, p.z - last.z)
    out.push({ x: p.x, z: p.z, s })
    last = p
  }
  const leg = (n, at) => {
    for (let i = out.length ? 1 : 0; i <= n; i++) push(at(i / n))
  }
  const r0 = Math.hypot(start.x, start.z)
  const b0 = bearingOf(start.x, start.z)
  const end = to.center
  if (to.ring === 0) {
    leg(Math.max(1, Math.ceil(r0 / step)), (u) => ({ x: start.x * (1 - u), z: start.z * (1 - u) }))
    return { points: out, length: s }
  }
  const seam = surgeSeam(from, to)
  const r1 = Math.hypot(end.x, end.z)
  const b1 = bearingOf(end.x, end.z)
  let turn = ((b1 - b0 + Math.PI) % TAU + TAU) % TAU - Math.PI // the shorter way round
  if (Math.abs(turn) < 1e-9) turn = 0
  // 1. to the seam (from the puzzle's own spot, along its bearing)
  const a = pointAt(b0, seam)
  leg(Math.max(1, Math.ceil(Math.abs(r0 - seam) / step)), (u) => ({ x: start.x + (a.x - start.x) * u, z: start.z + (a.z - start.z) * u }))
  // 2. along the seam circle
  if (turn !== 0) leg(Math.max(1, Math.ceil((Math.abs(turn) * seam) / step)), (u) => pointAt(b0 + turn * u, seam))
  // 3. out to the next sector's middle
  const c = pointAt(b1, seam)
  leg(Math.max(1, Math.ceil(Math.abs(r1 - seam) / step)), (u) => ({ x: c.x + (end.x - c.x) * u, z: c.z + (end.z - c.z) * u }))
  return { points: out, length: s }
}
