import config from '../game.config.js'

// (Run 20) THE HOVER RING's size, in plain JavaScript (the Node tests check
// its curve): when the center dot is on something usable a soft glowing
// ring forms round it, and its width tells how far that thing is: small at
// the far end of the reach, growing smoothly as you come closer, capped at
// ring.nearK times that at ring.nearDistance (and nearer). App.jsx draws it
// (CSS), Interact.jsx sets its width with the use check (a few times a
// second), from a fixed table of width strings (no garbage while it plays).

const R = () => config.interact.ring

// Its width (CSS pixels) for a thing `d` meters from your eyes (reach: the farthest you can use it).
export function ringSize(d, reach = config.interact.reach) {
  const K = R()
  const near = Math.min(K.nearDistance, reach * 0.5)
  const t = Math.max(0, Math.min(1, (reach - d) / Math.max(1e-6, reach - near)))
  const e = 1 - Math.pow(1 - t, K.ease) // (smooth: it grows faster as you come in, never jumps)
  return K.farSize * (1 + (K.nearK - 1) * e)
}

// Every width it can take, as CSS strings, made once: index Math.round(width / step).
const STEPS = Math.ceil((R().farSize * R().nearK) / R().step) + 2
export const RING_WIDTHS = Array.from({ length: STEPS }, (_, i) => `${(i * R().step).toFixed(1)}px`)
export function ringWidthString(d, reach) {
  const i = Math.max(0, Math.min(STEPS - 1, Math.round(ringSize(d, reach) / R().step)))
  return RING_WIDTHS[i]
}

// Which usable the dot is on: the NEAREST hit along the dot's line, and
// only if it is within its own reach (a thing in front, even out of reach,
// hides what stands behind it: a farther use never picks a part behind
// another). dists[i]: meters to usable i's hit (Infinity: none), reaches[i]:
// its own reach (NaN: the default). Returns its index, or −1.
export function nearestUsable(dists, reaches, n, reach = config.interact.reach) {
  let best = -1
  let bd = Infinity
  for (let i = 0; i < n; i++) {
    if (dists[i] < bd) {
      bd = dists[i]
      best = i
    }
  }
  if (best < 0) return -1
  const r = reaches[best] === reaches[best] ? reaches[best] : reach
  return bd <= r ? best : -1
}
