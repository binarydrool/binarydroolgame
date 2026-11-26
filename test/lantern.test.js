// Level 1, the Lantern (src/levels/lantern.js): a solver for every layer,
// the pulse (yellow 1, blue 0, the start pause, the even rhythm), the
// shimmer's order, and every piece standing on the sand (levels/layout.js).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import config from '../src/game.config.js'
import { makeSectors } from '../src/sectors/sectors.js'
import { groundAt } from '../src/world/ground.js'
import { lanternLayout } from '../src/levels/layout.js'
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
  shimmerAt,
  signalAt,
} from '../src/levels/lantern.js'
import { byteOf } from '../src/sectors/sectors.js'

const seeded = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)
// the game's own timing (config.lantern), as LanternScene.jsx passes it
const L = config.lantern
const TIMING = {
  slot: { learn: L.learnBeats, prove: L.proveBeats, master: L.masterBeats },
  pause: { learn: L.learnPauseBeats, prove: L.pauseBeats, master: L.masterPauseBeats },
  pulse: L.pulseShare,
}
const seqOf = (state) => sequenceOf(state, TIMING)

// The solver: read the pattern off the lantern's light (as a player would),
// then light exactly those stones, one press at a time. Returns the events.
function solveLayer(state, rng) {
  const pattern = readPattern(seqOf(state))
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
  assert.equal(readPattern(seqOf(st)), '01001100')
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

test('Master patterns are always 8 bits, shown once, faster, and every replay makes a new one', () => {
  const rng = seeded(42)
  let st = createLantern({ learn: true, prove: true }, rng)
  assert.equal(st.layer, 'master')
  const seq = seqOf(st)
  assert.equal(seq.loop, false, 'shown only once')
  assert.ok(seq.beatsPerSlot < seqOf(createLantern({ learn: true })).beatsPerSlot, 'faster than Prove')
  assert.equal(signalAt(seq, seq.length + 3).light, 'dark', 'dark after the one showing')
  assert.equal(readPattern(seq), st.pattern)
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

// Samples a showing finely: [beat, light, slot] every 1/100 of a beat.
function samples(seq, beats = seq.length) {
  const out = []
  for (let i = 0; i < beats * 100; i++) {
    const b = i / 100
    const s = signalAt(seq, b)
    out.push([b, s.light, s.slot])
  }
  return out
}

test('the pulse: a dark start pause, then one steady yellow (1) or blue (0) pulse per slot, evenly, then again', () => {
  for (const state of [createLantern({}), createLantern({ learn: true }), createLantern({ learn: true, prove: true }, seeded(3)), { ...createLantern({ learn: true }), layer: 'done' }]) {
    const seq = seqOf(state)
    const n = state.pattern.length
    // the start: about 2 beats of dark, and no double flash (no light at all)
    assert.ok(seq.pauseBeats >= 1.5 && seq.pauseBeats <= 3, `pause ${seq.pauseBeats} beats`)
    for (const [b, light] of samples(seq, seq.pauseBeats)) assert.equal(light, 'dark', `dark in the pause at beat ${b}`)
    for (let k = 0; k < n; k++) {
      const from = seq.pauseBeats + k * seq.beatsPerSlot // every slot starts exactly one slot after the last (even)
      const want = state.pattern[k] === '1' ? 'one' : 'zero'
      // every slot shows its color (0 is blue, never just dark), steady all through its pulse...
      for (let j = 0; j < 40; j++) {
        const b = from + ((j + 0.5) / 40) * seq.beatsPerSlot * seq.pulse
        const s = signalAt(seq, b)
        assert.equal(s.light, want, `${state.layer} slot ${k} at beat ${b.toFixed(2)}`)
        assert.equal(s.slot, k)
      }
      // ...then a short dark gap ends it (two of a color in a row read as two)
      const gap = signalAt(seq, from + seq.beatsPerSlot * (seq.pulse + (1 - seq.pulse) / 2))
      assert.equal(gap.light, 'dark')
      assert.equal(gap.slot, k)
    }
    // exactly n pulses, all the same length
    const lens = []
    let run = 0
    for (const [, light] of samples(seq)) {
      if (light !== 'dark') run++
      else if (run) lens.push(run), (run = 0)
    }
    if (run) lens.push(run)
    assert.equal(lens.length, n, `${state.layer}: one pulse per slot`)
    assert.ok(Math.max(...lens) - Math.min(...lens) <= 1, `${state.layer}: every pulse as long as the others (${lens})`)
    if (seq.loop) {
      // it repeats: one showing later reads the same, pause included
      for (const b of [0.3, 1.7, seq.pauseBeats + 0.2, seq.length - 0.1]) assert.deepEqual(signalAt(seq, b), signalAt(seq, b + seq.length))
    }
  }
  // Learn is slower than Prove, Master faster
  const learn = seqOf(createLantern({}))
  const prove = seqOf(createLantern({ learn: true }))
  const master = seqOf(createLantern({ learn: true, prove: true }))
  assert.ok(learn.beatsPerSlot > prove.beatsPerSlot && prove.beatsPerSlot > master.beatsPerSlot)
  assert.equal(prove.beatsPerSlot, 1, 'Prove: one slot per beat')
  // the two colors are really different (and neither is the fog)
  assert.notEqual(L.oneColor, L.zeroColor)
})

test('the shimmer: while a slot shows, its own stone shimmers, left to right, in the same order as the slots', () => {
  for (const state of [createLantern({}), createLantern({ learn: true }), createLantern({ learn: true, prove: true }, seeded(9))]) {
    const seq = seqOf(state)
    const order = []
    for (const [b, , slot] of samples(seq)) {
      const stone = shimmerAt(seq, b, state.layer)
      if (slot < 0) assert.equal(stone, -1, 'no shimmer in the pause')
      else assert.equal(stone, activeStones(state.layer)[slot], 'the stone of the slot being shown')
      if (stone >= 0 && order[order.length - 1] !== stone) order.push(stone)
    }
    assert.deepEqual(order, activeStones(state.layer), `${state.layer}: left to right`)
    // the shimmer never tells the answer: it is the same for a 1 and a 0
    // (it gives only a stone's number, never a color)
    assert.ok(order.every((k) => Number.isInteger(k)))
  }
})

test('every stone, the post and the button stand on the sand (within 2 cm all round), on a flat pad', () => {
  const sectors = makeSectors()
  const lantern = sectors.find((s) => s.level === 1 && s.ring > 0)
  const lay = lanternLayout(lantern.center)
  const onSand = (name, p) => {
    assert.ok(Math.abs(p.y - groundAt(p.x, p.z)) < 0.02, `${name} at its middle`)
    for (let a = 0; a < 16; a++) {
      const x = p.x + Math.cos((a / 16) * Math.PI * 2) * p.r
      const z = p.z + Math.sin((a / 16) * Math.PI * 2) * p.r
      assert.ok(Math.abs(p.y - groundAt(x, z)) < 0.02, `${name}: its rim at ${a} sits on the sand (${(p.y - groundAt(x, z)).toFixed(3)} m)`)
    }
  }
  onSand('the post', lay.post)
  lay.stones.forEach((s, k) => onSand(`stone ${k + 1}`, s))
  onSand('the button', lay.button)
  // the sign hangs on the post at about eye height, facing the stones (toward the Gate)
  assert.ok(lay.sign.ly > 1.2 && lay.sign.ly < 1.8)
  assert.ok(lay.sign.lz > 0)
  // every puzzle site (every sector's middle) is a flat pad: nothing built there can sink
  for (const s of sectors) {
    if (s.ring === 0) continue
    for (let r = 0; r <= config.world.sand.padRadius; r += 0.5) {
      for (let a = 0; a < 12; a++) {
        const x = s.center.x + Math.cos(a) * r
        const z = s.center.z + Math.sin(a) * r
        assert.ok(Math.abs(groundAt(x, z) - groundAt(s.center.x, s.center.z)) < 0.02, `sector ${s.id}: flat ${r} m from its middle`)
      }
    }
  }
  // and the mounds come back outside the pads (the pad eases, it isn't everywhere)
  let max = 0
  for (const s of sectors) if (s.ring > 0) max = Math.max(max, Math.abs(groundAt(s.center.x * 1.0 + 20, s.center.z)))
  assert.ok(max > 0.02, 'mounds between the pads')
})
