// The unlock graph, sector states and saving (src/progress/progress.js).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import config from '../src/game.config.js'
import { GATE_ID } from '../src/sectors/geometry.js'
import { makeSectors } from '../src/sectors/sectors.js'
import {
  ALL_IDS,
  SPINE,
  START_ID,
  UNLOCK_GRAPH,
  addCodex,
  addGems,
  applyProgress,
  finishLayer,
  freshProgress,
  loadProgress,
  makeSolid,
  opensOf,
  parseSave,
  saveProgress,
  serialize,
  unlockAll,
  visit,
} from '../src/progress/progress.js'

const sectors = makeSectors()
const at = (id) => sectors.find((s) => s.id === id)

test('the unlock graph: the Switchboard opens A; A opens B and C (the beam spine)', () => {
  assert.equal(ALL_IDS.length, 33)
  assert.equal(new Set(ALL_IDS).size, 33, 'no sector twice')
  assert.equal(ALL_IDS.at(-1), GATE_ID)
  const place = (id) => [at(id).ring, at(id).slice]
  assert.deepEqual(place(START_ID), [1, 1], 'the Switchboard: Ring 1 slice 1')
  assert.deepEqual(place(SPINE.A), [4, 5], 'A, the Pulley: Ring 4 slice 5 (just south of the Gate)')
  assert.deepEqual(place(SPINE.B), [3, 8], 'B: Ring 3 slice 8 (upper left)')
  assert.deepEqual(place(SPINE.C), [3, 2], 'C: Ring 3 slice 2 (upper right)')
  assert.deepEqual(opensOf(START_ID), [SPINE.A])
  assert.deepEqual([...opensOf(SPINE.A)].sort(), [SPINE.B, SPINE.C].sort(), 'A opens more than one sector')
  assert.deepEqual(opensOf(SPINE.B), [], 'B and C open no sector (both solved wake the Switchboard)')
  assert.deepEqual(opensOf(SPINE.C), [])
  for (const [from, list] of Object.entries(UNLOCK_GRAPH)) for (const id of list) assert.ok(ALL_IDS.includes(id) && id !== Number(from), `${from} → ${id}`)
  // the Switchboard is near where you land? A is: just south of the Gate
  assert.ok(Math.hypot(at(SPINE.A).center.x, at(SPINE.A).center.z) < 70)
})

test('solving along the graph opens exactly what it should, once', () => {
  let p = freshProgress()
  const newOnes = () => ALL_IDS.filter((id) => p.sectors[id].state === 'new').sort((a, b) => a - b)
  assert.deepEqual(newOnes(), [START_ID], 'a new game: only the Switchboard is new')
  assert.ok(ALL_IDS.filter((id) => id !== START_ID).every((id) => p.sectors[id].state === 'locked'))
  p = finishLayer(visit(p, START_ID), START_ID, 'prove')
  assert.equal(p.sectors[START_ID].state, 'solved')
  assert.deepEqual(newOnes(), [SPINE.A])
  p = finishLayer(p, SPINE.A, 'prove')
  assert.deepEqual(newOnes(), [SPINE.B, SPINE.C].sort((a, b) => a - b), 'A opens both B and C')
  // B and C in either order; solving again never re-locks or re-opens anything
  for (const order of [
    [SPINE.B, SPINE.C],
    [SPINE.C, SPINE.B],
  ]) {
    let q = p
    for (const id of order) q = finishLayer(q, id, 'prove')
    assert.deepEqual(
      ALL_IDS.filter((id) => q.sectors[id].state === 'solved').sort((a, b) => a - b),
      [START_ID, SPINE.A, SPINE.B, SPINE.C].sort((a, b) => a - b),
    )
    assert.deepEqual(finishLayer(q, SPINE.A, 'prove').sectors[SPINE.B], q.sectors[SPINE.B])
  }
})

test("LOVE still comes from each sector's own bit, whatever order they are solved in", () => {
  let p = freshProgress()
  // solve everything in a scrambled order (straight through the save, as ?dev could)
  const order = [...ALL_IDS].filter((id) => id !== GATE_ID).sort((a, b) => ((a * 13) % 33) - ((b * 13) % 33))
  for (const id of order) p = finishLayer(p, id, 'prove')
  const shown = applyProgress(sectors, p)
  for (let ring = 1; ring <= 4; ring++) {
    const bits = shown
      .filter((s) => s.ring === ring)
      .sort((a, b) => a.slice - b.slice)
      .map((s) => {
        assert.equal(s.state, 'solved')
        return s.bit
      })
      .join('')
    assert.equal(String.fromCharCode(parseInt(bits, 2)), 'LOVE'[ring - 1], `Ring ${ring}`)
  }
})

test('states: visiting, turning solid, layers, gems and codex', () => {
  let p = freshProgress()
  const before = p
  assert.equal(visit(p, 2), p, 'a locked sector stays locked when you walk in')
  assert.equal(visit(p, SPINE.A), p)
  p = makeSolid(p, 1)
  assert.equal(p.sectors[1].state, 'open')
  assert.equal(p.sectors[1].solid, true)
  assert.equal(before.sectors[1].state, 'new', 'progress objects never change in place')
  p = finishLayer(p, 1, 'learn')
  assert.equal(p.sectors[1].layers.learn, true)
  assert.equal(p.sectors[1].state, 'open', 'Learn alone does not solve the sector')
  p = addGems(addCodex(addCodex(p, 'lantern-byte'), 'lantern-byte'), 1)
  assert.deepEqual(p.codex, ['lantern-byte'])
  assert.equal(p.gems, 1)
  const all = unlockAll(freshProgress())
  assert.ok(ALL_IDS.every((id) => all.sectors[id].state !== 'locked'))
  const shown = applyProgress(sectors, p)
  assert.equal(shown.find((s) => s.id === 1).state, 'open')
  assert.equal(shown.find((s) => s.id === GATE_ID).state, 'open')
  assert.equal(shown.find((s) => s.id === 2).state, 'locked')
})

// a tiny localStorage stand-in
function memoryStorage(initial = {}) {
  const data = { ...initial }
  return { data, getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => (data[k] = String(v)) }
}

test('a save survives a round trip', () => {
  let p = makeSolid(freshProgress(), 1)
  p = finishLayer(p, 1, 'prove')
  p = finishLayer(p, SPINE.A, 'master')
  p = addCodex(addGems(p, 1), 'lantern-byte')
  const store = memoryStorage()
  assert.ok(saveProgress(store, p))
  assert.ok(store.data[config.save.key].includes(`"v":${config.save.version}`), 'under one versioned key')
  assert.deepEqual(loadProgress(store), p)
  assert.deepEqual(parseSave(serialize(p)), p)
})

test('a broken, old or odd save falls back to a fresh game', () => {
  const fresh = freshProgress()
  const key = config.save.key
  const good = JSON.parse(serialize(fresh))
  const bad = [
    'not json {',
    'null',
    '42',
    JSON.stringify({ ...good, v: 9 }), // (Run 22: versions 10 to 12 are carried over: the newest older one that starts fresh is 9)
    JSON.stringify({ ...good, v: 1 }), // a Run 6 save (the straight chain): a fresh game
    JSON.stringify({ ...good, v: config.save.version + 1 }),
    JSON.stringify({ ...good, gems: -3 }),
    JSON.stringify({ ...good, gems: 1.5 }),
    JSON.stringify({ ...good, codex: [1, 2] }),
    JSON.stringify({ ...good, sectors: { ...good.sectors, 5: { state: 'shiny', solid: false, layers: {} } } }),
    JSON.stringify({ ...good, sectors: { ...good.sectors, 7: undefined } }),
    JSON.stringify({ ...good, sectors: Object.fromEntries(Object.keys(good.sectors).map((k) => [k, { state: 'locked', solid: false, layers: {} }])) }),
    JSON.stringify({ ...good, act1: undefined }), // a Run 7 shape (no Act 1 state)
    JSON.stringify({ ...good, act1: { ...good.act1, weights: 16 } }),
    JSON.stringify({ ...good, act1: { ...good.act1, turnB: -1 } }),
    JSON.stringify({ ...good, act1: { ...good.act1, loop: 'yes' } }),
  ]
  for (const text of bad) assert.deepEqual(loadProgress(memoryStorage({ [key]: text })), fresh, text.slice(0, 40))
  assert.deepEqual(loadProgress(memoryStorage()), fresh, 'no save: a fresh game')
  const throwing = {
    getItem() {
      throw new Error('storage is off')
    },
    setItem() {
      throw new Error('storage is full')
    },
  }
  assert.deepEqual(loadProgress(throwing), fresh)
  assert.equal(saveProgress(throwing, fresh), false, 'a failed write is quiet')
  assert.deepEqual(loadProgress(undefined), fresh, 'no storage at all')
})
