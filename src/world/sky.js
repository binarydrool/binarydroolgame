import config from '../game.config.js'

// (Run 25) THE SUN AND THE MOON, in plain JavaScript (no three.js: the Node
// tests check their places, periods and phases, and run their frame 10,000
// times for garbage). Two small glowing orbs over the middle of Ring 2
// (sky.radius, sky.height), going round counterclockwise as seen from the
// dome (from above, north up: their bearing falls), on the game's own clock
// (s.t: seconds of play, saved in the progress as sky.t). The sun goes round
// once every sky.sun.minutes, the moon once every sky.moon.minutes (a little
// slower: it falls behind), so the angle between them goes round once in
// about 29.5 hours of play.
// THE MOON'S PHASE: from the angle between them round the Gate (elong: 0
// together, π opposite): lit share (1 − cos elong) / 2: full at the start
// (opposite), dark at new (together: no glow, no light). Its lit side faces
// the sun (Sky.jsx's shader).
// THEIR LIGHT: two fixed light slots of their own (lights.js uSkyPos and
// uSkyCol: the slot count never changes): the sun warm yellow, the moon pale
// blue × its phase, each reaching sky.*.light.reach; the sand, the machines
// and the props see them (lanternLight). Dimmed to nothing in the final shot.
// Set s.dt and s.shot (1: the final shot is on), then stepSky(s, orb, light):
// orb (a Float32Array of 12: the sun's x, y, z, its brightness; the moon's
// x, y, z, its lit share; cos and sin of the angle between them, the shot's
// dimming, unused), light (LIGHT_UNIFORMS' uSkyPos and uSkyCol arrays).

const TAU = Math.PI * 2
const DEG = Math.PI / 180
export { SKY_SLOTS } from './lights.js'
const hex = (h) => {
  const n = parseInt(h.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}
const SUN_LIGHT = hex(config.sky.sun.light.color)
const MOON_LIGHT = hex(config.sky.moon.light.color)

// a bearing (radians from north, clockwise as on the map) after t seconds of play: counterclockwise from above (it falls)
export const bearingAt = (b0deg, minutes, t) => b0deg * DEG - (TAU * t) / (minutes * 60)
// where a bearing is on the disc (x east, z south: north is −z)
export const placeOf = (b) => ({ x: Math.sin(b) * config.sky.radius, z: -Math.cos(b) * config.sky.radius })
// the angle between the two round the Gate (0 .. π) after t seconds
export function elongationAt(t) {
  const S = config.sky
  const d = bearingAt(S.sun.bearing, S.sun.minutes, t) - bearingAt(S.moon.bearing, S.moon.minutes, t)
  return Math.abs(Math.atan2(Math.sin(d), Math.cos(d)))
}
// the moon's lit share after t seconds (1 full, 0 new)
export const phaseAt = (t) => (1 - Math.cos(elongationAt(t))) / 2
// (the tests, rare) both after t seconds: { sun: { b, x, z }, moon: { b, x, z }, elong, lit }
export function skyAt(t) {
  const S = config.sky
  const sb = bearingAt(S.sun.bearing, S.sun.minutes, t)
  const mb = bearingAt(S.moon.bearing, S.moon.minutes, t)
  return { sun: { b: sb, ...placeOf(sb) }, moon: { b: mb, ...placeOf(mb) }, elong: elongationAt(t), lit: phaseAt(t) }
}
// a whole cycle of phases (seconds of play): 1 / (1 / sun − 1 / moon)
export const cycleSeconds = () => 1 / (1 / (config.sky.sun.minutes * 60) - 1 / (config.sky.moon.minutes * 60))

export function createSky(t = 0) {
  const s = { t: 0.5, dt: 0.5, shot: 0, dim: 0.5, sx: 0.5, sz: 0.5, mx: 0.5, mz: 0.5, lit: 0.5, ce: 0.5, se: 0.5 }
  s.t = Number.isFinite(t) && t >= 0 ? t : 0
  s.dt = 0
  s.dim = 1
  return s
}
export function stepSky(s, orb, light) {
  const S = config.sky
  const dt = s.dt > S.maxStep ? S.maxStep : s.dt < 0 ? 0 : s.dt
  s.t += dt
  // dimmed to nothing in the final shot (never in the way of LOVE), back after it
  const k = dt / S.shotFade
  s.dim = s.shot === 1 ? (s.dim - k < 0 ? 0 : s.dim - k) : s.dim + k > 1 ? 1 : s.dim + k
  const sb = S.sun.bearing * DEG - (TAU * s.t) / (S.sun.minutes * 60)
  const mb = S.moon.bearing * DEG - (TAU * s.t) / (S.moon.minutes * 60)
  const R = S.radius
  s.sx = Math.sin(sb) * R
  s.sz = -Math.cos(sb) * R
  s.mx = Math.sin(mb) * R
  s.mz = -Math.cos(mb) * R
  const d = sb - mb
  s.ce = Math.cos(d) // (the angle between them: its cosine, and its sine's size)
  const sn = Math.sin(d)
  s.se = sn < 0 ? -sn : sn
  s.lit = (1 - s.ce) / 2
  const y = S.height
  orb[0] = s.sx
  orb[1] = y
  orb[2] = s.sz
  orb[3] = s.dim
  orb[4] = s.mx
  orb[5] = y
  orb[6] = s.mz
  orb[7] = s.lit
  orb[8] = s.ce
  orb[9] = s.se
  orb[10] = s.dim
  orb[11] = 0
  // their light: two fixed slots (x, y, z, reach; r, g, b × strength)
  const pos = light.uSkyPos.value
  const col = light.uSkyCol.value
  const ks = S.sun.light.strength * s.dim
  const km = S.moon.light.strength * s.lit * s.dim
  pos[0] = s.sx
  pos[1] = y
  pos[2] = s.sz
  pos[3] = ks > 0 ? S.sun.light.reach : 0
  col[0] = SUN_LIGHT[0] * ks
  col[1] = SUN_LIGHT[1] * ks
  col[2] = SUN_LIGHT[2] * ks
  pos[4] = s.mx
  pos[5] = y
  pos[6] = s.mz
  pos[7] = km > 1e-4 ? S.moon.light.reach : 0
  col[4] = MOON_LIGHT[0] * km
  col[5] = MOON_LIGHT[1] * km
  col[6] = MOON_LIGHT[2] * km
}
