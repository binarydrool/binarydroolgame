import { AdditiveBlending, Color, ShaderMaterial, Vector3, Vector4 } from 'three'
import config from '../game.config.js'
import { NOISE, WATER } from './shaders.js'
import { act1Red, shared } from './materials.js'
import { LIGHTS, LIGHT_UNIFORMS } from './lights.js'
import { ASSET_UNIFORMS } from './assets.js'
import { PIECES, SELECTS } from '../levels/pieces.js'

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
uniform float uWorldTime; // (Run 18) the world's clock: the lanterns' bells swing on it
vec3 turnAbout(vec3 v, vec3 k, float a) {
  float c = cos(a);
  float s = sin(a);
  return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c);
}
// (Run 18) a channel past the machine's 8 is a lantern's bell: it swings a little by itself
float spinAngle(vec4 sp) {
  if (sp.w > 7.5) return sin(uWorldTime * ${(2 * Math.PI * Math.round(300 / config.jester.bells.swingSeconds) / 300).toFixed(5)} + sp.w * 1.9 + sp.x * 3.1 + sp.z * 2.3) * ${config.jester.bells.swing.toFixed(3)};
  return uSpin[int(sp.w + 0.5)];
}
`

const PART_VERT = /* glsl */ `
attribute float aPart;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vLocal;
varying vec3 vLocalN;
varying vec3 vSpinC;
varying vec3 vAxis;
varying float vPart;
varying float vLever;
varying float vGlow;
${SPIN}
void main() {
  vec3 q = position;
  vec3 nn = normal;
  vGlow = 0.0;
  if (aSpin.w > -0.5) {
    float a = spinAngle(aSpin);
    q = turnAbout(position - aSpin.xyz, aAxis, a) + aSpin.xyz;
    nn = turnAbout(normal, aAxis, a);
  }
  vec4 wp = modelMatrix * vec4(q, 1.0);
  vWorld = wp.xyz;
  vNormal = normalize(mat3(modelMatrix) * nn);
  vLocal = aSpin.w > -0.5 ? position : q; // a turning piece's texture turns with it
  vLocalN = normal;
  vSpinC = aSpin.xyz;
  vAxis = aAxis;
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
varying vec3 vSpinC;
varying vec3 vAxis;
varying float vPart;
varying float vLever;
varying float vGlow;
void main() {
  vGlow = 0.0;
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
  vSpinC = vec3(0.0);
  vAxis = vec3(0.0, 0.0, 1.0);
  vPart = aPart;
  vLever = aLever;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

// THE PIECES (Run 10): Act 2's and 3's machines, ONE draw each, body and
// moving parts together. Each vertex may belong to a piece (aPiece, −1 =
// still); a piece turns about its pivot and axis (aPivot, aTurn) by its
// angle, slides along aSlide (and along aTurn × aSlide) and glows (a lit
// lamp or stone: PART.lit), all from one fixed uniform array (uPiece: per
// piece angle, slide, slide2, glow). A vertex may also be SHOWN only for
// some values of a select channel (aShow: channel, mode, value; uSel):
// mode 0 when the channel equals the value (a typed letter), 1 when the
// channel's bit `value` is set (a punched hole, a lit lamp), 2 when it is
// clear. Gears and gauge needles keep their spin channels. Never a define
// or a count that changes: the arrays are fixed (PIECES, 16 selects).
const PIECE_VERT = /* glsl */ `
#define PIECES ${PIECES}
attribute float aPart;
attribute float aPiece;
attribute vec3 aPivot;
attribute vec3 aTurn;
attribute vec3 aSlide;
attribute vec3 aShow;
uniform vec4 uPiece[PIECES];
uniform float uSel[${SELECTS}];
uniform vec2 uFine;       // (Run 18) x: farther than this from the machine's middle (m) its fine parts (lamps, carved digits) are not drawn (0 = always drawn); (Run 21) y: a part marked fine (aShow.x −2) is not drawn farther than this from its own place (aPivot: a fence's post) (0 = always drawn)
uniform vec2 uStrand;     // (Run 21) a fence's strands of light swell far off: meters of radius per meter past 8 m, at most (0: never)
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vLocal;
varying vec3 vLocalN;
varying vec3 vSpinC;
varying vec3 vAxis;
varying float vPart;
varying float vLever;
varying float vGlow;
${SPIN}
void main() {
  vWorld = vec3(0.0);
  vNormal = normal;
  vLocal = position;
  vLocalN = normal;
  vSpinC = aSpin.xyz;
  vAxis = aAxis;
  vPart = aPart;
  vLever = -10.0;
  vGlow = 0.0;
  if (uFine.x > 0.0) {
    float fp = floor(aPart + 0.5);
    if ((fp == 3.0 || fp == 5.0 || fp == 6.0 || fp == 19.0) && distance(cameraPosition, modelMatrix[3].xyz) > uFine.x) {
      gl_Position = vec4(0.0, 0.0, 2.0, 1.0); // too far to see: the whole triangle is dropped
      return;
    }
  }
  if (aShow.x < -1.5) {
    if (uFine.y > 0.0 && distance(cameraPosition.xz, (modelMatrix * vec4(aPivot, 1.0)).xz) > uFine.y) {
      gl_Position = vec4(0.0, 0.0, 2.0, 1.0); // a far post's fine part: its whole triangle (one place) dropped
      return;
    }
  } else if (aShow.x > -0.5) {
    float s = floor(uSel[int(aShow.x + 0.5)] + 0.5);
    bool on = aShow.y < 0.5 ? abs(s - aShow.z) < 0.5 : ((mod(floor(s / exp2(aShow.z) + 0.001), 2.0) > 0.5) == (aShow.y < 1.5));
    if (!on) {
      gl_Position = vec4(0.0, 0.0, 2.0, 1.0); // outside the view: the whole triangle is dropped
      return;
    }
  }
  vec3 q = position;
  vec3 nn = normal;
  if (aSpin.w > -0.5) {
    float a = spinAngle(aSpin);
    q = turnAbout(position - aSpin.xyz, aAxis, a) + aSpin.xyz;
    nn = turnAbout(normal, aAxis, a);
  }
  if (aPiece > -0.5) {
    vec4 P = uPiece[int(aPiece + 0.5)];
    q = turnAbout(q - aPivot, aTurn, P.x) + aPivot + aSlide * P.y + cross(aTurn, aSlide) * P.z;
    nn = turnAbout(nn, aTurn, P.x);
    vGlow = P.w;
    vLever = aPiece;
  }
  vec4 wp = modelMatrix * vec4(q, 1.0);
  if (uStrand.x > 0.0 && abs(aPart - 32.0) < 0.5) {
    float sd = distance(cameraPosition, wp.xyz);
    wp.xyz += normalize(mat3(modelMatrix) * nn) * min(uStrand.y, max(0.0, sd - 8.0) * uStrand.x); // (Run 21) far off a strand swells: a soft line of light
  }
  vWorld = wp.xyz;
  vNormal = normalize(mat3(modelMatrix) * nn);
  vLocal = (aSpin.w > -0.5 || aPiece > -0.5) ? position : q; // a moving piece's texture moves with it
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

// (Run 19) THE JESTER: a SkinnedMesh with a small skeleton built in code
// (critterParts.js buildJester): the machine family's look (PART_FRAG: his
// brass, velvet and porcelain), each vertex moved by its bone (three.js's
// own skinning chunks: the bone matrices in a texture). One draw; compiled
// under the black (Critters.jsx shows him at the warm-up).
const SKIN_VERT = /* glsl */ `
attribute float aPart;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vLocal;
varying vec3 vLocalN;
varying vec3 vSpinC;
varying vec3 vAxis;
varying float vPart;
varying float vLever;
varying float vGlow;
#include <skinning_pars_vertex>
void main() {
  vec3 objectNormal = normal;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  vec3 transformed = position;
  #include <skinning_vertex>
  vec4 wp = modelMatrix * vec4(transformed, 1.0);
  vWorld = wp.xyz;
  vNormal = normalize(mat3(modelMatrix) * objectNormal);
  vLocal = position; // (its texture rides with its bone)
  vLocalN = normal;
  vSpinC = vec3(0.0);
  vAxis = vec3(0.0, 1.0, 0.0);
  vPart = aPart;
  vLever = -10.0;
  vGlow = 0.0;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

// (Run 20) the light installations' tints (installs.tints: Act 1 to 5, the Gate), × their glow
const vec3s = (h, k) => {
  const n = parseInt(h.slice(1), 16)
  return `vec3(${[((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map((c) => (c * k).toFixed(4)).join(', ')})`
}
const INSTALL_TINTS = config.installs.tints.map((h, i) => `const vec3 T${i} = ${vec3s(h, 1)};`).join('\n')

// THE MACHINE FAMILY'S LOOK (Run 9): one fragment shader for every
// machine piece (the Switchboard, the Pulley, B and C, the Gate's sunken
// furniture). Each vertex says what it is (aPart, switchboardParts.js
// PART): stone, brass (the frame that shows the usable glow, levers,
// polished brass), patina, dark iron, rusty iron, wood, rock: those read
// the CC0 texture arrays (assets.js: albedo, normal, AO/roughness/metal)
// by BIPLANAR mapping (the two strongest projections of the piece's own
// position, so moving pieces keep their texture); glass, flames, glowing
// engravings and gauge faces are drawn without textures.
// Lit by the water's soft light from above, the lantern lights (lights.js:
// a fixed number of slots), the Switchboard's orb, the laser's red light
// and spot, and reflections of the HDR (prefiltered and tinted by the
// water; rougher metal reads blurrier mips) plus the water's own gradient.
// It keeps the dissolve (turning solid out of the hologram), the usable
// glow, the lever outline, the loop's red, the fog. Quality steps change
// only uniforms: uTexBias blurs the textures (cheaper), never the code.
// parts: 0 stone, 1 brass frame (usable glow), 2 lever slot, 3 the lamp,
// 4 the laser emitter (or a receiver's glass), 5 carved (a faint glow in
// the groove), 6 engraved and glowing (the Pulley's 11, B's and C's
// arrows), 7 brass, 8 a lever, 9 a lantern's glass, 10 a flame, 11 dark
// iron, 12 scorched iron (the backstop, burnt round uScorch), 13 patina,
// 14 rusty iron, 15 wood, 16 a gauge's face, 17 polished brass, 18 rock,
// 19 a lit glass (Run 10: uLit × its piece's glow), 20 paper; (Run 18)
// 21 shell, 22 coral, 23 charred rock (ember cracks in uLit), 24 red
// velvet, 25 black velvet, 26 porcelain, 27 fur; (Run 19) 28 a window's
// glass (only its shine is drawn: the drums' odometer windows), 29 pink skin;
// (Run 20) 30 copper, 31 a live copper wire (current runs along it as light),
// 32 a fence's strand of light, 33 a light installation's glass
// (the rabbit's inner ears and nose).
export const PART_FRAG = /* glsl */ `
uniform highp sampler2DArray uMatColor;
uniform highp sampler2DArray uMatNormal;
uniform highp sampler2DArray uMatOrm;
uniform sampler2D uEnv;
uniform vec4 uEnvInfo;    // top mip, stored range, strength
uniform float uTexBias;   // texture detail (0 = full)
uniform float uNormalK;
uniform vec4 uScale0;     // 1 / meters a tile: brass, patina, iron, rust
uniform vec4 uScale1;     // stone, wood, rock
uniform vec3 uStone;      // the stone's tint
uniform vec3 uBrass;      // polished brass's tint
uniform vec3 uPatina;
uniform vec3 uWood;
uniform vec3 uRock;
uniform vec3 uIron;
uniform vec3 uSlot;
uniform vec3 uGlass;
uniform float uShine;
uniform vec3 uAmbient;    // the water's soft light from above
uniform vec3 uLamp;       // the lamp's light (black = dark glass)
uniform vec3 uEmitter;    // the laser emitter's light (black = dark glass)
uniform vec4 uEmitAt;     // (Run 18) if w > 0: the emitter's glass glows only round this world point (x, y, z), this far (m), a faint rest elsewhere (the Gate's receiver)
uniform vec3 uHoverColor;
uniform float uHover;     // the frame's usable glow
uniform vec3 uOutline;
uniform float uOutlineK;
uniform float uHoverLever; // the lever with the thin outline (−1: none)
uniform float uDissolve;
uniform float uClipY;     // nothing above this local height is drawn (the chain winding onto its wheel)
uniform vec3 uCarve;      // a carved groove's faint glow
uniform vec3 uEngrave;    // an engraved number's (or arrow's) brighter glow
uniform vec4 uScorch;     // the backstop's burn: world x, y, z, radius
uniform vec3 uLanternGlass;
uniform float uRed;       // the loop: how red the machine has turned (0..1)
uniform vec3 uRedColor;
uniform float uRedShare;
uniform vec3 uLit;        // Run 10: a lit lamp's or stone's light (PART.lit, times the piece's glow)
uniform vec4 uContact;    // (Run 18) the sand under the machine (world y), how high its contact shade reaches (m), how dark (0 = off), its jester band (1 = on)
uniform vec4 uInlay;      // (Run 18) the harlequin band: its foot and top over the sand (m), a diamond's width (m), its brass lines (m)
uniform vec3 uInlayCol;   // (Run 18) ...its colored diamonds (the others black lacquer)
uniform float uWorldTime; // (Run 18) seconds (wrapped by whole 300 s loops): the embers' breath
uniform vec3 uVelvetA;    // (Run 20) the motley's two velvets (the big jester's red and black; each little jester's own)
uniform vec3 uVelvetB;
uniform vec3 uCopper;     // (Run 20) copper's tint
uniform vec3 uEye;        // (Run 22) the spider's lenses' cold glint (0: dark, powered down)
uniform vec3 uHot;        // (Run 20) a shorted wire's hot glow
uniform mat4 modelMatrix;
${INSTALL_TINTS}
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vLocal;
varying vec3 vLocalN;
varying vec3 vSpinC;
varying vec3 vAxis;
varying float vPart;
varying float vLever;
varying float vGlow;
${NOISE}
${WATER}
${LIGHTS}
// the HDR's reflection along R (blurrier for rougher metal)
vec3 envAt(vec3 R, float rough) {
  float u = atan(R.z, R.x) * 0.15915494 + 0.5;
  float v = asin(clamp(R.y, -1.0, 1.0)) * 0.31830989 + 0.5;
  vec3 e = textureLod(uEnv, vec2(u, v), 1.0 + rough * (uEnvInfo.x - 2.0)).rgb;
  return e * e * uEnvInfo.y;
}
// BIPLANAR texturing (after Inigo Quilez): the two strongest projections of
// p (local, meters × the layer's scale), blended; explicit gradients, so
// the quality's texture bias works and nothing needs uniform control flow.
void biplanar(vec3 p, vec3 n, vec3 dpdx, vec3 dpdy, float layer, out vec3 alb, out vec3 nrm, out vec3 orm) {
  vec3 an = abs(n);
  ivec3 ma = (an.x > an.y && an.x > an.z) ? ivec3(0, 1, 2) : (an.y > an.z) ? ivec3(1, 2, 0) : ivec3(2, 0, 1);
  ivec3 mi = (an.x < an.y && an.x < an.z) ? ivec3(0, 1, 2) : (an.y < an.z) ? ivec3(1, 2, 0) : ivec3(2, 0, 1);
  ivec3 me = ivec3(3) - mi - ma;
  float k = exp2(uTexBias);
  vec3 uvA = vec3(p[ma.y], p[ma.z], layer);
  vec3 uvB = vec3(p[me.y], p[me.z], layer);
  vec2 gxA = vec2(dpdx[ma.y], dpdx[ma.z]) * k;
  vec2 gyA = vec2(dpdy[ma.y], dpdy[ma.z]) * k;
  vec2 gxB = vec2(dpdx[me.y], dpdx[me.z]) * k;
  vec2 gyB = vec2(dpdy[me.y], dpdy[me.z]) * k;
  vec2 w = clamp((vec2(an[ma.x], an[me.x]) - 0.5) / 0.5, 0.0, 1.0);
  w = w * w * w * w;
  w /= max(w.x + w.y, 1e-4);
  alb = textureGrad(uMatColor, uvA, gxA, gyA).rgb * w.x + textureGrad(uMatColor, uvB, gxB, gyB).rgb * w.y;
  orm = textureGrad(uMatOrm, uvA, gxA, gyA).rgb * w.x + textureGrad(uMatOrm, uvB, gxB, gyB).rgb * w.y;
  vec2 tA = (textureGrad(uMatNormal, uvA, gxA, gyA).xy * 2.0 - 1.0) * uNormalK;
  vec2 tB = (textureGrad(uMatNormal, uvB, gxB, gyB).xy * 2.0 - 1.0) * uNormalK;
  // whiteout-style: each projection's bumps tilt the normal along its own two axes
  vec3 dA = vec3(0.0);
  dA[ma.y] = tA.x * sign(n[ma.x]);
  dA[ma.z] = tA.y;
  vec3 dB = vec3(0.0);
  dB[me.y] = tB.x * sign(n[me.x]);
  dB[me.z] = tB.y;
  nrm = dA * w.x + dB * w.y;
}
void main() {
  // turning solid: grains of it appear until it is whole
  if (uDissolve < 1.0 && vnoise(vWorld.xz * 4.1 + vWorld.y * 3.3) > uDissolve) discard;
  if (vLocal.y > uClipY) discard;
  vec3 dpdx = dFdx(vLocal);
  vec3 dpdy = dFdy(vLocal);
  vec3 N = normalize(vNormal);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld);
  float part = floor(vPart + 0.5);
  if (part == 28.0) {
    // (Run 19) an odometer window's glass: only its shine is drawn (a thin
    // diagonal glint, brighter at a grazing look), so the digit shows through
    float st = fract((vLocal.x * 0.8 + vLocal.y) * ${config.program.paneStripes.toFixed(1)});
    float sd = (st - 0.5) / 0.09;
    float sh = exp(-sd * sd) * (0.45 + 0.55 * pow(1.0 - abs(dot(N, V)), 1.5));
    if (sh < 0.25) discard;
    gl_FragColor = vec4(applyFog(mix(uWaterHorizon, vec3(1.0), 0.55) * sh * ${config.program.paneShine.toFixed(2)}, vWorld), 1.0);
    return;
  }

  // what the part is made of: its texture layer and tint, or none
  float layer = -1.0;
  float scale = 1.0;
  vec3 tint = vec3(1.0);
  float roughK = 1.0;
  float metalSet = -1.0; // −1: the texture says
  if (part < 0.5 || part == 5.0 || part == 6.0) { layer = 4.0; scale = uScale1.x; tint = uStone; metalSet = 0.0; }
  else if (part < 1.5 || part == 7.0 || part == 8.0) { layer = 0.0; scale = uScale0.x; tint = uBrass; roughK = 1.2; }
  else if (part == 17.0) { layer = 0.0; scale = uScale0.x; tint = uBrass * 1.12; roughK = 0.55; }
  else if (part == 2.0) { layer = 2.0; scale = uScale0.z; tint = vec3(0.25); }
  else if (part == 11.0 || part == 12.0) { layer = 2.0; scale = uScale0.z; tint = uIron; }
  else if (part == 13.0) { layer = 1.0; scale = uScale0.y; tint = uPatina; }
  else if (part == 14.0) { layer = 3.0; scale = uScale0.w; }
  else if (part == 15.0) { layer = 5.0; scale = uScale1.y; tint = uWood; metalSet = 0.0; }
  else if (part == 18.0) { layer = 6.0; scale = uScale1.z; tint = uRock; metalSet = 0.0; }
  else if (part == 23.0) { layer = 6.0; scale = uScale1.z; tint = uRock * 0.3; metalSet = 0.0; } // (Run 18) charred rock
  else if (part == 30.0 || part == 31.0) { layer = 0.0; scale = uScale0.x * 1.7; tint = uCopper; roughK = 0.9; } // (Run 20) copper (31: a live wire)
  else if (part == 34.0) { layer = 2.0; scale = uScale0.z * 1.6; tint = ${vec3s(config.spider.look.gunmetal, 1)}; roughK = ${config.spider.look.gunmetalRough.toFixed(2)}; metalSet = 0.9; } // (Run 22) the spider's gunmetal plates

  vec3 albedo = vec3(0.02);
  float metal = 0.0;
  float rough = 0.85;
  float ao = 1.0;
  vec3 glow = vec3(0.0);
  bool glass = false;
  if (layer >= 0.0) {
    vec3 tex;
    vec3 dn;
    vec3 orm;
    biplanar(vLocal * scale, vLocalN, dpdx * scale, dpdy * scale, layer, tex, dn, orm);
    albedo = tex * tint;
    ao = mix(1.0, orm.r, 0.8);
    rough = clamp(orm.g * roughK, 0.06, 1.0);
    metal = metalSet >= 0.0 ? metalSet : orm.b;
    // the texture's bumps (in the piece's own space) tilt the world normal
    N = normalize(N + mat3(modelMatrix) * dn * (gl_FrontFacing ? 1.0 : -1.0));
  }
  // (Run 18) where the machine meets the sand it darkens (a contact shade over its first meters)
  float hs = vWorld.y - uContact.x;
  if (uContact.z > 0.0) ao *= mix(1.0 - uContact.z, 1.0, smoothstep(0.0, uContact.y, hs));
  // (Run 18) THE JESTER'S HARLEQUIN BAND round a machine's carved stone
  // base: diamonds in the band's colour and black lacquer, checkered,
  // with fine brass lines between them and brass edges top and bottom
  if (uContact.w > 0.5 && part < 0.5 && hs > uInlay.x && hs < uInlay.y && abs(vLocalN.y) < 0.5) {
    vec3 an = abs(vLocalN);
    float u = an.x > an.z ? vLocal.z : vLocal.x;
    float bh = (uInlay.y - uInlay.x) * 0.5 - uInlay.w;
    float y = hs - (uInlay.x + uInlay.y) * 0.5;
    float A = (u / (uInlay.z * 0.5) + y / bh) * 0.5;
    float B = (u / (uInlay.z * 0.5) - y / bh) * 0.5;
    float checker = mod(floor(A) + floor(B), 2.0);
    float gl = min(abs(fract(A + 0.5) - 0.5), abs(fract(B + 0.5) - 0.5));
    float lw = uInlay.w * 0.35 / max(uInlay.z, 1e-3);
    float line = 1.0 - smoothstep(lw, lw + fwidth(A) * 1.5, gl);
    float edge = step(bh, abs(y));
    float brass = max(line, edge);
    albedo = mix(mix(uInlayCol, vec3(0.012, 0.01, 0.01), checker), uBrass * 0.78, brass);
    metal = brass;
    rough = mix(0.32, 0.3, brass);
  }
  float facing = abs(dot(N, V));
  float sky = clamp(dot(N, normalize(vec3(0.25, 1.0, 0.35))), 0.0, 1.0) * 0.7 + 0.3 * (N.y * 0.5 + 0.5);

  if (part == 2.0) {
    albedo *= uSlot * 8.0;
  } else if (part == 3.0 || part == 4.0) {
    glass = true;
    vec3 e = part < 3.5 ? uLamp : uEmitter;
    if (part > 3.5 && uEmitAt.w > 0.0) {
      vec3 eq = vWorld - uEmitAt.xyz;
      e *= 0.04 + 0.96 * exp(-dot(eq, eq) / (uEmitAt.w * uEmitAt.w));
    }
    albedo = vec3(0.012, 0.016, 0.02);
    metal = 0.0;
    rough = 0.08;
    glow = uGlass * pow(1.0 - facing, 2.0) * 0.22 + e * (0.55 + 0.45 * facing);
  } else if (part == 5.0) {
    albedo *= 0.35;
    glow = uCarve * (0.8 + 0.2 * uPulse);
  } else if (part == 6.0) {
    albedo *= 0.3;
    glow = uEngrave * (0.85 + 0.15 * uPulse);
  } else if (part == 9.0 || part == 10.0) {
    // a lantern's glass (lit from inside by its own flame) or the flame
    glass = part == 9.0;
    vec3 fl = vec3(0.0);
    float fk = part == 9.0 ? 12.0 : 30.0;
    for (int i = 0; i < LIGHT_SLOTS; i++) {
      vec3 d = uLightPos[i].xyz - vWorld;
      fl += uLightCol[i].rgb * exp(-dot(d, d) * fk) * step(0.001, uLightPos[i].w);
    }
    albedo = part == 9.0 ? vec3(0.03, 0.025, 0.02) : vec3(0.0);
    metal = 0.0;
    rough = 0.1;
    glow = part == 9.0 ? uLanternGlass * fl * (0.35 + 0.65 * facing) * 0.55 : fl * 1.6 + vec3(0.25, 0.12, 0.03);
  } else if (part == 12.0) {
    vec3 sd = vWorld - uScorch.xyz;
    float burn = exp(-dot(sd, sd) / (uScorch.w * uScorch.w));
    float ring = burn * (0.6 + 0.4 * vnoise(vWorld.xy * 23.0 + vWorld.z * 11.0));
    albedo = mix(albedo, vec3(0.02, 0.015, 0.012), clamp(ring * 1.4, 0.0, 0.95));
    albedo += vec3(0.18, 0.06, 0.02) * smoothstep(0.55, 0.9, burn) * 0.35; // a heat-tinted middle
    rough = mix(rough, 0.9, ring);
  } else if (part == 16.0) {
    // a gauge's face: cream enamel, ticks round a 270° arc, a red zone at its top end
    float R = max(length(vAxis), 1e-3);
    vec3 fn = vAxis / R;
    vec3 su = normalize(abs(fn.y) < 0.9 ? cross(vec3(0.0, 1.0, 0.0), fn) : vec3(1.0, 0.0, 0.0));
    vec3 sv = cross(fn, su);
    vec3 d = vLocal - vSpinC;
    vec2 q = vec2(dot(d, -su), dot(d, sv)) / R;
    float r = length(q);
    float ang = atan(q.x, q.y); // clockwise from up
    float arc = step(abs(ang), 2.37);
    float major = (1.0 - smoothstep(0.04, 0.07, abs(fract(ang / 0.4712 + 0.5) - 0.5) * 0.4712 * r * 6.0)) * step(0.66, r) * step(r, 0.86) * arc;
    float minor = (1.0 - smoothstep(0.02, 0.04, abs(fract(ang / 0.0942 + 0.5) - 0.5) * 0.0942 * r * 6.0)) * step(0.74, r) * step(r, 0.86) * arc;
    float red = step(1.55, ang) * arc * step(0.62, r) * step(r, 0.7);
    albedo = mix(vec3(0.82, 0.77, 0.62), vec3(0.04), max(major, minor * 0.8));
    albedo = mix(albedo, vec3(0.7, 0.06, 0.03), red);
    albedo *= 0.85 + 0.15 * vnoise(q * 9.0);
    metal = 0.0;
    rough = 0.25;
    glass = true; // a glass over it catches the light
  } else if (part == 19.0) {
    // Run 10: a lamp's or a stone's glass, lit by its piece (dark glass when its glow is 0)
    glass = true;
    albedo = vec3(0.02, 0.018, 0.015);
    metal = 0.0;
    rough = 0.12;
    glow = uGlass * pow(1.0 - facing, 2.0) * 0.12 + uLit * vGlow * (0.6 + 0.4 * facing);
  } else if (part == 21.0) {
    // (Run 18) a shell: cream nacre in growth bands, a faint shimmer at grazing angles
    float band = 0.86 + 0.14 * sin(length(vLocal.xz) * 95.0);
    albedo = vec3(0.8, 0.72, 0.6) * band * (0.9 + 0.1 * vnoise(vLocal.xz * 60.0));
    metal = 0.0;
    rough = 0.32;
    glow = vec3(0.22, 0.3, 0.34) * pow(1.0 - facing, 3.0) * 0.25;
  } else if (part == 22.0) {
    // (Run 18) coral: pink and orange, porous
    albedo = mix(vec3(0.62, 0.26, 0.24), vec3(0.78, 0.48, 0.3), vnoise(vLocal.xy * 14.0 + vLocal.z * 9.0));
    albedo *= 1.0 - 0.45 * smoothstep(0.62, 0.8, vnoise(vLocal.xz * 70.0 + vLocal.y * 40.0));
    metal = 0.0;
    rough = 0.85;
  } else if (part == 23.0) {
    // (Run 18) charred rock: black, with ember cracks that breathe (uLit: the ember's glow)
    float cr = abs(vnoise(vLocal.xz * 6.0 + vLocal.y * 4.0) * 2.0 - 1.0);
    float crack = 1.0 - smoothstep(0.03, 0.1, cr);
    float breath = 0.55 + 0.45 * sin(uWorldTime * 0.8378 + vnoise(vWorld.xz * 0.2) * 6.0);
    glow = uLit * crack * breath * smoothstep(0.6, 0.0, vLocal.y);
    rough = 0.95;
  } else if (part == 24.0 || part == 25.0) {
    // (Run 18) worn velvet (the jester's motley): red or black, a soft sheen at its edges
    albedo = part < 24.5 ? uVelvetA : uVelvetB; // (Run 20: uniforms, so each little jester wears his own motley)
    albedo *= 0.8 + 0.35 * vnoise(vLocal.xy * 30.0 + vLocal.z * 20.0);
    metal = 0.0;
    rough = 0.95;
    glow = (albedo + 0.03) * pow(1.0 - facing, 2.0) * 0.9 * uAmbient;
  } else if (part == 26.0) {
    // (Run 18) painted porcelain (the jester's face)
    albedo = vec3(0.9, 0.87, 0.82);
    metal = 0.0;
    rough = 0.16;
    glass = true;
  } else if (part == 27.0) {
    // (Run 18) soft white fur (the rabbit): a fine fuzz, bright at its edges.
    // (Run 19) clearly white in the dark water: its own small brightness and
    // a faint cool rim light (no light slot)
    albedo = vec3(0.93, 0.92, 0.9) * (0.88 + 0.12 * vnoise(vLocal.xy * 90.0 + vLocal.z * 70.0));
    metal = 0.0;
    rough = 1.0;
    glow = albedo * ${config.jester.rabbit.look.self.toFixed(3)} + vec3(0.78, 0.88, 1.0) * pow(1.0 - facing, 2.2) * ${config.jester.rabbit.look.rim.toFixed(3)};
  } else if (part == 29.0) {
    // (Run 19) soft pink skin (the rabbit's inner ears and nose), a little of its own light too
    albedo = vec3(0.86, 0.52, 0.58);
    metal = 0.0;
    rough = 0.9;
    glow = albedo * ${(config.jester.rabbit.look.self * 0.8).toFixed(3)};
  } else if (part == 31.0) {
    // (Run 20) a live copper wire: current shows as light running along it
    // (its piece's glow: 0 none .. 1 full; 2 and over: shorted, glowing hot)
    float amps = min(vGlow, 1.0);
    float hot = clamp(vGlow - 2.0, 0.0, 1.0);
    float flow = 0.5 + 0.5 * sin(dot(vLocal, vec3(1.0, 0.8, 0.6)) * ${(config.circuit.current.bands * 6.2832).toFixed(2)} - uWorldTime * ${(config.circuit.current.speed * config.circuit.current.bands * 6.2832).toFixed(2)});
    glow = uLit * (${config.circuit.current.rest.toFixed(3)} + amps * (0.25 + 0.75 * flow * flow)) * 0.5 + uHot * hot * (0.8 + 0.2 * flow);
  } else if (part == 32.0) {
    // (Run 20) a fence's strand of light: a soft glow in the act's lamp color
    // (its span's piece glow fades it out post by post), a gentle shimmer
    // running along it, a faint crackle near you
    glass = true;
    albedo = vec3(0.02);
    metal = 0.0;
    rough = 0.1;
    float sh = 1.0 - ${config.fences.shimmer.toFixed(3)} + ${config.fences.shimmer.toFixed(3)} * sin(dot(vWorld.xz, vec2(1.7, 1.3)) * 2.1 - uWorldTime * 1.88 + vWorld.y * 3.0);
    float near = 1.0 - smoothstep(0.0, ${config.fences.crackle.reach.toFixed(2)}, distance(cameraPosition, vWorld));
    float cr = step(0.93, fract(sin(floor(uWorldTime * 11.0) * 12.9898 + floor(vWorld.x * 1.3 + vWorld.z * 1.7) * 78.233) * 43758.5453)) * near;
    glow = uLit * vGlow * (sh + cr * 1.6) + uLit * vGlow * pow(1.0 - facing, 2.0) * 0.3;
  } else if (part == 34.0) {
    // (Run 22) the spider's armored plates: fine panel lines (in the plate's own space: they ride with its bone) and worn bright edges
    vec3 pl = abs(fract(vLocal * ${(1 / config.spider.look.panel).toFixed(3)}) - 0.5);
    vec3 fw = fwidth(vLocal * ${(1 / config.spider.look.panel).toFixed(3)});
    vec3 an = abs(vLocalN);
    float lx = an.x > 0.6 ? 1.0 : 1.0 - smoothstep(0.5 - fw.x * 1.5 - 0.012, 0.5 - 0.012, pl.x);
    float lz = an.z > 0.6 ? 1.0 : 1.0 - smoothstep(0.5 - fw.z * 1.5 - 0.012, 0.5 - 0.012, pl.z);
    float line = 1.0 - min(lx, lz);
    albedo *= 1.0 - 0.75 * line;
    float wear = smoothstep(0.25, 0.9, length(fwidth(N)) * 6.0);
    albedo = mix(albedo, ${vec3s(config.spider.look.steel, 1)}, wear * 0.55);
    rough = mix(rough, 0.28, wear);
  } else if (part == 35.0) {
    // (Run 22) a camera lens: black coated glass with a cold blue glint in it (uEye: dark once powered down)
    glass = true;
    albedo = vec3(0.004, 0.005, 0.008);
    metal = 0.0;
    rough = 0.05;
    glow = uEye * (0.25 + 0.75 * pow(facing, 6.0)) + uEye * pow(1.0 - facing, 3.0) * 0.3;
  } else if (part == 33.0) {
    // (Run 20) a light installation's glass: glowing in its installation's
    // tint (vLever − 100: installs.tints), flickering or breathing by its seed (vGlow)
    glass = true;
    albedo = vec3(0.025, 0.02, 0.015);
    metal = 0.0;
    rough = 0.08;
    float ti = vLever - 100.0;
    vec3 tc = ${'ti < 0.5 ? T0 : ti < 1.5 ? T1 : ti < 2.5 ? T2 : ti < 3.5 ? T3 : ti < 4.5 ? T4 : T5'};
    glow = tc * vGlow * (0.55 + 0.45 * facing) + tc * vGlow * pow(1.0 - facing, 2.0) * 0.35;
  } else if (part == 20.0) {
    // Run 10: paper (the telegraph's tapes, the typewriter's sheet): cream, matte
    albedo = vec3(0.74, 0.68, 0.53) * (0.9 + 0.1 * vnoise(vLocal.xy * 40.0));
    metal = 0.0;
    rough = 0.9;
  }

  // the light
  vec3 spec = vec3(0.0);
  vec3 lit = uAmbient * (0.18 + 0.82 * sky) * ao;
  lit += lampLight(vWorld, N) * 1.5;
  lit += lanternLight(vWorld, N, V, rough, spec);
  // (Run 18) the beams' red: on metal mostly a warm hot spot in its own color (brass stays brass), never a red coat
  vec3 bl = beamLight(vWorld, N);
  lit += bl * (1.0 - metal * (1.0 - uBeamCap.y));
  spec += bl * metal * uBeamCap.z;
  vec3 R = reflect(-V, N);
  float ry = R.y;
  vec3 water = ry > 0.0 ? mix(uWaterHorizon, uWaterTop, sqrt(ry)) : mix(uWaterHorizon, uWaterBottom, sqrt(-ry));
  vec3 env = envAt(R, rough) * uEnvInfo.z + water * uShine * 1.2;
  vec3 specCol = mix(vec3(0.04), albedo, metal);
  float fres = pow(1.0 - facing, 5.0);
  vec3 F = specCol + (max(vec3(1.0 - rough), specCol) - specCol) * fres;
  vec3 col = albedo * (1.0 - metal * 0.8) * lit + F * env * ao * (1.0 - rough * 0.5) + specCol * spec * 3.0 + glow;
  // the Switchboard orb's sharp highlight on the metal and glass
  if (metal > 0.5 || glass) {
    vec3 Ld = uLampPos - vWorld;
    float lr = length(Ld);
    vec3 L = Ld / max(lr, 1e-3);
    float fall = exp(-(lr * lr) / (uLampReach * uLampReach));
    col += uLampColor * fall * mix(albedo, vec3(1.0), 0.3) * pow(max(dot(N, normalize(L + V)), 0.0), glass ? 70.0 : mix(80.0, 12.0, rough)) * 3.0 * max(dot(N, L), 0.0);
  }
  // the usable glow on the brass frame
  if (part == 1.0) col += uHoverColor * uHover * (0.25 + 0.9 * pow(1.0 - facing, 2.0));
  // the lever under the mouse: a thin pale outline (only its silhouette edge)
  if (abs(vLever - uHoverLever) < 0.5) col += uOutline * uOutlineK * smoothstep(0.62, 0.92, 1.0 - facing);
  // the loop: stone and metal turn red (the glass and glows keep their own light)
  if (uRed > 0.0 && !glass && part != 5.0 && part != 6.0 && part != 10.0) {
    float lum = dot(col, vec3(0.3, 0.59, 0.11));
    col = mix(col, uRedColor * (lum * 2.4 + 0.035), uRed * uRedShare);
  }
  // (Run 20) a fence's strands of light see the fog a little thinner (they read farther in the dark)
  vec3 fogAt = part == 32.0 ? cameraPosition + (vWorld - cameraPosition) * ${config.fences.fogLeft.toFixed(3)} : part == 33.0 ? cameraPosition + (vWorld - cameraPosition) * ${config.installs.fogLeft.toFixed(3)} : vWorld;
  gl_FragColor = vec4(applyFog(col, fogAt), 1.0);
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
  const M = config.materials
  const inv = (m) => 1 / Math.max(0.05, m)
  return new ShaderMaterial({
    uniforms: {
      ...water,
      ...LIGHT_UNIFORMS,
      ...ASSET_UNIFORMS,
      uNormalK: { value: M.normalStrength },
      uScale0: { value: [inv(M.scale.brass), inv(M.scale.patina), inv(M.scale.iron), inv(M.scale.rust)] },
      uScale1: { value: [inv(M.scale.stone), inv(M.scale.wood), inv(M.scale.rock), 1] },
      uStone: { value: new Color(M.stoneTint) },
      uBrass: { value: new Color(M.brassTint) },
      uPatina: { value: new Color(M.patinaTint) },
      uWood: { value: new Color(M.woodTint) },
      uRock: { value: new Color(M.rockTint) },
      uIron: { value: new Color(1, 1, 1).multiplyScalar(config.machine.ironTint) },
      uAmbient: { value: new Color(config.machine.ambient).multiplyScalar(config.machine.ambientStrength) },
      uEngrave: { value: new Color(config.carve).multiplyScalar(config.machine.engraveGlow) },
      uScorch: { value: [0, -100, 0, 0.3] },
      uLanternGlass: { value: new Color(config.lantern.glass) },
      uSlot: { value: new Color(S.panel.slot) },
      uGlass: { value: new Color(S.orb.glass) },
      uShine: { value: S.panel.shine },
      uLamp: { value: new Color(0, 0, 0) },
      uEmitter: { value: new Color(0, 0, 0) },
      uEmitAt: { value: new Vector4(0, 0, 0, 0) },
      uHoverColor: { value: new Color(config.interact.hoverColor) },
      uHover: { value: 0 },
      uOutline: { value: new Color(S.levers.outline) },
      uOutlineK: { value: S.levers.outlineStrength },
      uHoverLever: { value: -1 },
      uDissolve: { value: 1.05 },
      uClipY: { value: 1e4 },
      uCarve: { value: new Color(config.carve).multiplyScalar(config.carveGlow) },
      uRed: act1Red, // (one shared value: every Act 1 machine turns red together)
      uRedColor: { value: new Color(config.loop.red) },
      uRedShare: { value: config.loop.redShare },
      uSpin: { value: new Float32Array(8) }, // each spin channel's angle (radians): gears, needles, the pulley wheel
      uLit: { value: new Color(config.act2.lit).multiplyScalar(config.act2.litGlow) },
      uContact: { value: new Vector4(0, 0.5, 0, 0) }, // (Run 18: off until groundContact sets it)
      uInlay: { value: new Vector4(config.jester.inlay.from, config.jester.inlay.to, config.jester.inlay.diamond, config.jester.inlay.line) },
      uInlayCol: { value: new Color(config.jester.inlay.red) },
      uVelvetA: { value: new Color(0.32, 0.035, 0.045) }, // (Run 20) the motley (the big jester's red and black)
      uVelvetB: { value: new Color(0.03, 0.026, 0.03) },
      uEye: { value: new Color(0, 0, 0) }, // (Run 22) the spider's lenses
      uCopper: { value: new Color(config.circuit.copper) },
      uHot: { value: new Color(config.circuit.current.hot).multiplyScalar(3) },
      ...(lever ? { uAngle: { value: new Float32Array(8) } } : {}),
    },
    vertexShader: lever ? LEVER_VERT : PART_VERT,
    fragmentShader: PART_FRAG,
  })
}

// Run 10: an Act 2 or 3 machine (body and pieces, one draw). Its own
// red (never the Act 1 loop's), its lit color, its pieces' and selects'
// arrays (each scene's plain-JS look writes straight into them).
// (Run 18) A machine's contact with the sand: its pieces darken toward the
// sand (groundY: the sand under it, world y; the drift buries its foot) and
// (inlay) its carved stone base wears the jester's harlequin band, in
// `color` (the act's lamp colour, or the jester's red). One helper, every
// machine (the scenes call it on their materials).
export function groundContact(m, groundY, inlay = true, color = config.jester.inlay.red) {
  const C = config.contact
  m.uniforms.uContact.value.set(groundY + C.drift.machine * 0.6, C.aoHeight, C.ao, inlay ? 1 : 0)
  m.uniforms.uInlayCol.value.set(color)
  return m
}

export function pieceMaterial(water, lit = config.act2.lit, litGlow = config.act2.litGlow) {
  const m = panelMaterial(water)
  m.vertexShader = PIECE_VERT
  m.uniforms.uRed = { value: 0 }
  m.uniforms.uLit.value.set(lit).multiplyScalar(litGlow)
  m.uniforms.uPiece = { value: new Float32Array(PIECES * 4) }
  m.uniforms.uSel = { value: new Float32Array(SELECTS) }
  m.uniforms.uFine = { value: new Float32Array(2) }
  m.uniforms.uStrand = { value: new Float32Array(2) }
  return m
}

// (Run 19) the jester's: the machine family's look on a skinned mesh (its own red: never the loop's)
export function skinnedMaterial(water) {
  const m = panelMaterial(water)
  m.vertexShader = SKIN_VERT
  m.uniforms.uRed = { value: 0 }
  return m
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
  return [panelMaterial(water), panelMaterial(water, true), pieceMaterial(water), orbMaterial(water), cableMaterial(water), surgeMaterial(water)]
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [
  { name: 'switchboard panel', vertexShader: PART_VERT, fragmentShader: PART_FRAG },
  { name: 'switchboard levers', vertexShader: LEVER_VERT, fragmentShader: PART_FRAG },
  { name: 'act 2 pieces', vertexShader: PIECE_VERT, fragmentShader: PART_FRAG },
  { name: 'the jester (skinned)', vertexShader: SKIN_VERT, fragmentShader: PART_FRAG, skinned: true },
  { name: 'switchboard orb', vertexShader: ORB_VERT, fragmentShader: ORB_FRAG },
  { name: 'switchboard cables', vertexShader: CABLE_VERT, fragmentShader: CABLE_FRAG },
  { name: 'switchboard surge', vertexShader: SURGE_VERT, fragmentShader: SURGE_FRAG },
]
