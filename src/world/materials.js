import { AdditiveBlending, Color, DoubleSide, ShaderMaterial } from 'three'
import config from '../game.config.js'
import { NOISE, WATER } from './shaders.js'

// SHARED MATERIALS for the sector props (holograms, the placeholder shapes,
// the lighthouse beam, the Switchboard's halo and the surge's head). Every copy of one kind uses the
// same shader text, so the GPU builds each program once (World.jsx warms
// them up under the black) and any number of copies cost no compiling.
// Copies keep their own colors but share the water/fog uniforms and one
// clock (shared.uTime), so a frame updates them all at once.
//  • solid:  plain lit stone or metal, fogged like the world, with a glow
//            (emissive), a soft hover glow and a dissolve (turning solid)
//  • holo:   the hologram: a glowing, flickering see-through shape with
//            bright bands sliding up it, rising out of the sand
//  • beam:   soft additive light: the lighthouse's tall beam (shape 0) or a
//            round glow (shape 1). It sees only part of the fog.
// (Run 7: the carved picture sign is gone. A puzzle gets a sign only if it
// needs one; the Switchboard's light on top is enough.)

export const shared = { uTime: { value: 0 } }
// The Act 1 loop's red (0..1), one value every Act 1 machine's material shares (Laser.jsx sets it).
export const act1Red = { value: 0 }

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
]
