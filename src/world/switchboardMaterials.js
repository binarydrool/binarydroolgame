import { AdditiveBlending, Color, ShaderMaterial, Vector3 } from 'three'
import config from '../game.config.js'
import { NOISE, WATER } from './shaders.js'
import { act1Red, shared } from './materials.js'
import { LIGHTS, LIGHT_UNIFORMS } from './lights.js'

// THE SWITCHBOARD'S MATERIALS (Level 1, SwitchboardScene.jsx). Five programs,
// all compiled under the black (World.jsx's warm-up holds one of each):
//  • panel:  the dark stone and brass machine, ONE draw for the whole static
//            body. Each vertex says what it is (aPart): stone, the brass frame
//            (it shows the usable glow), a dark lever slot, the lamp's glass,
//            the emitter's glass, other brass. Lit by the orb (diffuse, a
//            sharp brass highlight) and the water around (brass catches its
//            light: a cheap up/down gradient, not the full water color).
//  • lever:  the 8 brass levers, ONE draw: each vertex knows its lever and
//            pivot, and the vertex shader turns it by that lever's angle.
//            No glow at all: metal, the orb's light and shade. The lever
//            under the mouse gets a thin pale outline.
//  • orb:    the lantern's glass ball of living light: bright in the slot's
//            color, white-hot in the middle, moving a little like a flame
//            (a few fixed waves: no noise, far cheaper per pixel than the
//            Gate column). It lights the panel, the sand and you (uLamp*).
//  • cable:  thick cables into the sand, a faint heartbeat pulse running
//            along them toward the panel, and the surge running out.
//  • surge:  the ribbon of light on the sand that runs to the next sector.
// Quality steps never touch these (no recompiles).

// A turning piece (a gear, a gauge's needle, the pulley wheel): aSpin.w is
// its channel (−1 = still), aSpin.xyz its pivot, aAxis its axis; it turns
// by uSpin[channel] radians (Rodrigues' rotation, in the vertex shader).
const SPIN = /* glsl */ `
attribute vec4 aSpin;
attribute vec3 aAxis;
uniform float uSpin[8];
vec3 turnAbout(vec3 v, vec3 k, float a) {
  float c = cos(a);
  float s = sin(a);
  return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c);
}
`

const PART_VERT = /* glsl */ `
attribute float aPart;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vLocal;
varying vec3 vLocalN;
varying float vPart;
varying float vLever;
${SPIN}
void main() {
  vec3 q = position;
  vec3 nn = normal;
  if (aSpin.w > -0.5) {
    float a = uSpin[int(aSpin.w + 0.5)];
    q = turnAbout(position - aSpin.xyz, aAxis, a) + aSpin.xyz;
    nn = turnAbout(normal, aAxis, a);
  }
  vec4 wp = modelMatrix * vec4(q, 1.0);
  vWorld = wp.xyz;
  vNormal = normalize(mat3(modelMatrix) * nn);
  vLocal = aSpin.w > -0.5 ? position : q; // a turning piece's texture turns with it
  vLocalN = normal;
  vPart = aPart;
  vLever = -10.0;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

const LEVER_VERT = /* glsl */ `
attribute float aPart;
attribute float aLever;   // which lever (0..7)
attribute vec3 aPivot;    // its pivot (panel space)
uniform float uAngle[8];  // each lever's angle (radians, + = up)
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vLocal;
varying vec3 vLocalN;
varying float vPart;
varying float vLever;
void main() {
  float a = -uAngle[int(aLever + 0.5)];
  float c = cos(a);
  float s = sin(a);
  vec3 q = position - aPivot;
  q = vec3(q.x, q.y * c - q.z * s, q.y * s + q.z * c) + aPivot;
  vec3 nn = vec3(normal.x, normal.y * c - normal.z * s, normal.y * s + normal.z * c);
  vec4 wp = modelMatrix * vec4(q, 1.0);
  vWorld = wp.xyz;
  vNormal = normalize(mat3(modelMatrix) * nn);
  vLocal = position;
  vLocalN = normal;
  vPart = aPart;
  vLever = aLever;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

// parts: 0 stone, 1 brass frame (usable glow), 2 lever slot, 3 the lamp,
// 4 the laser emitter (or a receiver's glass), 5 carved (a carved number
// or arrow: a faint warm glow in the groove), 6 engraved and glowing (the
// Pulley's 11, B's and C's arrows: brighter), 7 other brass, 8 a lever,
// 9 a lantern's glass (lit by its own flame), 10 a lantern's flame,
// 11 dark iron, 12 scorched iron (the backstop: burnt round uScorch).
// Every part is lit the same way: the water's soft light from above, the
// lantern lights (lights.js: a fixed number of slots), the Switchboard's
// orb, the laser's red light and spot, and a cheap reflection of the water.
// Act 1's machines all share uRed (the loop turning them red).
const PART_FRAG = /* glsl */ `
uniform vec3 uStone;
uniform vec3 uBrass;
uniform vec3 uIron;
uniform vec3 uSlot;
uniform vec3 uGlass;
uniform float uShine;
uniform vec3 uAmbient;    // the water's soft light from above
uniform vec3 uLamp;       // the lamp's light (black = dark glass)
uniform vec3 uEmitter;    // the laser emitter's light (black = dark glass)
uniform vec3 uHoverColor;
uniform float uHover;     // the frame's usable glow
uniform vec3 uOutline;
uniform float uOutlineK;
uniform float uHoverLever; // the lever with the thin outline (−1: none)
uniform float uDissolve;
uniform vec3 uCarve;      // a carved groove's faint glow
uniform vec3 uEngrave;    // an engraved number's (or arrow's) brighter glow
uniform vec4 uScorch;     // the backstop's burn: world x, y, z, radius
uniform vec3 uLanternGlass;
uniform float uRed;       // the loop: how red the machine has turned (0..1)
uniform vec3 uRedColor;
uniform float uRedShare;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vLocal;
varying vec3 vLocalN;
varying float vPart;
varying float vLever;
${NOISE}
${WATER}
${LIGHTS}
void main() {
  // turning solid: grains of it appear until it is whole
  if (uDissolve < 1.0 && vnoise(vWorld.xz * 4.1 + vWorld.y * 3.3) > uDissolve) discard;
  vec3 N = normalize(vNormal);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld);
  float part = floor(vPart + 0.5);
  float facing = abs(dot(N, V));
  float sky = clamp(dot(N, normalize(vec3(0.25, 1.0, 0.35))), 0.0, 1.0) * 0.7 + 0.3 * (N.y * 0.5 + 0.5);

  // what the part is made of: its color, how metal and how rough, its own glow
  vec3 albedo = uStone;
  float metal = 0.0;
  float rough = 0.85;
  vec3 glow = vec3(0.0);
  bool glass = false;
  float grain = vnoise(vLocal.xy * 9.0 + vLocal.z * 5.0);
  float fine = vnoise(vLocal.zy * 31.0 + vLocal.x * 13.0);
  if (part < 0.5) {
    albedo = uStone * (0.82 + 0.18 * grain + 0.08 * fine);
  } else if (part < 1.5 || (part > 6.5 && part < 8.5)) {
    albedo = uBrass * (0.78 + 0.22 * vnoise(vLocal.xy * 40.0 + vLocal.z * 17.0));
    metal = 1.0;
    rough = 0.38;
  } else if (part < 2.5) {
    albedo = uSlot;
  } else if (part < 4.5) {
    glass = true;
    vec3 e = part < 3.5 ? uLamp : uEmitter;
    float rim = pow(1.0 - facing, 2.0);
    albedo = vec3(0.012, 0.016, 0.02);
    glow = uGlass * rim * 0.22 + e * (0.55 + 0.45 * facing);
  } else if (part < 5.5) {
    albedo = uSlot * 0.5;
    glow = uCarve * (0.8 + 0.2 * uPulse);
  } else if (part < 6.5) {
    albedo = uSlot * 0.5;
    glow = uEngrave * (0.85 + 0.15 * uPulse);
  } else if (part < 9.5) {
    // a lantern's glass: lit from inside by the nearest lantern's flame
    glass = true;
    albedo = vec3(0.03, 0.025, 0.02);
    vec3 fl = vec3(0.0);
    for (int i = 0; i < LIGHT_SLOTS; i++) {
      vec3 d = uLightPos[i].xyz - vWorld;
      fl += uLightCol[i].rgb * exp(-dot(d, d) * 12.0) * step(0.001, uLightPos[i].w);
    }
    glow = uLanternGlass * fl * (0.35 + 0.65 * facing) * 0.55;
  } else if (part < 10.5) {
    vec3 fl = vec3(0.0);
    for (int i = 0; i < LIGHT_SLOTS; i++) {
      vec3 d = uLightPos[i].xyz - vWorld;
      fl += uLightCol[i].rgb * exp(-dot(d, d) * 30.0) * step(0.001, uLightPos[i].w);
    }
    glow = fl * 1.6 + vec3(0.25, 0.12, 0.03);
    albedo = vec3(0.0);
  } else {
    // dark iron (11), scorched round the beam's hit (12)
    albedo = uIron * (0.75 + 0.25 * grain + 0.1 * fine);
    metal = 0.85;
    rough = 0.55;
    if (part > 11.5) {
      vec3 sd = vWorld - uScorch.xyz;
      float burn = exp(-dot(sd, sd) / (uScorch.w * uScorch.w));
      float ring = burn * (0.6 + 0.4 * vnoise(vWorld.xy * 23.0 + vWorld.z * 11.0));
      albedo = mix(albedo, vec3(0.02, 0.015, 0.012), clamp(ring * 1.4, 0.0, 0.95));
      albedo += vec3(0.18, 0.06, 0.02) * smoothstep(0.55, 0.9, burn) * 0.35; // a blued, heat-tinted middle
      rough = mix(rough, 0.9, ring);
    }
  }

  // the light
  vec3 spec = vec3(0.0);
  vec3 lit = uAmbient * (0.18 + 0.82 * sky);
  lit += lampLight(vWorld, N) * 1.5;
  lit += lanternLight(vWorld, N, V, rough, spec);
  lit += beamLight(vWorld, N);
  float ry = reflect(-V, N).y;
  vec3 env = ry > 0.0 ? mix(uWaterHorizon, uWaterTop, sqrt(ry)) : mix(uWaterHorizon, uWaterBottom, sqrt(-ry));
  vec3 specCol = mix(vec3(0.04), albedo, metal);
  float fres = pow(1.0 - facing, 4.0);
  vec3 F = specCol + (max(vec3(1.0 - rough), specCol) - specCol) * fres;
  vec3 col = albedo * (1.0 - metal * 0.75) * lit + F * env * uShine * 2.4 + specCol * spec * 3.0 + glow;
  // the Switchboard orb's sharp highlight on the brass and glass
  if (metal > 0.5 || glass) {
    vec3 Ld = uLampPos - vWorld;
    float lr = length(Ld);
    vec3 L = Ld / max(lr, 1e-3);
    float fall = exp(-(lr * lr) / (uLampReach * uLampReach));
    col += uLampColor * fall * mix(albedo, vec3(1.0), 0.3) * pow(max(dot(N, normalize(L + V)), 0.0), glass ? 70.0 : 56.0) * 3.0 * max(dot(N, L), 0.0);
  }
  // the usable glow on the brass frame
  if (part > 0.5 && part < 1.5) col += uHoverColor * uHover * (0.25 + 0.9 * pow(1.0 - facing, 2.0));
  // the lever under the mouse: a thin pale outline (only its silhouette edge)
  if (abs(vLever - uHoverLever) < 0.5) col += uOutline * uOutlineK * smoothstep(0.62, 0.92, 1.0 - facing);
  // the loop: stone and metal turn red (the glass and glows keep their own light)
  if (uRed > 0.0 && !glass && part != 5.0 && part != 6.0 && part != 10.0) {
    float lum = dot(col, vec3(0.3, 0.59, 0.11));
    col = mix(col, uRedColor * (lum * 2.4 + 0.035), uRed * uRedShare);
  }
  gl_FragColor = vec4(applyFog(col, vWorld), 1.0);
}
`

const ORB_VERT = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

// The orb: a ball of light in the slot's color, white-hot in its middle and
// glowing at its edge, whose light moves a little like a flame (a few fixed
// waves; only its brightness moves, never the color inside a slot). Bright
// enough (over 1) that the glow (bloom) makes it shine.
const ORB_FRAG = /* glsl */ `
uniform vec3 uColor;      // the slot's color (yellow, blue or green)
uniform float uLevel;     // how lit (0..1 × the color's boost × the flame's wobble)
uniform float uDarkK;     // what's left between slots
uniform float uGlow;
uniform float uCore;      // how white-hot the middle burns
uniform float uFlame;     // how much the light inside moves
uniform vec3 uGlass;
uniform vec3 uCenter;
uniform float uTime;
varying vec3 vWorld;
varying vec3 vNormal;
${WATER}
void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(cameraPosition - vWorld);
  vec3 n = normalize(vWorld - uCenter);
  float facing = max(dot(N, V), 0.0);
  float lit = max(uLevel, uDarkK);
  // the flame: soft bands rising through it, swaying (fixed waves)
  float sway = sin(n.x * 3.1 + uTime * 1.7) * 0.8 + sin(n.z * 2.3 - uTime * 1.1) * 0.6;
  float rise = 0.5 + 0.5 * sin(n.y * 4.5 - uTime * 3.4 + sway);
  float flame = 1.0 + uFlame * (rise - 0.5) * (0.6 + 0.4 * n.y);
  float core = pow(facing, 1.4);
  vec3 hot = mix(uColor, vec3(1.0), uCore * core * core);
  vec3 col = hot * (0.35 + 1.15 * core) * flame * uGlow * lit;
  float rim = pow(1.0 - facing, 2.5);
  col += uColor * rim * lit * uGlow * 0.45 + uGlass * rim * 0.12;
  col += uGlass * pow(max(dot(reflect(-V, N), normalize(vec3(0.3, 1.0, 0.4))), 0.0), 40.0) * 0.4;
  gl_FragColor = vec4(applyFog(col, vWorld), 1.0);
}
`

const CABLE_VERT = /* glsl */ `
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

// The cables: dark rubber with brass bands. Along them (uv.x: 0 at the
// panel, 1 where they sink into the sand) a faint pulse of the Gate's
// heartbeat runs toward the panel, once a beat; the surge runs out.
const CABLE_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uBands;
uniform vec3 uPulseColor;
uniform vec3 uSurgeColor;
uniform float uLength;    // meters
uniform float uBeat;      // seconds
uniform float uPulseK;
uniform float uTime;
uniform float uSurge;     // the surge's head, meters from the panel (< 0: none)
uniform float uSurgeK;
varying vec2 vUv;
varying vec3 vWorld;
varying vec3 vNormal;
${NOISE}
${WATER}
void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(cameraPosition - vWorld);
  float s = vUv.x * uLength;
  float band = smoothstep(0.86, 0.9, fract(s * 1.25)) * (1.0 - smoothstep(0.96, 1.0, fract(s * 1.25)));
  vec3 base = mix(uColor, uBands, band);
  float sky = clamp(dot(N, normalize(vec3(0.25, 1.0, 0.35))), 0.0, 1.0) * 0.7 + 0.3 * (N.y * 0.5 + 0.5);
  vec3 col = base * (0.14 + 0.6 * sky) + base * lampLight(vWorld, N) * 1.4;
  col += vec3(0.5, 0.55, 0.6) * pow(1.0 - abs(dot(N, V)), 3.0) * 0.06; // a soft sheen
  // the heartbeat: one faint pulse a beat, from the sand to the panel
  float head = uLength * (1.0 - fract(uTime / uBeat));
  float d = (s - head) / 0.7;
  col += uPulseColor * uPulseK * exp(-d * d) * uPulse;
  // the surge: a bright head running out, with a tail behind it
  if (uSurge >= 0.0) {
    float b = uSurge - s;
    float k = b >= 0.0 ? exp(-b * 0.35) : exp(-b * b * 6.0);
    col += uSurgeColor * uSurgeK * k;
  }
  gl_FragColor = vec4(applyFog(col, vWorld), 1.0);
}
`

const SURGE_VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorld;
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

// The surge on the sand: uv.x is meters along its path, uv.y −1..1 across.
// A bright head at uHead with a long tail behind it; nothing ahead of it.
const SURGE_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uHead;      // meters along the path
uniform float uTail;      // meters
uniform float uStrength;
uniform float uFade;      // 1 while it runs, easing to 0 after it lands
uniform float uFogLeft;
uniform float uTime;
varying vec2 vUv;
varying vec3 vWorld;
${WATER}
void main() {
  float b = uHead - vUv.x;
  float k = b >= 0.0 ? exp(-b / max(uTail, 0.1) * 2.5) + 0.12 * exp(-b / (uTail * 6.0)) : exp(-b * b * 3.0);
  float across = exp(-vUv.y * vUv.y * 3.0);
  float flick = 0.85 + 0.15 * sin(vUv.x * 2.1 - uTime * 18.0);
  float d = uFogDensity * uFogLeft * length(vWorld - cameraPosition);
  gl_FragColor = vec4(uColor * k * across * flick * uStrength * uFade * exp(-d * d), 1.0);
}
`

const B = () => config.switchboard

export function panelMaterial(water, lever = false) {
  const S = B()
  return new ShaderMaterial({
    uniforms: {
      ...water,
      ...LIGHT_UNIFORMS,
      uStone: { value: new Color(S.panel.stone) },
      uBrass: { value: new Color(S.panel.brass) },
      uIron: { value: new Color(config.machine.iron) },
      uAmbient: { value: new Color(config.machine.ambient).multiplyScalar(config.machine.ambientStrength) },
      uEngrave: { value: new Color(config.carve).multiplyScalar(config.machine.engraveGlow) },
      uScorch: { value: [0, -100, 0, 0.3] },
      uLanternGlass: { value: new Color(config.lantern.glass) },
      uSlot: { value: new Color(S.panel.slot) },
      uGlass: { value: new Color(S.orb.glass) },
      uShine: { value: S.panel.shine },
      uLamp: { value: new Color(0, 0, 0) },
      uEmitter: { value: new Color(0, 0, 0) },
      uHoverColor: { value: new Color(config.interact.hoverColor) },
      uHover: { value: 0 },
      uOutline: { value: new Color(S.levers.outline) },
      uOutlineK: { value: S.levers.outlineStrength },
      uHoverLever: { value: -1 },
      uDissolve: { value: 1.05 },
      uCarve: { value: new Color(config.carve).multiplyScalar(config.carveGlow) },
      uRed: act1Red, // (one shared value: every Act 1 machine turns red together)
      uRedColor: { value: new Color(config.loop.red) },
      uRedShare: { value: config.loop.redShare },
      uSpin: { value: new Float32Array(8) }, // each spin channel's angle (radians): gears, needles, the pulley wheel
      ...(lever ? { uAngle: { value: new Float32Array(8) } } : {}),
    },
    vertexShader: lever ? LEVER_VERT : PART_VERT,
    fragmentShader: PART_FRAG,
  })
}

export function orbMaterial(water) {
  const O = B().orb
  return new ShaderMaterial({
    uniforms: {
      ...water,
      uColor: { value: new Color(B().startColor) },
      uLevel: { value: 0 },
      uDarkK: { value: O.dark },
      uGlow: { value: O.glow },
      uCore: { value: O.core },
      uFlame: { value: O.flame },
      uGlass: { value: new Color(O.glass) },
      uCenter: { value: new Vector3(0, -100, 0) },
      uTime: shared.uTime,
    },
    vertexShader: ORB_VERT,
    fragmentShader: ORB_FRAG,
  })
}

export function cableMaterial(water, length = B().cables.length) {
  const C = B().cables
  return new ShaderMaterial({
    uniforms: {
      ...water,
      uColor: { value: new Color(C.color) },
      uBands: { value: new Color(C.bands) },
      uPulseColor: { value: new Color(C.pulseColor) },
      uSurgeColor: { value: new Color(B().surge.color) },
      uLength: { value: length },
      uBeat: { value: B().beatSeconds },
      uPulseK: { value: C.pulse },
      uTime: shared.uTime,
      uSurge: { value: -1 },
      uSurgeK: { value: B().surge.strength * 1.6 },
    },
    vertexShader: CABLE_VERT,
    fragmentShader: CABLE_FRAG,
  })
}

export function surgeMaterial(water) {
  const U = B().surge
  return new ShaderMaterial({
    uniforms: {
      ...water,
      uColor: { value: new Color(U.color) },
      uHead: { value: -1 },
      uTail: { value: U.tail },
      uStrength: { value: U.strength },
      uFade: { value: 0 },
      uFogLeft: { value: U.fogLeft },
      uTime: shared.uTime,
    },
    vertexShader: SURGE_VERT,
    fragmentShader: SURGE_FRAG,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })
}

// One of each, for the warm-up under the black (World.jsx).
export function switchboardWarmUp(water) {
  return [panelMaterial(water), panelMaterial(water, true), orbMaterial(water), cableMaterial(water), surgeMaterial(water)]
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [
  { name: 'switchboard panel', vertexShader: PART_VERT, fragmentShader: PART_FRAG },
  { name: 'switchboard levers', vertexShader: LEVER_VERT, fragmentShader: PART_FRAG },
  { name: 'switchboard orb', vertexShader: ORB_VERT, fragmentShader: ORB_FRAG },
  { name: 'switchboard cables', vertexShader: CABLE_VERT, fragmentShader: CABLE_FRAG },
  { name: 'switchboard surge', vertexShader: SURGE_VERT, fragmentShader: SURGE_FRAG },
]
