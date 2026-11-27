import config from '../game.config.js'

// (Run 18) THE GATE'S LEVEL OF DETAIL, in plain JavaScript (the Node heap
// test runs it). The column's clouds cost the most where it fills the
// screen: standing near it. So the nearer you are, the fewer octaves its
// three cloud layers get (fractional: the last fades out smoothly, no pop),
// on top of the quality's own (uniforms only: nothing recompiles).
// lod: { base (the quality's octaves, 3), out (what the shader gets, 3), d (meters from the column's surface) }
export function columnOctaves(lod) {
  const L = config.world.gate.lod
  const t = Math.max(0, Math.min(1, (lod.d - L.near) / (L.far - L.near)))
  const k = 1 - t * t * (3 - 2 * t) // 1 near, 0 far
  for (let i = 0; i < 3; i++) lod.out[i] = Math.max(L.min[i], Math.min(lod.base[i], lod.base[i] - L.cut[i] * k))
}

// What of the Gate's own machines is drawn from where you are (meters from
// each one's middle): the whole machine within `machine`, its fine parts
// (lamps, wheels' digits) only within `fine` (gateLod.fine, the pieces
// shader collapses the rest: uFine).
export function gateDetail(dist) {
  const L = config.gateLod
  return dist < L.fine ? 2 : dist < L.machine ? 1 : 0
}
