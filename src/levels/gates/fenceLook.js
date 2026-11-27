import config from '../../game.config.js'

// (Run 20) A FENCE'S LOOK, in plain JavaScript (the Node heap test runs its
// frame): while its gate is shut its strands of light are live (each span's
// piece glow 1; its posts' insulators with them); solved, they fade out
// post by post from the arch round both sides (fences.fade), and the
// arch's two doors swing open inward (doorSeconds, doorOpen radians). A
// gate already open at load is simply dark and open. Set L.now, L.open
// (1 once solved), then stepFenceLook(L): it writes the fence's pieces.
export function createFenceLook(piece, spans, open) {
  const L = { piece, spans, open: open ? 1 : 0, now: 0.5, since: 0.5, was: open ? 1 : 0, done: open ? 1 : 0 }
  L.now = 0
  L.since = -1e9
  return L
}
export function stepFenceLook(L) {
  const F = config.fences
  if (L.open === 1 && L.was === 0) {
    L.was = 1
    L.since = L.now
  }
  const t = L.done === 1 ? 1e9 : L.now - L.since
  const p = L.piece
  for (let i = 0; i < L.spans; i++) {
    // the span's order from the arch (both sides at once)
    const order = Math.min(i, L.spans - 1 - i)
    const k = L.open === 0 ? 1 : Math.max(0, 1 - (t - order * F.fade.delay) / F.fade.seconds)
    p[i * 4 + 3] = Math.min(1, k)
  }
  const u = L.open === 0 ? 0 : Math.min(1, t / F.doorSeconds)
  const e = u * u * (3 - 2 * u)
  p[L.spans * 4] = e * F.doorOpen // the left door (into the ring)
  p[(L.spans + 1) * 4] = -e * F.doorOpen // the right door
}
// the crackle: you near a live fence's ring (meters from its posts' line), or Infinity
export function nearLiveRing(fc, open, x, z) {
  if (open) return Infinity
  const d = Math.sqrt((x - fc.center.x) ** 2 + (z - fc.center.z) ** 2)
  return Math.abs(d - fc.radius)
}
