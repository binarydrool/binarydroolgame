import config from '../game.config.js'

// (Run 25) THE FOG BANKS' DRIFT, in plain JavaScript (no three.js: the Node
// heap check runs it). The banks themselves are a 3D noise density field in
// the world's one fog (world/shaders.js fogBankAt, fogB, fogTau: every
// material that spreads the water uniforms sees them). Each frame they drift
// with the current (fog.banks.drift, meters a second) and slowly change
// shape (fog.banks.change); both wrap where the noise repeats (fog.banks.wrap
// lattice cells), so there is never a jump. Set f.dt, then stepFog(f, u)
// (u: the uFogDrift uniform's Float32Array: x, z, change, samples).
export function createFog() {
  const f = { x: 0.5, z: 0.5, c: 0.5, dt: 0.5 }
  f.x = 0
  f.z = 0
  f.c = 0
  f.dt = 0
  return f
}
export function stepFog(f, u) {
  const B = config.world.fog.banks
  const per = B.wrap * B.size
  f.x += B.drift[0] * f.dt
  f.z += B.drift[1] * f.dt
  f.c += B.change * f.dt
  if (f.x > per) f.x -= per
  else if (f.x < 0) f.x += per
  if (f.z > per) f.z -= per
  else if (f.z < 0) f.z += per
  if (f.c > B.wrap) f.c -= B.wrap
  u[0] = f.x
  u[1] = f.z
  u[2] = f.c
}
// the samples along each sight line for a quality level (its fogSteps: 1 to 3)
export function setFogSteps(u, steps) {
  u[3] = Math.max(1, Math.min(3, Math.round(steps ?? 3)))
}

// (the tests) the banks' density at (x, y, z) as the shaders work it out (world/shaders.js fogBankAt), for a drift u
// ([x, z, change]): the same lattice, smoothing and falloffs (the hash's last digits may differ on a GPU: the shape is the same)
const fract = (v) => v - Math.floor(v)
// (Run 26: the shaders' arithmetic hash, no sin)
const hash = (x, y, z) => {
  const m = (v) => v - 289 * Math.floor(v / 289)
  let px = fract(m(x) * 0.1031)
  let py = fract(m(y) * 0.1031)
  let pz = fract(m(z) * 0.1031)
  const d = px * (pz + 31.32) + py * (py + 31.32) + pz * (px + 31.32)
  px += d
  py += d
  pz += d
  return fract((px + py) * pz)
}
function noise(x, y, z) {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const iz = Math.floor(z)
  const s = (t) => t * t * (3 - 2 * t)
  const fx = s(x - ix)
  const fy = s(y - iy)
  const fz = s(z - iz)
  const l = (a, b, t) => a + (b - a) * t
  const a = l(l(hash(ix, iy, iz), hash(ix + 1, iy, iz), fx), l(hash(ix, iy + 1, iz), hash(ix + 1, iy + 1, iz), fx), fy)
  const b = l(l(hash(ix, iy, iz + 1), hash(ix + 1, iy, iz + 1), fx), l(hash(ix, iy + 1, iz + 1), hash(ix + 1, iy + 1, iz + 1), fx), fy)
  return l(a, b, fz)
}
const smooth = (e0, e1, x) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)))
  return t * t * (3 - 2 * t)
}
export function bankAt(x, y, z, u = [0, 0, 0]) {
  const B = config.world.fog.banks
  const k = 1 / B.size
  const n = noise((x + u[0]) * k, y * k * 1.5 + u[2], (z + u[1]) * k)
  const b = smooth(0.42, 0.78, n)
  const h = 1 - smooth(B.low, B.top, y)
  const g = B.gateLeft + (1 - B.gateLeft) * smooth(B.gateRadius * 0.6, B.gateRadius, Math.hypot(x, z))
  return b * h * g
}
