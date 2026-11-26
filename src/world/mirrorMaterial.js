import { Color, ShaderMaterial } from 'three'
import config from '../game.config.js'
import { NOISE, WATER } from './shaders.js'
import { act1Red, shared } from './materials.js'
import { LIGHTS, LIGHT_UNIFORMS } from './lights.js'
import { ASSET_UNIFORMS } from './assets.js'

// THE MIRROR CUBES (Act 1: A, B and C). Run 9: each cube has one obvious
// LENS SIDE (its front, local +z): the mirror sits in a thick brass bezel
// with rivets and a glowing rim; the other five faces are dark iron casing
// (riveted at the corners). The mirror is polished metal with a cheap fake
// reflection instead of a real one (no extra render pass): the reflected
// view direction picks the water's own gradient, a gold streak where it
// would see the Gate's column, the lantern's glint and a slow shimmer. Its
// middle band (one notch tall: the window that bounces the beam) is the
// clearest, between two thin brass lines. While the beam reaches it (uHit)
// the lens catches it: a red spot burns in the window, the lens and its rim
// glow red. The loop turns it red with the rest of the machine. Lit by the
// lanterns and the beam (lights.js). One program, compiled in the warm-up
// under the black (World.jsx). The beam engine's rules are unchanged.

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
uniform float uBezel;     // the lens's brass bezel (meters wide)
uniform vec3 uGateColor;
uniform float uGateGlow;
uniform float uWaterK;   // how bright the reflected water is
uniform float uGateR;     // the Gate column's radius (meters)
uniform vec3 uBrass;
uniform vec3 uIron;
uniform vec3 uRim;        // the lens rim's glow
uniform vec3 uBeam;       // the laser's color
uniform float uHit;       // the beam bounces off it now (0..1)
uniform float uRed;
uniform vec3 uRedColor;
uniform float uRedShare;
uniform float uDissolve;
uniform float uTime;
uniform highp sampler2DArray uMatColor;
uniform float uTexBias;
uniform vec3 uBrassTint;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vLocal;
varying vec3 vLocalN;
${NOISE}
${WATER}
${LIGHTS}
void main() {
  if (uDissolve < 1.0 && vnoise(vWorld.xz * 4.1 + vWorld.y * 3.3) > uDissolve) discard;
  // each face's own texture coordinates (the CC0 brass and dark iron, assets.js), explicit gradients
  float tb = exp2(uTexBias);
  vec3 dlx = dFdx(vLocal) * tb;
  vec3 dly = dFdy(vLocal) * tb;
  vec2 fuv = abs(vLocalN.x) > 0.5 ? vLocal.zy : abs(vLocalN.y) > 0.5 ? vLocal.xz : vLocal.xy;
  vec2 fgx = abs(vLocalN.x) > 0.5 ? dlx.zy : abs(vLocalN.y) > 0.5 ? dlx.xz : dlx.xy;
  vec2 fgy = abs(vLocalN.x) > 0.5 ? dly.zy : abs(vLocalN.y) > 0.5 ? dly.xz : dly.xy;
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
  vec3 spec = vec3(0.0);
  vec3 lit = lanternLight(vWorld, N, V, 0.35, spec) + beamLight(vWorld, N);
  vec3 col;
  bool front = vLocalN.z > 0.5;
  if (front) {
    vec2 q = vLocal.xy;
    float edge = max(abs(q.x), abs(q.y));
    float inner = uHalf - uBezel;
    if (edge > inner) {
      // THE BEZEL: thick brass, its rivets (little domes) round it
      float m = (uHalf + inner) * 0.5;               // the bezel's middle line
      float sp = (2.0 * m) / 4.0;                    // 5 rivets a side
      vec2 c = abs(q.x) > abs(q.y) ? vec2(sign(q.x) * m, clamp(floor(q.y / sp + 0.5) * sp, -m, m))
                                   : vec2(clamp(floor(q.x / sp + 0.5) * sp, -m, m), sign(q.y) * m);
      vec2 dq = q - c;
      float rr = uBezel * 0.2;
      float rv = 1.0 - smoothstep(rr * 0.8, rr, length(dq));
      float bevel = smoothstep(uHalf - 0.008, uHalf, edge) + smoothstep(inner + 0.008, inner, edge);
      vec3 base = textureGrad(uMatColor, vec3(fuv * 2.2, 0.0), fgx * 2.2, fgy * 2.2).rgb * uBrassTint * (1.0 + 0.35 * rv);
      col = base * (0.1 + lit * 0.5) + base * env * 1.4 * fres + spec * base * 2.0 + base * env * bevel * 0.8;
      col += base * rv * 0.15 * (0.5 + 0.5 * dot(normalize(dq + 1e-5), vec2(0.6, 0.8)));
      // the glowing rim just inside the bezel (red while the beam is in it)
      float rim = exp(-pow((edge - inner) / 0.006, 2.0));
      col += mix(uRim, uBeam * 1.6, uHit) * rim * (1.0 + uHit);
    } else {
      // THE LENS: the mirror, clearest in its window band
      float band = abs(q.y);
      float inWindow = 1.0 - smoothstep(uBand - 0.004, uBand + 0.004, band);
      col = env * shimmer * fres * mix(0.62, 1.0, inWindow) + spec * 0.6;
      // two thin brass lines frame the window
      float line = 1.0 - smoothstep(0.0, 0.007, abs(band - uBand));
      col = mix(col, uBrass * (0.25 + env * 1.6), line);
      // it catches the beam: a red spot burning in the window, the lens glowing red
      float spot = exp(-(q.x * q.x + q.y * q.y) * 90.0);
      col += uBeam * uHit * (spot * 2.6 + 0.18 * inWindow + 0.08);
    }
  } else {
    // THE CASING: dark iron, brushed, riveted at its corners
    vec3 a = abs(vLocal) / uHalf;
    vec2 fq = abs(vLocalN.x) > 0.5 ? vLocal.zy : abs(vLocalN.y) > 0.5 ? vLocal.xz : vLocal.xy;
    float brush = 0.85 + 0.15 * vnoise(vec2((fq.x) * 3.0, fq.y * 160.0));
    vec3 base = textureGrad(uMatColor, vec3(fuv * 1.6, 2.0), fgx * 1.6, fgy * 1.6).rgb * brush * 0.9;
    vec2 cq = abs(fq) - vec2(uHalf - 0.04);
    float rv = 1.0 - smoothstep(0.009, 0.012, length(cq));
    col = base * (0.08 + lit * 0.7) + base * env * 0.45 * fres * brush + spec * 0.25;
    col += uBrass * rv * (0.12 + env * 0.8);
    float bevel = smoothstep(0.93, 1.0, max(max(min(a.x, a.y), min(a.y, a.z)), min(a.x, a.z)));
    col += env * bevel * 0.5;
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
      ...LIGHT_UNIFORMS,
      ...ASSET_UNIFORMS,
      uBrassTint: { value: new Color(config.materials.brassTint) },
      uBezel: { value: config.mirror.bezel },
      uBrass: { value: new Color(config.switchboard.panel.brass) },
      uIron: { value: new Color(config.machine.iron) },
      uRim: { value: new Color(config.mirror.rimColor).multiplyScalar(config.mirror.rimGlow) },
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
