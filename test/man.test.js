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
