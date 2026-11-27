// RUN 21's TESTS: the speed fixes (the warm up compiles and uploads
// everything mounted, hidden or not; the late guard; the sand's cost by
// quality; the Gate's cut; an unknown GPU's start), the 7 gates and their
// wedge fences, the 47 step walkthrough and the saves, the light
// installations rebuilt, and the heap check over the changed frame code.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fakeGL } from './helpers/fakeGL.js'

globalThis.self ??= globalThis
const THREE = await import('three')
const { warmScene, late, landGuard, stepGuard, texturesOf } = await import('../src/engine/warmup.js')
const config = (await import('../src/game.config.js')).default
const ROOT = path.resolve(import.meta.dirname, '..')

// a real three.js renderer on the stand-in context (the shader check's)
function renderer() {
  const { gl } = fakeGL({ uniforms: true })
  const canvas = { width: 1, height: 1, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => gl }
  return new THREE.WebGLRenderer({ canvas, context: gl })
}
const VS = (k) => `varying float v; void main() { v = ${k}.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
const FS = 'varying float v; void main() { gl_FragColor = vec4(v); }'
const tex = () => {
  const t = new THREE.DataTexture(new Uint8Array(16), 2, 2)
  t.needsUpdate = true
  return t
}

// a scene like the game's: things hidden at the start (a far machine, a
// shut fence's group, a prop kind drawn both sided, a dwarf jester's
// skinned mesh, a hologram behind the camera), helpers that are never
// drawn, and textures in uniforms
function gameLikeScene() {
  const scene = new THREE.Scene()
  const geo = new THREE.BoxGeometry(1, 1, 1)
  const mat = (k, extra = {}) => new THREE.ShaderMaterial({ vertexShader: VS(k), fragmentShader: FS, ...extra })
  const seen = new THREE.Mesh(geo, mat(1, { uniforms: { uT: { value: tex() } } }))
  scene.add(seen)
  const far = new THREE.Mesh(geo, mat(2))
  far.visible = false
  scene.add(far)
  const fence = new THREE.Group()
  fence.visible = false
  const strand = new THREE.Mesh(geo, mat(3, { uniforms: { uA: { value: [tex(), tex()] } } }))
  fence.add(strand)
  const aim = new THREE.Mesh(geo) // an aim box: three's default material, hidden, never drawn
  aim.visible = false
  fence.add(aim)
  scene.add(fence)
  const shell = new THREE.Mesh(geo, mat(1, { side: THREE.DoubleSide }))
  shell.visible = false
  scene.add(shell)
  const bones = [new THREE.Bone(), new THREE.Bone()]
  bones[0].add(bones[1])
  const sg = new THREE.BoxGeometry(1, 1, 1)
  const n = sg.attributes.position.count
  sg.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4), 4))
  sg.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Float32Array(n * 4).fill(0.25), 4))
  const dwarf = new THREE.SkinnedMesh(sg, new THREE.ShaderMaterial({ vertexShader: '#include <skinning_pars_vertex>\nvoid main() { vec3 transformed = position;\n#include <skinbase_vertex>\n#include <skinning_vertex>\ngl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0); }', fragmentShader: FS }))
  dwarf.add(bones[0])
  dwarf.bind(new THREE.Skeleton(bones))
  dwarf.visible = false
  scene.add(dwarf)
  const behind = new THREE.Mesh(geo, mat(4))
  behind.position.set(0, 0, 50) // behind the camera: frustum culled at a first draw
  scene.add(behind)
  return { scene, far, fence, aim, shell, dwarf, behind }
}

test('the warm up compiles every program and uploads every texture of everything mounted, hidden or not', async () => {
  const gl = renderer()
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100)
  camera.position.set(0, 0, 5)
  camera.updateMatrixWorld()
  const s = gameLikeScene()
  const names = []
  const w = warmScene(gl, s.scene, camera, (m) => {
    names.push(m.name)
    return `program ${names.length}`
  })
  await w.promise
  w.draw()
  w.restore()
  // put back as it was
  assert.equal(s.far.visible, false)
  assert.equal(s.fence.visible, false)
  assert.equal(s.aim.visible, false, 'the aim box was never shown')
  assert.equal(s.dwarf.visible, false)
  assert.equal(s.behind.frustumCulled, true)
  const programs = gl.info.programs.length
  const textures = gl.info.memory.textures
  assert.ok(s.dwarf.skeleton.boneTexture, 'the dwarf\'s bone texture made under the black')
  assert.equal(w.textures, 4, 'the uniforms\' 3 textures and the bone texture')
  assert.ok(programs >= 5, `${programs} programs: the 4 kinds, the both sided one, the skinned one`)
  // now play: everything shows, the camera turns round: nothing new is built or uploaded
  for (const o of [s.far, s.fence, s.shell, s.dwarf]) o.visible = true
  camera.position.set(0, 0, 60)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()
  gl.render(s.scene, camera)
  camera.position.set(0, 0, 5)
  camera.lookAt(0, 0, 50)
  camera.updateMatrixWorld()
  gl.render(s.scene, camera)
  assert.equal(gl.info.programs.length, programs, 'no program built late')
  assert.equal(gl.info.memory.textures, textures, 'no texture uploaded late')
  // every material got its program's name (the late guard names a late one)
  for (const o of [s.far, s.shell, s.dwarf]) assert.match(o.material.name, /^program \d/)
})

test('without the warm up pass, the same scene uploads late (what Run 20 did): three compiles hidden things, but uploads only at a draw', () => {
  const gl = renderer()
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100)
  camera.position.set(0, 0, 5)
  camera.updateMatrixWorld()
  const s = gameLikeScene()
  gl.compile(s.scene, camera) // three's own compile (Run 20's warm up)
  const compiled = gl.info.programs.length
  gl.render(s.scene, camera)
  const textures = gl.info.memory.textures
  for (const o of [s.far, s.fence, s.shell, s.dwarf]) o.visible = true
  gl.render(s.scene, camera)
  assert.ok(gl.info.memory.textures > textures, 'late textures (the bone texture, the hidden uniforms\')')
  assert.ok(compiled >= 4, 'its compile did build the hidden things\' programs')
})

test('the late guard: counts programs and new textures from landing on, not a resize', () => {
  const L = { ...late, names: [] }
  stepGuard(L, 3, 40, [])
  assert.equal(L.compiles, 0, 'before landing nothing counts')
  landGuard(L, 40)
  stepGuard(L, 0, 40, [])
  stepGuard(L, 0, 36, []) // a render target dropped (a resize)...
  stepGuard(L, 0, 40, []) // ...and made again: not an upload
  assert.equal(L.uploads, 0)
  stepGuard(L, 1, 41, [{ name: 'element props (both sides)' }])
  assert.equal(L.compiles, 1)
  assert.equal(L.uploads, 1)
  assert.deepEqual(L.names, ['element props (both sides)'])
  assert.equal(texturesOf({ uniforms: { a: { value: null }, b: { value: { isTexture: true } } } }).size, 1)
})

test('every runtime texture is made under the black: the world mounts warmScene, the hills and the note load before it', () => {
  const world = fs.readFileSync(path.join(ROOT, 'src/world/World.jsx'), 'utf8')
  assert.match(world, /warmScene\(gl, scene, camera, shaderName\)/)
  assert.match(world, /hillsPicture\(\)/, 'the big map\'s hills picture under the black')
  assert.match(world, /use\(loadNote\(\)\)/, 'the note drawn before the warm up')
  const digits = fs.readFileSync(path.join(ROOT, 'src/world/digits.js'), 'utf8')
  assert.doesNotMatch(digits, /\.then\(draw\)/, 'the digits never redraw (re-upload) after a late font')
  assert.match(world, /use\(loadDigitFont\(\)\)/, 'their font loaded under the black')
  const fd = fs.readFileSync(path.join(ROOT, 'src/engine/FrameDriver.jsx'), 'utf8')
  assert.match(fd, /stepGuard\(late/)
  const perf = fs.readFileSync(path.join(ROOT, 'src/engine/PerfMeter.jsx'), 'utf8')
  assert.match(perf, /late compiles: \$\{late\.compiles\}/)
  assert.match(perf, /late uploads: \$\{late\.uploads\}/)
})

test('the sand\'s cost by quality: no pool loop, the contact loops bounded, the detail a uniform branch', async () => {
  const { SAND_HEIGHT, CONTACT } = await import('../src/world/sandHeight.js')
  const sand = fs.readFileSync(path.join(ROOT, 'src/world/Sand.jsx'), 'utf8')
  assert.doesNotMatch(sand, /uPool/, 'the installations\' pools are gone from the sand')
  assert.match(CONTACT, /float\(i\) >= uContactN\.x\) break/)
  assert.match(CONTACT, /float\(j\) >= uContactN\.y\) break/)
  assert.match(sand, /rk > 0\.0 && uSandDetail > 0\.5/, 'the ripples by the detail branch')
  assert.equal((sand.match(/uSandDetail > 0\.5/g) || []).length, 3, 'the ripples, the pebbles, the ember cracks')
  // the hills stay in the vertex shader only
  const frag = sand.slice(sand.indexOf('const FRAG'))
  assert.doesNotMatch(frag.slice(0, frag.indexOf('export function sectorLooks')), /groundWith|\$\{SAND_HEIGHT\}/)
  void SAND_HEIGHT
  const Q = config.qualityLevels
  assert.deepEqual([Q.high.footSlots, Q.medium.footSlots, Q.low.footSlots], [16, 8, 4])
  assert.deepEqual([Q.high.sandDetail, Q.medium.sandDetail, Q.low.sandDetail], [1, 0, 0])
  for (const q of Object.values(Q)) assert.ok(q.spotSlots <= config.contact.spots && q.footSlots <= config.contact.slots)
})

test('the Gate: high clouds at medium\'s cost, fewer binary columns, the fine parts their own near draw; an unknown GPU starts at 1x high', async () => {
  const O = config.world.gate.octaves
  const cost = (o) => 2 * Math.ceil(o[0]) + 2 * Math.ceil(o[1]) + Math.ceil(o[2])
  assert.equal(cost(O.high), cost(O.medium), 'high costs what medium does')
  assert.ok(cost(O.high) < cost([3, 3, 4]))
  assert.ok(config.qualityLevels.high.binary < 1)
  const { splitByPart, FINE_PARTS } = await import('../src/world/splitGeo.js')
  const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed()
  const n = g.attributes.position.count
  g.setIndex([...Array(n).keys()])
  g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(n).map((_, i) => (i < 6 ? 3 : 7)), 1))
  const [fine, body] = splitByPart(g, (p) => FINE_PARTS.has(p))
  assert.equal(fine.index.count + body.index.count, n)
  assert.equal(fine.attributes.position.count, 6)
  assert.equal(body.attributes.position.count, n - 6)
  const { buildLadder, startStepFor } = await import('../src/engine/ladder.js')
  const P = config.performance
  const lad = buildLadder(P, 2)
  const s = lad[startStepFor(lad, 'unknown', P)]
  assert.equal(s.scale, 1)
  assert.equal(s.level, 'high')
})
