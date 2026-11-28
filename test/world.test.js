// The sand height the player and every puzzle piece stand on, and the
// one-link switches (engine/env.js). (Run 8: the man and his tests are gone.)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import config from '../src/game.config.js'
import { groundAt } from '../src/world/ground.js'

test('the sand height (ground.js): flat where you land, gentle mounds in the Gate\'s area, (Run 18) hills up to sand.hills.height between the pads', () => {
  const s = config.world.sand
  assert.ok(Math.abs(groundAt(0, config.player.startDistance)) < 1e-12, 'flat at the landing spot')
  assert.ok(Math.abs(groundAt(5, 5)) < 1e-12)
  let gateMax = 0
  let max = 0
  for (let i = 1; i <= 4000; i++) {
    const a = i * 0.0131
    const r = 14 + (i % 205)
    const h = groundAt(Math.cos(a) * r, Math.sin(a) * r)
    assert.ok(Number.isFinite(h))
    if (r < config.world.disc.gateRadius) gateMax = Math.max(gateMax, Math.abs(h))
    max = Math.max(max, h)
  }
  assert.ok(gateMax <= s.dunes + 1e-9, `the Gate's area keeps its gentle mounds (${gateMax.toFixed(3)} m)`)
  assert.ok(max <= s.dunes + s.hills.height + 1e-9, `never taller than the hills (${max.toFixed(2)} m)`)
  assert.ok(max > s.hills.height * 0.6, `but there are real hills (${max.toFixed(2)} m)`)
  // smooth: a step of 10 cm never climbs more than 9 cm (no cliffs)
  for (let x = 30; x < 200; x += 3.1) for (let z = -200; z < 200; z += 9.7) assert.ok(Math.abs(groundAt(x, z) - groundAt(x + 0.1, z)) < 0.09)
})

// (Run 27) the dev switch: off at every load on every host (no address switch), Shift and ? three times within 2 s toggles it
test('the dev switch: off by default everywhere, the address does nothing, Shift ? ? ? toggles it (never while typing)', async () => {
  for (const href of ['http://localhost:4173/', 'http://127.0.0.1:4173/?states=all', 'http://localhost:4173/?dev', 'https://game.example.com/?perf', 'https://game.example.com/?play']) {
    const u = new URL(href)
    globalThis.location = { hostname: u.hostname, search: u.search }
    const env = await import(`../src/engine/env.js?t=${Math.random()}`)
    delete globalThis.location
    assert.equal(env.devOn(), false, href)
    assert.equal(env.devState.on, false)
    assert.ok(!('DEV' in env) && !('PERF' in env) && !('PLAY' in env) && !('LOCAL' in env), 'no address switches left')
  }
  const env = await import('../src/engine/env.js')
  const st = env.createSecret()
  const q = (extra = {}) => ({ key: '?', shiftKey: true, repeat: false, target: null, ...extra })
  assert.equal(env.secretPress(st, q(), 0), false)
  assert.equal(env.secretPress(st, q(), 500), false)
  assert.equal(env.secretPress(st, q(), 1900), true, 'three within 2 s')
  // too slow: the first press drops out of the window
  assert.equal(env.secretPress(st, q(), 10000), false)
  assert.equal(env.secretPress(st, q(), 11000), false)
  assert.equal(env.secretPress(st, q(), 12100), false, 'the first of those is 2.1 s back')
  assert.equal(env.secretPress(st, q(), 12500), true)
  // "/" with Shift (other layouts) counts; a held key's repeats and Shift itself never do
  const s2 = env.createSecret()
  env.secretPress(s2, q({ key: '/' }), 0)
  env.secretPress(s2, q({ key: '?', repeat: true }), 100)
  env.secretPress(s2, q({ key: 'Shift' }), 150)
  env.secretPress(s2, q({ key: '/' }), 200)
  assert.equal(env.secretPress(s2, q({ key: '/' }), 300), true)
  // no Shift, another key between, or typing in a field: never
  const s3 = env.createSecret()
  env.secretPress(s3, q(), 0)
  env.secretPress(s3, q(), 10)
  assert.equal(env.secretPress(s3, q({ shiftKey: false }), 20), false)
  env.secretPress(s3, q(), 30)
  env.secretPress(s3, q(), 40)
  env.secretPress(s3, q({ key: 'w', shiftKey: false }), 50)
  assert.equal(env.secretPress(s3, q(), 60), false, 'another key breaks the row')
  const field = { tagName: 'INPUT' }
  const s4 = env.createSecret()
  for (let i = 0; i < 5; i++) assert.equal(env.secretPress(s4, q({ target: field }), i * 10), false)
  // the toggle: listeners hear it, turning off stops what the dev chunk runs
  const heard = []
  let stopped = 0
  const off = env.onDev((v) => heard.push(v))
  env.devState.stop = () => stopped++
  env.setDev(true)
  env.setDev(true)
  env.setDev(false)
  off()
  env.devState.stop = null
  assert.deepEqual(heard, [true, false])
  assert.equal(stopped, 1)
  assert.equal(env.devOn(), false)
})
