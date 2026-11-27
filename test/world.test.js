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
