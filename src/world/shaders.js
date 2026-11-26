import { useEffect, useMemo } from 'react'
import { Color, ShaderMaterial, Vector3, Vector4 } from 'three'
import config from '../game.config.js'
export { NOISE } from '../frame/glsl.js'

// Shared pieces for the 3D world's shaders.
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
uniform vec3 uLampPos;    // the lantern's flame (world, meters)
uniform vec3 uLampColor;  // its light right now (color × strength; black when dark)
uniform float uLampReach; // how far its glow reaches (meters)
// the lantern's soft light on a point with normal n (sand, stones, the man)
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
vec3 applyFog(vec3 col, vec3 worldPos) {
  vec3 toP = worldPos - cameraPosition;
  float dist = length(toP);
  vec3 dir = toP / max(dist, 0.0001);
  // the water near the gate glows faintly gold (strongest along sight lines that pass it)
  vec3 closest = cameraPosition + dir * clamp(dot(-cameraPosition, dir), 0.0, dist);
  float nearGate = exp(-length(closest.xz) * 0.12) * smoothstep(-2.0, 6.0, closest.y) * (1.0 - smoothstep(10.0, 40.0, closest.y));
  vec3 fogC = waterColor(dir) + uFogGold * uFogGate * nearGate * 0.18 * uPulse;
  return mix(col, fogC, fogAmount(dist));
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
    // the lantern's light (LanternScene.jsx sets these every frame)
    uLampPos: { value: new Vector3(0, -100, 0) },
    uLampColor: { value: new Color(0, 0, 0) },
    uLampReach: { value: config.lantern.glowReach },
    // the lit stones' warm glow on the sand (x, z, strength, 0), Sand.jsx
    uStoneLight: { value: Array.from({ length: 8 }, () => new Vector4(0, 0, 0, 0)) },
    uStoneColor: { value: new Color(config.lantern.litColor).multiplyScalar(config.lantern.stoneSandGlow) },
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
