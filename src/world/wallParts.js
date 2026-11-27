import { AdditiveBlending, BufferAttribute, BufferGeometry, CircleGeometry, Color, CylinderGeometry, ShaderMaterial } from 'three'
import config from '../game.config.js'
import { FENCED, fenceAt } from '../levels/gates/fences.js'
import { wallPlan } from '../levels/gates/walls.js'
import { PART, tag } from './switchboardParts.js'
import { asPiece, finish } from './act2Parts.js'
import { WATER } from './shaders.js'
import { LIGHT_UNIFORMS } from './lights.js'

// (Run 22) THE WALLS OF LIGHT, in 3D (levels/gates/walls.js the plan):
//  • ONE additive draw for every wall (a shared seam drawn once): thin soft
//    vertical rays standing on the seams, brightest at their foot, fading
//    softly to nothing at their tops and along their edges, a slow shimmer
//    running along the wall, each ray breathing slowly on its own, in its
//    act's lamp color; they see the fog thinner (wall.fogLeft), so a far
//    wall reads as a soft band of light. Never a slab: a ray is thin up
//    close, gone within wall.near[0] of your eyes and fading in by
//    near[1]; far off it is never thinner than wall.farPixels, its light
//    spread over that width (never brighter), so far rays merge into one
//    soft band. Its brightness is capped (wall.strength). A small soft glow
//    on every stud's top is part of the same draw. Its sector opening, a
//    wall rises out of the sand; solved, its light drains down into the
//    sand in a ripple running both ways from the gate machine (uWall: each
//    fence's rise, the drain's front, up); a ray of no light is collapsed
//    in its vertex shader (no pixels).
//  • ONE pieces draw (the machine family's look) for every stud: small
//    flush brass emitter studs along the seams, a hand's height at most;
//    each owner set's studs a pieces slot: they rise with their wall and
//    sink into the sand after it drains.
// Nothing compiles or uploads after the start (both are drawn at the warm up).

export const FENCES = 8 // the wall shader's fence slots (FENCED: 7; fixed: a change recompiles)

const WALL_VERT = /* glsl */ `
#define FENCES ${FENCES}
attribute vec3 aBase;   // the ray's foot on the seam (a stud's top)
attribute vec4 aRay;    // along the seam (m: the shimmer), its seed, its height (m), its half width up close (m)
attribute vec2 aCorner; // across (−1..1), up (0..1) (a stud's glow: its square's x and z)
attribute vec2 aDir;    // the seam's direction (x, z)
attribute vec2 aOwn;    // its walls (fence slots; −1: none)
attribute vec2 aRip;    // its place in each wall's drain ripple (0 at the gate machine .. 1)
attribute float aKind;  // 0 a ray, 1 a stud's glow
uniform vec4 uWall[FENCES]; // each wall: its rise (0..1), its drain's front (0 shut), up (1), unused
uniform vec3 uLamp[FENCES];
uniform float uWorldTime;
uniform float uStrength;
uniform vec2 uNear;
uniform float uRange;
uniform float uSpread;  // far off a ray is never thinner than this (radians: pixels × a pixel's angle)
uniform float uSoft;
uniform float uFlare;
uniform vec3 uShimmer;  // share, speed (radians a second), scale (radians a meter)
uniform float uBreath;
uniform float uStudGlow;
varying vec2 vUV;
varying vec3 vWorld;
varying vec3 vColor;
varying float vK;
varying float vKind;
float wallLevel(float i, float rip, inout float flare) {
  if (i < -0.5) return 0.0;
  vec4 W = uWall[int(i + 0.5)];
  if (W.z < 0.5) return 0.0;
  float lv = W.y <= 0.0 ? 1.0 : clamp((rip - W.y + uSoft) / uSoft, 0.0, 1.0);
  if (W.y > 0.0 && W.y < 1.0 + uSoft) { float q = (rip - W.y) / uSoft; flare = max(flare, exp(-q * q)); }
  return W.x * lv * lv * (3.0 - 2.0 * lv);
}
void main() {
  float flare = 0.0;
  float la = wallLevel(aOwn.x, aRip.x, flare);
  float lb = wallLevel(aOwn.y, aRip.y, flare);
  float lv = max(la, lb);
  float d = distance(cameraPosition.xz, aBase.xz);
  float nearK = smoothstep(uNear.x, uNear.y, d);
  float farK = 1.0 - smoothstep(uRange * 0.85, uRange, d);
  float k = lv * farK * (aKind > 0.5 ? 1.0 : nearK);
  if (k < 0.002) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // no light here: no pixels
    vUV = vec2(0.0); vWorld = vec3(0.0); vColor = vec3(0.0); vK = 0.0; vKind = 0.0;
    return;
  }
  vec3 cA = uLamp[int(max(aOwn.x, 0.0) + 0.5)];
  vec3 cB = uLamp[int(max(aOwn.y, 0.0) + 0.5)];
  vColor = (cA * la + cB * lb) / max(1e-4, la + lb);
  vec3 wp;
  float energy = 1.0;
  if (aKind < 0.5) {
    float w = max(aRay.w, d * uSpread); // far off its light spreads (never brighter: energy)
    energy = aRay.w / w;
    wp = aBase + vec3(aDir.x, 0.0, aDir.y) * aCorner.x * w + vec3(0.0, -0.03 + aCorner.y * (aRay.z * lv + 0.03), 0.0);
  } else {
    wp = aBase + vec3(aCorner.x, 0.0, aCorner.y) * aRay.w + vec3(0.0, 0.003, 0.0);
  }
  float breath = 1.0 + uBreath * sin(uWorldTime * (0.9 + aRay.y * 1.2) + aRay.y * 40.0);
  float sh = 1.0 - uShimmer.x + uShimmer.x * (0.5 + 0.5 * sin(aRay.x * uShimmer.z - uWorldTime * uShimmer.y));
  vK = uStrength * energy * k * breath * sh * (1.0 + uFlare * flare) * (aKind > 0.5 ? uStudGlow : 1.0);
  vUV = aCorner;
  vKind = aKind;
  vWorld = wp;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}
`
const WALL_FRAG = /* glsl */ `
uniform float uFogLeft;
varying vec2 vUV;
varying vec3 vWorld;
varying vec3 vColor;
varying float vK;
varying float vKind;
${WATER}
void main() {
  if (vK <= 0.0) discard;
  float a;
  if (vKind < 0.5) {
    float x = 1.0 - vUV.x * vUV.x;
    float v = clamp(vUV.y, 0.0, 1.0);
    a = x * x * pow(1.0 - v, 1.7) * smoothstep(0.0, 0.05, v + 0.02); // soft at its edges and its top, brightest at its foot
  } else {
    float r = clamp(1.0 - length(vUV), 0.0, 1.0);
    a = r * r; // a stud's soft glow, fading to nothing at its rim
  }
  float f = uFogDensity * uFogLeft * length(vWorld - cameraPosition);
  gl_FragColor = vec4(vColor * vK * a * exp(-f * f), 1.0);
}
`

export function wallMaterial(water) {
  const A = config.fences.wall
  const lamps = Array.from({ length: FENCES }, (_, i) => new Color(i < FENCED.length ? fenceAt(FENCED[i]).lamp : '#000000'))
  return new ShaderMaterial({
    name: 'the walls of light',
    uniforms: {
      ...water,
      uWorldTime: LIGHT_UNIFORMS.uWorldTime,
      uWall: { value: new Float32Array(FENCES * 4) },
      uLamp: { value: lamps },
      uStrength: { value: A.strength },
      uNear: { value: A.near },
      uRange: { value: A.range },
      uSpread: { value: A.farPixels * A.pixelAngle },
      uSoft: { value: A.drainSoft },
      uFlare: { value: A.flare },
      uShimmer: { value: [A.shimmer, A.shimmerSpeed, A.shimmerScale] },
      uBreath: { value: A.rayBreath },
      uStudGlow: { value: config.fences.studs.glow },
      uFogLeft: { value: A.fogLeft },
    },
    vertexShader: WALL_VERT,
    fragmentShader: WALL_FRAG,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })
}

// THE WALLS' LIGHT: every ray a quad standing on the seam, every stud's glow a little flat square (world space)
export function buildWalls(plan = wallPlan()) {
  const S = config.fences.studs
  const A = config.fences.wall
  const n = plan.rays.length + plan.studs.length
  const pos = new Float32Array(n * 12)
  const base = new Float32Array(n * 12)
  const ray = new Float32Array(n * 16)
  const corner = new Float32Array(n * 8)
  const dir = new Float32Array(n * 8)
  const own = new Float32Array(n * 8)
  const rip = new Float32Array(n * 8)
  const kind = new Float32Array(n * 4)
  const index = new Uint32Array(n * 6)
  let q = 0
  const put = (bx, by, bz, cs, r4, dx, dz, o, rp, kd, at) => {
    for (let c = 0; c < 4; c++) {
      const v = q * 4 + c
      const [cx, cy] = cs[c]
      base.set([bx, by, bz], v * 3)
      ray.set(r4, v * 4)
      corner.set([cx, cy], v * 2)
      dir.set([dx, dz], v * 2)
      own.set(o, v * 2)
      rip.set(rp, v * 2)
      kind[v] = kd
      pos.set(at(cx, cy), v * 3)
    }
    index.set([q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3], q * 6)
    q++
  }
  for (const r of plan.rays) {
    put(r.x, r.y, r.z, [[-1, 0], [1, 0], [1, 1], [-1, 1]], [r.u, r.seed, r.h, A.rayWidth], r.tx, r.tz, r.own, r.rip, 0, (cx, cy) => [r.x + r.tx * cx * A.rayWidth, r.y - 0.03 + cy * (r.h + 0.03), r.z + r.tz * cx * A.rayWidth])
  }
  const g = S.radius * 2.6
  for (const s of plan.studs) {
    const y = s.y + S.height
    put(s.x, y, s.z, [[-1, -1], [-1, 1], [1, 1], [1, -1]], [0, s.seed, 0, g], 1, 0, s.own, s.rip, 1, (cx, cy) => [s.x + cx * g, y + 0.003, s.z + cy * g])
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(pos, 3))
  geo.setAttribute('aBase', new BufferAttribute(base, 3))
  geo.setAttribute('aRay', new BufferAttribute(ray, 4))
  geo.setAttribute('aCorner', new BufferAttribute(corner, 2))
  geo.setAttribute('aDir', new BufferAttribute(dir, 2))
  geo.setAttribute('aOwn', new BufferAttribute(own, 2))
  geo.setAttribute('aRip', new BufferAttribute(rip, 2))
  geo.setAttribute('aKind', new BufferAttribute(kind, 1))
  geo.setIndex(new BufferAttribute(index, 1))
  geo.computeBoundingSphere()
  return geo
}

// THE STUDS: small flush brass cups in the sand, a polished brass top; each slot's studs slide down together
export function buildStuds(plan = wallPlan()) {
  const S = config.fences.studs
  const parts = []
  for (const s of plan.studs) {
    const top = s.y + S.height
    const deep = S.height + S.sink + 0.02
    const side = tag(new CylinderGeometry(S.radius, S.radius * 1.25, deep, 6, 1, true).translate(s.x, top - deep / 2, s.z), PART.brass)
    const cap = tag(new CircleGeometry(S.radius * 0.95, 6).rotateX(-Math.PI / 2).translate(s.x, top, s.z), PART.polished)
    parts.push(...asPiece([side, cap], s.slot, { slide: [0, 1, 0] }))
  }
  return finish(parts)
}

export const SHADERS = [{ name: 'the walls of light', vertexShader: WALL_VERT, fragmentShader: WALL_FRAG }]
