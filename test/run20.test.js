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
