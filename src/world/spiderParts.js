import { AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, Bone, Color, CylinderGeometry, ShaderMaterial, SphereGeometry, TorusGeometry, Uint16BufferAttribute, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import config from '../game.config.js'
import { PART, tag } from './switchboardParts.js'
import { BONE, LEGS, SPIDER_BONES, legRest, restAngles } from './spider.js'
import { WATER } from './shaders.js'

// (Run 22) THE SPIDER ROBOT'S SHAPE: ONE SkinnedMesh on a skeleton built in
// code (spider.js: a root, its body, its head, and each of its 8 legs' hip
// drum, upper and lower leg), drawn by the machine family's skinned look
// (switchboardMaterials.js skinnedMaterial: compiled under the black, its
// bone texture uploaded at the warm up). Modern and futuristic against the
// steampunk: dark gunmetal armored plates (PART.gunmetal: fine panel lines,
// worn bright edges), a flattened hull with a raised spine of plates and a
// rear pod with vents, 8 jointed legs with joint drums at the hip and the
// knee and a hydraulic piston along each upper leg, a head cluster of
// camera lenses (one big, five small: PART.lens, a cold blue glint in
// each), and a small laser emitter on top. About 1.2 m tall, 2.4 m across.
// Facing +z, standing on y = 0. Every piece rides one bone (weight 1).
// THE LASER: a thin red line from the emitter to the sand ahead and a
// scanning dot where it meets it: ONE small additive draw of its own (its
// ends are uniforms; it lights nothing and is never in the beam engine).

const C = () => config.spider
const V3 = (x, y, z) => new Vector3(x, y, z)

// each piece on its bone (skinIndex that bone, weight 1)
function onBone(list, bone) {
  for (const g of list) {
    const n = g.attributes.position.count
    const idx = new Uint16Array(n * 4)
    const w = new Float32Array(n * 4)
    for (let i = 0; i < n; i++) {
      idx[i * 4] = bone
      w[i * 4] = 1
    }
    g.setAttribute('skinIndex', new Uint16BufferAttribute(idx, 4))
    g.setAttribute('skinWeight', new BufferAttribute(w, 4))
    g.deleteAttribute('uv')
  }
  return list
}
const box = (w, h, d, x, y, z, part) => tag(new BoxGeometry(w, h, d).translate(x, y, z), part)
// a beam along +x from x0 to x1 (its section w × h), a little tapered
function beam(x0, x1, w0, w1, h0, h1, y, part) {
  const g = new CylinderGeometry(1, 1, 1, 4, 1).rotateY(Math.PI / 4)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) + 0.5 // 0 at the start, 1 at the end
    const k = Math.SQRT2
    p.setXYZ(i, x0 + (x1 - x0) * t, y + p.getX(i) * k * 0.5 * (h0 + (h1 - h0) * t), p.getZ(i) * k * 0.5 * (w0 + (w1 - w0) * t))
  }
  g.computeVertexNormals()
  return tag(g, part)
}
const drumZ = (r, len, x, y, z, part, seg = 12) => tag(new CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2).translate(x, y, z), part)
const drumY = (r, len, x, y, z, part, seg = 12) => tag(new CylinderGeometry(r, r, len, seg).translate(x, y, z), part)
const rodX = (r, x0, x1, y, z, part, seg = 8) => tag(new CylinderGeometry(r, r, x1 - x0, seg).rotateZ(Math.PI / 2).translate((x0 + x1) / 2, y, z), part)
// a lens facing +z: a coated glass dome in a dark ring
function lens(r, x, y, z) {
  const glass = tag(new SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.55).translate(x, y, z), PART.lens)
  const ring = tag(new TorusGeometry(r * 1.08, r * 0.18, 5, 16).translate(x, y, z), PART.iron)
  return [glass, ring]
}

// THE BONES, at rest (standing): { bones (three.js Bones, parented), rest (each bone's local position and rotation) }
export function spiderBones() {
  const S = C()
  const ang = restAngles()
  const bones = Array.from({ length: SPIDER_BONES }, () => new Bone())
  bones[BONE.body].position.set(0, S.bodyHeight, 0)
  bones[BONE.root].add(bones[BONE.body])
  bones[BONE.head].position.set(0, 0.04, 0.34)
  bones[BONE.body].add(bones[BONE.head])
  for (let i = 0; i < LEGS; i++) {
    const r = legRest(i)
    const cx = bones[BONE.coxa(i)]
    const fe = bones[BONE.femur(i)]
    const ti = bones[BONE.tibia(i)]
    cx.position.set(r.hx, 0, r.hz)
    cx.rotation.set(0, ang[i].yaw, 0)
    fe.position.set(S.coxa, 0, 0)
    fe.rotation.set(0, 0, ang[i].femur)
    ti.position.set(S.femur, 0, 0)
    ti.rotation.set(0, 0, ang[i].tibia)
    bones[BONE.body].add(cx)
    cx.add(fe)
    fe.add(ti)
  }
  bones[BONE.root].updateMatrixWorld(true)
  return bones
}

// THE SHAPE (at rest, built in each bone's own space and placed by its rest matrix)
export function buildSpider(bones = spiderBones()) {
  const S = C()
  const parts = []
  const on = (bone, list) => {
    for (const g of list) g.applyMatrix4(bones[bone].matrixWorld)
    parts.push(...onBone(list, bone))
  }
  const G = PART.gunmetal
  // THE BODY: a flattened eight sided hull, a raised spine of three plates (gaps between: panel lines), side armor, a dark belly, a rear pod with vents
  const hull = tag(new CylinderGeometry(1, 1.08, 1, 8, 1).scale(0.3, 0.17, 0.4), G)
  const belly = tag(new CylinderGeometry(0.88, 0.7, 1, 8, 1).scale(0.3, 0.08, 0.38).translate(0, -0.12, 0), PART.iron)
  const spine = [0.18, 0.02, -0.14].map((z, k) => box(0.2 - k * 0.02, 0.05, 0.14, 0, 0.11, z, G))
  const sides = [-1, 1].flatMap((sx) => [box(0.05, 0.1, 0.5, sx * 0.31, 0.01, 0.02, G), box(0.02, 0.03, 0.46, sx * 0.335, 0.07, 0.02, PART.iron)])
  const pod = tag(new SphereGeometry(1, 14, 10).scale(0.24, 0.17, 0.3).translate(0, 0.02, -0.42), G)
  const vents = [-0.08, 0, 0.08].map((x) => box(0.035, 0.012, 0.16, x, 0.18, -0.42, PART.char))
  // the laser emitter on top: a small turret, its red lens
  const turret = [drumY(0.045, 0.05, 0, 0.16, 0.12, PART.iron, 10), drumY(0.03, 0.03, 0, 0.2, 0.12, G, 10), tag(new SphereGeometry(0.018, 10, 6).translate(0, 0.2, 0.15), PART.emitter)]
  on(BONE.body, [hull, belly, ...spine, ...sides, pod, ...vents, ...turret])
  // THE HEAD: a block of plates holding the lenses (one big, five small)
  const head = [box(0.26, 0.15, 0.13, 0, 0, 0, G), box(0.22, 0.03, 0.1, 0, 0.09, -0.01, G), box(0.27, 0.025, 0.02, 0, -0.065, 0.06, PART.iron)]
  const lenses = [...lens(0.05, 0, 0.0, 0.066), ...lens(0.022, -0.085, 0.035, 0.066), ...lens(0.022, 0.085, 0.035, 0.066), ...lens(0.018, -0.09, -0.035, 0.066), ...lens(0.018, 0.09, -0.035, 0.066), ...lens(0.015, 0, 0.06, 0.066)]
  on(BONE.head, [...head, ...lenses])
  // THE LEGS
  for (let i = 0; i < LEGS; i++) {
    // the hip drum (it turns about the up axis), its stub out to the upper leg
    on(BONE.coxa(i), [drumY(0.07, 0.1, 0, 0, 0, PART.iron, 14), drumY(0.05, 0.02, 0, 0.06, 0, G, 14), box(S.coxa + 0.04, 0.06, 0.07, S.coxa / 2, 0, 0, G)])
    // the upper leg: an armored beam, a plate on top, a hydraulic piston underneath, the knee's joint drum
    on(BONE.femur(i), [
      beam(0, S.femur, 0.075, 0.06, 0.08, 0.065, 0, G),
      box(S.femur * 0.62, 0.018, 0.05, S.femur * 0.45, 0.045, 0, G),
      drumZ(0.045, 0.1, 0, 0, 0, PART.iron, 12),
      rodX(0.018, 0.08, 0.32, -0.055, 0, PART.iron),
      rodX(0.009, 0.32, S.femur - 0.08, -0.055, 0, G),
      drumZ(0.055, 0.11, S.femur, 0, 0, PART.iron, 14),
      drumZ(0.035, 0.115, S.femur, 0, 0, G, 10),
    ])
    // the lower leg: tapering to a hard foot
    on(BONE.tibia(i), [
      beam(0, S.tibia - 0.06, 0.06, 0.025, 0.07, 0.03, 0, G),
      box(S.tibia * 0.4, 0.015, 0.035, S.tibia * 0.3, 0.04, 0, G),
      tag(new CylinderGeometry(0.0, 0.022, 0.08, 6).rotateZ(Math.PI / 2).translate(S.tibia - 0.03, 0, 0), PART.iron),
    ])
  }
  const geo = mergeGeometries(parts)
  for (const p of parts) p.dispose()
  return geo
}

// THE LASER: 4 corners of the line, 4 of the dot (their places from uniforms in the vertex shader)
const LASER_VERT = /* glsl */ `
attribute vec3 aL; // the line: along (0 the emitter .. 1 the sand), across (−1..1); the dot: its corner (x, y); 0 the line, 1 the dot
uniform vec3 uA;
uniform vec3 uB;
uniform float uWidth;
uniform float uDot;
uniform float uOn;
varying vec2 vUV;
varying float vKind;
varying vec3 vWorld;
void main() {
  vKind = aL.z;
  vUV = aL.xy;
  if (uOn < 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vWorld = vec3(0.0); return; }
  vec3 P;
  if (aL.z < 0.5) {
    P = mix(uA, uB, aL.x);
    vec3 d = normalize(uB - uA);
    vec3 side = normalize(cross(d, normalize(cameraPosition - P)));
    float w = max(uWidth, distance(cameraPosition, P) * 0.0011); // never thinner than about a pixel (far off its light spreads: vUV.y)
    P += side * aL.y * w;
  } else {
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    P = uB + (right * aL.x + up * aL.y) * uDot;
  }
  vWorld = P;
  gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
}
`
const LASER_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uStrength;
uniform float uFogLeft;
uniform float uWorldTime;
varying vec2 vUV;
varying float vKind;
varying vec3 vWorld;
${WATER}
void main() {
  float a;
  if (vKind < 0.5) {
    float x = 1.0 - vUV.y * vUV.y;
    a = x * x * (0.55 + 0.45 * smoothstep(0.0, 0.15, vUV.x));
  } else {
    float r = clamp(1.0 - length(vUV), 0.0, 1.0);
    a = r * r * (1.6 + 0.4 * sin(uWorldTime * 21.0)); // the scanning dot flickers a little
  }
  float f = uFogDensity * uFogLeft * length(vWorld - cameraPosition);
  gl_FragColor = vec4(uColor * uStrength * a * exp(-f * f), 1.0);
}
`
export function laserGeometry() {
  const a = new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0, -1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1])
  const g = new BufferGeometry()
  g.setAttribute('aL', new BufferAttribute(a, 3))
  g.setAttribute('position', new BufferAttribute(new Float32Array(24), 3))
  g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7])
  return g
}
export function spiderLaserMaterial(water, worldTime) {
  const L = C().laser
  return new ShaderMaterial({
    name: "the spider's laser",
    uniforms: { ...water, uWorldTime: worldTime, uA: { value: V3(0, -50, 0) }, uB: { value: V3(0, -50, 1) }, uWidth: { value: L.width }, uDot: { value: L.dot }, uOn: { value: 0 }, uColor: { value: new Color(L.color) }, uStrength: { value: L.strength }, uFogLeft: { value: L.fogLeft } },
    vertexShader: LASER_VERT,
    fragmentShader: LASER_FRAG,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })
}

export const SHADERS = [{ name: "the spider's laser", vertexShader: LASER_VERT, fragmentShader: LASER_FRAG }]
