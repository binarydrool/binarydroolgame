import { useEffect, useMemo } from 'react'
import { Color, ShaderMaterial, Vector3 } from 'three'
import config from '../game.config.js'

// Shared pieces for the 3D world's shaders.

// Noise (value noise and layered noise with n layers, at most 6). Fewer
// layers = cheaper; divided by the total weight so the look holds when
// quality drops. (Run 8: moved here from the painted frame, now gone.)
export const NOISE = /* glsl */ `
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
             mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbmN(vec2 p, int n) {
  float v = 0.0;
  float a = 0.5;
  mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 6; i++) {
    if (i >= n) break;
    v += a * vnoise(p);
    p = r * p * 2.03 + 17.1;
    a *= 0.5;
  }
  return v / (1.0 - 2.0 * a);
}
#ifdef OCTAVES
float fbm(vec2 p) { return fbmN(p, OCTAVES); }
#endif
`
//
// Water and fog: everything fades into the same soft water gradient (lighter
// looking up toward the surface, darker looking down), so distant things melt
// into the background with no visible edge. Near the gate the fog warms gold.

export const WATER = /* glsl */ `
uniform vec3 uWaterTop;
uniform vec3 uWaterHorizon;
uniform vec3 uWaterBottom;
uniform vec3 uFogGold;
uniform float uFogDensity;
uniform float uFogGate;
uniform float uPulse;
uniform vec3 uHorizonC;
uniform vec4 uHorizon;   // strength, width (m), height (0..1), unused
uniform vec2 uHorizonFade;
uniform vec3 uLampPos;    // the lantern's light: the Switchboard's orb (world, meters)
uniform vec3 uLampColor;  // its light right now (color × strength; black when dark)
uniform float uLampReach; // how far its glow reaches (meters)
// the lantern's soft light (the Switchboard's orb) on a point with normal n (sand, panel, the man)
vec3 lampLight(vec3 p, vec3 n) {
  vec3 d = uLampPos - p;
  float r = length(d);
  float k = exp(-(r * r) / (uLampReach * uLampReach));
  return uLampColor * k * (0.35 + 0.65 * max(dot(n, d / max(r, 1e-3)), 0.0));
}
// the Gate's faint glow over the horizon, seen from anywhere on the disc:
// a soft pillar of light in the Gate's direction, narrower the further you are
vec3 gateHorizon(vec3 dir) {
  vec2 toG = -cameraPosition.xz;
  float dG = length(toG);
  float far = smoothstep(uHorizonFade.x, uHorizonFade.y, dG);
  if (far <= 0.0) return vec3(0.0);
  float h = length(dir.xz);
  float side = h > 1e-4 ? (dir.x * toG.y - dir.z * toG.x) / (h * dG) : 1.0; // sine of the angle off the Gate
  float ahead = h > 1e-4 ? dot(dir.xz, toG) / (h * dG) : 0.0;
  float w = uHorizon.y / dG;                                                   // its half width (radians)
  float across = exp(-(side * side) / (w * w)) * step(0.0, ahead);
  float up = exp(-max(dir.y + 0.02, 0.0) / max(uHorizon.z, 0.01) * 2.5) * smoothstep(-0.12, 0.0, dir.y);
  return uHorizonC * across * up * uHorizon.x * far * (0.85 + 0.15 * uPulse);
}
vec3 waterColor(vec3 dir) {
  float y = dir.y;
  vec3 c = y > 0.0 ? mix(uWaterHorizon, uWaterTop, pow(clamp(y, 0.0, 1.0), 0.65))
                   : mix(uWaterHorizon, uWaterBottom, pow(clamp(-y, 0.0, 1.0), 0.5));
  return c + gateHorizon(dir);
}
// how much fog lies between the camera and a point (0 = none, 1 = all fog)
float fogAmount(float dist) {
  float d = uFogDensity * dist;
  return 1.0 - exp(-d * d);
}
// (Run 25) THE FOG BANKS: slow drifting banks across the whole disc, a 3D
// noise density field (world/fog.js moves it: uFogDrift), thick low by the
// sand, thinning above uFogBank2.y meters, thinner near the Gate's area.
// fogBankAt(p): the banks' density at p (0 clear .. 1 a thick bank);
// fogB(p): its average along the line from your eyes to p (uFogDrift.w
// samples: 2 at high quality and medium (Run 26; Run 25: 3 at high), 1 at low; a uniform, never a
// recompile); fogTau(dist, B, left): the fog's depth to a point that far
// (left: the share of the fog it sees). With uFogBank.x 0 it is exactly the
// old fog.
uniform vec4 uFogBank;   // strength (0: no banks), scale (lattice units a meter), gaps' clearing (share), a bank's depth (a meter)
uniform vec4 uFogBank2;  // full below (m), gone above (m), the Gate's thinning radius (m), the Gate's share left
uniform vec4 uFogDrift;  // the drift (x, z: meters, wrapped), its slow change (lattice units), samples (1..3)
// (Run 26) an arithmetic hash (no sin: several times cheaper on a GPU), on the lattice wrapped at 289 cells as before
float fogHash(vec3 i) {
  vec3 p = fract(mod(i, 289.0) * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
float fogNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = mix(mix(fogHash(i), fogHash(i + vec3(1.0, 0.0, 0.0)), f.x), mix(fogHash(i + vec3(0.0, 1.0, 0.0)), fogHash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y);
  float b = mix(mix(fogHash(i + vec3(0.0, 0.0, 1.0)), fogHash(i + vec3(1.0, 0.0, 1.0)), f.x), mix(fogHash(i + vec3(0.0, 1.0, 1.0)), fogHash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y);
  return mix(a, b, f.z);
}
float fogBankAt(vec3 p) {
  vec3 q = vec3((p.x + uFogDrift.x) * uFogBank.y, p.y * uFogBank.y * 1.5 + uFogDrift.z, (p.z + uFogDrift.y) * uFogBank.y);
  float b = smoothstep(0.42, 0.78, fogNoise(q));
  float h = 1.0 - smoothstep(uFogBank2.x, uFogBank2.y, p.y);
  float g = mix(uFogBank2.w, 1.0, smoothstep(uFogBank2.z * 0.6, uFogBank2.z, length(p.xz)));
  return b * h * g;
}
float fogB(vec3 p) {
  if (uFogBank.x <= 0.0) return 0.0;
  int n = int(uFogDrift.w + 0.5);
  float s = 0.0;
  for (int i = 0; i < 3; i++) {
    if (i >= n) break;
    s += fogBankAt(mix(cameraPosition, p, (float(i) + 0.5) / float(n)));
  }
  return n > 0 ? s / float(n) : 0.0;
}
float fogTau(float dist, float B, float left) {
  float d = uFogDensity * left * dist;
  return d * d * (1.0 - uFogBank.x * uFogBank.z * (1.0 - B)) + uFogBank.x * uFogBank.w * B * dist * left;
}
// (Run 26) applyFogB: the same, with the banks' average along the sight line (fogB) already worked out (a shader
// that needs it twice, the crystals', works it out once)
vec3 applyFogB(vec3 col, vec3 worldPos, float B) {
  vec3 toP = worldPos - cameraPosition;
  float dist = length(toP);
  vec3 dir = toP / max(dist, 0.0001);
  // the water near the gate glows faintly gold (strongest along sight lines that pass it)
  vec3 closest = cameraPosition + dir * clamp(dot(-cameraPosition, dir), 0.0, dist);
  float nearGate = exp(-length(closest.xz) * 0.12) * smoothstep(-2.0, 6.0, closest.y) * (1.0 - smoothstep(10.0, 40.0, closest.y));
  vec3 fogC = waterColor(dir) + uFogGold * uFogGate * nearGate * 0.18 * uPulse;
  return mix(col, fogC, 1.0 - exp(-fogTau(dist, B, 1.0)));
}
vec3 applyFog(vec3 col, vec3 worldPos) {
  return applyFogB(col, worldPos, fogB(worldPos));
}
`

// One shared set of water/fog uniforms: every world material spreads these
// into its own uniforms, so updating one (the gate's pulse) updates them all.
export function makeWaterUniforms() {
  const w = config.world
  return {
    uWaterTop: { value: new Color(w.water.top) },
    uWaterHorizon: { value: new Color(w.water.horizon) },
    uWaterBottom: { value: new Color(w.water.bottom) },
    uFogGold: { value: new Color(w.gate.colorGold) },
    uFogDensity: { value: w.fog.density },
    uFogGate: { value: w.fog.gateGlow },
    uPulse: { value: 1 },
    uHorizonC: { value: new Color(w.horizonGlow.color) },
    uHorizon: { value: [w.horizonGlow.strength, w.horizonGlow.width, w.horizonGlow.height, 0] },
    uHorizonFade: { value: [w.horizonGlow.fadeFrom, w.horizonGlow.fadeTo] },
    // the lantern's light: the Switchboard's orb (SwitchboardScene.jsx sets these every frame)
    uLampPos: { value: new Vector3(0, -100, 0) },
    uLampColor: { value: new Color(0, 0, 0) },
    uLampReach: { value: config.switchboard.glowReach },
    // (Run 25) the fog banks (world/fog.js moves them every frame; the quality ladder sets their samples)
    uFogBank: { value: new Float32Array([w.fog.banks.strength, 1 / w.fog.banks.size, w.fog.banks.gaps, w.fog.banks.depth]) },
    uFogBank2: { value: new Float32Array([w.fog.banks.low, w.fog.banks.top, w.fog.banks.gateRadius, w.fog.banks.gateLeft]) },
    uFogDrift: { value: new Float32Array([0, 0, 0, 3]) },
  }
}

// The gate's slow breathing (shared by the column, the orb and the sand glow).
export function gatePulse(t) {
  const g = config.world.gate
  if (!g.pulseSeconds) return 1
  return 1 + g.pulseAmount * Math.sin((t / g.pulseSeconds) * Math.PI * 2)
}

// How far you can see: past this distance things are cullFog deep in the
// fog (fogAmount = 1 − exp(−(density·d)²)), so they are not drawn at all.
export function fogClear() {
  return Math.sqrt(-Math.log(1 - config.performance.cullFog)) / config.world.fog.density
}
// Is something standing around the Gate's axis, out to `reach` meters, still in sight?
export function nearGate(camera, reach) {
  return Math.hypot(camera.position.x, camera.position.z) - reach < fogClear()
}

// THE CLOUD RECIPE (the portal's gateSky, used by the Gate column and the
// Switchboard's orb): big slow billows, middle clouds and fine fast wisps,
// each a noise layer stirred by the one before. p is in "gate widths", t in
// seconds, oct the three layers' octaves (by quality). Returns the wisps
// (n); body = the middle clouds' bulk, r = the middle layer itself.
// (Run 18) The layers' octaves may be fractional: the last one fades in by
// its fraction (fbmF), so the column's detail can follow how much of the
// screen it fills (GateColumn.jsx) with no pop. Whole numbers give exactly
// fbmN's clouds.
export const CLOUDS = /* glsl */ `
mat2 rot(float a) { float c = cos(a); float s = sin(a); return mat2(c, -s, s, c); }
float fbmF(vec2 p, float n) {
  float v = 0.0;
  float a = 0.5;
  float w = 0.0;
  mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 6; i++) {
    float k = clamp(n - float(i), 0.0, 1.0);
    if (k <= 0.0) break;
    v += a * k * vnoise(p);
    w += a * k;
    p = r * p * 2.03 + 17.1;
    a *= 0.5;
  }
  return v / max(w, 1e-4);
}
float cloudLayers(vec2 p, float t, float swirl, vec3 oct, out float body, out vec2 r) {
  p = rot(swirl * 0.35 * sin(t * 0.054 + p.y * 0.3)) * p;
  vec2 pa = rot(t * 0.03) * p;
  vec2 q = vec2(fbmF(pa * 1.8 + vec2(0.0, -t * 0.07), oct.x), fbmF(pa * 1.8 + vec2(5.2, 1.3 - t * 0.06), oct.x));
  vec2 pm = rot(-t * 0.05) * p;
  r = vec2(fbmF(pm * 2.3 + 2.6 * q + vec2(1.7 + t * 0.16, 9.2), oct.y), fbmF(pm * 2.3 + 2.6 * q + vec2(8.3 - t * 0.13, 2.8 + t * 0.05), oct.y));
  vec2 pw = rot(t * 0.08) * p;
  float n = fbmF(pw * 3.4 + 3.0 * r + vec2(-t * 0.28, t * 0.1), oct.z);
  body = smoothstep(0.3, 0.75, r.x);
  return n;
}
`

// A plain vertex shader that hands the world position to the fragment shader.
export const WORLD_VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorld;
varying vec3 vNormal;
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

export function rand(seed) {
  let s = seed >>> 0
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296
}

// Builds a shader material once (per set of inputs) and cleans it up after.
export function useMaterial(opts, deps) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const m = useMemo(() => new ShaderMaterial(opts), deps)
  useEffect(() => () => m.dispose(), [m])
  return m
}
