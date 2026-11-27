import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, PlaneGeometry, Vector4 } from 'three'
import config from '../game.config.js'
import { DISC } from '../sectors/geometry.js'
import { CONTACT_UNIFORMS } from './drifts.js'
import { POOL_SLOTS, POOL_UNIFORMS } from './installs.js'
import { CONTACT, SAND_HEIGHT } from './sandHeight.js'
export { SAND_HEIGHT } from './sandHeight.js'
import { ELEMENTS } from './props.js'
import { NOISE, WATER, useMaterial } from './shaders.js'
import { LIGHTS, LIGHT_UNIFORMS } from './lights.js'
import { ASSET_UNIFORMS } from './assets.js'
import { finalShot } from '../levels/finale.js'
import { landing } from '../levels/landing.js'

// THE SEA FLOOR: a sheet of sand that travels with you (snapped to its own
// grid, so the mounds never swim), with slow rolling mounds (moved in the
// vertex shader) and fine ripples (shaded per pixel), soft moving caustic
// light, and the gate's gold light pooled around its foot.
// The disc is drawn into it: faint glowing seams along the ring circles and
// the 8 slice lines (like the UN map's lines), and each sector's look by its
// state (sectorLooks below): locked = darker and quieter, solved 1 = gold,
// solved 0 = cool blue, new = a gold pulse. Settings: config.world.sand and
// config.world.sectors. The sector math matches src/sectors/geometry.js.

// The caustic pattern loops when its time grows by 48π; this rate makes
// that exactly 300 s (the clock's wrap step, loop.js), so the wrap never shows.
const CAUSTIC_RATE = (48 * Math.PI) / 300
const N_SECTORS = DISC.rings * DISC.slices + 1
const num = (v) => Number(v).toFixed(4)

const VERT = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
varying float vPad;   // 1 = plain sand, 0 = on a puzzle site's flat pad
${NOISE}
${SAND_HEIGHT}
${CONTACT}
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  // a smooth normal from the sand's own slope (not from the triangles:
  // no facets, no blocky shading); (Run 18) the hills' cap read once, the
  // drifts against the machines added
  float e = 0.5;
  float cap = capAt(wp.xz);
  float h0 = groundWith(wp.xz, cap) + driftAt(wp.xz);
  float hx = groundWith(wp.xz + vec2(e, 0.0), cap) + driftAt(wp.xz + vec2(e, 0.0));
  float hz = groundWith(wp.xz + vec2(0.0, e), cap) + driftAt(wp.xz + vec2(0.0, e));
  vec2 g = vec2(hx - h0, hz - h0) / e;
  vNormal = normalize(vec3(-g.x, 1.0, -g.y));
  wp.y += h0;
  vPad = padAt(wp.xz);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

const FRAG = /* glsl */ `
#define GATE_R ${num(DISC.gateR)}
#define RING_W ${num(DISC.ringW)}
#define RINGS ${num(DISC.rings)}
#define SLICES ${num(DISC.slices)}
#define EDGE ${num(DISC.edge)}
#define SLICE_A ${num(DISC.sliceAngle)}
uniform float uTime;
uniform float uClock;
uniform vec4 uSeam[${N_SECTORS}];   // per sector: seam color (rgb), pulses (w)
uniform vec4 uFloor[${N_SECTORS}];  // per sector: floor glow (rgb), locked quiet (w)
uniform vec3 uPlainSeam;
uniform float uSeamWidth;
uniform float uSeamHalo;
uniform float uSeamReach;
uniform float uFloorBoost;  // (Run 15) the final shot: the floor glow brighter, so it reads LOVE from the dome
uniform vec4 uLandLeg;      // (Run 16) the branch's last leg on the sand (ax, az, bx, bz)...
uniform vec4 uLand;         // ...and its gold glow: strength, the running band (0..1 along it), half width (m), spare
uniform vec3 uLandColor;
uniform float uLockedDark;
uniform float uLockedCaustics;
uniform float uEdgeDark;
uniform float uPulseW;
uniform float uRipple;
uniform float uRippleSize;
uniform vec3 uSand;
uniform vec3 uDark;
uniform float uCaustics;
uniform float uCausticSize;
uniform vec3 uCausticColor;
uniform vec3 uGateColor;
uniform float uGateLight;
uniform float uGateReach;
uniform float uGateR;
uniform vec2 uDetail;      // caustic iterations, caustic layers (by quality: uniforms, so a step never recompiles)
uniform vec2 uCausticK;    // line sharpness near, far
uniform float uCausticReach;
uniform float uGrain;
uniform vec4 uSparkle;     // strength, radius (m), share of cells, reach (m)
uniform float uRippleReach;
uniform float uLanternSand;
uniform sampler2D uSandColor;
uniform sampler2D uSandNormal;
uniform sampler2D uSandOrm;
uniform vec4 uSandTex;     // 1 / its tile (m), 1 / its fine tile, how much it shows, how far (m)
uniform float uSandNormalK;
uniform float uTexBias;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vPad;
${NOISE}
${WATER}
${LIGHTS}
${CONTACT}
uniform float uContactView; // (Run 18) the contact shadows are worked out only this near you (meters)
uniform vec3 uElemTint[4];  // (Run 18) the elements' sand tints: water, earth, air, fire
uniform vec4 uElemK;        // ...how far the sand turns to them, the blend across a ring's border (m), how much shows now (the final shot: less), how far out the ember cracks are worked out (m)
uniform vec4 uElemRip;      // ...the water's ripples (× taller, their spacing in m), the earth's and the air's (× taller)
uniform vec4 uPebble;       // ...the earth's pebbles: share of 30 cm cells, size (m)
uniform vec3 uEmberColor;   // ...the fire's ember cracks: their color...
uniform vec4 uEmberK;       // ...how bright, how thin, their breath (radians a second), the fire's ripples (× taller)
uniform float uElemShimmer; // ...the air's shimmer in the caustics
uniform vec4 uPool[${POOL_SLOTS}];    // (Run 20) the light installations' soft warm pools on the sand: x, z, radius (m), strength (0: none)
uniform vec4 uPoolCol[${POOL_SLOTS}]; // ...their color
#define TAU 6.28318530718
// the portal's caustic (the classic tileable water caustic). 'sharp' sets
// how thin its bright lines are: thinner up close, softer far away (thin
// lines far away would be thinner than a pixel and flicker).
float caustic(vec2 uv, float time, float sharp) {
  vec2 p = mod(uv * TAU, TAU) - 250.0;
  vec2 i = p;
  float c = 1.0;
  float inten = 0.005;
  int iter = int(uDetail.x);
  for (int n = 0; n < 4; n++) {
    if (n >= iter) break;
    float t = time * (1.0 - (3.5 / float(n + 1)));
    i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + t) / inten), p.y / (cos(i.y + t) / inten)));
  }
  c /= uDetail.x;
  c = 1.17 - pow(c, 1.4);
  return pow(abs(c), sharp);
}
// soft round glints: at most one per little cell, at a random spot in it,
// each slowly breathing on its own beat (a whole number of breaths per 300 s,
// so the clock's wrap never shows). Round and smooth: no squares, no snapping.
float glints(vec2 p, float t, float px) {
  float cellSize = 0.32;
  vec2 cell = floor(p / cellSize);
  float h = hash12(cell * 1.31 + 7.0);
  if (h > uSparkle.z) return 0.0;
  // its spot stays well inside the cell, so it is gone (smoothly) long before the cell's edge
  vec2 at = (cell + 0.3 + 0.4 * vec2(hash12(cell + 3.1), hash12(cell + 9.7))) * cellSize;
  float rad = max(uSparkle.y, px * 1.2);                      // never smaller than a pixel (no flicker)
  float d = length(p - at) / rad;
  float shape = exp(-d * d * 2.0) * (uSparkle.y / rad) * (uSparkle.y / rad);
  float beats = 40.0 + floor(hash12(cell + 5.5) * 40.0);   // 40..79 breaths per 300 s (3.8 to 7.5 s each)
  float tw = 0.5 + 0.5 * sin(t * TAU * beats / 300.0 + h * 50.0);
  return shape * tw * tw * tw;
}
// the fine ripples' height (meters): long crests, gently bent by slow noise,
// sharper on top than in the troughs. (Run 3 dropped this function by
// mistake, which broke the whole floor: npm test now compiles every shader.)
float ripple(vec2 p, float size) {
  float warp = fbmN(p * 0.12 + 3.0, 2) * 6.0;
  float r = sin(dot(p, vec2(0.83, 0.56)) * (TAU / size) + warp);
  r = 1.0 - abs(r);
  return (r - 0.5) * uRipple * (0.6 + 0.4 * vnoise(p * 0.2));
}
// (Run 18) THE FOUR ELEMENTS: how much of each this spot is (water, earth,
// air, fire: Ring 1 .. Ring 4), blending across the ring borders
vec4 elements(float rr) {
  float b = uElemK.y;
  float s4 = smoothstep(GATE_R - b, GATE_R + b, rr);
  float s3 = smoothstep(GATE_R + RING_W - b, GATE_R + RING_W + b, rr);
  float s2 = smoothstep(GATE_R + 2.0 * RING_W - b, GATE_R + 2.0 * RING_W + b, rr);
  float s1 = smoothstep(GATE_R + 3.0 * RING_W - b, GATE_R + 3.0 * RING_W + b, rr);
  return vec4(s1, s2 - s1, s3 - s2, s4 - s3);
}
void main() {
  // the mounds' slope (smooth, from the vertex shader)
  vec3 n = normalize(vNormal);
  float dist = length(vWorld - cameraPosition);
  vec2 p = vWorld.xz;
  vec4 ew = elements(length(p)) * uElemK.z; // (Run 18) the elements here (fewer in the final shot)
  // meters per pixel here (worked out by every pixel: derivatives need that)
  float px = max(length(fwidth(p)), 1e-4);
  // tilt it by the ripples, fading them out with distance and before a
  // pixel gets too coarse to show them (no moire shimmer far away)
  float rk = (1.0 - smoothstep(uRippleReach * 0.35, uRippleReach, dist))
           * (1.0 - smoothstep(uRippleSize * 0.08, uRippleSize * 0.22, px))
           * smoothstep(${config.world.gate.radius.toFixed(2)}, ${(config.world.gate.radius + 2.5).toFixed(2)}, length(p))
           * mix(${num(config.world.sand.padRipples)}, 1.0, vPad); // softer on the puzzle pads
  if (rk > 0.0) {
    float e = 0.04;
    // (Run 18) each element its own ripples: the water's ribbed and close, the earth's and the fire's flatter
    float rsz = mix(uRippleSize, uElemRip.y, ew.x);
    float ramp = 1.0 + (uElemRip.x - 1.0) * ew.x + (uElemRip.z - 1.0) * ew.y + (uElemRip.w - 1.0) * ew.z + (uEmberK.w - 1.0) * ew.w;
    float h0 = ripple(p, rsz);
    vec2 grad = vec2(ripple(p + vec2(e, 0.0), rsz) - h0, ripple(p + vec2(0.0, e), rsz) - h0) / e;
    n = normalize(n + vec3(-grad.x, 0.0, -grad.y) * rk * 1.6 * ramp);
  }

  // which sector this is (the same math as sectors/geometry.js): bearing
  // clockwise from north (−z), rings counted from the edge in
  float rr = length(p);
  float bearing = atan(p.x, -p.y);
  if (bearing < 0.0) bearing += TAU;
  int idx = -1;
  if (rr < GATE_R) idx = ${N_SECTORS - 1};
  else if (rr < EDGE) {
    float ring = RINGS - min(RINGS - 1.0, floor((rr - GATE_R) / RING_W));
    float slice = mod(floor(mod(bearing + SLICE_A * 0.5, TAU) / SLICE_A), SLICES);
    idx = int((ring - 1.0) * SLICES + slice);
  }
  vec4 seamC = idx >= 0 ? uSeam[idx] : vec4(uPlainSeam, 0.0);
  vec4 floorC = idx >= 0 ? uFloor[idx] : vec4(0.0, 0.0, 0.0, 1.0);
  float quiet = floorC.w;
  float pulse = mix(1.0, 0.3 + 0.7 * (0.5 + 0.5 * sin(uClock * uPulseW)), seamC.w);

  // sand: brighter on the ridges, a soft fine grain (smooth noise, faded out
  // before it gets finer than a pixel, so it never sparkles or tiles), darker patches
  float grain = (vnoise(p * 7.0) - 0.5) * uGrain * (1.0 - smoothstep(0.03, 0.08, px))
              + (vnoise(p * 23.0) - 0.5) * uGrain * 0.8 * (1.0 - smoothstep(0.01, 0.03, px));
  float patches = smoothstep(0.25, 0.8, fbmN(p * 0.09 + 11.0, 2));
  vec3 base = mix(uDark, uSand, clamp(0.31 + 0.5 * patches + grain, 0.0, 1.0));
  // the real sand texture (Run 9, CC0): near you, at two tile sizes (no
  // visible repeat), keeping the painted sand's light and dark patches; its
  // bumps and creases too. Explicit gradients (the quality's texture bias).
  vec2 dpx = dFdx(p);
  vec2 dpy = dFdy(p);
  float tk = (1.0 - smoothstep(uSandTex.w * 0.45, uSandTex.w, dist)) * uSandTex.z;
  if (tk > 0.0) {
    float kb = exp2(uTexBias);
    vec2 uv1 = p * uSandTex.x;
    vec2 uv2 = p * uSandTex.y + vec2(0.37, 0.71);
    vec3 t1 = textureGrad(uSandColor, uv1, dpx * uSandTex.x * kb, dpy * uSandTex.x * kb).rgb;
    vec3 t2 = textureGrad(uSandColor, uv2, dpx * uSandTex.y * kb, dpy * uSandTex.y * kb).rgb;
    vec3 tcol = mix(t1, t2, 0.45);
    float tl = dot(tcol, vec3(0.3, 0.59, 0.11));
    vec3 tinted = tcol / max(tl, 0.05) * dot(base, vec3(0.3, 0.59, 0.11)) * (0.75 + 0.5 * tl / 0.42);
    base = mix(base, tinted, tk);
    vec2 tn = (textureGrad(uSandNormal, uv2, dpx * uSandTex.y * kb, dpy * uSandTex.y * kb).xy * 2.0 - 1.0) * uSandNormalK;
    n = normalize(n + vec3(tn.x, 0.0, tn.y) * tk);
    float ao = textureGrad(uSandOrm, uv1, dpx * uSandTex.x * kb, dpy * uSandTex.x * kb).r;
    base *= mix(1.0, ao, 0.6 * tk);
  }
  // (Run 18) the element's sand: its tint; the earth's pebbles; the fire's ember cracks
  float ewSum = ew.x + ew.y + ew.z + ew.w;
  vec3 ember = vec3(0.0);
  if (ewSum > 0.001) {
    vec3 tint = (uElemTint[0] * ew.x + uElemTint[1] * ew.y + uElemTint[2] * ew.z + uElemTint[3] * ew.w) / ewSum;
    float lum = dot(base, vec3(0.3, 0.59, 0.11));
    base = mix(base, tint * (0.55 + 1.4 * lum), uElemK.x * ewSum);
    if (ew.y > 0.01 && dist < 30.0 && uDetail.y > 1.5) {
      vec2 cell = floor(p / 0.3);
      if (hash12(cell * 1.7 + 3.3) < uPebble.x) {
        vec2 at = (cell + 0.2 + 0.6 * vec2(hash12(cell + 1.3), hash12(cell + 7.1))) * 0.3;
        float pr = max(uPebble.y * (0.5 + 0.5 * hash12(cell + 4.4)), px * 1.5);
        float d = length(p - at) / pr;
        float peb = (1.0 - smoothstep(0.7, 1.0, d)) * ew.y * (1.0 - smoothstep(20.0, 30.0, dist));
        base = mix(base, base * vec3(0.62, 0.56, 0.5) * (0.75 + 0.6 * hash12(cell + 9.9)) * (1.15 - 0.4 * d), peb);
      }
    }
    if (ew.w > 0.01 && dist < uElemK.w && uDetail.y > 1.5) { // (only near: past it the fog has them; not at low quality)
      vec2 q = p * 0.55 + vec2(vnoise(p * 0.13), vnoise(p * 0.13 + 5.0)) * 3.0;
      float w = uEmberK.y + px * 0.8;
      float crack = (1.0 - smoothstep(0.0, w, abs(vnoise(q) * 2.0 - 1.0))) * smoothstep(0.35, 0.6, vnoise(p * 0.09 + 2.0))
                  + 0.5 * (1.0 - smoothstep(0.0, w * 0.7, abs(vnoise(q * 2.3 + 11.0) * 2.0 - 1.0))) * smoothstep(0.5, 0.7, vnoise(p * 0.11 + 9.0));
      float breath = 0.5 + 0.5 * sin(uClock * uEmberK.z + vnoise(p * 0.04) * 6.28);
      ember = uEmberColor * uEmberK.x * crack * (0.3 + 0.7 * breath) * ew.w * (1.0 - smoothstep(uElemK.w * 0.75, uElemK.w, dist));
      base *= 1.0 - 0.35 * min(1.0, crack) * ew.w;
    }
  }
  // light from the surface above: ridges facing up are lit, slopes are shaded
  float sky = clamp(dot(n, normalize(vec3(0.25, 1.0, 0.35))), 0.0, 1.0);
  // (Run 18) the contact shadows: darker under and round the machines (and the crystal clusters)
  float shade = dist < uContactView ? contactShade(p) * (1.0 - smoothstep(uContactView * 0.7, uContactView, dist)) : 0.0;
  base *= 1.0 - shade;
  sky *= 1.0 - shade * 0.6;
  vec3 col = base * (0.10 + 0.30 * sky * sky);
  // locked sectors (and the sand past the edge) are darker
  float dark = idx >= 0 ? uLockedDark * quiet : uEdgeDark;
  col *= 1.0 - dark;

  // the moving caustic light (quieter in locked sectors)
  float t = uTime * ${num(CAUSTIC_RATE)} + 23.0;
  vec2 cuv = p / uCausticSize;
  float near = 1.0 - smoothstep(uCausticReach * 0.27, uCausticReach, dist);   // far away it would only shimmer
  float sharp = mix(uCausticK.x, uCausticK.y, smoothstep(3.0, uCausticReach * 0.6, dist) * 0.7 + 0.3 * smoothstep(0.01, 0.05, px));
  float c = 0.0;
  if (near > 0.0) {
    c = caustic(cuv * 0.55, t, sharp);
    if (uDetail.y > 1.5) c = c * 0.65 + caustic(cuv * 0.9 + 3.1, t * 0.8, sharp) * 0.45;
  }
  float calm = mix(1.0, uLockedCaustics, idx >= 0 ? quiet : 1.0);
  col += uCausticColor * clamp(c, 0.0, 1.5) * uCaustics * calm * (0.15 + 0.85 * sky) * 0.35 * near * (1.0 + uElemShimmer * ew.z);
  col += ember; // (Run 18) the fire's ember cracks breathe

  // the sector's soft floor glow (solved, new, open)
  col += floorC.rgb * pulse * (0.75 + 0.25 * sky) * (0.8 + 0.4 * patches) * uFloorBoost;

  // the seams: ring circles and slice lines, a fine line and a soft halo,
  // fading out with distance from you (only worked out when near)
  if (dist < uSeamReach) {
    float dS = 1e4;
    if (rr > GATE_R - RING_W * 0.5 && rr < EDGE + RING_W * 0.5) {
      float k = clamp(floor((rr - GATE_R) / RING_W + 0.5), 0.0, RINGS);
      dS = abs(rr - (GATE_R + k * RING_W));
    }
    if (rr > GATE_R && rr < EDGE) {
      float a = mod(bearing + SLICE_A * 0.5, SLICE_A);
      dS = min(dS, rr * sin(min(a, SLICE_A - a)));
    }
    float hw = max(uSeamWidth * 0.5, px * 0.7);
    float core = (1.0 - smoothstep(hw - px * 0.5, hw + px * 0.5, dS)) * min(1.0, uSeamWidth * 0.5 / hw);
    float halo = exp(-dS / uSeamHalo) * 0.3;
    float seamK = (core + halo) * (1.0 - smoothstep(uSeamReach * 0.55, uSeamReach, dist));
    col += seamC.rgb * pulse * seamK;
  }

  // the gate's light pooled on the sand: brightest at its foot, catching the
  // ripple faces turned toward it
  float r = rr;
  vec3 toGate = normalize(vec3(-p.x, 2.5, -p.y));
  float face = clamp(dot(n, toGate), 0.0, 1.0);
  float pool = exp(-(r - uGateR) / max(0.5, uGateReach)) * uGateLight * uPulse;
  col += uGateColor * pool * (0.25 + 0.9 * face) * base * 2.2;
  // a few soft gold glints near the Gate, only close to you
  float sk = uSparkle.x * exp(-(r - uGateR) * 0.4) * (1.0 - smoothstep(uSparkle.w * 0.5, uSparkle.w, dist));
  if (sk > 0.002) col += uGateColor * glints(p, uClock, px) * sk * uPulse;
  col += uGateColor * exp(-(r - uGateR) * 1.6) * 0.5 * uPulse;   // the bright seam where the column meets the sand

  // the lantern's light (the Switchboard's orb) pooled on the sand around
  // it (only worked out near it)
  vec2 toLamp = p - uLampPos.xz;
  if (dot(toLamp, toLamp) < ${num((config.switchboard.glowReach * 2.5) ** 2)}) col += lampLight(vWorld, n) * base * 1.6;
  // the lanterns' warm light pooled round their feet (Run 9; the nearest few, lights.js)
  vec3 lspec = vec3(0.0);
  col += lanternLight(vWorld, n, normalize(cameraPosition - vWorld), 0.9, lspec) * base * uLanternSand;
  // (Run 20) the light installations' soft warm pools (the nearest few: installs.js stepPools, fading so none pops)
  for (int i = 0; i < ${POOL_SLOTS}; i++) {
    vec4 pl = uPool[i];
    if (pl.w <= 0.0) continue;
    vec2 pd = p - pl.xy;
    float pk = dot(pd, pd) / (pl.z * pl.z);
    if (pk > 9.0) continue;
    col += uPoolCol[i].rgb * pl.w * exp(-pk) * (0.25 + base * 2.2);
  }
  // the laser's soft red glow on the sand under it, and where it strikes
  col += beamSand(vWorld) * (0.3 + base * 1.6);
  // (Run 16) the landing cue: a faint gold glow along the sand under the branch's last leg, a band running toward its receiver
  if (uLand.x > 0.001) {
    vec2 la = uLandLeg.xy;
    vec2 lab = uLandLeg.zw - la;
    float ll = max(dot(lab, lab), 1e-4);
    float lt = clamp(dot(p - la, lab) / ll, 0.0, 1.0);
    vec2 lq = p - (la + lab * lt);
    float lw = exp(-dot(lq, lq) / (uLand.z * uLand.z));
    float band = exp(-pow((lt - uLand.y) * 6.0, 2.0));
    col += uLandColor * lw * uLand.x * (0.35 + 0.65 * band) * (0.4 + base);
  }

  gl_FragColor = vec4(applyFog(col, vWorld), 1.0);
}
`

// Each sector's look, as the shader's two per-sector colors.
export function sectorLooks(sectors) {
  const L = config.world.sectors
  const col = (hex, k) => new Color(hex).multiplyScalar(k)
  const plain = col(L.seamColor, L.seamStrength)
  const seam = []
  const floor = []
  for (const s of [...sectors].sort((a, b) => a.id - b.id)) {
    let sc = plain
    let fc = new Color(0, 0, 0)
    let pulses = 0
    let quiet = 0
    if (s.ring === 0) {
      // the Gate area: plain seams, no extra glow (it has its own gold light)
    } else if (s.state === 'locked') quiet = 1
    else if (s.state === 'solved') {
      const c = s.bit ? L.oneColor : L.zeroColor
      sc = col(c, L.seamSolved)
      fc = col(c, L.floorSolved)
    } else if (s.state === 'new') {
      sc = col(L.oneColor, L.seamNew)
      fc = col(L.oneColor, L.floorNew)
      pulses = 1
    } else if (s.state === 'open') {
      sc = col(L.openColor, L.seamOpen)
      fc = col(L.openColor, L.floorOpen)
    }
    seam.push(new Vector4(sc.r, sc.g, sc.b, pulses))
    floor.push(new Vector4(fc.r, fc.g, fc.b, quiet))
  }
  return { seam, floor, plain }
}

export default function Sand({ quality, water, sectors }) {
  const s = config.world.sand
  const g = config.world.gate
  const L = config.world.sectors
  const ref = useRef()
  const cell = s.size / quality.sand
  const geometry = useMemo(() => {
    const geo = new PlaneGeometry(s.size, s.size, quality.sand, quality.sand)
    geo.rotateX(-Math.PI / 2)
    return geo
  }, [s.size, quality.sand])
  useEffect(() => () => geometry.dispose(), [geometry])

  const uniforms = useMemo(
    () => ({
      ...water,
      ...LIGHT_UNIFORMS,
      ...ASSET_UNIFORMS,
      ...CONTACT_UNIFORMS,
      ...POOL_UNIFORMS, // (Run 20) the installations' pools
      uContactView: { value: config.contact.reachView },
      uElemTint: { value: ELEMENTS.map((e) => new Color(config.elements[e].tint)) },
      uElemK: { value: new Vector4(config.elements.strength, config.elements.blend, 1, config.elements.fire.reach) },
      uElemRip: { value: new Vector4(config.elements.water.ripple, config.elements.water.rippleSize, config.elements.earth.ripple, config.elements.air.ripple) },
      uPebble: { value: new Vector4(config.elements.earth.pebbles, config.elements.earth.pebbleSize, 0, 0) },
      uEmberColor: { value: new Color(config.elements.fire.ember) },
      uEmberK: { value: new Vector4(config.elements.fire.emberGlow, config.elements.fire.emberWidth, (Math.PI * 2 * Math.max(1, Math.round(300 / config.elements.fire.breathSeconds))) / 300, config.elements.fire.ripple) },
      uElemShimmer: { value: config.elements.air.shimmer },
      uSandTex: { value: [1 / config.materials.sand.tile, 1 / config.materials.sand.detailTile, config.materials.sand.strength, config.materials.sand.reach] },
      uSandNormalK: { value: config.materials.sand.normal },
      uLanternSand: { value: config.lantern.sandLight },
      uTime: { value: 0 },
      uClock: { value: 0 },
      uRipple: { value: s.rippleHeight },
      uRippleSize: { value: s.rippleSize },
      uDunes: { value: s.dunes },
      uSand: { value: new Color(s.color) },
      uDark: { value: new Color(s.darkColor) },
      uCaustics: { value: s.caustics },
      uCausticSize: { value: s.causticsSize },
      uCausticColor: { value: new Color(s.causticsColor) },
      uGateColor: { value: new Color(g.colorGold) },
      uGateLight: { value: s.gateLight },
      uGateReach: { value: s.gateLightReach },
      uGateR: { value: g.radius },
      uSeam: { value: [] },
      uFloor: { value: [] },
      uPlainSeam: { value: new Color() },
      uSeamWidth: { value: L.seamWidth },
      uSeamHalo: { value: L.seamHalo },
      uSeamReach: { value: L.seamReach },
      uFloorBoost: { value: 1 },
      uLandLeg: { value: new Vector4() },
      uLand: { value: new Vector4(0, 0, config.landing.width, 0) },
      uLandColor: { value: new Color(config.landing.color) },
      uLockedDark: { value: L.lockedDark },
      uLockedCaustics: { value: L.lockedCaustics },
      uEdgeDark: { value: L.edgeDark },
      uPulseW: { value: (Math.PI * 2) / Math.max(0.1, L.newPulseSeconds) },
      uDetail: { value: [4, 2] },
      uCausticK: { value: [s.causticsSharpness, s.causticsSoftFar] },
      uCausticReach: { value: s.causticsReach },
      uGrain: { value: s.grain },
      uSparkle: { value: [s.sparkle, s.sparkleSize, s.sparkleCount, s.sparkleReach] },
      uRippleReach: { value: s.rippleReach },
    }),
    [water, s, g, L],
  )
  // the sector looks (they change when sectors change state)
  useMemo(() => {
    const looks = sectorLooks(sectors)
    uniforms.uSeam.value = looks.seam
    uniforms.uFloor.value = looks.floor
    uniforms.uPlainSeam.value.copy(looks.plain)
  }, [uniforms, sectors])

  // quality only changes uniforms (never the shader), so a ladder step never recompiles
  uniforms.uDetail.value = [quality.detail >= 2 ? 4 : 3, quality.detail >= 1 ? 2 : 1]
  const material = useMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG }, [uniforms])
  useFrame((state) => {
    const t = state.clock.elapsedTime
    uniforms.uTime.value = t * s.causticsSpeed
    uniforms.uClock.value = t
    // (Run 15) the final shot: the floor glows brighter, its seams show from far, the sheet spreads wider
    const S = config.shot
    const k = finalShot.k
    uniforms.uFloorBoost.value = 1 + (S.floorBoost - 1) * k
    uniforms.uElemK.value.z = 1 - (1 - config.elements.shotKeep) * k // (Run 18) the elements step back so LOVE reads
    // (Run 16) the landing cue's glow along the branch's last leg
    const Ld = landing
    uniforms.uLand.value.x = Ld.glow * config.landing.strength
    if (Ld.glow > 0) {
      uniforms.uLand.value.y = Ld.run
      uniforms.uLandLeg.value.set(Ld.ax, Ld.az, Ld.bx, Ld.bz)
    }
    uniforms.uSeamReach.value = L.seamReach + (S.seamReach - L.seamReach) * k
    const sc = 1 + (S.sand - 1) * k
    ref.current.scale.set(sc, 1, sc)
    // follow the camera, one grid cell at a time
    const c = state.camera.position
    const cs = cell * sc
    ref.current.position.set(Math.round(c.x / cs) * cs, 0, Math.round(c.z / cs) * cs)
  })
  return <mesh ref={ref} geometry={geometry} material={material} renderOrder={0} frustumCulled={false} />
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [{ name: 'sand', vertexShader: VERT, fragmentShader: FRAG }]
