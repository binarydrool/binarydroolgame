import { AdditiveBlending, BufferAttribute, BufferGeometry, CircleGeometry, Color, CylinderGeometry, ShaderMaterial } from 'three'
import config from '../game.config.js'
import { FENCED, fenceAt } from '../levels/gates/fences.js'
import { wallPlan } from '../levels/gates/walls.js'
import { PART, tag } from './switchboardParts.js'
import { asPiece, finish } from './act2Parts.js'
import { WATER } from './shaders.js'
import { LIGHT_UNIFORMS } from './lights.js'

// (Run 22) THE WALLS OF LIGHT, in 3D (levels/gates/walls.js the plan).
// (Run 25) Each wall is ONE thin continuous sheet of light standing on its
// seams, 1.8 m tall (fences.top), in its act's lamp color, translucent:
//  • ONE additive draw for every wall (a shared seam drawn once), one tiny
//    shader, no textures: the sheet (brightest at its foot and along a thin
//    line at its top edge, faint in between; slow streaks of light flowing
//    up through it; a soft ripple running along it), a glowing line on the
//    sand at its foot, and a small soft glow on every stud's top. Up close
//    its body fades (wall.near: never a solid slab beside you); far off the
//    top line never gets thinner than about a pixel and a half (its light
//    spread, never brighter). It sees the fog thinner (wall.fogLeft), so a
//    far wall reads as a soft band. Solved, its light drains down into the
//    sand in a ripple running both ways from the gate machine (uWall: each
//    fence's rise, the drain's front, up, near: a wall wholly out of range
//    is collapsed in the vertex shader, no pixels).
//  • ONE pieces draw (the machine family's look) for every stud: small
//    flush brass emitter studs along the seams, a hand's height at most;
//    each owner set's studs a pieces slot: they sink into the sand after
//    their wall drains.
// Nothing compiles or uploads after the start (both are drawn at the warm up).

export const FENCES = 8 // the wall shader's fence slots (FENCED: 7; fixed: a change recompiles)

const WALL_VERT = /* glsl */ `
#define FENCES ${FENCES}
attribute vec3 aBase;   // the sheet's foot on the seam (a stud's top)
attribute vec4 aCol;    // along the seams (m: the streaks, the ripple), its seed, its height (m), unused
attribute vec2 aCorner; // across (−1..1: the foot line, a stud's glow), up (0..1: the sheet)
attribute vec2 aDir;    // the seam's direction (x, z)
attribute vec2 aOwn;    // its walls (fence slots; −1: none)
attribute vec2 aRip;    // its place in each wall's drain ripple (0 at the gate machine .. 1)
attribute float aKind;  // 0 the sheet, 1 a stud's glow, 2 the line on the sand
uniform vec4 uWall[FENCES]; // each wall: its rise (0..1), its drain's front (0 shut), up (1), near (1: within range)
uniform vec3 uLamp[FENCES];
uniform float uSoft;
uniform float uFlare;
varying vec3 vUV;       // across, up, along (m)
varying vec3 vWorld;
varying vec3 vColor;
varying float vK;
varying float vKind;
varying float vH;
varying float vSeed;
float wallLevel(float i, float rip, inout float flare) {
  if (i < -0.5) return 0.0;
  vec4 W = uWall[int(i + 0.5)];
  if (W.z < 0.5 || W.w < 0.5) return 0.0;
  float lv = W.y <= 0.0 ? 1.0 : clamp((rip - W.y + uSoft) / uSoft, 0.0, 1.0);
  if (W.y > 0.0 && W.y < 1.0 + uSoft) { float q = (rip - W.y) / uSoft; flare = max(flare, exp(-q * q)); }
  return W.x * lv * lv * (3.0 - 2.0 * lv);
}
void main() {
  float flare = 0.0;
  float la = wallLevel(aOwn.x, aRip.x, flare);
  float lb = wallLevel(aOwn.y, aRip.y, flare);
  float lv = max(la, lb);
  if (lv < 0.002) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // no light here: no pixels
    vUV = vec3(0.0); vWorld = vec3(0.0); vColor = vec3(0.0); vK = 0.0; vKind = 0.0; vH = 0.0; vSeed = 0.0;
    return;
  }
  vec3 cA = uLamp[int(max(aOwn.x, 0.0) + 0.5)];
  vec3 cB = uLamp[int(max(aOwn.y, 0.0) + 0.5)];
  vColor = (cA * la + cB * lb) / max(1e-4, la + lb);
  vec3 wp;
  vec3 across = vec3(-aDir.y, 0.0, aDir.x);
  if (aKind < 0.5) {
    // the sheet: it sinks into the sand as it drains (its top edge going down with it)
    wp = aBase + vec3(0.0, -0.03 + aCorner.y * (aCol.z * lv + 0.03), 0.0);
  } else if (aKind < 1.5) {
    wp = aBase + vec3(aCorner.x, 0.0, aCorner.y) * aCol.w + vec3(0.0, 0.003, 0.0);
  } else {
    wp = aBase + across * aCorner.x * aCol.w + vec3(0.0, 0.012, 0.0);
  }
  vK = lv * (1.0 + uFlare * flare);
  vUV = vec3(aCorner, aCol.x);
  vKind = aKind;
  vH = aCol.z * lv;
  vSeed = aCol.y;
  vWorld = wp;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}
`
const WALL_FRAG = /* glsl */ `
uniform float uWorldTime;
uniform float uStrength;
uniform float uStudGlow;
uniform float uFogLeft;
uniform vec4 uSheet;   // body, foot, foot rise, edge
uniform vec4 uEdge;    // edge width (share), streaks, streak every (m), streak rise (m/s)
uniform vec4 uFlow;    // streak length (share), ripple, ripple speed (m/s), ripple every (m)
uniform vec4 uNearK;   // near from, near to (m), near dim, the line on the sand
uniform float uPixel;  // one pixel's angle (radians)
varying vec3 vUV;
varying vec3 vWorld;
varying vec3 vColor;
varying float vK;
varying float vKind;
varying float vH;
varying float vSeed;
${WATER}
float hash1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
void main() {
  if (vK <= 0.0) discard;
  float d = length(vWorld - cameraPosition);
  float a;
  if (vKind < 0.5) {
    float v = clamp(vUV.y, 0.0, 1.0);
    float u = vUV.z;
    float near = mix(uNearK.z, 1.0, smoothstep(uNearK.x, uNearK.y, d));
    // its glow rising from the sand
    float fr = clamp(v / max(1e-3, uSheet.z), 0.0, 1.0);
    float foot = uSheet.y * (1.0 - fr) * (1.0 - fr);
    // the thin bright line along its top edge (never thinner than about 1.5 pixels: its light spread, never brighter)
    float ew = uEdge.x;
    float ewPx = 1.5 * d * uPixel / max(0.05, vH);
    float ewE = max(ew, ewPx);
    float eq = (1.0 - v) / ewE;
    float edge = uSheet.w * exp(-eq * eq) * (ew / ewE);
    // slow streaks of light flowing up through it: one a cell along the seam, each its own place, pace and phase
    float cell = floor(u / uEdge.z);
    float h1 = hash1(cell + 17.0);
    float h2 = hash1(cell * 1.7 + 3.0);
    float cx = (cell + 0.5 + (h1 - 0.5) * 0.7) * uEdge.z;
    float sw = max(0.035, d * uPixel * 1.2);
    float ac = (u - cx) / sw;
    float acr = exp(-ac * ac) * (0.035 / sw);
    float H = max(0.05, vH);
    float head = fract(uWorldTime * uEdge.w * (0.7 + 0.6 * h2) / H + h2) * (1.0 + uFlow.x);
    float y = v;
    float tail = clamp((y - (head - uFlow.x)) / uFlow.x, 0.0, 1.0) * step(y, head);
    float streak = uEdge.y * acr * tail * tail * smoothstep(0.0, 0.12, y) * (1.0 - smoothstep(0.88, 1.0, y));
    // a soft ripple running along it
    float rp = 1.0 - uFlow.y + uFlow.y * (0.5 + 0.5 * sin((u - uWorldTime * uFlow.z) * 6.2832 / uFlow.w));
    a = (foot + edge + (uSheet.x + streak) * near) * rp;
  } else if (vKind < 1.5) {
    float r = clamp(1.0 - length(vUV.xy), 0.0, 1.0);
    a = r * r * uStudGlow; // a stud's soft glow, fading to nothing at its rim
  } else {
    float x = 1.0 - abs(vUV.x);
    a = uNearK.w * x * x; // the glowing line on the sand at its foot
  }
  // (Run 25) the same fog everything sees (the banks too), thinner (uFogLeft)
  gl_FragColor = vec4(vColor * uStrength * vK * a * exp(-fogTau(d, fogB(vWorld), uFogLeft)), 1.0);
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
      uSoft: { value: A.drainSoft },
      uFlare: { value: A.flare },
      uStudGlow: { value: config.fences.studs.glow },
      uFogLeft: { value: A.fogLeft },
      uSheet: { value: [A.body, A.foot, A.footRise, A.edge] },
      uEdge: { value: [A.edgeWidth, A.streaks, A.streakEvery, A.streakRise] },
      uFlow: { value: [A.streakLength, A.ripple, A.rippleSpeed, A.rippleEvery] },
      uNearK: { value: [A.near[0], A.near[1], A.nearDim, A.line] },
      uPixel: { value: config.fences.wall.pixelAngle },
    },
    vertexShader: WALL_VERT,
    fragmentShader: WALL_FRAG,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })
}

// THE WALLS' LIGHT: the sheet's quads between neighbouring columns, the foot line's flat strip under them, every stud's glow a little flat square (world space)
export function buildWalls(plan = wallPlan()) {
  const S = config.fences.studs
  const A = config.fences.wall
  const n = plan.quads.length * 2 + plan.studs.length
  const pos = new Float32Array(n * 12)
  const base = new Float32Array(n * 12)
  const col = new Float32Array(n * 16)
  const corner = new Float32Array(n * 8)
  const dir = new Float32Array(n * 8)
  const own = new Float32Array(n * 8)
  const rip = new Float32Array(n * 8)
  const kind = new Float32Array(n * 4)
  const index = new Uint32Array(n * 6)
  let q = 0
  // one quad: its 4 corners, each from its own column (c), at (across, up)
  const put = (cs, kd, w) => {
    for (let k = 0; k < 4; k++) {
      const v = q * 4 + k
      const [c, cx, cy] = cs[k]
      base.set([c.x, c.y, c.z], v * 3)
      col.set([c.u, c.seed, c.h, w], v * 4)
      corner.set([cx, cy], v * 2)
      dir.set([c.tx, c.tz], v * 2)
      own.set(c.own, v * 2)
      rip.set(c.rip, v * 2)
      kind[v] = kd
      pos.set(kd === 0 ? [c.x, c.y + cy * c.h, c.z] : kd === 1 ? [c.x + cx * w, c.y + 0.003, c.z + cy * w] : [c.x - c.tz * cx * w, c.y + 0.012, c.z + c.tx * cx * w], v * 3)
    }
    index.set([q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3], q * 6)
    q++
  }
  for (const [ia, ib] of plan.quads) {
    const a = plan.cols[ia]
    const b = plan.cols[ib]
    put([[a, 0, 0], [b, 0, 0], [b, 0, 1], [a, 0, 1]], 0, 0) // the sheet
    put([[a, -1, 0], [b, -1, 0], [b, 1, 0], [a, 1, 0]], 2, A.lineWidth) // the line on the sand
  }
  const g = S.radius * 2.6
  for (const s of plan.studs) {
    const c = { x: s.x, y: s.y + S.height, z: s.z, u: 0, seed: s.seed, h: 0, tx: 1, tz: 0, own: s.own, rip: s.rip }
    put([[c, -1, -1], [c, -1, 1], [c, 1, 1], [c, 1, -1]], 1, g)
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(pos, 3))
  geo.setAttribute('aBase', new BufferAttribute(base, 3))
  geo.setAttribute('aCol', new BufferAttribute(col, 4))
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
