// Run 27's tests. Part A: the dev tools hidden behind the secret switch (engine/env.js), their own chunk.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import config from '../src/game.config.js'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')

// the static import graph from a file (relative imports only; a dynamic import() is not followed)
export function staticGraph(entry) {
  const seen = new Set()
  const walk = (f) => {
    if (seen.has(f)) return
    seen.add(f)
    const src = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
    for (const m of src.matchAll(/(?:^|\n)\s*(?:import|export)\s[^'"]*?from\s+'(\.[^']+)'|(?:^|\n)\s*import\s+'(\.[^']+)'/g)) {
      const spec = m[1] || m[2]
      let p = path.resolve(path.dirname(f), spec)
      if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) continue
      if (!/\.(m?js|jsx)$/.test(p)) continue
      walk(p)
    }
  }
  walk(path.join(ROOT, entry))
  return [...seen].map((f) => path.relative(ROOT, f))
}

const DEV_ONLY = ['src/dev/DevTools.jsx', 'src/dev/DevPanel.jsx', 'src/dev/PerfMeter.jsx', 'src/dev/devPlay.js', 'src/dev/playthrough.js', 'src/dev/playEnv.js', 'src/dev/nextStep.js']

test('Run 27 A: the dev code is its own chunk: nothing the game loads at start reaches it (only a dynamic import does)', () => {
  const main = staticGraph('src/main.jsx')
  for (const f of DEV_ONLY) assert.ok(!main.includes(f), `${f} is not in the main chunk's static graph`)
  // the chunk's entry reaches all of it
  const devGraph = staticGraph('src/dev/DevTools.jsx')
  for (const f of DEV_ONLY) assert.ok(devGraph.includes(f), `${f} is in the dev chunk`)
  const env = read('src/engine/env.js')
  assert.match(env, /import\('\.\.\/dev\/DevTools\.jsx'\)/, 'the one dynamic import')
  assert.equal((read('src/App.jsx').match(/from '\.\/dev\//g) || []).length, 0, 'App imports nothing from src/dev statically')
  assert.ok(!/from '\.\.\/dev\//.test(read('src/world/World.jsx')), 'World imports nothing from src/dev statically')
})

test('Run 27 A: no address switch anywhere (?play, ?perf, ?dev, ?states), the old flags and files gone', () => {
  const files = staticGraph('src/main.jsx').concat(staticGraph('src/dev/DevTools.jsx'))
  for (const f of new Set(files)) {
    const s = read(f)
    assert.ok(!/location\.search/.test(s), `${f}: never reads the address`)
    assert.ok(!/\b(PERF|PLAY|LOCAL)\b\s*(=|&&|\|\|)|import \{[^}]*\b(DEV|PERF|PLAY|LOCAL)\b[^}]*\} from '[^']*env/.test(s), `${f}: no old env flags`)
  }
  assert.ok(!fs.existsSync(path.join(ROOT, 'src/engine/dev.js')))
  assert.ok(!fs.existsSync(path.join(ROOT, 'src/DevPanel.jsx')))
  assert.ok(!fs.existsSync(path.join(ROOT, 'src/engine/PerfMeter.jsx')))
  const sectors = read('src/sectors/sectors.js')
  assert.ok(!/statesMode|applyStates|sectorsForVisit/.test(sectors), 'the ?states preview is gone')
})

test('Run 27 A: everything dev shows only with the switch on (the panel, the meter, the cheat button, the map\'s crosshair and jumps), never saved', () => {
  const app = read('src/App.jsx')
  assert.match(app, /const DEV = dev\.on/)
  assert.match(app, /\{DEV && inWorld && !shot && !codexOpen && <dev\.mod\.DevPanel sectors=\{sectors\} \/>\}/)
  assert.match(app, /\{DEV && <dev\.mod\.PerfMeter \/>\}/)
  assert.match(app, /onPick=\{DEV \|\| progress\.power\?\.fly \? pickOnFullMap : null\}/)
  assert.match(app, /dev=\{DEV\}/)
  assert.match(app, /if \(DEV && !\(shift && live\.power\.fly\)\) return jumpFromFullMap\(pt\)/)
  // a player's Fly flight still works with the switch off
  assert.match(app, /if \(live\.power\.fly && s && s\.state !== 'locked'\) return flyTo\(s\)/)
  // the switch is never saved: no storage in env.js
  assert.ok(!/localStorage|sessionStorage|document\.cookie/.test(read('src/engine/env.js')))
  assert.deepEqual(config.dev.secret, { presses: 3, seconds: 2, noteSeconds: 1.5 })
  // the note: brass, small caps, its length a CSS variable
  const css = read('src/styles.css')
  assert.match(css, /\.dev-note \{[^}]*font-variant: small-caps;[^}]*animation: dev-note var\(--note, 1\.5s\)/)
  // the meter's F works only inside the dev chunk
  assert.ok(read('src/dev/PerfMeter.jsx').includes('fpsMeterKey'))
})

test('Run 27 A: the dev chunk wires its frame work and its stop into the switch', async () => {
  const dt = read('src/dev/DevTools.jsx')
  assert.match(dt, /devState\.step = stepDev/)
  assert.match(dt, /devState\.stop = stopDev/)
  assert.match(read('src/world/World.jsx'), /if \(devState\.on && devState\.step\) devState\.step\(dt\)/)
  const { devPlay, stopDev, startCheat } = await import('../src/dev/devPlay.js')
  startCheat('nobody')
  assert.ok(devPlay.cheat)
  stopDev()
  assert.equal(devPlay.cheat, null)
})
