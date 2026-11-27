// RUN 18'S TESTS: the Gate fixes and its speed pass (part 1); the world
// upgrade (the hills, the drifts, the contact shadows, the elements, the
// rabbit and the jester: further down) and the heap check over every new
// frame update.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import v8 from 'node:v8'
import vm from 'node:vm'
import config from '../src/game.config.js'
import { columnOctaves, gateDetail } from '../src/world/gateLod.js'

const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')

v8.setFlagsFromString('--expose-gc')
const gc = vm.runInNewContext('gc')
function measure(frame, n = 10000) {
  for (let i = 0; i < 3 * n; i++) frame(i)
  let best = { alloc: Infinity, kept: Infinity }
  for (let w = 0; w < 3; w++) {
    gc()
    gc()
    const h0 = process.memoryUsage().heapUsed
    let alloc = 0
    for (let c = 0; c < n; c += 1000) {
      gc()
      const a = process.memoryUsage().heapUsed
      for (let i = c; i < c + 1000; i++) frame(i)
      alloc += process.memoryUsage().heapUsed - a
    }
    gc()
    gc()
    const h2 = process.memoryUsage().heapUsed
    best = { alloc: Math.min(best.alloc, alloc), kept: Math.min(best.kept, h2 - h0) }
  }
  return best
}

// ── PART 1: THE GATE'S FIXES AND ITS SPEED PASS ─────────────────────────
test("the bands are light inside the column's own shader: no shell round it, soft lit bands, a thin outline for the dark ones, the flashed bytes the same", () => {
  const bands = src('world/GateBands.jsx')
  assert.ok(!/<mesh/.test(bands) && !/glsl/.test(bands), 'GateBands.jsx draws nothing of its own')
  const col = src('world/GateColumn.jsx')
  for (const u of ['uBits[32]', 'uRings[4]', 'uRise[4]', 'uFlashBits[8]', 'vec2 bands(float y)']) assert.ok(col.includes(u), `the column reads ${u}`)
  assert.ok(src('world/World.jsx').includes('<GateBands progress={progress} veiled={veiled} />'))
  const G = config.gateBands
  assert.ok(G.soft > 0.05 && G.soft <= 0.3, 'soft top and bottom edges')
  assert.ok(G.line > 0 && G.line < 0.08 && G.dark < 0.5, 'a dark band is a faint thin outline')
  assert.ok(G.fogLeft <= 0.06, 'they still see very little of the fog (read from each Ring Lock)')
  // read from Ring 1 (Ring Lock L, 197 m out): most of a lit band's light is left
  const d = config.world.fog.density * G.fogLeft * 197
  assert.ok(Math.exp(-d * d) > 0.85)
})

test("the Gate's receiver ring: a slim brass band with a narrow glass strip that glows only where the branch lands; the beam's red capped on machines; the Gate's ruins and rocks never turn red with the loop", () => {
  const R = config.gateReceiver
  assert.ok(R.strip.height < R.band / 3 && R.glowReach > 0.2 && R.glowReach < 1.2)
  assert.ok(src('world/switchboardMaterials.js').includes('uEmitAt'))
  assert.ok(src('world/BranchExtras.jsx').includes('uEmitAt.value.set'))
  assert.ok(config.beam.lightCap < config.beam.lightStrength * 0.5 && config.beam.metalShare < 0.6)
  const F = src('world/Furniture.jsx')
  assert.ok(/ruinsMaterial[\s\S]*uRed = \{ value: 0 \}/.test(F) && F.includes('uRed: { value: 0 }, uDunes'), "the ruins' and rocks' own red, never the loop's")
})

test("the crystals are glass: dimmer, pale gold at the Gate (not white), the water seen through them", () => {
  const c = config.themes.gate.crystal
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
  assert.ok(r > b + 60 && g > b + 30, 'pale gold, not white')
  assert.ok(config.crystals.glow < 1)
  assert.ok(src('world/Crystals.jsx').includes('refract(-V, N'))
})

test("the speed pass: the column's clouds thin the nearer you stand (fractional octaves, never below the floor), the Gate's machines drawn within 40 m and their fine parts within 15 m", () => {
  const lod = { base: new Float32Array([3, 3, 4]), out: new Float32Array(3), d: 0 }
  const at = (d) => {
    lod.d = d
    columnOctaves(lod)
    return [...lod.out]
  }
  const near = at(7)
  const far = at(200)
  assert.deepEqual(far, [3, 3, 4], 'far away: the quality\'s own')
  const sum = (a) => a[0] * 2 + a[1] * 2 + a[2]
  assert.ok(sum(near) <= sum(far) * 0.55, `at the landing spot about half the noise: ${sum(near)} of ${sum(far)}`)
  for (let d = 0; d < 60; d += 0.5) {
    const a = at(d)
    const b = at(d + 0.5)
    for (let i = 0; i < 3; i++) {
      assert.ok(a[i] >= config.world.gate.lod.min[i] - 1e-6)
      assert.ok(b[i] - a[i] < 0.2, 'no pop: it changes a little at a time')
    }
  }
  lod.base.set([2, 1, 2]) // low
  assert.ok(at(100).every((v, i) => v <= [2, 1, 2][i]), 'never more than the quality allows')
  assert.equal(gateDetail(10), 2)
  assert.equal(gateDetail(20), 1)
  assert.equal(gateDetail(45), 0)
  assert.ok(src('world/switchboardMaterials.js').includes('uniform vec2 uFine'))
  assert.ok(src('world/FinaleScene.jsx').includes("new Set(['processor', 'workbench'])"))
  // the ladder: a step down at the Gate steps back up after 20 s smooth elsewhere
  assert.equal(config.performance.stepUpAwaySeconds, 20)
  assert.ok(src('engine/loop.js').includes('droppedAtGate[up] === 1 && smoothAway >= P.stepUpAwaySeconds'))
})

test('the heap check: the Gate column\'s level of detail (frame code alone)', (t) => {
  const lod = { base: new Float32Array([3, 3, 4]), out: new Float32Array(3), d: 0.5 }
  const r = measure((i) => {
    lod.d = (i % 400) * 0.25
    columnOctaves(lod)
  })
  assert.ok(r.alloc < 24 * 1024, `allocated ${(r.alloc / 1024).toFixed(1)} kB`)
  t.diagnostic(`gate lod: ${(r.alloc / 1024).toFixed(1)} kB allocated in 10,000 frames`)
})
