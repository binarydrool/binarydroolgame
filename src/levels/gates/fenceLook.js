import config from '../../game.config.js'

// (Run 20) A FENCE'S LOOK, in plain JavaScript (the Node heap test runs its
// frame): while its gate is shut its strands of light are live (each fade
// group's piece glow 1; its posts' insulators with them); solved, they fade
// out from the arch round both ways (fences.fade: Run 21, a group of spans
// a step), and the arch's two doors swing open inward (doorSeconds,
// doorOpen radians). A gate already open at load is simply dark and open.
// (Run 21) It stands only once its sector is open: then it rises out of
// the sand (fences.riseSeconds; L.y: how far down it still is, meters).
// Set L.now, L.up (1: its sector open), L.open (1 once solved), then
// stepFenceLook(L): it writes the fence's pieces and L.y.
export function createFenceLook(piece, groups, open, up = 1) {
  const L = { piece, groups, open: open ? 1 : 0, up: up ? 1 : 0, now: 0.5, since: 0.5, was: open ? 1 : 0, done: open ? 1 : 0, upSince: 0.5, wasUp: up ? 1 : 0, rise: up ? 1 : 0, y: 0.5 }
  L.now = 0
  L.since = -1e9
  L.upSince = -1e9
  L.y = up ? 0 : -config.fences.top - 0.2
  return L
}
export function stepFenceLook(L) {
  const F = config.fences
  if (L.open === 1 && L.was === 0) {
    L.was = 1
    L.since = L.now
  }
  if (L.up === 1 && L.wasUp === 0) {
    L.wasUp = 1
    L.upSince = L.now
  }
  if (L.up === 0) {
    L.wasUp = 0
    L.rise = 0
  } else {
    const u = Math.max(0, Math.min(1, (L.now - L.upSince) / F.riseSeconds))
    L.rise = u * u * (3 - 2 * u)
  }
  L.y = (1 - L.rise) * (-F.top - 0.2)
  const t = L.done === 1 ? 1e9 : L.now - L.since
  const p = L.piece
  for (let i = 0; i < L.groups; i++) {
    const k = L.open === 0 ? 1 : Math.max(0, 1 - (t - i * F.fade.delay) / F.fade.seconds)
    p[i * 4 + 3] = Math.min(1, k)
  }
  const u = L.open === 0 ? 0 : Math.min(1, t / F.doorSeconds)
  const e = u * u * (3 - 2 * u)
  p[L.groups * 4] = e * F.doorOpen // the left door (into the sector)
  p[(L.groups + 1) * 4] = -e * F.doorOpen // the right door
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
