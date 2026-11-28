// RUN 20'S TESTS: the pointer (a longer use reach and the hover ring's
// size), the sector gates (their puzzles, fences, keep outs, jesters,
// hints, the walkthrough's 48 steps and the save's carry over) and the
// light installations (their places, pools and light slots), and the
// heap check over the new frame code.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import config from '../src/game.config.js'

const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')

// ── PART A: THE POINTER ─────────────────────────────────────────────────
test('the use reach is 4.5 m from your eyes for every usable thing (the rabbit keeps its 6 m); the nearest hit wins, and a thing in front (even out of reach) hides what is behind it', async () => {
  const { nearestUsable } = await import('../src/engine/hoverRing.js')
  assert.equal(config.interact.reach, 4.5)
  assert.equal(config.jester.rabbit.useReach, 6)
  const D = new Float64Array(4)
  const R = new Float64Array(4)
  const pick = (ds, rs) => {
    ds.forEach((d, i) => (D[i] = d))
    rs.forEach((r, i) => (R[i] = r))
    return nearestUsable(D, R, ds.length)
  }
  assert.equal(pick([4.4], [NaN]), 0, 'a machine at 4.4 m is in reach')
  assert.equal(pick([4.6], [NaN]), -1, '...at 4.6 m it is not')
  assert.equal(pick([3.0, 2.0], [NaN, NaN]), 1, 'the nearer of two along the dot wins')
  assert.equal(pick([4.2, 2.6], [NaN, NaN]), 1, 'a part behind another is never picked')
  assert.equal(pick([5.5], [6]), 0, 'the rabbit at 5.5 m')
  assert.equal(pick([4.8, 5.5], [NaN, 6]), -1, 'a machine out of reach in front hides the rabbit behind it')
  assert.equal(pick([Infinity, Infinity], [NaN, NaN]), -1)
  // the use check uses it, and sets the ring's width from the hit's distance
  const it = src('world/Interact.jsx')
  assert.ok(it.includes('nearestUsable(') && it.includes("setProperty('--ring'"))
  // every close view still starts from 4.5 m: a close view glides from wherever you stand (enterView / kit.pose: a fixed pose, not a distance)
  assert.ok(!/reach/.test(src('world/closeView.js')), 'a close view never reads the reach')
})

test('the hover ring: small at 4.5 m, growing smoothly as you come closer, about 3 times the far size at 1 m and capped there; a fixed table of widths (no garbage)', async () => {
  const { ringSize, RING_WIDTHS, ringWidthString } = await import('../src/engine/hoverRing.js')
  const K = config.interact.ring
  const far = ringSize(4.5)
  assert.ok(Math.abs(far - K.farSize) < 1e-9, 'its far size at the reach')
  assert.ok(Math.abs(ringSize(1) - 3 * K.farSize) < 1e-9 && K.nearK === 3, 'three times that at 1 m')
  assert.equal(ringSize(0.4), ringSize(1), 'capped nearer than 1 m')
  assert.equal(ringSize(6), far, 'never smaller than its far size')
  let last = ringSize(4.5)
  let jump = 0
  for (let d = 4.5; d >= 1; d -= 0.01) {
    const s = ringSize(d)
    assert.ok(s >= last - 1e-9, `it grows as you come in (${d.toFixed(2)} m)`)
    jump = Math.max(jump, s - last)
    last = s
  }
  assert.ok(jump < 0.2, `smoothly: never more than ${jump.toFixed(3)} px for 1 cm`)
  // the rabbit, at its own 6 m reach, starts at the same small size
  assert.ok(Math.abs(ringSize(6, 6) - K.farSize) < 1e-9)
  assert.ok(RING_WIDTHS.includes(ringWidthString(2.2)), 'its widths come from a table made once')
  // its look: CSS only (no 3D cost), breathing and a shimmer round its rim, timings from config
  const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
  assert.ok(css.includes('@keyframes ring-breath') && css.includes('@keyframes ring-shimmer') && css.includes('var(--ring'))
  assert.ok(src('App.jsx').includes("'--breath'") && src('App.jsx').includes("'--shimmer'"))
})

// a progress with every fenced sector open (new) and its gate still shut
async function shutGates() {
  const { freshProgress, unlockAll } = await import('../src/progress/progress.js')
  return unlockAll(freshProgress())
}
// (Run 21) the fences' geometry, keep outs, walkthrough, hints and heap check are rebuilt for the wedge fences in test/run21.test.js
// ── PART B: THE SECTOR GATES ────────────────────────────────────────────
import v8 from 'node:v8'
import vm from 'node:vm'

test('every gate puzzle: exactly one answer of all its settings (brute force), its answer the one it names, no setting starts right, whole numbers only', async () => {
  const { PUZZLES, FENCED, FENCE_SECTORS, settingsCount } = await import('../src/levels/gates/index.js')
  const { BRANCH_IDS } = await import('../src/beam/branch.js')
  assert.deepEqual(FENCED, ['H', 'W', 'A', 'G', 'N', 'J', 'Lp'], 'Honeycomb, First Words, The Abacus, Doors, One Crystal, Light Jars, Loops (Run 21: 7, The Vault\'s removed)')
  for (const k of FENCED) assert.equal(FENCE_SECTORS[k], BRANCH_IDS[k], `${k}'s sector`)
  for (const k of FENCED) {
    const P = PUZZLES[k]
    const n = settingsCount(k)
    const right = []
    for (let v = 0; v < n; v++) if (P.read(v).right) right.push(v)
    assert.deepEqual(right, [P.ANSWER], `${k} (${P.NAME}): one answer of ${n}`)
    assert.ok(!P.read(P.START).right, `${k}: its start is not right`)
    assert.ok(P.CONTROLS.every((c) => Number.isInteger(c) && c >= 2) && P.KINDS.length === P.CONTROLS.length)
    for (const name of ['VOLTS', 'LAMP', 'TARGET', 'LIMIT', 'SCALE', 'AMP_SCALE', 'STRENGTH', 'BEAT']) if (P[name] != null) assert.ok(Number.isInteger(P[name]), `${k}.${name} is a whole number`)
    for (const arr of [P.COILS, P.TURNS]) if (arr) assert.ok(arr.every(Number.isInteger))
    assert.ok(P.NAME && P.REAL && P.CODEX && P.CODEX_ID)
  }
  // what each teaches, at its answer
  const r = (k, v) => PUZZLES[k].read(v)
  assert.ok(r('H', 0b1111).hot && r('H', 0b1111).lamps[0] < 0.01, 'the closed loop: the switch across the lamp shorts it (dark, the wire hot)')
  assert.ok(r('W', 0b001).lamps.every((l) => l > 0.2 && l < 0.3), 'in series both lamps glow dim')
  assert.ok(r('W', 0b111).hot, 'all three plugs short the battery')
  assert.equal(r('A', PUZZLES.A.ANSWER).amps, 2, "Ohm's law: 12 V over 6 ohms is 2 A")
  assert.ok(r('A', 0).hot, 'every coil bypassed: a short')
  assert.equal(PUZZLES.V, undefined, '(Run 21) The Vault\'s Divider is gone')
  assert.equal(r('N', PUZZLES.N.ANSWER).pull, 22)
  assert.ok(r('N', 0b11111).jam, '15 turns × 2 cells jams the latch')
  assert.ok(r('J', 1 + 2 * 2 + 6).burn, 'the big current into the base burns the fuse')
  assert.equal(r('Lp', PUZZLES.Lp.ANSWER).period, 9)
})

test('the Codex: an entry for each gate on its act\'s page just after its lesson ("???" until solved), with its circuit drawing; the cheat sheet gains one circuits table and stays one page', async () => {
  const { GATE_ENTRIES, codexPages } = await import('../src/progress/codex.js')
  const { TABLES, cheatSheet } = await import('../src/progress/cheatSheet.js')
  const { openFence, freshProgress } = await import('../src/progress/progress.js')
  assert.equal(GATE_ENTRIES.length, 7) // (Run 21: 7 gates)
  for (const e of GATE_ENTRIES) {
    assert.ok(e.figure?.kind === 'circuit' && e.figure.items.length > 4, `${e.name}: a circuit drawing`)
    assert.ok(e.lesson > Math.floor(e.lesson) && e.page >= 1 && e.page <= 4)
  }
  let p = await shutGates()
  assert.ok(codexPages(p).flatMap((g) => g.entries).filter((e) => e.gate).every((e) => !e.earned), '??? until solved')
  assert.ok(!TABLES.find((t) => t.key === 'circuits').when(p))
  p = openFence(p, 'A')
  assert.ok(codexPages(p).flatMap((g) => g.entries).find((e) => e.gate === 'A').earned)
  const t = TABLES.find((x) => x.key === 'circuits')
  assert.ok(t.when(p) && t.rows().join(' ').includes('V = I × R'))
  assert.ok(t.rows().some((r) => r.startsWith('series')) && t.rows().some((r) => r.startsWith('parallel')))
  assert.ok(cheatSheet(freshProgress()).fits)
})

// ── THE HEAP CHECK OVER THE NEW FRAME CODE ──────────────────────────────
v8.setFlagsFromString('--expose-gc')
const gc = vm.runInNewContext('gc')
// the lowest of 3 windows of n frames, each read in chunks of 1,000 with a collection before each (Run 12's lesson)
function measure(frame, n = 10000, warm = 3 * n) {
  for (let i = 0; i < warm; i++) frame(i)
  let best = Infinity
  for (let w = 0; w < 3; w++) {
    gc()
    gc()
    let alloc = 0
    for (let c = 0; c < n; c += 1000) {
      gc()
      const a = process.memoryUsage().heapUsed
      for (let i = c; i < c + 1000; i++) frame(warm + w * n + i)
      alloc += process.memoryUsage().heapUsed - a
    }
    best = Math.min(best, alloc)
  }
  return best
}

// (Run 25: the light installations are gone, and their three tests with them: their place, their keep outs and their
// one light each. The light slot count and the crystals' lights that took the installations' slots: test/run25.test.js)

test('the frame meter: Brave\'s hidden renderer string reads as hidden, not as a GPU named "Brave"', async () => {
  const { rendererOf } = await import('../src/engine/gpu.js')
  const fake = (name) => ({ getExtension: () => ({ UNMASKED_RENDERER_WEBGL: 1 }), getParameter: (k) => (k === 1 ? name : 'WebKit WebGL'), RENDERER: 2 })
  assert.ok(rendererOf(fake('Brave')).startsWith('hidden by Brave'))
  assert.equal(rendererOf(fake('ANGLE (Intel, Intel(R) Iris(TM) Plus Graphics 655)')), 'ANGLE (Intel, Intel(R) Iris(TM) Plus Graphics 655)')
})
