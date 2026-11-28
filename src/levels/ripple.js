// A RIPPLING REGISTER (Run 11), in plain JavaScript (no three.js): the
// adding engines' sum rows (The Multiplier, Take Away). When the value
// changes, bit i (place value 2^i) takes its new value i steps after the
// change (`step` seconds a column), so a carry visibly ripples across from
// the right; the carry lamps light one after another as it passes.
// Every number lives in one Float64Array (no boxing, no garbage):
//  v[0] the old value, v[1] the new one, v[2] when it changed (seconds),
//  v[3] the carries the change made (a bit per column), v[4] the value shown now,
//  v[5] the carry lamps lit now (bits)
export function createRipple(value) {
  const r = new Float64Array(6)
  r[0] = r[1] = r[4] = value
  r[2] = -1e9
  return r
}
// The register changes to `value` at time `now` (its carries: `carries`, a bit per column).
export function rippleTo(r, value, now, carries = 0) {
  r[0] = r[4] // (it starts from what it shows)
  r[1] = value
  r[2] = now
  r[3] = carries
}
// Snaps it (a load, the dev panel).
export function rippleSet(r, value) {
  r[0] = r[1] = r[4] = value
  r[2] = -1e9
  r[3] = 0
  r[5] = 0
}
// One frame at `now`: r[4] the bits shown, r[5] the carry lamps lit
// (column i's lamp is lit while the carry passes it: from i to i + 2 steps).
export function stepRipple(r, now, step, bits = 8) {
  const since = now - r[2]
  const from = r[0] | 0
  const to = r[1] | 0
  const carries = r[3] | 0
  let shown = 0
  let lit = 0
  for (let i = 0; i < bits; i++) {
    const done = since >= i * step
    shown |= ((done ? to : from) >> i) & 1 ? 1 << i : 0
    if ((carries >> i) & 1 && since >= i * step && since < (i + 2) * step) lit |= 1 << i
  }
  r[4] = shown
  r[5] = lit
}
// The carries a ripple carry adder makes adding a and b (a bit per column).
export function carriesOf(a, b, bits = 8) {
  let carry = 0
  let out = 0
  for (let i = 0; i < bits; i++) {
    const x = (a >> i) & 1
    const y = (b >> i) & 1
    carry = (x & y) | (x & carry) | (y & carry)
    if (carry) out |= 1 << i
  }
  return out
}
