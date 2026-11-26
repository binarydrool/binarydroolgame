// Level 1, the Lantern (src/levels/lantern.js): a solver for every layer.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  ALL_STONES,
  LEARN_PATTERN,
  LEARN_STONES,
  PROVE_PATTERN,
  activeStones,
  createLantern,
  matches,
  newMasterPattern,
  press,
  readPattern,
  replayMaster,
  sequenceOf,
  signalAt,
} from '../src/levels/lantern.js'
import { byteOf } from '../src/sectors/sectors.js'

const seeded = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)

// The solver: read the pattern off the lantern's light (as a player would),
// then light exactly those stones, one press at a time. Returns the events.
function solveLayer(state, rng) {
  const pattern = readPattern(sequenceOf(state))
  assert.equal(pattern, state.pattern, 'the lantern shows the pattern it wants')
  const active = activeStones(state.layer)
  const events = []
  for (let k = 0; k < active.length; k++) {
    const i = active[k]
    if (state.stones[i] !== (pattern[k] === '1')) {
      const r = press(state, i, rng)
      state = r.state
      events.push(...r.events)
    }
  }
  return { state, events }
}

test('the lantern is solvable at every layer: Learn, Prove, Master', () => {
  const rng = seeded(1)
  let st = createLantern({}, rng)
  assert.equal(st.layer, 'learn')
  assert.deepEqual(activeStones('learn'), LEARN_STONES)
  let r = solveLayer(st, rng)
  assert.ok(r.events.includes('learn'))
  st = r.state
  assert.equal(st.layer, 'prove')
  assert.ok(st.stones.every((s) => !s), 'Prove starts with every stone dark')
  r = solveLayer(st, rng)
  assert.ok(r.events.includes('prove'))
  st = r.state
  assert.equal(st.layer, 'master')
  r = solveLayer(st, rng)
  assert.ok(r.events.includes('master'))
  assert.equal(r.state.layer, 'done')
})

test("Prove's pattern is the ring's own byte: L = 01001100", () => {
  assert.equal(PROVE_PATTERN, '01001100')
  assert.equal(PROVE_PATTERN, byteOf('L'))
  const st = createLantern({ learn: true })
  assert.equal(st.layer, 'prove')
  assert.equal(st.pattern, byteOf('L'))
  assert.equal(readPattern(sequenceOf(st)), '01001100')
})

test('matching works for every pattern, and only the exact one matches', () => {
  for (let n = 0; n < 256; n++) {
    const pattern = n.toString(2).padStart(8, '0')
    const stones = pattern.split('').map((b) => b === '1')
    assert.ok(matches(stones, pattern, ALL_STONES))
    for (let i = 0; i < 8; i++) {
      const wrong = stones.slice()
      wrong[i] = !wrong[i]
      assert.ok(!matches(wrong, pattern, ALL_STONES), `${pattern} with stone ${i} flipped`)
    }
  }
  for (let n = 0; n < 16; n++) {
    const pattern = n.toString(2).padStart(4, '0')
    const stones = Array(8).fill(false)
    LEARN_STONES.forEach((s, i) => (stones[s] = pattern[i] === '1'))
    assert.ok(matches(stones, pattern, LEARN_STONES))
    stones[0] = !stones[0] // the outer stones don't count in Learn
    assert.ok(matches(stones, pattern, LEARN_STONES))
  }
})

test('wrong answers just do nothing; inactive stones ignore you; no game over', () => {
  let st = createLantern({})
  for (const i of [0, 1, 6, 7]) assert.equal(press(st, i).state, st, 'the outer stones are asleep in Learn')
  // light everything: no match ('1011' needs one dark)
  for (const i of LEARN_STONES) st = press(st, i).state
  assert.equal(st.layer, 'learn')
  assert.equal(LEARN_PATTERN.length, 4)
})

test('Master patterns are always 8 bits, shown once, and every replay makes a new one', () => {
  const rng = seeded(42)
  let st = createLantern({ learn: true, prove: true }, rng)
  assert.equal(st.layer, 'master')
  const seq = sequenceOf(st)
  assert.equal(seq.loop, false, 'shown only once')
  assert.ok(seq.beatsPerSlot < sequenceOf(createLantern({ learn: true })).beatsPerSlot, 'faster than Prove')
  assert.equal(signalAt(seq, seq.slots.length + 3).light, 'off', 'dark after the one showing')
  const seen = [st.pattern]
  for (let k = 0; k < 200; k++) {
    const next = replayMaster(st, rng)
    assert.match(next.pattern, /^[01]{8}$/)
    assert.notEqual(next.pattern, st.pattern, 'a replay always changes the pattern')
    assert.equal(next.shows, st.shows + 1)
    st = next
    seen.push(st.pattern)
  }
  assert.ok(new Set(seen).size > 50, 'the patterns really vary')
  // even a stuck random source gives a new, valid pattern
  const stuck = () => 0
  const a = newMasterPattern(stuck, null, Array(8).fill(false))
  const b = newMasterPattern(stuck, a, Array(8).fill(false))
  assert.match(a, /^[01]{8}$/)
  assert.notEqual(a, b)
  assert.notEqual(a, '00000000', 'never what the stones already show')
})

test('the signal: a pale double flash marks the start, then one slot per beat, then it repeats', () => {
  const seq = sequenceOf(createLantern({ learn: true }))
  assert.equal(seq.slots[0], 'S')
  const flashes = []
  for (let j = 0; j < 100; j++) flashes.push(signalAt(seq, j / 100).light === 'start')
  const starts = flashes.filter((f, j) => f && !flashes[j - 1]).length
  assert.equal(starts, 2, 'a double flash')
  // it repeats: one cycle later reads the same
  assert.deepEqual(signalAt(seq, 2.4), signalAt(seq, 2.4 + seq.slots.length))
  // two lit slots in a row still read as two blinks (a short gap between)
  const st = { layer: 'prove', stones: Array(8).fill(false), pattern: '11000000', shows: 0 }
  const s2 = sequenceOf(st)
  assert.equal(signalAt(s2, 1.9).light, 'off')
  assert.equal(signalAt(s2, 2.1).light, 'on')
})
