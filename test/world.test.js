// The sand height the player and every puzzle piece stand on, and the
// one-link switches (engine/env.js). (Run 8: the man and his tests are gone.)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import config from '../src/game.config.js'
import { groundAt } from '../src/world/ground.js'

test('the sand height (ground.js): flat where you land, gentle mounds further out', () => {
  const s = config.world.sand
  assert.ok(Math.abs(groundAt(0, config.player.startDistance)) < 1e-12, 'flat at the landing spot')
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
