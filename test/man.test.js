// The man (public/models/man.glb), the sand height he stands on, and the
// one-link switches (engine/env.js).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import config from '../src/game.config.js'
import { groundAt } from '../src/world/ground.js'

const ROOT = path.resolve(import.meta.dirname, '..')
const MODEL = path.join(ROOT, 'public', config.man.model)

test('the man: one small CC0 file with its license beside it, holding Idle, Walk and Run', () => {
  const size = fs.statSync(MODEL).size
  assert.ok(size < 2 * 1024 * 1024, `man.glb is ${(size / 1024).toFixed(0)} kB (under 2 MB)`)
  const license = fs.readFileSync(path.join(path.dirname(MODEL), 'man.LICENSE.txt'), 'utf8')
  assert.match(license, /CC0 1\.0/)
  assert.match(license, /Quaternius/)
  // the GLB's JSON chunk: its clips, one skinned mesh, meshopt compressed
  const buf = fs.readFileSync(MODEL)
  assert.equal(buf.toString('ascii', 0, 4), 'glTF')
  const jsonLen = buf.readUInt32LE(12)
  const json = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen))
  assert.deepEqual(json.animations.map((a) => a.name).sort(), ['Idle', 'Run', 'Walk'])
  assert.equal(json.skins.length, 1)
  assert.equal(json.meshes.length, 1, 'one mesh')
  assert.equal(json.meshes[0].primitives.length, 1, 'one draw call')
  assert.ok(json.extensionsUsed.includes('EXT_meshopt_compression'))
  const attrs = Object.keys(json.meshes[0].primitives[0].attributes)
  for (const a of ['POSITION', 'NORMAL', 'COLOR_0', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0']) assert.ok(attrs.includes(a), `has ${a}`)
})

// The parts' numbers (tools/build-man.mjs PART, read by ManModel.jsx)
const HOOD = 4
const HOOD_INSIDE = 5

async function loadMan() {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js')
  const { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js')
  const buf = fs.readFileSync(MODEL)
  const loader = new GLTFLoader()
  loader.setMeshoptDecoder(MeshoptDecoder)
  const gltf = await loader.parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '')
  let mesh = null
  gltf.scene.traverse((o) => {
    if (o.isSkinnedMesh) mesh = o
  })
  return { gltf, mesh }
}

test('the hood: it exists, is skinned to his head, and is closed and solid (no open edges anywhere)', async () => {
  const { gltf, mesh } = await loadMan()
  assert.ok(mesh, 'the model file loads (one skinned mesh)')
  assert.deepEqual(gltf.animations.map((a) => a.name).sort(), ['Idle', 'Run', 'Walk'])
  const g = mesh.geometry
  const pos = g.attributes.position
  const col = g.attributes.color
  const idx = g.index.array
  const part = (i) => Math.floor(col.getX(i) * 8 + 0.5)
  const rimOk = (i) => col.getZ(i)
  const isHood = (i) => part(i) === HOOD || part(i) === HOOD_INSIDE
  // weld by position (the opening's strip has its own vertices for its own normals)
  const box = new (await import('three')).Box3().setFromBufferAttribute(pos)
  const q = (box.max.x - box.min.x) * 1e-5
  const key = new Map()
  const weld = (i) => {
    const k = `${Math.round(pos.getX(i) / q)},${Math.round(pos.getY(i) / q)},${Math.round(pos.getZ(i) / q)}`
    if (!key.has(k)) key.set(k, key.size)
    return key.get(k)
  }
  const edges = new Map()
  let tris = 0
  let outer = 0
  let inside = 0
  for (let t = 0; t < idx.length; t += 3) {
    const v = [idx[t], idx[t + 1], idx[t + 2]]
    if (!v.every(isHood)) continue
    tris++
    for (const i of v) part(i) === HOOD ? outer++ : inside++
    const w = v.map(weld)
    if (w[0] === w[1] || w[1] === w[2] || w[0] === w[2]) continue // a sliver where the hood tucks into the hoodie
    for (let e = 0; e < 3; e++) {
      const a = w[e]
      const b = w[(e + 1) % 3]
      const k = `${a}>${b}`
      edges.set(k, (edges.get(k) || 0) + 1)
    }
  }
  assert.ok(tris > 1000, `the hood has ${tris} triangles`)
  assert.ok(outer > 0 && inside > 0, 'an outer skin and a dark inner skin')
  let open = 0
  let twice = 0
  for (const [k, c] of edges) {
    const [a, b] = k.split('>')
    const back = edges.get(`${b}>${a}`) || 0
    if (back === 0) open++
    if (c > 1) twice++
  }
  assert.equal(open, 0, 'no open edges: every edge of the hood is shared by a triangle on the other side')
  assert.equal(twice, 0, 'wound the same way all over (so every face points out of the solid)')
  // skinned to the head (and lower down to the hoodie under it)
  const headBone = mesh.skeleton.bones.findIndex((b) => b.name === 'Head')
  const si = g.attributes.skinIndex
  const sw = g.attributes.skinWeight
  let onHead = 0
  let hoodVerts = 0
  for (let i = 0; i < pos.count; i++) {
    if (!isHood(i)) continue
    hoodVerts++
    for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === headBone && sw.getComponent(i, k) > 0.5) onHead++
    // no gold ring: the rim light never touches the inside or the face opening's strip
    if (part(i) === HOOD_INSIDE) assert.equal(rimOk(i), 0)
  }
  assert.ok(onHead > hoodVerts * 0.4, `most of it moves with his head (${onHead} of ${hoodVerts})`)
})

test('the sand height (ground.js): flat where you land, gentle mounds further out', () => {
  const s = config.world.sand
  assert.ok(Math.abs(groundAt(0, config.player.startDistance)) < 1e-12, 'flat at the landing spot (it matches the painting)')
  assert.ok(Math.abs(groundAt(5, 5)) < 1e-12)
  let max = 0
  let prev = groundAt(40, 0)
  for (let i = 1; i <= 2000; i++) {
    const a = i * 0.0131
    const r = 30 + (i % 190)
    const h = groundAt(Math.cos(a) * r, Math.sin(a) * r)
    assert.ok(Number.isFinite(h))
    max = Math.max(max, Math.abs(h))
    prev = h
  }
  assert.ok(max <= s.dunes + 1e-9, `never taller than the dunes (${max.toFixed(3)} m)`)
  assert.ok(max > s.dunes * 0.2, 'but there are mounds')
  // smooth: a step of 10 cm never jumps more than a couple of centimeters
  for (let x = 30; x < 200; x += 7.3) assert.ok(Math.abs(groundAt(x, 50) - groundAt(x + 0.1, 50)) < 0.02)
  assert.ok(Number.isFinite(prev))
})

async function envAt(href) {
  const u = new URL(href)
  globalThis.location = { hostname: u.hostname, search: u.search }
  const env = await import(`../src/engine/env.js?t=${Math.random()}`)
  delete globalThis.location
  return { DEV: env.DEV, PERF: env.PERF }
}

test('one link: dev tools and the meter on locally, ?play turns them off, other hosts have none', async () => {
  assert.deepEqual(await envAt('http://localhost:4173/'), { DEV: true, PERF: true })
  assert.deepEqual(await envAt('http://127.0.0.1:4173/?states=all'), { DEV: true, PERF: true })
  assert.deepEqual(await envAt('http://localhost:4173/?play'), { DEV: false, PERF: false })
  assert.deepEqual(await envAt('https://game.example.com/'), { DEV: false, PERF: false })
  assert.deepEqual(await envAt('https://game.example.com/?dev'), { DEV: false, PERF: false })
  assert.deepEqual(await envAt('https://game.example.com/?perf'), { DEV: false, PERF: true })
})
