import config from '../game.config.js'
import { DISC } from '../sectors/geometry.js'
import { CAP_LEGS, PAD_SHIFT } from './ground.js'
import { CONTACT_SLOTS, CONTACT_SPOTS } from './drifts.js'

// (Run 18: moved here from Sand.jsx, so the Node tests can read them)
const num = (v) => Number(v).toFixed(4)

// THE SAND'S HEIGHT on the GPU (the same as world/ground.js, line by
// line): padAt, (Run 18) the hills and their caps under the beams, and
// duneAt (= ground.js groundAt). Shared by the sand and everything the GPU
// itself puts on it (the travelling scatter of rocks and sea grass,
// Furniture.jsx). Needs NOISE. The beam legs are baked in as constants
// (terrainLegs.js), as the pads are.
const H = config.world.sand.hills
const CP = config.world.sand.caps
const legVec = (l) => `vec4(${num(l[0])}, ${num(l[1])}, ${num(l[2])}, ${num(l[3])})`
const legCap = (l) => num(l[4] === 0 ? CP.loop : l[4] === 1 ? CP.branch : CP.finale)
export const SAND_HEIGHT = /* glsl */ `
uniform float uDunes;
// meters to the middle of this sector's pad (1e4 in the Gate's area); the same as world/ground.js padDist
float padDist(vec2 xz) {
  float r = length(xz);
  if (r < ${num(DISC.gateR)}) return 1e4;
  float k = min(${num(DISC.rings)} - 1.0, floor((r - ${num(DISC.gateR)}) / ${num(DISC.ringW)}));
  float rm = ${num(DISC.gateR)} + (k + 0.5) * ${num(DISC.ringW)};
  float n = floor(atan(xz.x, -xz.y) / ${num(DISC.sliceAngle)} + 0.5);
  float a = n * ${num(DISC.sliceAngle)};
  // Run 14: The Broken Program's pad (Ring 1 slice 8) is turned round Ring 1 (ground.js PAD_SHIFT)
  if (abs(k - ${num(PAD_SHIFT.k)}) < 0.5 && abs(mod(n + ${num(DISC.slices)}, ${num(DISC.slices)}) - ${num(PAD_SHIFT.slice)}) < 0.5) a += ${PAD_SHIFT.turn.toFixed(7)};
  return length(xz - vec2(sin(a), -cos(a)) * rm);
}
// 1 out on the plain sand, easing to 0 on the flat pad at every sector's
// middle (where its puzzle stands); the same as world/ground.js padAt
float padAt(vec2 xz) {
  return smoothstep(${num(config.world.sand.padRadius)}, ${num(config.world.sand.padRadius + config.world.sand.padEase)}, padDist(xz));
}
// (Run 18) the hills: rolling hills and dunes between the pads (ground.js hillsAt)
float hillsAt(vec2 xz) {
  float a = fbmN(xz * ${num(H.scale)} + vec2(31.7, -12.3), 3);
  float roll = smoothstep(${num(H.shape[0])}, ${num(H.shape[1])}, a);
  float w = fbmN(xz * ${num(H.duneWarpScale)} + 7.7, 2) * ${num(H.duneWarp)};
  float c = 0.5 + 0.5 * sin(dot(xz, vec2(${num(H.duneDir[0])}, ${num(H.duneDir[1])})) * ${num(H.duneScale)} + w);
  float dune = c * c;
  float shape = ${num(1 - H.duneShare)} * roll + ${num(H.duneShare)} * dune * (0.4 + 0.6 * roll);
  float gate = smoothstep(${num(DISC.gateR)}, ${num(DISC.gateR + H.gateEase)}, length(xz));
  float pad = smoothstep(${num(config.world.sand.padRadius + H.padFrom)}, ${num(config.world.sand.padRadius + H.padFrom + H.padEase)}, padDist(xz));
  return ${num(H.height)} * shape * gate * pad;
}
// (Run 18) how high the sand may rise here: low under every beam leg (ground.js capAt)
#define CAP_LEGS ${CAP_LEGS.length}
const vec4 LEG[CAP_LEGS] = vec4[CAP_LEGS](${CAP_LEGS.map(legVec).join(', ')});
const float LEG_CAP[CAP_LEGS] = float[CAP_LEGS](${CAP_LEGS.map(legCap).join(', ')});
float capAt(vec2 xz) {
  float cap = ${num(CP.free)};
  for (int i = 0; i < CAP_LEGS; i++) {
    vec4 l = LEG[i];
    vec2 ab = l.zw - l.xy;
    float t = clamp(dot(xz - l.xy, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
    float d = length(xz - (l.xy + ab * t));
    cap = min(cap, LEG_CAP[i] + (${num(CP.free)} - LEG_CAP[i]) * smoothstep(${num(CP.near)}, ${num(CP.near + CP.ease)}, d));
  }
  return cap;
}
float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
// the sand's height with its cap already worked out (so a slope reads it once)
float groundWith(vec2 xz, float cap) {
  float mounds = (fbmN(xz * 0.045, 3) - 0.5) * 2.0 * uDunes * smoothstep(${config.world.sand.dunesFrom.toFixed(2)}, ${config.world.sand.dunesTo.toFixed(2)}, length(xz)) * padAt(xz);
  return smin(mounds + hillsAt(xz), cap, min(${num(CP.soft)}, cap * 0.5));
}
// the sand's height: the slow mounds, the hills, flat around the Gate (so
// the column stands cleanly where you land) and on the puzzle pads, low
// under the beams; the same as world/ground.js groundAt
float duneAt(vec2 xz) {
  return groundWith(xz, capAt(xz));
}
`

// (Run 18) THE DRIFTS AND THE CONTACT SHADOWS on the GPU (the same as
// world/drifts.js: footDistance, driftProfile, driftAt), from the nearest
// footprints' fixed slots, and the crystal clusters' soft spots.
export const CONTACT = /* glsl */ `
#define FOOT_SLOTS ${CONTACT_SLOTS}
#define SPOT_SLOTS ${CONTACT_SPOTS}
uniform vec4 uFootA[FOOT_SLOTS]; // x, z, turn, corner radius
uniform vec4 uFootB[FOOT_SLOTS]; // half width, half depth, drift height (0: empty), shadow
uniform vec4 uSpots[SPOT_SLOTS]; // a crystal cluster's spot: x, z, radius, strength
uniform vec4 uContactK;          // the skirt's width, how dark a shadow, how far it reaches, how far it leans from the light
uniform vec2 uContactN;          // (Run 21) the pixel's shadows take only this many nearest footprints and crystal spots (the quality: 0 = all)
float footDist(int i, vec2 p) {
  vec4 A = uFootA[i];
  vec4 B = uFootB[i];
  vec2 d = p - A.xy;
  float c = cos(A.z);
  float s = sin(A.z);
  vec2 l = abs(vec2(d.x * c - d.y * s, d.x * s + d.y * c)) - (B.xy - A.w);
  return length(max(l, 0.0)) + min(max(l.x, l.y), 0.0) - A.w;
}
float driftProfile(float d, float h) {
  if (d <= 0.0) return h;
  if (d >= uContactK.x) return 0.0;
  float t = d / uContactK.x;
  float q = 1.0 - t * t * (3.0 - 2.0 * t);
  return h * q * q;
}
float driftAt(vec2 p) {
  float h = 0.0;
  for (int i = 0; i < FOOT_SLOTS; i++) {
    vec4 B = uFootB[i];
    if (B.z <= 0.0) continue;
    vec2 d = p - uFootA[i].xy;
    float reach = max(B.x, B.y) + uContactK.x;
    if (dot(d, d) > reach * reach) continue;
    h = max(h, driftProfile(footDist(i, p), B.z));
  }
  return h;
}
// how much darker the sand is here (0..1): under and round each footprint,
// leaning away from the light above; and round the crystal clusters
float contactShade(vec2 p) {
  vec2 toLight = normalize(vec2(0.25, 0.35)) * uContactK.w;
  float k = 0.0;
  for (int i = 0; i < FOOT_SLOTS; i++) {
    if (uContactN.x > 0.5 && float(i) >= uContactN.x) break; // (the slots are nearest first)
    vec4 B = uFootB[i];
    if (B.w <= 0.0) continue;
    vec2 d = p - uFootA[i].xy;
    float reach = max(B.x, B.y) + uContactK.z + uContactK.w;
    if (dot(d, d) > reach * reach) continue;
    float under = 1.0 - smoothstep(-0.25, uContactK.z, footDist(i, p));
    float lean = 1.0 - smoothstep(-0.25, uContactK.z * 1.3, footDist(i, p + toLight));
    k = max(k, B.w * max(under, lean * 0.75));
  }
  k *= uContactK.y;
  for (int j = 0; j < SPOT_SLOTS; j++) {
    if (uContactN.y > 0.5 && float(j) >= uContactN.y) break;
    vec4 S = uSpots[j];
    if (S.w <= 0.0) continue;
    float d = length(p - S.xy) / S.z;
    k = max(k, S.w * exp(-d * d * 2.5));
  }
  return k;
}
`
