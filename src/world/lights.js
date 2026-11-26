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
//  • THE BEAM: the laser's straight pieces (uBeamSeg, at most
//    beam.maxBounces), its height and strength (uBeamInfo), and the point it
//    hits (uBeamEnd). The machines, the mirrors and the sand read them: red
//    light by distance to the beam, a soft red glow on the sand under it, a
//    red spot where it hits.
// The uniform values are plain typed arrays (three.js takes them as they
// are), shared by every material that spreads LIGHT_UNIFORMS.

export const LIGHT_SLOTS = config.lantern.slots
export const BEAM_SEGS = config.beam.maxBounces

const hex = (h) => {
  const n = parseInt(h.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

export const LIGHT_UNIFORMS = {
  uLightPos: { value: new Float32Array(LIGHT_SLOTS * 4) }, // x, y, z, reach (0 = dark)
  uLightCol: { value: new Float32Array(LIGHT_SLOTS * 4) }, // r, g, b (color × strength × flicker), unused
  uBeamSeg: { value: new Float32Array(BEAM_SEGS * 4) }, // ax, az, bx, bz (meters)
  uBeamInfo: { value: new Float32Array(4) }, // pieces in use, height (m), strength (0 = off), reach (m)
  uBeamEnd: { value: new Float32Array(4) }, // where it hits: x, y, z, the spot's strength (0 = none)
  uBeamSpot: { value: new Float32Array([config.beam.spotReach, config.beam.sandGlow, config.beam.sandReach, 0]) }, // spot reach, sand glow, sand reach
  uBeamColor: { value: new Float32Array(hex(config.beam.color)) },
}

// ── LANTERNS ────────────────────────────────────────────────────────────
// The lights: { x, y, z, r, g, b (color × strength), reach, phase, on, d2 }.
// Every number field starts as a fraction (kept as a double in place).
export const lanterns = { list: [], taken: new Uint8Array(256), now: 0.5, camX: 0.5, camZ: 0.5 }

export function makeLight({ x = 0, y = 0, z = 0, color = config.lantern.color, strength = config.lantern.strength, reach = config.lantern.reach, phase = 0, on = false }) {
  const c = hex(color)
  const l = { x: 0.5, y: 0.5, z: 0.5, r: 0.5, g: 0.5, b: 0.5, reach: 0.5, phase: 0.5, on, d2: 0.5 }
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
function flickerOf(l, t) {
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

// ── THE BEAM ────────────────────────────────────────────────────────────
// Writes a trace (beam/beam.js) into the beam uniforms: its pieces, its
// height, and the point it ends on (a red spot there, unless it left the
// disc). `on` false darkens it all.
export function writeBeam(trace, on, u = LIGHT_UNIFORMS) {
  const B = config.beam
  const seg = u.uBeamSeg.value
  const info = u.uBeamInfo.value
  const end = u.uBeamEnd.value
  const n = on ? Math.min(trace.n, BEAM_SEGS) : 0
  for (let i = 0; i < n; i++) {
    const s = trace.segs[i]
    seg[i * 4] = s.ax
    seg[i * 4 + 1] = s.az
    seg[i * 4 + 2] = s.bx
    seg[i * 4 + 3] = s.bz
  }
  info[0] = n
  info[1] = trace.y
  info[2] = n > 0 ? B.lightStrength : 0
  info[3] = B.lightReach
  if (n > 0 && trace.endKind !== 'edge') {
    const s = trace.segs[n - 1]
    end[0] = s.bx
    end[1] = trace.y
    end[2] = s.bz
    end[3] = B.spotStrength
  } else end[3] = 0
}

// The GLSL side: the uniforms and the light functions (spread LIGHT_UNIFORMS
// into the material's uniforms).
export const LIGHTS = /* glsl */ `
#define LIGHT_SLOTS ${LIGHT_SLOTS}
#define BEAM_SEGS ${BEAM_SEGS}
uniform vec4 uLightPos[LIGHT_SLOTS];
uniform vec4 uLightCol[LIGHT_SLOTS];
uniform vec4 uBeamSeg[BEAM_SEGS];
uniform vec4 uBeamInfo;
uniform vec4 uBeamEnd;
uniform vec4 uBeamSpot;
uniform vec3 uBeamColor;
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
  return sum;
}
// how near p is to the beam (0..1), and the nearest point on it (into q)
float beamNear(vec3 p, out vec3 q) {
  float best = 1e9;
  q = vec3(0.0, -1e3, 0.0);
  int n = int(uBeamInfo.x + 0.5);
  for (int i = 0; i < BEAM_SEGS; i++) {
    if (i >= n) break;
    vec4 s = uBeamSeg[i];
    vec2 ab = s.zw - s.xy;
    float t = clamp(dot(p.xz - s.xy, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
    vec3 c = vec3(s.x + ab.x * t, uBeamInfo.y, s.y + ab.y * t);
    vec3 d = p - c;
    float dd = dot(d, d);
    if (dd < best) { best = dd; q = c; }
  }
  return best;
}
// the beam's red light on a surface (and the red spot where it hits)
vec3 beamLight(vec3 p, vec3 n) {
  if (uBeamInfo.z <= 0.0) return vec3(0.0);
  vec3 q;
  float d2 = beamNear(p, q);
  float r = uBeamInfo.w;
  vec3 L = normalize(q - p + vec3(0.0, 1e-4, 0.0));
  vec3 col = uBeamColor * uBeamInfo.z * exp(-d2 / (r * r)) * (0.25 + 0.75 * max(dot(n, L), 0.0));
  if (uBeamEnd.w > 0.0) {
    vec3 e = p - uBeamEnd.xyz;
    col += mix(uBeamColor, vec3(1.0, 0.8, 0.6), 0.35) * uBeamEnd.w * exp(-dot(e, e) / (uBeamSpot.x * uBeamSpot.x));
  }
  return col;
}
// the soft red glow on the sand under the beam (the beam is about 2 m up)
vec3 beamSand(vec3 p) {
  if (uBeamInfo.z <= 0.0) return vec3(0.0);
  float best = 1e9;
  int n = int(uBeamInfo.x + 0.5);
  for (int i = 0; i < BEAM_SEGS; i++) {
    if (i >= n) break;
    vec4 s = uBeamSeg[i];
    vec2 ab = s.zw - s.xy;
    float t = clamp(dot(p.xz - s.xy, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
    vec2 d = p.xz - (s.xy + ab * t);
    best = min(best, dot(d, d));
  }
  float r = uBeamSpot.z;
  vec3 col = uBeamColor * uBeamSpot.y * (exp(-best / (r * r)) + 0.6 * exp(-best / (r * r * 0.08)));
  if (uBeamEnd.w > 0.0) {
    vec3 e = p - uBeamEnd.xyz;
    col += uBeamColor * uBeamEnd.w * 0.25 * exp(-dot(e, e) / 1.2);
  }
  return col;
}
`
