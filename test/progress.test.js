// The unlock chain, sector states and saving (src/progress/progress.js).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import config from '../src/game.config.js'
import { GATE_ID } from '../src/sectors/geometry.js'
import { makeSectors } from '../src/sectors/sectors.js'
import {
  UNLOCK_CHAIN,
  addCodex,
  addGems,
  applyProgress,
  finishLayer,
  freshProgress,
  loadProgress,
  makeSolid,
  nextInChain,
  parseSave,
  placeOfLevel,
  saveProgress,
  serialize,
  unlockAll,
  visit,
} from '../src/progress/progress.js'

const sectors = makeSectors()

test('the unlock chain: levels 1 to 32 in order (ring ceil(n/8), slice (n-1) mod 8 + 1), then the Gate', () => {
  assert.equal(UNLOCK_CHAIN.length, 33)
  assert.equal(new Set(UNLOCK_CHAIN).size, 33, 'no sector twice')
  assert.equal(UNLOCK_CHAIN.at(-1), GATE_ID)
  for (let n = 1; n <= 32; n++) {
    const { ring, slice } = placeOfLevel(n)
    assert.equal(ring, Math.ceil(n / 8))
    assert.equal(slice, ((n - 1) % 8) + 1)
    const s = sectors.find((x) => x.id === UNLOCK_CHAIN[n - 1])
    assert.equal(s.level, n)
    assert.equal(s.ring, ring)
    assert.equal(s.slice, slice)
  }
})

test('solving in order reaches every sector once, with no gaps or loops', () => {
  let p = freshProgress()
  const newOnes = () => UNLOCK_CHAIN.filter((id) => p.sectors[id].state === 'new')
  assert.deepEqual(newOnes(), [1], 'a new game: only the Switchboard is new')
  assert.ok(UNLOCK_CHAIN.slice(1).every((id) => p.sectors[id].state === 'locked'))
  const seen = []
  let id = 1
  const guard = new Set()
  while (id != null) {
    assert.ok(!guard.has(id), 'no loops')
    guard.add(id)
    assert.equal(p.sectors[id].state, 'new')
    seen.push(id)
    p = visit(p, id)
    assert.equal(p.sectors[id].state, 'open')
    p = finishLayer(p, id, 'prove')
    assert.equal(p.sectors[id].state, 'solved')
    const next = nextInChain(id)
    if (next) assert.deepEqual(newOnes(), [next], 'exactly the next one is new')
    id = next
  }
  assert.deepEqual(seen, UNLOCK_CHAIN)
  assert.ok(UNLOCK_CHAIN.every((x) => p.sectors[x].state === 'solved'))
})

test('states: visiting, turning solid, layers, gems and codex', () => {
  let p = freshProgress()
  const before = p
  assert.equal(visit(p, 2), p, 'a locked sector stays locked when you walk in')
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
  assert.ok(UNLOCK_CHAIN.every((id) => all.sectors[id].state !== 'locked'))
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
  p = finishLayer(finishLayer(p, 1, 'learn'), 1, 'prove')
  p = finishLayer(p, 1, 'master')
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
    JSON.stringify({ ...good, v: config.save.version - 1 }),
    JSON.stringify({ ...good, v: config.save.version + 1 }),
    JSON.stringify({ ...good, gems: -3 }),
    JSON.stringify({ ...good, gems: 1.5 }),
    JSON.stringify({ ...good, codex: [1, 2] }),
    JSON.stringify({ ...good, sectors: { ...good.sectors, 5: { state: 'shiny', solid: false, layers: {} } } }),
    JSON.stringify({ ...good, sectors: { ...good.sectors, 7: undefined } }),
    JSON.stringify({ ...good, sectors: Object.fromEntries(Object.keys(good.sectors).map((k) => [k, { state: 'locked', solid: false, layers: {} }])) }),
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
