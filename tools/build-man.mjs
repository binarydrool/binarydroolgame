// Builds public/models/man.glb from Quaternius's CC0 "Animated Human" (FBX).
// Run once by hand (not part of the game or the build):
//   node tools/build-man.mjs "<path to Animated Human.fbx>" public/models/man.glb
// What it does:
//  1. Reads the FBX with three's FBXLoader (in plain Node).
//  2. Turns him to face +z and sizes him so his eyes sit 1.7 m up.
//  3. Keeps only three clips (Idle, Walk, Run), drops the scale tracks and
//     every position track but the hips', and takes the hips' forward drift
//     out (he walks in place; the game moves him).
//  4. Adds a hood: a low poly shell around his head, skinned to the head
//     (so he is still one mesh, one draw call).
//  5. Tags every vertex for the game's own shader (src/world/ManModel.jsx):
//     COLOR_0.r = which part it is (hoodie, pants, boots, skin, hood), and
//     TEXCOORD_0 = where it sits on his back, in meters (for the glowing
//     pentagon badge). The look itself (colors, badge size) is in config.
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
export const PART = { hoodie: 0, pants: 1, boots: 2, skin: 3, hood: 4 }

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

// the parts and the back coordinates
const n = pos.count
const color = new Float32Array(n * 3)
const back = new Float32Array(n * 2)
const flat = (p) => {
  const q = p.clone().sub(center)
  return [q.dot(right) * S, (p.y - minY) * S, q.dot(fwd) * S]
}
for (let i = 0; i < n; i++) {
  const p = bindPos(i)
  const b = dominant(i)
  const [u, v, f] = flat(p)
  let part = PART.hoodie
  if (/Foot|Toe/.test(b)) part = PART.boots
  else if (/UpLeg|Leg/.test(b)) part = PART.pants
  else if (/Hand/.test(b)) part = PART.skin
  else if (/Head/.test(b)) part = f > (hr * S) * 0.25 && p.y < hTop - (hTop - hLow) * 0.12 ? PART.skin : PART.hood
  else if (b === 'Hips') part = p.y < hipsY - (neckY - hipsY) * 0.12 ? PART.pants : PART.hoodie
  color[i * 3] = part / 8
  // COLOR_0.g: how much this point faces backward (the badge sits only there)
  color[i * 3 + 1] = Math.max(0, -new Vector3().fromBufferAttribute(nrm, i).normalize().dot(fwd))
  back[i * 2] = u
  back[i * 2 + 1] = v
}

// the hood: an egg-shaped shell around the head, open at the face, its
// lower rim flaring onto the shoulders
const SEG = 18
const ROWS = 9
const hv = []
const hn = []
const hidx = []
const hsi = []
const hsw = []
const hcol = []
const huv = []
const rx = hr * 1.1
const top = hTop + (hTop - hLow) * 0.1
const low = neckY - (hTop - hLow) * 0.12
const cy = (headC.y + hLow) / 2
for (let r = 0; r <= ROWS; r++) {
  const t = r / ROWS // 0 = crown, 1 = lower rim
  const a = t * Math.PI * 0.62
  const y = cy + (top - cy) * Math.cos(a) - (r === ROWS ? (cy - low) * 0.9 : 0) * 0
  const yy = r === ROWS ? low : y
  const flare = 1 + Math.max(0, t - 0.7) * 1.1
  for (let s = 0; s < SEG; s++) {
    const ang = (s / SEG) * Math.PI * 2
    const dirF = Math.cos(ang) // 1 = toward his face
    const dirR = Math.sin(ang)
    const rad = rx * Math.sin(Math.max(0.12, a + 0.15)) * flare * (dirF < 0 ? 1.06 : 1) // a little roomier at the back
    const p = headC.clone().addScaledVector(fwd, dirF * rad - rx * 0.12).addScaledVector(right, dirR * rad)
    p.y = yy
    hv.push(p)
    hn.push(p.clone().sub(new Vector3(headC.x, cy, headC.z)).normalize())
    // skinned to the head, the lower rows easing to the neck and the upper back
    const lowK = Math.min(1, Math.max(0, (t - 0.55) / 0.45))
    hsi.push(headI, neckI, spine2I, 0)
    hsw.push(1 - lowK, lowK * 0.6, lowK * 0.4, 0)
    hcol.push(PART.hood / 8, 0, 0)
    const [u, v] = flat(p)
    huv.push(u, v)
  }
}
for (let r = 0; r < ROWS; r++) {
  for (let s = 0; s < SEG; s++) {
    const s2 = (s + 1) % SEG
    // the face opening: leave out the front quads in the middle rows
    const angMid = ((s + 0.5) / SEG) * Math.PI * 2
    if (Math.cos(angMid) > 0.55 && r >= 3 && r < ROWS - 1) continue
    const a = r * SEG + s
    const b = r * SEG + s2
    const c = (r + 1) * SEG + s
    const d = (r + 1) * SEG + s2
    hidx.push(a, c, b, b, c, d)
  }
}
// the crown cap
// (row 0 is a small ring; close it with a fan)
const capI = hv.length
hv.push(new Vector3(headC.x - fwd.x * rx * 0.12, top + 0.02 / S, headC.z - fwd.z * rx * 0.12))
hn.push(new Vector3(0, 1, 0))
hsi.push(headI, 0, 0, 0)
hsw.push(1, 0, 0, 0)
hcol.push(PART.hood / 8, 0, 0)
huv.push(...flat(hv[capI]).slice(0, 2))
for (let s = 0; s < SEG; s++) hidx.push(capI, s, (s + 1) % SEG)

// make sure the hood's triangles face outward (flip the winding if not)
{
  const [a, b, c] = [hv[hidx[0]], hv[hidx[1]], hv[hidx[2]]]
  const nTri = new Vector3().subVectors(b, a).cross(new Vector3().subVectors(c, a))
  const mid = a.clone().add(b).add(c).divideScalar(3).sub(new Vector3(headC.x, cy, headC.z))
  if (nTri.dot(mid) < 0) for (let i = 0; i < hidx.length; i += 3) [hidx[i + 1], hidx[i + 2]] = [hidx[i + 2], hidx[i + 1]]
}

// merge: the body (non-indexed or indexed) + the hood, in geometry space
const inv = new Matrix4().copy(mesh.bindMatrix).invert()
const bodyIdx = geo.index ? Array.from(geo.index.array) : [...Array(n).keys()]
const P = new Float32Array((n + hv.length) * 3)
const N = new Float32Array((n + hv.length) * 3)
const C = new Float32Array((n + hv.length) * 3)
const UV = new Float32Array((n + hv.length) * 2)
const SI = new Uint16Array((n + hv.length) * 4)
const SW = new Float32Array((n + hv.length) * 4)
P.set(pos.array.slice(0, n * 3))
N.set(nrm.array.slice(0, n * 3))
C.set(color)
UV.set(back)
SI.set(Array.from(si.array).slice(0, n * 4))
SW.set(Array.from(sw.array).slice(0, n * 4))
const nInv = new THREE.Matrix3().getNormalMatrix(inv)
hv.forEach((p, k) => {
  const g = p.clone().applyMatrix4(inv)
  P.set([g.x, g.y, g.z], (n + k) * 3)
  const nn = hn[k].clone().applyMatrix3(nInv).normalize()
  N.set([nn.x, nn.y, nn.z], (n + k) * 3)
  C.set(hcol.slice(k * 3, k * 3 + 3), (n + k) * 3)
  UV.set(huv.slice(k * 2, k * 2 + 2), (n + k) * 2)
  SI.set(hsi.slice(k * 4, k * 4 + 4), (n + k) * 4)
  SW.set(hsw.slice(k * 4, k * 4 + 4), (n + k) * 4)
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

