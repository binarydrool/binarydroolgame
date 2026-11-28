import { BoxGeometry, BufferAttribute, Bone, CylinderGeometry, SphereGeometry, TorusGeometry, Uint16BufferAttribute } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import config from '../game.config.js'
import { PART, tag } from './switchboardParts.js'
import { BONE, HEAD, LEGS, SPIDER_BONES, legRest, restAngles } from './spider.js'

// (Run 22) THE SPIDER ROBOT'S SHAPE: ONE SkinnedMesh on a skeleton built in
// code (spider.js: a root, its body, its head, and each of its 8 legs' hip
// drum, upper and lower leg), drawn by the machine family's skinned look
// (switchboardMaterials.js skinnedMaterial: compiled under the black, its
// bone texture uploaded at the warm up). Modern and futuristic against the
// steampunk: dark gunmetal armored plates (PART.gunmetal: fine panel lines,
// worn bright edges), a flattened hull with a raised spine of plates and a
// rear pod with vents, 8 jointed legs with joint drums at the hip and the
// knee and a hydraulic piston along each upper leg, a head cluster of
// camera lenses (one big, five small: PART.lens, a soft red glint (Run 29) in
// each). About 1.2 m tall, 2.4 m across. (Run 24: no laser emitter.)
// Facing +z, standing on y = 0. Every piece rides one bone (weight 1).

const C = () => config.spider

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
  bones[BONE.head].position.set(0, HEAD.y, HEAD.z)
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
  on(BONE.body, [hull, belly, ...spine, ...sides, pod, ...vents])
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
