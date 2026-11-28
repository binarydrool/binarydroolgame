import config from '../game.config.js'

// THE FIXED LIGHTS (Run 9), in plain JavaScript (no three.js), so the Node
// heap test runs their frame update. Two kinds of light reach the shaders,
// always through the same fixed uniforms (never a changing light count, so
// nothing recompiles):
//  • LANTERNS: every ornate lantern (and the Pulley's work lamp) registers
//    once, at build time. Each frame the `slots` nearest lit ones to you are
//    written into uLightPos / uLightCol (the rest of the slots stay dark),
//    flickering on a fixed sum of waves (never random). The machines and the
//    sand read them.
//  • THE BEAMS (Run 10: two lasers, the Act 1 loop and the branch, in
//    fixed halves): each one's straight pieces (uBeamSeg: the loop's in
//    the first beam.maxBounces slots, the branch's in the next), its pieces
//    in use, height and strength (uBeamInfo, uBeamInfo2), and the point it
//    hits (uBeamEnd[0], [1]). The machines, the mirrors and the sand read
//    them: red light by distance to a beam, a soft red glow on the sand
//    under it, a red spot where it hits.
// The uniform values are plain typed arrays (three.js takes them as they
// are), shared by every material that spreads LIGHT_UNIFORMS.

export const LIGHT_SLOTS = config.lantern.slots
export const SKY_SLOTS = 2 // (Run 25) the sun's and the moon's own light slots (fixed for good: world/sky.js)
export const BEAM_HALF = config.beam.maxBounces // each laser's pieces
export const BEAM_SEGS = BEAM_HALF * 2 // both lasers' (fixed: changing it recompiles)

const hex = (h) => {
  const n = parseInt(h.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

export const LIGHT_UNIFORMS = {
  uLightPos: { value: new Float32Array(LIGHT_SLOTS * 4) }, // x, y, z, reach (0 = dark)
  uLightCol: { value: new Float32Array(LIGHT_SLOTS * 4) }, // r, g, b (color × strength × flicker), unused
  uBeamSeg: { value: new Float32Array(BEAM_SEGS * 4) }, // ax, az, bx, bz (meters)
  uBeamInfo: { value: new Float32Array(4) }, // the loop's: pieces in use, height (m), strength (0 = off), reach (m)
  uBeamInfo2: { value: new Float32Array(4) }, // the branch's: pieces in use, height (m), strength (0 = off), reach (m)
  uBeamEnd: { value: new Float32Array(8) }, // where each hits (vec4 × 2): x, y, z, the spot's strength (0 = none)
  uBeamSpot: { value: new Float32Array([config.beam.spotReach, config.beam.sandGlow, config.beam.sandReach, 0]) }, // spot reach, sand glow, sand reach
  uBeamColor: { value: new Float32Array(hex(config.beam.color)) },
  // (Run 18) the beams' red light on a surface is capped (a tint, never a red coat: brass stays brass): the cap, metal's share of it, its hot spot on metal
  uBeamCap: { value: new Float32Array([config.beam.lightCap, config.beam.metalShare, config.beam.metalSpot, 0]) },
  // (Run 18) the world's clock for the machine family (seconds, wrapped by whole 300 s loops): the lanterns' bells swing, the embers breathe
  uWorldTime: { value: 0 },
  // (Run 25) THE SUN'S AND THE MOON'S LIGHT: two fixed slots of their own (world/sky.js writes them: x, y, z, reach (0 = dark); r, g, b)
  uSkyPos: { value: new Float32Array(SKY_SLOTS * 4) },
  uSkyCol: { value: new Float32Array(SKY_SLOTS * 4) },
}

// ── LANTERNS ────────────────────────────────────────────────────────────
// The lights: { x, y, z, r, g, b (color × strength), reach, phase, on, d2 }.
// Every number field starts as a fraction (kept as a double in place).
export const lanterns = { list: [], taken: new Uint8Array(1024), now: 0.5, camX: 0.5, camZ: 0.5 } // (Run 25: room for every crystal cluster's light too)

// (Run 21) breath: { rate (radians a second), amp (share) }: it breathes slowly instead of flickering (Run 25: the crystal clusters' lights)
export function makeLight({ x = 0, y = 0, z = 0, color = config.lantern.color, strength = config.lantern.strength, reach = config.lantern.reach, phase = 0, on = false, breath = null }) {
  const c = hex(color)
  const l = { x: 0.5, y: 0.5, z: 0.5, r: 0.5, g: 0.5, b: 0.5, reach: 0.5, phase: 0.5, on, d2: 0.5, rate: 0.5, amp: 0.5 }
  l.rate = breath ? breath.rate : 0
  l.amp = breath ? breath.amp : 0
  l.x = x
  l.y = y
  l.z = z
  l.r = c[0] * strength
  l.g = c[1] * strength
  l.b = c[2] * strength
  l.reach = reach
  l.phase = phase
  return l
}
// Adds lights to the world (once, when a machine is built); returns a function that removes them.
export function addLights(list, L = lanterns) {
  for (const l of list) L.list.push(l)
  return () => {
    for (const l of list) {
      const i = L.list.indexOf(l)
      if (i >= 0) L.list.splice(i, 1)
    }
  }
}

// The flicker: a fixed sum of waves (never random), about 1 ± flicker.
// (Run 21) a light that breathes (l.rate > 0): 1 ± amp on one slow wave instead.
function flickerOf(l, t) {
  if (l.rate > 0) return 1 + l.amp * Math.sin(t * l.rate + l.phase)
  const F = config.lantern
  const s = t * F.flickerSpeed
  const p = l.phase
  return 1 + F.flicker * (0.55 * Math.sin(s * 7.3 + p) + 0.3 * Math.sin(s * 13.1 + p * 2.1) + 0.15 * Math.sin(s * 23.7 + p * 3.3))
}

// One frame: set L.now, L.camX, L.camZ, then stepLights(L, u). The nearest
// lit lanterns go into the slots (nearest first); the others are dark.
export function stepLights(L, u = LIGHT_UNIFORMS) {
  const list = L.list
  const n = Math.min(list.length, L.taken.length)
  for (let i = 0; i < n; i++) {
    const l = list[i]
    const dx = l.x - L.camX
    const dz = l.z - L.camZ
    l.d2 = dx * dx + dz * dz
    L.taken[i] = 0
  }
  const pos = u.uLightPos.value
  const col = u.uLightCol.value
  for (let s = 0; s < LIGHT_SLOTS; s++) {
    let best = -1
    let bd = Infinity
    for (let i = 0; i < n; i++) {
      const l = list[i]
      if (!l.on || L.taken[i] === 1 || l.d2 >= bd) continue
      bd = l.d2
      best = i
    }
    const j = s * 4
    if (best < 0) {
      pos[j + 3] = 0
      col[j] = col[j + 1] = col[j + 2] = 0
      continue
    }
    L.taken[best] = 1
    const l = list[best]
    const k = flickerOf(l, L.now)
    pos[j] = l.x
    pos[j + 1] = l.y
    pos[j + 2] = l.z
    pos[j + 3] = l.reach
    col[j] = l.r * k
    col[j + 1] = l.g * k
    col[j + 2] = l.b * k
  }
}

// ── THE BEAMS ───────────────────────────────────────────────────────────
// Writes a trace (beam/beam.js) into laser `which`'s beam uniforms (0: the
// Act 1 loop, 1: the branch): its pieces (only the first `clip.shown`
// meters of it, if a clip is given: the branch grows; the clip is an
// object, so no number is handed over and boxed), its height, and the point
// it ends on (a red spot there, unless it left the disc or is still
// growing). `on` false darkens it. Each laser has BEAM_HALF light slots:
// given `near` (an object with camX, camZ: where you are), only the pieces
// within branch.lightRange of you take one (Run 11: the branch runs 13
// legs round the disc; a leg further off is fogged out anyway).
export function writeBeam(trace, on, u = LIGHT_UNIFORMS, which = 0, clip = null, near = null) {
  const B = config.beam
  const seg = u.uBeamSeg.value
  const info = which === 0 ? u.uBeamInfo.value : u.uBeamInfo2.value
  const end = u.uBeamEnd.value
  const o = which === 0 ? 0 : BEAM_HALF
  const e = which === 0 ? 0 : 4
  const max = on ? trace.n : 0
  const range = config.branch.lightRange
  let n = 0
  let left = clip === null ? 1e9 : clip.shown
  let whole = max > 0
  for (let i = 0; i < max; i++) {
    if (left <= 0) {
      whole = false
      break
    }
    const s = trace.segs[i]
    const dx = s.bx - s.ax
    const dz = s.bz - s.az
    const len = Math.sqrt(dx * dx + dz * dz)
    const k = len > left ? left / len : 1
    if (k < 1) whole = false
    left -= len
    if (n >= BEAM_HALF) continue
    if (near !== null) {
      // how far you are from this piece (as drawn)
      const ex = dx * k
      const ez = dz * k
      const t = Math.max(0, Math.min(1, ((near.camX - s.ax) * ex + (near.camZ - s.az) * ez) / (ex * ex + ez * ez || 1)))
      const qx = near.camX - s.ax - ex * t
      const qz = near.camZ - s.az - ez * t
      if (qx * qx + qz * qz > range * range) continue
    }
    const j = (o + n) * 4
    seg[j] = s.ax
    seg[j + 1] = s.az
    seg[j + 2] = s.ax + dx * k
    seg[j + 3] = s.az + dz * k
    n++
  }
  info[0] = n
  info[1] = trace.y
  info[2] = n > 0 ? B.lightStrength : 0
  info[3] = B.lightReach
  if (whole && trace.endKind !== 'edge') {
    const s = trace.segs[max - 1]
    end[e] = s.bx
    end[e + 1] = trace.y
    end[e + 2] = s.bz
    end[e + 3] = B.spotStrength
  } else end[e + 3] = 0
}

// The GLSL side: the uniforms and the light functions (spread LIGHT_UNIFORMS
// into the material's uniforms).
export const LIGHTS = /* glsl */ `
#define LIGHT_SLOTS ${LIGHT_SLOTS}
#define BEAM_SEGS ${BEAM_SEGS}
#define BEAM_HALF ${BEAM_HALF}
uniform vec4 uLightPos[LIGHT_SLOTS];
uniform vec4 uLightCol[LIGHT_SLOTS];
uniform vec4 uBeamSeg[BEAM_SEGS];
uniform vec4 uBeamInfo;
uniform vec4 uBeamInfo2;
uniform vec4 uBeamEnd[2];
uniform vec4 uBeamSpot;
uniform vec3 uBeamColor;
uniform vec4 uBeamCap;    // (Run 18) the cap on a beam's light on a surface, metal's share, metal's hot spot
uniform vec4 uSkyPos[2];  // (Run 25) the sun and the moon: where, how far their light reaches (0: dark)
uniform vec4 uSkyCol[2];  // ...its color × strength (the moon's × its phase)
// the lanterns' warm light on a point p (normal n, toward the eye v):
// diffuse, plus a highlight added to spec (sharper for smaller rough)
vec3 lanternLight(vec3 p, vec3 n, vec3 v, float rough, inout vec3 spec) {
  vec3 sum = vec3(0.0);
  float sh = mix(90.0, 6.0, rough);
  for (int i = 0; i < LIGHT_SLOTS; i++) {
    vec4 lp = uLightPos[i];
    if (lp.w <= 0.0) continue;
    vec3 d = lp.xyz - p;
    float r2 = dot(d, d);
    float k = exp(-r2 / (lp.w * lp.w)) * (1.0 / (1.0 + r2 * 0.6) + 0.25);
    if (k < 0.002) continue;
    vec3 L = d * inversesqrt(max(r2, 1e-6));
    float ndl = max(dot(n, L), 0.0);
    sum += uLightCol[i].rgb * k * (0.12 + ndl);
    spec += uLightCol[i].rgb * k * pow(max(dot(n, normalize(L + v)), 0.0), sh) * ndl * (1.0 - rough * 0.7);
  }
  // (Run 25) the sun's and the moon's soft light from above Ring 2 (their own two slots), reaching far, never bright
  for (int i = 0; i < 2; i++) {
    vec4 sp = uSkyPos[i];
    if (sp.w <= 0.0) continue;
    vec3 d = sp.xyz - p;
    float r2 = dot(d, d);
    float k = exp(-r2 / (sp.w * sp.w));
    if (k < 0.002) continue;
    vec3 L = d * inversesqrt(max(r2, 1e-6));
    sum += uSkyCol[i].rgb * k * (0.25 + 0.75 * max(dot(n, L), 0.0));
  }
  return sum;
}
// the beams' red light on a surface (the nearest piece of either laser),
// and the red spot where each hits
vec3 beamLight(vec3 p, vec3 n) {
  if (uBeamInfo.z <= 0.0 && uBeamInfo2.z <= 0.0) return vec3(0.0);
  int n1 = int(uBeamInfo.x + 0.5);
  int n2 = int(uBeamInfo2.x + 0.5);
  float r = uBeamInfo.w;
  float best = 0.0;
  vec3 L = vec3(0.0, 1.0, 0.0);
  for (int i = 0; i < BEAM_SEGS; i++) {
    bool two = i >= BEAM_HALF;
    int j = two ? i - BEAM_HALF : i;
    if (j >= (two ? n2 : n1)) continue;
    vec4 s = uBeamSeg[i];
    vec2 ab = s.zw - s.xy;
    float t = clamp(dot(p.xz - s.xy, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
    vec3 c = vec3(s.x + ab.x * t, two ? uBeamInfo2.y : uBeamInfo.y, s.y + ab.y * t);
    vec3 d = c - p;
    float k = (two ? uBeamInfo2.z : uBeamInfo.z) * exp(-dot(d, d) / (r * r));
    if (k > best) { best = k; L = normalize(d + vec3(0.0, 1e-4, 0.0)); }
  }
  // (Run 18) capped: a tint by the beam, never a coat
  vec3 col = uBeamColor * min(best, uBeamCap.x) * (0.25 + 0.75 * max(dot(n, L), 0.0));
  for (int e = 0; e < 2; e++) {
    vec4 end = uBeamEnd[e];
    if (end.w <= 0.0) continue;
    vec3 q = p - end.xyz;
    col += mix(uBeamColor, vec3(1.0, 0.8, 0.6), 0.35) * end.w * exp(-dot(q, q) / (uBeamSpot.x * uBeamSpot.x));
  }
  return col;
}
// the soft red glow on the sand under the beams (they run 2 to 3 m up)
vec3 beamSand(vec3 p) {
  if (uBeamInfo.z <= 0.0 && uBeamInfo2.z <= 0.0) return vec3(0.0);
  int n1 = int(uBeamInfo.x + 0.5);
  int n2 = int(uBeamInfo2.x + 0.5);
  float best = 1e9;
  for (int i = 0; i < BEAM_SEGS; i++) {
    bool two = i >= BEAM_HALF;
    int j = two ? i - BEAM_HALF : i;
    if (j >= (two ? n2 : n1)) continue;
    vec4 s = uBeamSeg[i];
    vec2 ab = s.zw - s.xy;
    float t = clamp(dot(p.xz - s.xy, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
    vec2 d = p.xz - (s.xy + ab * t);
    best = min(best, dot(d, d));
  }
  float r = uBeamSpot.z;
  vec3 col = uBeamColor * uBeamSpot.y * (exp(-best / (r * r)) + 0.6 * exp(-best / (r * r * 0.08)));
  for (int e = 0; e < 2; e++) {
    vec4 end = uBeamEnd[e];
    if (end.w <= 0.0) continue;
    vec3 q = p - end.xyz;
    col += uBeamColor * end.w * 0.25 * exp(-dot(q, q) / 1.2);
  }
  return col;
}
`
