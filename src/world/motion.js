// THE MACHINES' LIVING PARTS (Run 9), in plain JavaScript (no three.js), so
// the Node heap test runs their frame update. Each machine has a few SPIN
// CHANNELS (the machine shader turns every piece tagged with a channel by
// its angle: switchboardParts.js spin, uSpin). A channel is one of:
//  NEEDLE  a pressure gauge's needle: eases toward its target (0..1 of the
//          dial), with a tiny tremble; 0 points down left, 1 down right
//  GEAR    turns by itself at a steady rate (whole turns per 300 s, so the
//          clock's wrap never shows)
//  SET     the scene sets its angle (the pulley wheel following the chain,
//          a turntable's ring gear following its cube)
//  DRIVEN  another channel's angle × a ratio (a gear meshing with it: the
//          ratio is minus the radii's ratio)
// Set m.now and m.dt (and each channel's m.target), then stepMotion(m).
// m.spin IS the material's uSpin array (shared), so nothing is copied.

export const NEEDLE = 1
export const GEAR = 2
export const SET = 3
export const DRIVEN = 4
const TAU = Math.PI * 2
const ARC = 0.75 * Math.PI // a needle sweeps ±135° from straight up

export function createMotion(channels = 8) {
  const m = {
    spin: new Float32Array(8),
    kind: new Int8Array(8),
    src: new Int8Array(8),
    target: new Float64Array(8),
    shown: new Float64Array(8),
    rate: new Float64Array(8),
    ratio: new Float64Array(8),
    n: Math.min(8, channels),
    now: 0.5,
    dt: 0.5,
  }
  m.now = 0
  m.dt = 0
  return m
}
// Channel setup (at build time, not per frame).
export function needle(m, ch, start = 0) {
  m.kind[ch] = NEEDLE
  m.target[ch] = start
  m.shown[ch] = start
}
export function gearAt(m, ch, turnsPer300) {
  m.kind[ch] = GEAR
  m.rate[ch] = (Math.round(turnsPer300) * TAU) / 300
}
export function setAngle(m, ch) {
  m.kind[ch] = SET
}
export function driven(m, ch, src, ratio) {
  m.kind[ch] = DRIVEN
  m.src[ch] = src
  m.ratio[ch] = ratio
}

export function stepMotion(m) {
  const ease = Math.min(1, m.dt * 3.5)
  for (let ch = 0; ch < m.n; ch++) {
    const k = m.kind[ch]
    if (k === NEEDLE) {
      const s = m.shown[ch] + (m.target[ch] - m.shown[ch]) * ease
      m.shown[ch] = s
      const tremble = 0.006 * Math.sin(m.now * 23 + ch * 1.7) + 0.004 * Math.sin(m.now * 37.3 + ch)
      m.spin[ch] = ARC - 2 * ARC * Math.max(0, Math.min(1, s + tremble))
    } else if (k === GEAR) m.spin[ch] = (m.now * m.rate[ch]) % TAU
    else if (k === SET) m.spin[ch] = m.target[ch]
    else if (k === DRIVEN) m.spin[ch] = m.spin[m.src[ch]] * m.ratio[ch]
  }
}
