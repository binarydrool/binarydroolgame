import { AdditiveBlending, Color, DoubleSide, ShaderMaterial } from 'three'
import config from '../game.config.js'
import { NOISE, WATER } from './shaders.js'

// SHARED MATERIALS for the sector props (holograms, the placeholder shapes,
// the lighthouse beam, the Switchboard's sign and its gem). Every copy of one kind uses the
// same shader text, so the GPU builds each program once (World.jsx warms
// them up under the painting) and any number of copies cost no compiling.
// Copies keep their own colors but share the water/fog uniforms and one
// clock (shared.uTime), so a frame updates them all at once.
//  • solid:  plain lit stone or metal, fogged like the world, with a glow
//            (emissive), a soft hover glow and a dissolve (turning solid)
//  • holo:   the hologram: a glowing, flickering see-through shape with
//            bright bands sliding up it, rising out of the sand
//  • beam:   soft additive light: the lighthouse's tall beam (shape 0) or a
//            round glow (shape 1). It sees only part of the fog.
//  • sign:   a carved stone plaque with a picture and no words (Run 5: the
//            Lantern's sign; Run 6: the Switchboard's). Drawn from shapes in the shader itself, so
//            there is no picture to upload and nothing new to compile later.

export const shared = { uTime: { value: 0 } }

const VERT = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
varying float vLocalY;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vLocalY = position.y;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

const SOLID_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uEmissive;
uniform vec3 uHoverColor;
uniform float uHover;
uniform float uDissolve;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vLocalY;
${NOISE}
${WATER}
void main() {
  // turning solid: grains of it appear until it is whole
  if (uDissolve < 1.0 && vnoise(vWorld.xz * 4.1 + vWorld.y * 3.3) > uDissolve) discard;
  vec3 N = normalize(vNormal);
  float sky = clamp(dot(N, normalize(vec3(0.25, 1.0, 0.35))), 0.0, 1.0) * 0.7 + 0.3 * (N.y * 0.5 + 0.5);
  vec3 col = uColor * (0.18 + 0.75 * sky);
  col += uColor * lampLight(vWorld, N) * 1.2;      // the lantern's light (the Switchboard's orb), when near it
  vec3 V = normalize(cameraPosition - vWorld);
  float rim = pow(1.0 - abs(dot(N, V)), 2.0);
  col += uEmissive;
  col += uHoverColor * uHover * (0.25 + 0.9 * rim);
  gl_FragColor = vec4(applyFog(col, vWorld), 1.0);
}
`

const SIGN_VERT = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vLocalN;
varying vec2 vUv;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vLocalN = normal;
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

// The picture (front face only), in plaque units: x across (±aspect / 2),
// y up (±0.5). Top left: a yellow orb by a lever up. Top right: a blue orb
// by a lever down. Below: a green orb at the left end of a row of 8 levers,
// and an arrow from left to right under them. Outlines are carved grooves;
// the orbs are glowing painted inlays, the levers brass inlays in dark
// carved slots.
const SIGN_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uOne;        // the yellow (a 1 slot)
uniform vec3 uZero;       // the blue (a 0 slot)
uniform vec3 uStart;      // the green (the start)
uniform vec3 uBrass;      // the levers' brass
uniform float uAspect;    // width / height
uniform float uCarve;
uniform float uInlay;
uniform vec3 uHoverColor;
uniform float uHover;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vLocalN;
varying vec2 vUv;
${NOISE}
${WATER}
float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}
float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
float sdTri(vec2 p, vec2 a, vec2 b, vec2 c) {
  vec2 e0 = b - a, e1 = c - b, e2 = a - c;
  vec2 v0 = p - a, v1 = p - b, v2 = p - c;
  vec2 pq0 = v0 - e0 * clamp(dot(v0, e0) / dot(e0, e0), 0.0, 1.0);
  vec2 pq1 = v1 - e1 * clamp(dot(v1, e1) / dot(e1, e1), 0.0, 1.0);
  vec2 pq2 = v2 - e2 * clamp(dot(v2, e2) / dot(e2, e2), 0.0, 1.0);
  float s = sign(e0.x * e2.y - e0.y * e2.x);
  vec2 d = min(min(vec2(dot(pq0, pq0), s * (v0.x * e0.y - v0.y * e0.x)), vec2(dot(pq1, pq1), s * (v1.x * e1.y - v1.y * e1.x))), vec2(dot(pq2, pq2), s * (v2.x * e2.y - v2.y * e2.x)));
  return -sqrt(d.x) * sign(d.y);
}
const float LW = 0.011; // a groove's half width
// a lever icon at c (size k): its slot (returned, a filled shape: < 0 inside)
// and its brass handle pointing up (dir 1), down (−1) or a plain knob (0)
float lever(vec2 p, vec2 c, float k, float dir, out float brass) {
  float slot = sdBox(p - c, vec2(0.026, 0.085) * k) - 0.008 * k;
  float rod = sdSeg(p, c, c + vec2(0.0, 0.062 * k * dir)) - 0.009 * k;
  float knob = length(p - c - vec2(0.0, 0.066 * k * dir)) - 0.02 * k;
  brass = min(rod, knob);
  return slot;
}
// everything carved: groove distance (returned), and the inlays: 1 = yellow
// orb, 2 = blue orb, 3 = green orb, 4 = a dark lever slot, 5 = a brass lever
float picture(vec2 p, out float inlay) {
  inlay = 0.0;
  float hx = uAspect * 0.5;
  float g = abs(sdBox(p, vec2(hx - 0.045, 0.455)));       // the border
  g = min(g, sdSeg(p, vec2(0.0, 0.03), vec2(0.0, 0.41)));  // between the two pictures
  g = min(g, sdSeg(p, vec2(-hx + 0.09, -0.01), vec2(hx - 0.09, -0.01)));
  float o1 = length(p - vec2(-hx * 0.5 - 0.09, 0.22)) - 0.062;
  float o2 = length(p - vec2(hx * 0.5 - 0.09, 0.22)) - 0.062;
  float o3 = length(p - vec2(-hx + 0.12, -0.16)) - 0.042;
  g = min(g, min(abs(o1), min(abs(o2), abs(o3))));
  float b1, b2, b;
  float s1 = lever(p, vec2(-hx * 0.5 + 0.1, 0.22), 1.0, 1.0, b1);
  float s2 = lever(p, vec2(hx * 0.5 + 0.1, 0.22), 1.0, -1.0, b2);
  float slots = min(s1, s2);
  float brass = min(b1, b2);
  // the row of 8 levers after the green orb, and the arrow from left to right under them
  for (int k = 0; k < 8; k++) {
    float x = -hx + 0.23 + float(k) * (2.0 * hx - 0.33) / 7.0;
    slots = min(slots, lever(p, vec2(x, -0.16), 0.55, 0.0, b));
    brass = min(brass, b);
  }
  g = min(g, abs(slots));
  g = min(g, sdSeg(p, vec2(-hx + 0.1, -0.32), vec2(hx - 0.17, -0.32)));
  float head = sdTri(p, vec2(hx - 0.08, -0.32), vec2(hx - 0.17, -0.27), vec2(hx - 0.17, -0.37));
  g = min(g, max(head, 0.0));
  if (o1 < -LW) inlay = 1.0;
  else if (o2 < -LW) inlay = 2.0;
  else if (o3 < -LW) inlay = 3.0;
  else if (brass < 0.0) inlay = 5.0;
  else if (slots < -LW) inlay = 4.0;
  return g - LW;
}
void main() {
  vec3 N = normalize(vNormal);
  float sky = clamp(dot(N, normalize(vec3(0.25, 1.0, 0.35))), 0.0, 1.0) * 0.7 + 0.3 * (N.y * 0.5 + 0.5);
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
  float grain = 0.85 + 0.15 * vnoise(p * 40.0) + 0.08 * vnoise(p * 7.0 + 3.0);
  vec3 stone = uColor * grain;
  vec3 glow = vec3(0.0);
  float shade = 1.0;
  if (vLocalN.z > 0.5) {
    float inlay;
    float g = picture(p, inlay);
    float aa = max(fwidth(p.x), 1e-4) * 1.2;
    float groove = 1.0 - smoothstep(-aa, aa, g);
    // the groove's walls: the one facing up catches the light, the other is in shadow
    float e = 0.003;
    float tmp;
    float gy = picture(p + vec2(0.0, e), tmp) - picture(p - vec2(0.0, e), tmp);
    shade = mix(1.0, 1.0 - uCarve + 0.35 * clamp(gy / (2.0 * e), -1.0, 1.0), groove);
    if (inlay > 0.5 && inlay < 1.5) glow = uOne * uInlay;
    else if (inlay > 1.5 && inlay < 2.5) glow = uZero * uInlay * 1.4;
    else if (inlay > 2.5 && inlay < 3.5) glow = uStart * uInlay;
    else if (inlay > 3.5 && inlay < 4.5) shade *= 0.35; // a lever's slot: a dark recess
    else if (inlay > 4.5) { stone = uBrass; shade = 1.25; } // a lever: brass (lit, not glowing)
  }
  vec3 col = stone * shade * (0.18 + 0.75 * sky);
  col += stone * shade * lampLight(vWorld, N) * 1.2;
  col += glow;
  vec3 V = normalize(cameraPosition - vWorld);
  float rim = pow(1.0 - abs(dot(N, V)), 2.0);
  col += uHoverColor * uHover * (0.18 + 0.9 * rim);
  gl_FragColor = vec4(applyFog(col, vWorld), 1.0);
}
`

const HOLO_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uColor;
uniform float uStrength;
uniform float uFlicker;
uniform float uLines;
uniform float uRise;
uniform float uHeight;
uniform float uFade;
uniform float uFogLeft;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vLocalY;
${NOISE}
${WATER}
void main() {
  // it rises out of the sand: nothing above the rising edge
  float cut = uRise * (uHeight + 0.4);
  if (vLocalY > cut) discard;
  vec3 N = normalize(vNormal);
  vec3 V = normalize(cameraPosition - vWorld);
  float rim = pow(1.0 - abs(dot(N, V)), 1.6);
  float bands = 0.55 + 0.45 * smoothstep(0.2, 0.95, 0.5 + 0.5 * sin((vLocalY * uLines - uTime * 0.9) * 6.2832));
  float flick = 1.0 - uFlicker * smoothstep(0.55, 0.95, vnoise(vec2(uTime * 5.0, vWorld.x * 0.05 + vWorld.z * 0.05)));
  float edge = exp(-max(cut - vLocalY, 0.0) * 5.0) * (1.0 - step(0.999, uRise));
  vec3 col = uColor * ((0.1 + 1.1 * rim) * bands * flick + edge * 1.4) * uStrength * uFade;
  // it sees only part of the fog, so it shows from far away
  float d = uFogDensity * uFogLeft * length(vWorld - cameraPosition);
  gl_FragColor = vec4(col * exp(-d * d), 1.0);
}
`

const BEAM_VERT = /* glsl */ `
uniform float uShape;
uniform vec2 uSize;   // width, height (meters)
varying vec2 vUv;
varying vec3 vWorld;
void main() {
  vUv = uv;
  vec3 center = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  vec3 right;
  vec3 up;
  float lift = 0.0;
  if (uShape < 0.5) {
    // a tall beam: turns around its upright axis to face you
    vec3 toCam = cameraPosition - center;
    vec2 f = normalize(toCam.xz + vec2(1e-4, 0.0));
    right = vec3(f.y, 0.0, -f.x);
    up = vec3(0.0, 1.0, 0.0);
    lift = 0.5;
  } else {
    // a round glow: always faces you
    right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  }
  vec3 wp = center + right * position.x * uSize.x + up * (position.y + lift) * uSize.y;
  vWorld = wp;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}
`

const BEAM_FRAG = /* glsl */ `
uniform float uShape;
uniform vec3 uColor;
uniform float uIntensity;
uniform float uFogLeft;
varying vec2 vUv;
varying vec3 vWorld;
${WATER}
void main() {
  float a;
  if (uShape < 0.5) {
    float x = (vUv.x - 0.5) * 2.0;
    float y = vUv.y;
    a = (exp(-x * x * 5.0) * 0.7 + exp(-x * x * 50.0) * 0.5) * pow(1.0 - y, 1.6) * smoothstep(0.0, 0.04, y);
  } else {
    vec2 q = (vUv - 0.5) * 2.0;
    float r2 = dot(q, q);
    a = exp(-r2 * 5.0) * (1.0 - smoothstep(0.7, 1.0, sqrt(r2)));
  }
  float d = uFogDensity * uFogLeft * length(vWorld - cameraPosition);
  gl_FragColor = vec4(uColor * a * uIntensity * exp(-d * d), 1.0);
}
`

export function solidMaterial(water, color) {
  return new ShaderMaterial({
    uniforms: {
      ...water,
      uColor: { value: new Color(color) },
      uEmissive: { value: new Color(0, 0, 0) },
      uHoverColor: { value: new Color(config.interact.hoverColor) },
      uHover: { value: 0 },
      uDissolve: { value: 1.05 },
    },
    vertexShader: VERT,
    fragmentShader: SOLID_FRAG,
  })
}

// The carved picture sign (the Switchboard's, config.switchboard.sign).
export function signMaterial(water) {
  const B = config.switchboard
  const S = B.sign
  return new ShaderMaterial({
    uniforms: {
      ...water,
      uColor: { value: new Color(S.color) },
      uOne: { value: new Color(B.oneColor) },
      uZero: { value: new Color(B.zeroColor) },
      uStart: { value: new Color(B.startColor) },
      uBrass: { value: new Color(B.panel.brass) },
      uAspect: { value: S.width / S.tall },
      uCarve: { value: S.carve },
      uInlay: { value: S.inlayGlow },
      uHoverColor: { value: new Color(config.interact.hoverColor) },
      uHover: { value: 0 },
    },
    vertexShader: SIGN_VERT,
    fragmentShader: SIGN_FRAG,
  })
}

export function holoMaterial(water, color) {
  const h = config.hologram
  return new ShaderMaterial({
    uniforms: {
      ...water,
      uTime: shared.uTime,
      uColor: { value: new Color(color) },
      uStrength: { value: h.strength },
      uFlicker: { value: h.flicker },
      uLines: { value: h.scanlines },
      uRise: { value: 1 },
      uHeight: { value: 1 },
      uFade: { value: 1 },
      uFogLeft: { value: h.fogLeft },
    },
    vertexShader: VERT,
    fragmentShader: HOLO_FRAG,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
  })
}

export function beamMaterial(water, shape, color, width, height, fogLeft) {
  return new ShaderMaterial({
    uniforms: {
      ...water,
      uShape: { value: shape },
      uSize: { value: [width, height] },
      uColor: { value: new Color(color) },
      uIntensity: { value: 1 },
      uFogLeft: { value: fogLeft },
    },
    vertexShader: BEAM_VERT,
    fragmentShader: BEAM_FRAG,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [
  { name: 'solid', vertexShader: VERT, fragmentShader: SOLID_FRAG },
  { name: 'hologram', vertexShader: VERT, fragmentShader: HOLO_FRAG },
  { name: 'beam', vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG },
  { name: 'sign', vertexShader: SIGN_VERT, fragmentShader: SIGN_FRAG },
]
