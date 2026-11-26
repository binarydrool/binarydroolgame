import { Color, ShaderMaterial } from 'three'
import config from '../game.config.js'
import { NOISE, WATER } from './shaders.js'
import { act1Red, shared } from './materials.js'

// THE MIRROR CUBES (Act 1: A, B and C): polished mirror metal, with a
// cheap fake reflection instead of a real one (no extra render pass): the
// reflected view direction picks the water's own gradient (lighter toward
// the surface), a bright gold streak where it would see the Gate's column,
// the lantern's glint, and a slow shimmer. The front face (local +z) is the
// mirror; its middle band (one notch tall: the window that bounces the
// beam) is the clearest, framed by two thin brass lines; the other faces
// are darker brushed steel. While the beam bounces off it (uHit) a red spot
// burns in the window; the loop turns it red with the rest of the machine.
// One program, compiled in the warm-up under the black (World.jsx).

const MIRROR_VERT = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vLocal;
varying vec3 vLocalN;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vLocal = position;
  vLocalN = normal;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

const MIRROR_FRAG = /* glsl */ `
uniform float uHalf;      // half the cube's size (meters)
uniform float uBand;      // half the window's height (meters)
uniform vec3 uGateColor;
uniform float uGateGlow;
uniform float uWaterK;   // how bright the reflected water is
uniform float uGateR;     // the Gate column's radius (meters)
uniform vec3 uBrass;
uniform vec3 uBeam;       // the laser's color
uniform float uHit;       // the beam bounces off it now (0..1)
uniform float uRed;
uniform vec3 uRedColor;
uniform float uRedShare;
uniform float uDissolve;
uniform float uTime;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vLocal;
varying vec3 vLocalN;
${NOISE}
${WATER}
void main() {
  if (uDissolve < 1.0 && vnoise(vWorld.xz * 4.1 + vWorld.y * 3.3) > uDissolve) discard;
  vec3 N = normalize(vNormal);
  vec3 V = normalize(cameraPosition - vWorld);
  vec3 R = reflect(-V, N);
  // the water it "reflects": its own gradient, a little brighter
  vec3 env = waterColor(R) * uWaterK;
  // the Gate's column, seen in it: how close R points at the Gate from here
  vec2 toG = -vWorld.xz;
  float dG = max(length(toG), 0.5);
  float h = length(R.xz);
  float side = h > 1e-4 ? (R.x * toG.y - R.z * toG.x) / (h * dG) : 1.0;
  float ahead = h > 1e-4 ? dot(R.xz, toG) / (h * dG) : 0.0;
  float w = clamp(uGateR / dG, 0.02, 0.6);
  float gate = exp(-(side * side) / (w * w)) * step(0.0, ahead) * smoothstep(-0.35, 0.05, R.y) * (1.0 - smoothstep(0.55, 0.95, R.y));
  env += uGateColor * gate * uGateGlow * (0.85 + 0.15 * uPulse);
  // the lantern's glint and a slow shimmer of the water moving over it
  vec3 Ld = uLampPos - vWorld;
  float lr = length(Ld);
  env += uLampColor * exp(-(lr * lr) / (uLampReach * uLampReach)) * pow(max(dot(R, Ld / max(lr, 1e-3)), 0.0), 60.0) * 3.0;
  float shimmer = 0.88 + 0.12 * sin(R.x * 9.0 + R.y * 7.0 + uTime * 1.3) * sin(R.z * 8.0 - uTime * 0.9);
  float facing = abs(dot(N, V));
  float fres = 0.65 + 0.35 * pow(1.0 - facing, 3.0);
  vec3 col;
  bool front = vLocalN.z > 0.5;
  if (front) {
    float band = abs(vLocal.y);
    float inWindow = 1.0 - smoothstep(uBand - 0.004, uBand + 0.004, band);
    col = env * shimmer * fres * mix(0.62, 1.0, inWindow);
    // two thin brass lines frame the window
    float line = 1.0 - smoothstep(0.0, 0.007, abs(band - uBand));
    col = mix(col, uBrass * (0.25 + env * 1.6), line);
    // the beam burning in the window while it bounces off it
    float spot = exp(-(vLocal.x * vLocal.x + vLocal.y * vLocal.y) * 90.0);
    col += uBeam * uHit * (spot * 2.2 + 0.12 * inWindow);
  } else {
    // brushed steel: streaks along it, a dull reflection
    float brush = 0.85 + 0.15 * vnoise(vec2((vLocal.x + vLocal.z) * 3.0, vLocal.y * 160.0));
    col = vec3(0.07, 0.075, 0.08) + env * 0.38 * fres * brush;
    // its edges catch the light
    vec3 a = abs(vLocal) / uHalf;
    float edge = smoothstep(0.93, 1.0, max(max(min(a.x, a.y), min(a.y, a.z)), min(a.x, a.z)));
    col += env * edge * 0.5;
  }
  if (uRed > 0.0) {
    float lum = dot(col, vec3(0.3, 0.59, 0.11));
    col = mix(col, uRedColor * (lum * 2.2 + 0.04), uRed * uRedShare * 0.85);
  }
  gl_FragColor = vec4(applyFog(col, vWorld), 1.0);
}
`

export function mirrorMaterial(water) {
  const K = config.beam.cube
  return new ShaderMaterial({
    uniforms: {
      ...water,
      uHalf: { value: K.size / 2 },
      uBand: { value: K.mirror / 2 },
      uGateColor: { value: new Color(config.world.gate.colorBright) },
      uGateGlow: { value: config.mirror.gateGlow },
      uWaterK: { value: config.mirror.water },
      uGateR: { value: config.world.gate.radius },
      uBrass: { value: new Color(config.switchboard.panel.brass) },
      uBeam: { value: new Color(config.beam.color) },
      uHit: { value: 0 },
      uRed: act1Red,
      uRedColor: { value: new Color(config.loop.red) },
      uRedShare: { value: config.loop.redShare },
      uDissolve: { value: 1.05 },
      uTime: shared.uTime,
    },
    vertexShader: MIRROR_VERT,
    fragmentShader: MIRROR_FRAG,
  })
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [{ name: 'mirror cube', vertexShader: MIRROR_VERT, fragmentShader: MIRROR_FRAG }]
