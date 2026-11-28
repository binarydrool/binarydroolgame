import config from '../../game.config.js'
import { FENCED, FENCE_SECTORS } from './index.js'

// (Run 24) THE GATES' WAKING, in plain JavaScript: a gated sector's lesson
// waits for its gate machine (progress.js gateShut). Solved, the gate sends
// a soft surge of light along the sand to the lesson's hologram
// (world/Fences.jsx draws it); until the surge lands the hologram stays
// veiled. WAKE.left holds each gate's seconds still to go (0: none running);
// Fences.jsx starts it on the solve and counts it down each frame, the
// holograms and the walk-in check (World.jsx) read it. Never saved: a gate
// already open when the game loads has no surge.

export const WAKE = { left: new Float64Array(FENCED.length) }
const INDEX = Object.fromEntries(FENCED.map((k, i) => [FENCE_SECTORS[k], i]))

// a gate just solved: its surge starts (its delay, then its run)
export function wakeGate(key) {
  const i = FENCED.indexOf(key)
  if (i < 0) return
  const S = config.fences.surge
  WAKE.left[i] = S.delay + S.seconds
}
// (each frame) the surges' time runs down
export function stepWake(dt) {
  const L = WAKE.left
  for (let i = 0; i < L.length; i++) if (L[i] > 0) L[i] = L[i] > dt ? L[i] - dt : 0
}
// is sector id's gate surge still on its way (its lesson still veiled)?
export function waking(id) {
  const i = INDEX[id]
  return i !== undefined && WAKE.left[i] > 0
}
// (dev, tests) every surge done at once
export function wakeAll() {
  WAKE.left.fill(0)
}
