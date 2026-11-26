// Builds public/models/man.glb from Quaternius's CC0 "Animated Human" (FBX).
// Run once by hand (not part of the game or the build):
//   node tools/build-man.mjs "<path to Animated Human.fbx>" public/models/man.glb
// (Run 5 kept the FBX in .cache/man-source/, which git ignores.)
// What it does:
//  1. Reads the FBX with three's FBXLoader (in plain Node).
//  2. Turns him to face +z and sizes him so his eyes sit 1.7 m up.
//  3. Keeps only three clips (Idle, Walk, Run), drops the scale tracks and
//     every position track but the hips', and takes the hips' forward drift
//     out (he walks in place; the game moves him).
//  4. Adds a real hood (Run 5): soft fabric fitted around his head by ray
//     casts, framing the face, draping behind the head onto the shoulders
//     and upper back and sinking into the hoodie there. A closed solid: an
//     outer skin, a dark inner skin and a strip joining them at the face
//     opening, so it can't be seen through from any side. Skinned to the
//     head, and lower down to the hoodie's own bones (still one mesh, one
//     draw call). Also cheap boots: the feet and the bottom of the shins,
//     a little chunkier.
//  5. Tags every vertex for the game's own shader (src/world/ManModel.jsx):
//     COLOR_0.r = which part it is (PART below), COLOR_0.g = how much it
//     faces backward (the badge), COLOR_0.b = how much the rim light may
//     touch it (never the face or inside the hood), and TEXCOORD_0 = where
//     it sits on his back, in meters (for the glowing pentagon badge). The
//     look itself (colors, badge size) is in config.
//  6. Writes a plain GLB, then compresses it with gltfpack (meshopt).
// It prints the clips' stride speeds (meters per second at 1x), which go in
// config.man (walkStride, runStride) so his feet never slide.
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

const [, , src, out] = process.argv
if (!src || !out) {
  console.error('usage: node tools/build-man.mjs <Animated Human.fbx> <out.glb>')
  process.exit(1)
}

// the bits of a browser the loaders and the exporter touch
globalThis.document = { createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, style: {} }) }
globalThis.window = globalThis
globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((b) => {
      this.result = b
      this.onloadend?.()
    })
  }
  readAsDataURL(blob) {
    blob.arrayBuffer().then((b) => {
      this.result = `data:${blob.type};base64,${Buffer.from(b).toString('base64')}`
      this.onloadend?.()
    })
  }
}

const THREE = await import('three')
const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js')
const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js')
const { Vector3, Matrix4, Group, BufferGeometry, Float32BufferAttribute, Uint16BufferAttribute } = THREE

const EYES = 1.7 // meters
const EYE_SHARE = 0.935 // eyes sit at this share of the head top's height (a grown man)
export const PART = { hoodie: 0, pants: 1, boots: 2, skin: 3, hood: 4, hoodInside: 5, headInside: 6 } // (ManModel.jsx and test/man.test.js read the same numbers)

const buf = fs.readFileSync(src)
const fbx = new FBXLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '')
const mesh = fbx.getObjectByProperty('isSkinnedMesh', true)
const skel = mesh.skeleton
const geo = mesh.geometry
const pos = geo.attributes.position
const nrm = geo.attributes.normal
const si = geo.attributes.skinIndex
const sw = geo.attributes.skinWeight
fbx.updateMatrixWorld(true)

// bind pose, in "bind world" units (the FBX's own)
const bindPos = (i) => new Vector3().fromBufferAttribute(pos, i).applyMatrix4(mesh.bindMatrix)
const boneAt = (name) => {
  const i = skel.bones.findIndex((b) => b.name === name)
  return new Vector3().setFromMatrixPosition(new Matrix4().copy(skel.boneInverses[i]).invert())
}
const boneIndex = (name) => skel.bones.findIndex((b) => b.name === name)

// facing and height, measured standing (the first frame of Idle): from the
// feet to the toes, and the top of his head
let walkDir // the way he walks in the clips (FBX world)
let standTop
{
  const saved = skel.bones.map((b) => [b.position.clone(), b.quaternion.clone(), b.scale.clone()])
  const clip = (nm) => fbx.animations.find((c) => c.name.endsWith(nm))
  const mx = new THREE.AnimationMixer(fbx)
  const at = (nm) => new Vector3().setFromMatrixPosition(fbx.getObjectByName(nm).matrixWorld)
  mx.clipAction(clip('Idle')).play()
  mx.setTime(0)
  fbx.updateMatrixWorld(true)
  const toes = at('LeftToeBase').sub(at('LeftFoot')).add(at('RightToeBase').sub(at('RightFoot')))
  standTop = new THREE.Box3().setFromObject(mesh, true).max.y
  // the walking line: the way the toes swing during Walk (its main axis)
  mx.stopAllAction()
  mx.clipAction(clip('Walk')).play()
  const pts = []
  for (let i = 0; i < 60; i++) {
    mx.setTime(i / 60)
    fbx.updateMatrixWorld(true)
    pts.push(at('LeftToeBase'))
  }
  const m = pts.reduce((a, p) => a.add(p), new Vector3()).divideScalar(pts.length)
  let xx = 0
  let zz = 0
  let xz = 0
  for (const p of pts) {
    xx += (p.x - m.x) ** 2
    zz += (p.z - m.z) ** 2
    xz += (p.x - m.x) * (p.z - m.z)
  }
  const ang = 0.5 * Math.atan2(2 * xz, xx - zz)
  walkDir = new Vector3(Math.cos(ang), 0, Math.sin(ang))
  if (walkDir.dot(toes) < 0) walkDir.negate()
  mx.stopAllAction()
  mx.uncacheRoot(fbx)
  skel.bones.forEach((b, i) => {
    b.position.copy(saved[i][0])
    b.quaternion.copy(saved[i][1])
    b.scale.copy(saved[i][2])
  })
  fbx.updateMatrixWorld(true)
}
walkDir.y = 0
walkDir.normalize()
const up = new Vector3(0, 1, 0)
// his facing in the BIND pose (the space the mesh's vertices live in: it is
// turned from the clips' space): his left arm minus his right arm points to
// his left, and facing +z means his left is +x, so forward = left × up
const fwd = boneAt('LeftArm').sub(boneAt('RightArm')).cross(up)
fwd.y = 0
fwd.normalize()
const right = new Vector3().crossVectors(fwd, up).normalize() // only used for widths and the back's across axis
let minY = Infinity
for (let i = 0; i < pos.count; i++) minY = Math.min(minY, bindPos(i).y)
const height = EYES / EYE_SHARE // head top while standing, meters
const S = height / standTop // bind units → meters
console.log(`standing height ${standTop.toFixed(2)} units → ${height.toFixed(3)} m (scale ${S.toExponential(4)}), walks ${walkDir.toArray().map((v) => v.toFixed(2))}, bind faces ${fwd.toArray().map((v) => v.toFixed(2))}`)

// which bone pulls each vertex most
const dominant = (i) => {
  let best = 0
  let w = -1
  for (let k = 0; k < 4; k++) {
    const wk = sw.getComponent(i, k)
    if (wk > w) {
      w = wk
      best = si.getComponent(i, k)
    }
  }
  return skel.bones[best].name
}

const hipsY = boneAt('Hips').y
const neckY = boneAt('Neck').y
const headP = boneAt('Head')
const headI = boneIndex('Head')
const neckI = boneIndex('Neck')
const spine2I = boneIndex('Spine2')
const center = new Vector3((0), 0, 0) // his middle line passes through the hips' x/z
center.copy(boneAt('Hips'))
center.y = 0

// head size (for the hood), from the head's own vertices
const headPts = []
for (let i = 0; i < pos.count; i++) if (/Head/.test(dominant(i))) headPts.push(bindPos(i))
const headC = new Vector3()
for (const p of headPts) headC.add(p)
headC.divideScalar(headPts.length)
let hr = 0
let hTop = -Infinity
let hLow = Infinity
for (const p of headPts) {
  const d = Math.hypot(p.x - headC.x, p.z - headC.z)
  hr = Math.max(hr, d)
  hTop = Math.max(hTop, p.y)
  hLow = Math.min(hLow, p.y)
}

// the parts and the back coordinates (flat frame, meters: u across his
// back, y up from his soles, f forward)
const n = pos.count
const color = new Float32Array(n * 3)
const back = new Float32Array(n * 2)
const flat = (p) => {
  const q = p.clone().sub(center)
  return [q.dot(right) * S, (p.y - minY) * S, q.dot(fwd) * S]
}
// ...and back from the flat frame to bind space
const unflat = (u, y, f) => center.clone().addScaledVector(right, u / S).addScaledVector(fwd, f / S).setY(y / S + minY)
const unflatDir = (u, y, f) => new Vector3().addScaledVector(right, u).addScaledVector(fwd, f).add(new Vector3(0, y, 0)).normalize()
const flatPos = [] // every body vertex in the flat frame
const bones = [] // ...and the bone that pulls it most
for (let i = 0; i < n; i++) {
  flatPos.push(flat(bindPos(i)))
  bones.push(dominant(i))
}

// BOOTS (cheap): the feet and the bottom of the shins become boots, a
// little chunkier than the bare feet (the shaft reaches BOOT_TOP)
const BOOT_TOP = 0.15 // meters above the soles
const bodyPos = new Float32Array(pos.array.slice(0, n * 3))
for (const side of [-1, 1]) {
  const ids = []
  for (let i = 0; i < n; i++) {
    const [u, y] = flatPos[i]
    if (Math.sign(u) !== side) continue
    if (/Foot|Toe/.test(bones[i]) || (/Leg/.test(bones[i]) && !/UpLeg/.test(bones[i]) && y < BOOT_TOP)) ids.push(i)
  }
  // the foot's middle line (its centroid), and puff it out a little around it
  const c = ids.reduce((a, i) => [a[0] + flatPos[i][0], a[1] + flatPos[i][2]], [0, 0]).map((v) => v / Math.max(1, ids.length))
  for (const i of ids) {
    const [u, y, f] = flatPos[i]
    const k = 1.07
    const nu = c[0] + (u - c[0]) * k
    const nf = c[1] + (f - c[1]) * k + (y < 0.03 ? 0 : 0.004)
    const ny = y < 0.012 ? y : y * 1.06 + 0.004
    flatPos[i] = [nu, ny, nf]
    const g = unflat(nu, ny, nf).applyMatrix4(new Matrix4().copy(mesh.bindMatrix).invert())
    bodyPos.set([g.x, g.y, g.z], i * 3)
    bones[i] = 'Boot'
  }
}

// COLOR_0: r = which part (× 1/8), g = how much this point faces backward
// (the badge sits only there), b = how much the rim light may touch it
// (0 on the face and everything inside the hood: no gold ring there)
for (let i = 0; i < n; i++) {
  const p = bindPos(i)
  const b = bones[i]
  const [u, v, f] = flatPos[i]
  let part = PART.hoodie
  let rimOk = 1
  if (b === 'Boot' || /Foot|Toe/.test(b)) part = PART.boots
  else if (/UpLeg|Leg/.test(b)) part = PART.pants
  else if (/Hand/.test(b)) part = PART.skin
  else if (/Head/.test(b)) {
    // the face shows in the hood's opening; the rest of the head is inside it
    part = f > hr * S * 0.25 && p.y < hTop - (hTop - hLow) * 0.12 ? PART.skin : PART.headInside
    rimOk = 0
  } else if (b === 'Hips') part = p.y < hipsY - (neckY - hipsY) * 0.12 ? PART.pants : PART.hoodie
  color[i * 3] = part / 8
  color[i * 3 + 1] = Math.max(0, -new Vector3().fromBufferAttribute(nrm, i).normalize().dot(fwd))
  color[i * 3 + 2] = rimOk
  back[i * 2] = u
  back[i * 2 + 1] = v
}

// THE HOOD: soft dark fabric that frames the face, comes down behind the
// head and drapes onto the shoulders and upper back, joined to the hoodie.
// A closed solid (no open edges anywhere): an outer skin, an inner skin
// 1.2 cm under it (tagged hoodInside: shaded dark) and a thin strip that
// joins the two around the face opening. Its lower part sinks into the
// hoodie (it ends inside his chest and back), so the two read as one.
// Built on a grid of directions around the head, pole on the face axis:
// alpha = the angle from straight ahead (the face opening is alpha < ALPHA0),
// beta = the turn around that axis (0 = up). Each direction is cast as a ray
// from the head's middle against his head, neck and shoulders; the hood sits
// a margin outside the farthest hit, then a membrane pass bridges the
// hollows (fabric over the neck, not into it).
const HC = [0, (hTop + hLow) / 2, 0] // the head's middle (flat frame)
{
  const fs = headPts.map((p) => flat(p)[2])
  HC[1] = ((hTop + hLow) / 2 - minY) * S
  HC[2] = (Math.min(...fs) + Math.max(...fs)) / 2
}
const ALPHA0 = 58 * (Math.PI / 180) // the face opening's half angle
const NA = 18 // rows from the opening back to the pole behind the head
const NB = 36 // around
const THICK = 0.012 // fabric thickness (meters)
const Y_CUT = 1.36 // nothing below this is draped over (the hood ends inside the hoodie here)
const headMargin = 0.034 // how far the hood stands off his head (meters)...
const bodyMargin = 0.012 // ...and off his shoulders and back
const allowed = (b, y) => /^(Head|Neck|Spine2|Spine1|LeftShoulder|RightShoulder)$/.test(b) || (/^(Left|Right)Arm$/.test(b) && y > 1.46) // (the top of the shoulders, for the drape)
const tris = []
{
  const idx = geo.index ? Array.from(geo.index.array) : [...Array(n).keys()]
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t]
    const b = idx[t + 1]
    const c = idx[t + 2]
    if (![a, b, c].every((k) => allowed(bones[k], flatPos[k][1]) && flatPos[k][1] >= Y_CUT)) continue
    tris.push([flatPos[a], flatPos[b], flatPos[c]])
  }
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const norm = (a) => {
  const l = Math.hypot(...a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}
// the farthest point where a ray from o along d leaves his head, neck or shoulders
function farthestHit(o, d) {
  let best = -1
  for (const [a, b, c] of tris) {
    const e1 = sub(b, a)
    const e2 = sub(c, a)
    const pv = cross(d, e2)
    const det = dot(e1, pv)
    if (Math.abs(det) < 1e-12) continue
    const tv = sub(o, a)
    const uu = dot(tv, pv) / det
    if (uu < 0 || uu > 1) continue
    const qv = cross(tv, e1)
    const vv = dot(d, qv) / det
    if (vv < 0 || uu + vv > 1) continue
    const t = dot(e2, qv) / det
    if (t > best) best = t
  }
  return best
}
const smooth01 = (a, b, v) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const dirAt = (al, be) => [Math.sin(al) * Math.sin(be), Math.sin(al) * Math.cos(be), Math.cos(al)] // (u, y, f)
const alphaOf = (i) => ALPHA0 + ((Math.PI - ALPHA0) * i) / NA // i = 0..NA (NA = the pole)
const peak = norm([0, 0.55, -0.83]) // a soft point at the back of the crown, like a real hood
// rays aimed down start lower, from the base of the neck, so they reach the
// upper back and shoulders (from the head's middle they would pass behind them)
const NECK_BASE = [0, neckY === undefined ? 1.56 : (neckY - minY) * S + 0.02, HC[2] * 0.3]
const originFor = (d) => {
  const w = smooth01(0.05, -0.55, d[1])
  return [HC[0] + (NECK_BASE[0] - HC[0]) * w, HC[1] + (NECK_BASE[1] - HC[1]) * w, HC[2] + (NECK_BASE[2] - HC[2]) * w]
}
const R0 = [] // the distance from each ray's origin
const fixed = []
for (let i = 0; i < NA; i++) {
  for (let j = 0; j < NB; j++) {
    const d = dirAt(alphaOf(i), (j / NB) * Math.PI * 2)
    const o = originFor(d)
    const t = farthestHit(o, d)
    if (t < 0) {
      // nothing to drape over (below the cut): tuck it into his chest
      R0.push(0.16)
      fixed.push(true)
      continue
    }
    const yHit = o[1] + d[1] * t
    const m = bodyMargin + (headMargin - bodyMargin) * smooth01(1.5, 1.64, yHit)
    R0.push(t + m + 0.022 * Math.pow(Math.max(0, dot(d, peak)), 6))
    fixed.push(false)
  }
}
const poleT = farthestHit(HC, [0, 0, -1])
const poleR = (poleT > 0 ? poleT : 0.17) + headMargin
// the membrane: lift every point to at least the average of its neighbors
// (bridging hollows), never below its own hit
const R = R0.slice()
for (let it = 0; it < 40; it++) {
  const next = R.slice()
  for (let i = 0; i < NA; i++) {
    for (let j = 0; j < NB; j++) {
      const k = i * NB + j
      if (fixed[k]) continue
      const nb = [R[i * NB + ((j + 1) % NB)], R[i * NB + ((j + NB - 1) % NB)]]
      if (i > 0 && !fixed[(i - 1) * NB + j]) nb.push(R[(i - 1) * NB + j])
      if (i < NA - 1 && !fixed[(i + 1) * NB + j]) nb.push(R[(i + 1) * NB + j])
      if (i === NA - 1) nb.push(poleR)
      next[k] = Math.max(R0[k], nb.reduce((a, v) => a + v, 0) / nb.length)
    }
  }
  for (let k = 0; k < R.length; k++) R[k] = next[k]
}
const pointAt = (i, j, inset) => {
  if (i >= NA) return [HC[0], HC[1], HC[2] - (poleR - inset)]
  const d = dirAt(alphaOf(i), (j / NB) * Math.PI * 2)
  const o = originFor(d)
  const r = R[i * NB + j] - (fixed[i * NB + j] ? inset * 0.5 : inset)
  if (fixed[i * NB + j]) {
    // tucked: down into his chest and back, below the cut
    const p = [o[0] + d[0] * r, o[1] + d[1] * r, o[2] + d[2] * r]
    return [p[0] * 0.5, Y_CUT - 0.04 - inset, p[2] * 0.5 + HC[2] * 0.5]
  }
  return [o[0] + d[0] * r, o[1] + d[1] * r, o[2] + d[2] * r]
}
const outer = []
const inner = []
for (let i = 0; i <= NA; i++) {
  for (let j = 0; j < (i === NA ? 1 : NB); j++) {
    outer.push(pointAt(i, j, 0))
    inner.push(pointAt(i, j, THICK))
  }
}
const gridI = (i, j) => (i >= NA ? NA * NB : i * NB + (((j % NB) + NB) % NB))
// smooth normals from the grid (outward); the pole and fixed rows get the radial direction
const outN = outer.map((p, k) => {
  if (k === NA * NB) return [0, 0, -1]
  const i = Math.floor(k / NB)
  const j = k % NB
  const ta = sub(outer[gridI(Math.min(NA, i + 1), j)], outer[gridI(Math.max(0, i - 1), j)])
  const tb = sub(outer[gridI(i, j + 1)], outer[gridI(i, j - 1)])
  let nn = norm(cross(ta, tb))
  if (dot(nn, sub(p, HC)) < 0) nn = nn.map((v) => -v)
  return nn
})

// skinning: the head part follows the head; lower down it takes the
// weights of the hoodie right under it (neck, upper back, shoulders)
const bodyNear = []
for (let i = 0; i < n; i++) if (/^(Neck|Spine2|Spine1|LeftShoulder|RightShoulder)$/.test(bones[i])) bodyNear.push(i)
function skinFor(p) {
  const wHead = smooth01(1.52, 1.66, p[1])
  let best = -1
  let bd = Infinity
  for (const i of bodyNear) {
    const q = flatPos[i]
    const dd = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2
    if (dd < bd) {
      bd = dd
      best = i
    }
  }
  const w = new Map([[headI, wHead]])
  for (let k = 0; k < 4; k++) {
    const b = si.getComponent(best, k)
    const wk = sw.getComponent(best, k) * (1 - wHead)
    if (wk > 0) w.set(b, (w.get(b) || 0) + wk)
  }
  const top = [...w.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4)
  const sum = top.reduce((a, [, v]) => a + v, 0) || 1
  while (top.length < 4) top.push([0, 0])
  return { i: top.map(([b]) => b), w: top.map(([, v]) => v / sum) }
}

// the hood's vertices: outer skin, inner skin, and the strip at the opening
const hv = [] // flat frame positions
const hn = [] // flat frame normals
const htag = [] // [part, rimOk]
const hidx = []
const add = (p, nn, part, rimOk) => {
  hv.push(p)
  hn.push(nn)
  htag.push([part, rimOk])
  return hv.length - 1
}
const O = outer.map((p, k) => add(p, outN[k], PART.hood, k === NA * NB ? 1 : smooth01(ALPHA0, ALPHA0 + 0.5, alphaOf(Math.floor(k / NB)))))
const I = inner.map((p, k) => add(p, outN[k].map((v) => -v), PART.hoodInside, 0))
const quad = (a, b, c, d) => hidx.push(a, b, c, b, d, c)
const surfaces = [] // [first index, end]: each skin is wound as a whole (the grid's own order is consistent)
const skin = (build) => {
  const from = hidx.length
  build()
  surfaces.push([from, hidx.length])
}
for (const S2 of [O, I]) {
  skin(() => {
    for (let i = 0; i < NA; i++) {
      for (let j = 0; j < NB; j++) {
        if (i < NA - 1) quad(S2[gridI(i, j)], S2[gridI(i, j + 1)], S2[gridI(i + 1, j)], S2[gridI(i + 1, j + 1)])
        else hidx.push(S2[gridI(i, j)], S2[gridI(i, j + 1)], S2[NA * NB])
      }
    }
  })
}
// the strip around the face opening (its own vertices, facing the opening)
const stripO = []
const stripI = []
for (let j = 0; j < NB; j++) {
  const nn = norm(sub(outer[gridI(0, j)], outer[gridI(1, j)])) // toward the opening
  stripO.push(add(outer[gridI(0, j)], nn, PART.hoodInside, 0))
  stripI.push(add(inner[gridI(0, j)], nn, PART.hoodInside, 0))
}
skin(() => {
  for (let j = 0; j < NB; j++) quad(stripO[j], stripO[(j + 1) % NB], stripI[j], stripI[(j + 1) % NB])
})

// in bind space; each skin is turned to face the way most of its normals
// point (outer: out, inner: in toward his head, strip: into the opening)
const hvB = hv.map((p) => unflat(...p))
const hnB = hn.map((v) => unflatDir(...v))
for (const [from, to] of surfaces) {
  let vote = 0
  for (let t = from; t < to; t += 3) {
    const [a, b, c] = [hvB[hidx[t]], hvB[hidx[t + 1]], hvB[hidx[t + 2]]]
    const g = new Vector3().subVectors(b, a).cross(new Vector3().subVectors(c, a))
    vote += Math.sign(g.dot(hnB[hidx[t]].clone().add(hnB[hidx[t + 1]]).add(hnB[hidx[t + 2]])))
  }
  if (vote < 0) for (let t = from; t < to; t += 3) [hidx[t + 1], hidx[t + 2]] = [hidx[t + 2], hidx[t + 1]]
}
const hsk = hv.map((p) => skinFor(p))
// it must be closed: every edge shared, once each way (test/man.test.js checks the file too)
{
  const key = new Map()
  const w = (i) => {
    const k = hv[i].map((v) => Math.round(v * 1e5)).join(',')
    if (!key.has(k)) key.set(k, key.size)
    return key.get(k)
  }
  const E = new Set()
  for (let t = 0; t < hidx.length; t += 3) {
    const q = [w(hidx[t]), w(hidx[t + 1]), w(hidx[t + 2])]
    for (let e = 0; e < 3; e++) E.add(`${q[e]}>${q[(e + 1) % 3]}`)
  }
  const open = [...E].filter((k) => !E.has(k.split('>').reverse().join('>'))).length
  if (open) throw new Error(`the hood has ${open} open edges`)
}
console.log(`hood: ${hv.length} vertices, ${hidx.length / 3} triangles, ${fixed.filter(Boolean).length} of ${fixed.length} directions tucked into the hoodie`)

// merge: the body + the hood, in geometry space
const inv = new Matrix4().copy(mesh.bindMatrix).invert()
const bodyIdx = geo.index ? Array.from(geo.index.array) : [...Array(n).keys()]
const total = n + hv.length
const P = new Float32Array(total * 3)
const N = new Float32Array(total * 3)
const C = new Float32Array(total * 3)
const UV = new Float32Array(total * 2)
const SI = new Uint16Array(total * 4)
const SW = new Float32Array(total * 4)
P.set(bodyPos)
N.set(nrm.array.slice(0, n * 3))
C.set(color)
UV.set(back)
SI.set(Array.from(si.array).slice(0, n * 4))
SW.set(Array.from(sw.array).slice(0, n * 4))
const nInv = new THREE.Matrix3().getNormalMatrix(inv)
hvB.forEach((p, k) => {
  const g = p.clone().applyMatrix4(inv)
  P.set([g.x, g.y, g.z], (n + k) * 3)
  const nn = hnB[k].clone().applyMatrix3(nInv).normalize()
  N.set([nn.x, nn.y, nn.z], (n + k) * 3)
  C.set([htag[k][0] / 8, 0, htag[k][1]], (n + k) * 3)
  UV.set([hv[k][0], hv[k][1]], (n + k) * 2)
  SI.set(hsk[k].i, (n + k) * 4)
  SW.set(hsk[k].w, (n + k) * 4)
})
const merged = new BufferGeometry()
merged.setAttribute('position', new Float32BufferAttribute(P, 3))
merged.setAttribute('normal', new Float32BufferAttribute(N, 3))
merged.setAttribute('color', new Float32BufferAttribute(C, 3))
merged.setAttribute('uv', new Float32BufferAttribute(UV, 2))
merged.setAttribute('skinIndex', new Uint16BufferAttribute(SI, 4))
merged.setAttribute('skinWeight', new Float32BufferAttribute(SW, 4))
merged.setIndex([...bodyIdx, ...hidx.map((i) => i + n)])
mesh.geometry = merged
mesh.material = new THREE.MeshBasicMaterial({ vertexColors: true, name: 'man' })
mesh.name = 'man'

// clips: Idle, Walk, Run; no scale tracks; position only for the hips, and
// the hips' forward/sideways drift taken out (each clip walks in place)
const keep = { Idle: 'Idle', Walk: 'Walk', Run: 'Run' }
const clips = []
for (const c of fbx.animations) {
  const short = c.name.split('|').pop()
  if (!keep[short]) continue
  const clip = c.clone()
  clip.name = keep[short]
  clip.tracks = clip.tracks.filter((t) => !t.name.endsWith('.scale') && (!t.name.endsWith('.position') || t.name.startsWith('Hips.')))
  for (const t of clip.tracks) {
    if (t.name !== 'Hips.position') continue
    const v = t.values
    const cnt = v.length / 3
    let ax = 0
    let az = 0
    for (let i = 0; i < cnt; i++) {
      ax += v[i * 3]
      az += v[i * 3 + 2]
    }
    ax /= cnt
    az /= cnt
    // hold x/z at their average (the gait's own sway is tiny next to the drift we remove)
    for (let i = 0; i < cnt; i++) {
      v[i * 3] = v[i * 3] * 0.3 + ax * 0.7
      v[i * 3 + 2] = az
    }
  }
  clip.resetDuration()
  clips.push(clip)
}

// root: sized and turned to face +z
const root = new Group()
root.name = 'Man'
root.add(fbx)
root.scale.setScalar(S)
root.rotation.y = Math.atan2(walkDir.x, walkDir.z) * -1
root.updateMatrixWorld(true)

const raw = path.join(path.dirname(out), '.man.raw.glb')
const glb = await new Promise((res, rej) => new GLTFExporter().parse(root, res, rej, { binary: true, animations: clips, onlyVisible: false }))
fs.mkdirSync(path.dirname(out), { recursive: true })
fs.writeFileSync(raw, Buffer.from(glb))
console.log(`raw glb ${(fs.statSync(raw).size / 1024).toFixed(1)} kB`)
execFileSync(process.execPath, [path.resolve('node_modules/gltfpack/cli.js'), '-i', raw, '-o', out, '-cc', '-kv', '-vtf', '-vpf', '-af', '30', '-ar', '12'], { stdio: 'inherit' })
fs.unlinkSync(raw)
console.log(`${out}: ${(fs.statSync(out).size / 1024).toFixed(1)} kB`)

// stride speeds: how fast a planted foot slides back under him (m/s at 1x)
const mixer = new THREE.AnimationMixer(root)
for (const c of clips) {
  if (c.name === 'Idle') continue
  mixer.stopAllAction()
  const act = mixer.clipAction(c)
  act.play()
  const foot = root.getObjectByName('LeftToeBase') || root.getObjectByName('LeftFoot')
  const steps = 240
  const pts = []
  for (let i = 0; i <= steps; i++) {
    mixer.setTime((c.duration * i) / steps)
    root.updateMatrixWorld(true)
    pts.push(new Vector3().setFromMatrixPosition(foot.matrixWorld))
  }
  const lowY = Math.min(...pts.map((p) => p.y))
  // the planted foot's speed: the median over the frames it is down
  const v = []
  for (let i = 1; i < pts.length; i++) if (pts[i].y < lowY + 0.02 && pts[i - 1].y < lowY + 0.02) v.push(Math.abs(pts[i].z - pts[i - 1].z) / (c.duration / steps))
  v.sort((x, y) => x - y)
  const dist = v[Math.floor(v.length / 2)] || 0
  const time = 1
  console.log(`${c.name}: ${c.duration.toFixed(3)} s a cycle, planted foot slides ${(dist / Math.max(1e-6, time)).toFixed(3)} m/s`)
  mixer.uncacheClip(c)
}
mixer.stopAllAction()

