// The disc and its 33 sectors, checked in plain Node (node --test, no
// browser, no extra packages). The start of the solver tests: every later
// puzzle gets a test here that proves it can be solved.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import config from '../src/game.config.js'
import {
  DISC,
  GATE_ID,
  TAU,
  bearingOf,
  facingBearing,
  forwardOf,
  mapArrowDegrees,
  mapBearing,
  mapPoint,
  mapScale,
  pointAt,
  rightOf,
  ringBounds,
  sectorIdAt,
  sliceBounds,
  wedgePath,
  worldToMap,
} from '../src/sectors/geometry.js'
import { applyStates, makeSectors, statesMode } from '../src/sectors/sectors.js'
import { distanceToSector } from '../src/sectors/nearby.js'
import { buildLadder, dividerFor } from '../src/engine/loop.js'

const sectors = makeSectors()
const close = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps
const mod = (a, n) => ((a % n) + n) % n

// Does a sector's own stored bounds contain this point?
function contains(s, x, z) {
  const r = Math.hypot(x, z)
  if (r < s.bounds.inner || r >= s.bounds.outer) return false
  if (s.ring === 0) return true
  return mod(bearingOf(x, z) - s.bounds.from, TAU) < s.bounds.to - s.bounds.from
}

test('there are exactly 33 sectors, ids 1..33, and the Gate is sector 33', () => {
  assert.equal(sectors.length, 33)
  assert.deepEqual(
    sectors.map((s) => s.id).sort((a, b) => a - b),
    Array.from({ length: 33 }, (_, i) => i + 1),
  )
  const gate = sectors.find((s) => s.id === 33)
  assert.equal(GATE_ID, 33)
  assert.equal(gate.ring, 0)
  assert.equal(gate.name, 'The Gate')
  for (const s of sectors.filter((x) => x.ring > 0)) {
    assert.equal(s.level, s.id)
    assert.equal(s.id, (s.ring - 1) * 8 + s.slice)
    assert.ok(typeof s.name === 'string' && s.name.length > 0)
    assert.ok(['locked', 'new', 'open', 'solved'].includes(s.state))
  }
  assert.equal(sectors.find((s) => s.id === 1).name, 'Lantern')
  assert.equal(sectors.find((s) => s.id === 32).name, 'Ring Lock')
})

test('each ring spells its letter of LOVE, slice 1 first (highest bit), clockwise', () => {
  const bytes = { 1: ['L', '01001100'], 2: ['O', '01001111'], 3: ['V', '01010110'], 4: ['E', '01000101'] }
  for (let ring = 1; ring <= 4; ring++) {
    const row = sectors.filter((s) => s.ring === ring).sort((a, b) => a.slice - b.slice)
    assert.equal(row.length, 8)
    const bits = row.map((s) => s.bit).join('')
    assert.equal(bits, bytes[ring][1], `ring ${ring}`)
    assert.equal(String.fromCharCode(parseInt(bits, 2)), bytes[ring][0])
    // clockwise: each next slice's center is 45° further clockwise
    for (let i = 1; i < 8; i++) {
      const a = bearingOf(row[i - 1].center.x, row[i - 1].center.z)
      const b = bearingOf(row[i].center.x, row[i].center.z)
      assert.ok(close(mod(b - a, TAU), TAU / 8, 1e-9))
    }
  }
  // slice 1 is centered straight ahead of where you land: north, across the Gate (−z)
  const s1 = sectors.find((s) => s.ring === 1 && s.slice === 1)
  assert.ok(close(s1.center.x, 0, 1e-9) && s1.center.z < 0)
  // the glide lands you south of the Gate (+z) facing north (yaw 0)
  assert.ok(config.player.startDistance > 0)
  const f = forwardOf(0)
  assert.ok(close(f.x, 0) && close(f.z, -1))
  // "clockwise as seen from the dome": turning north → east is about −y (down),
  // which looks clockwise from above
  const n = pointAt(0, 1)
  const e = pointAt(sliceBounds(3).center, 1) // 90° on: east
  const axisY = n.z * e.x - n.x * e.z // y part of (n × e) in x,y,z order
  assert.ok(axisY < 0)
  assert.ok(close(e.x, 1) && close(e.z, 0, 1e-12))
  // and from above the floor reads LOVE from the edge in
  const word = [1, 2, 3, 4]
    .map((ring) => String.fromCharCode(parseInt(sectors.filter((s) => s.ring === ring).sort((a, b) => a.slice - b.slice).map((s) => s.bit).join(''), 2)))
    .join('')
  assert.equal(word, 'LOVE')
})

test('ring radii and slice angles match the config', () => {
  const d = config.world.disc
  assert.equal(DISC.edge, d.gateRadius + d.rings * d.ringWidth)
  assert.equal(DISC.edge, 220)
  assert.equal(ringBounds(4).inner, d.gateRadius) // Ring 4 is next to the Gate
  assert.equal(ringBounds(1).outer, DISC.edge) // Ring 1 is the outer edge
  for (let ring = 1; ring <= 4; ring++) {
    const b = ringBounds(ring)
    assert.equal(b.outer - b.inner, d.ringWidth)
    if (ring < 4) assert.equal(ringBounds(ring + 1).outer, b.inner) // no gaps
  }
  for (let slice = 1; slice <= 8; slice++) {
    const b = sliceBounds(slice)
    assert.ok(close(b.to - b.from, TAU / d.slices))
    assert.ok(close(b.center, ((slice - 1) * TAU) / d.slices))
    if (slice < 8) assert.ok(close(sliceBounds(slice + 1).from, b.to))
  }
  assert.ok(close(mod(sliceBounds(8).to, TAU), mod(sliceBounds(1).from, TAU)))
  for (const s of sectors.filter((x) => x.ring > 0)) {
    assert.deepEqual([s.bounds.inner, s.bounds.outer], [ringBounds(s.ring).inner, ringBounds(s.ring).outer])
  }
})

test('every point on the disc belongs to exactly one sector', () => {
  const pts = []
  for (let x = -230; x <= 230; x += 1.9) for (let z = -230; z <= 230; z += 1.9) pts.push([x, z])
  const grid = pts.length
  // the exact borders: ring circles, slice lines, the center, the edge
  for (let k = 0; k <= 4; k++) {
    const r = DISC.gateR + k * DISC.ringW
    for (let i = 0; i < 64; i++) {
      const p = pointAt((i / 64) * TAU, r)
      pts.push([p.x, p.z])
    }
  }
  for (let i = 0; i < 8; i++) {
    for (let r = 0; r < 230; r += 3.3) {
      const p = pointAt(sliceBounds(i + 1).from, r)
      pts.push([p.x, p.z])
    }
  }
  const borders = pts.splice(grid)
  borders.push([0, 0])
  let inside = 0
  for (const [x, z] of pts) {
    const r = Math.hypot(x, z)
    const hits = sectors.filter((s) => contains(s, x, z))
    const id = sectorIdAt(x, z)
    if (r < DISC.edge - 1e-9) {
      assert.equal(hits.length, 1, `point ${x}, ${z}`)
      assert.equal(id, hits[0].id)
      inside++
    } else if (r > DISC.edge + 1e-9) {
      assert.equal(hits.length, 0)
      assert.equal(id, null)
    }
  }
  assert.ok(inside > 40000)
  // points exactly on a border (up to rounding): they land in one of the
  // sectors that touch there (within a hair of its bounds), never nowhere
  const nearly = (s, x, z) => {
    const r = Math.hypot(x, z)
    if (r < s.bounds.inner - 1e-9 || r > s.bounds.outer + 1e-9) return false
    if (s.ring === 0) return true
    const off = mod(bearingOf(x, z) - s.bounds.from + 1e-9, TAU)
    return off <= DISC.sliceAngle + 2e-9
  }
  for (const [x, z] of borders) {
    const id = sectorIdAt(x, z)
    if (Math.hypot(x, z) >= DISC.edge - 1e-9) continue
    assert.ok(id != null && nearly(sectors.find((s) => s.id === id), x, z), `border point ${x}, ${z}`)
  }
})

test('the legend map uses the same angles as the world', () => {
  // a point's sector, worked out from the map's own drawing (its polar
  // coordinates on the map, north up, y down) is the world's sector
  let seed = 7
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)
  for (let i = 0; i < 5000; i++) {
    const x = (rnd() * 2 - 1) * DISC.edge
    const z = (rnd() * 2 - 1) * DISC.edge
    const m = worldToMap(x, z)
    const mr = Math.hypot(m.x, m.y) / mapScale
    const mb = mapBearing(m.x, m.y)
    const back = pointAt(mb, mr)
    assert.equal(sectorIdAt(back.x, back.z), sectorIdAt(x, z))
    assert.ok(close(mb, bearingOf(x, z), 1e-9) || mr < 1e-9)
  }
  // north is up on the map, east is right
  const north = worldToMap(0, -100)
  assert.ok(north.y < 0 && close(north.x, 0))
  const east = worldToMap(100, 0)
  assert.ok(east.x > 0 && close(east.y, 0))
  // each wedge starts where the world says its slice starts
  for (const s of sectors.filter((x) => x.ring > 0)) {
    const [mx, my] = wedgePath(s).split(' ').slice(1, 3).map(Number)
    const p = mapPoint(s.bounds.from, s.bounds.outer * mapScale)
    assert.ok(close(mx, p.x, 2e-3) && close(my, p.y, 2e-3))
  }
  // the facing arrow: an up arrow turned by SVG rotate(deg) points where you walk
  for (let yaw = -7; yaw < 7; yaw += 0.37) {
    const deg = (mapArrowDegrees(yaw) * Math.PI) / 180
    // SVG rotate(θ): (x, y) → (x cos θ − y sin θ, x sin θ + y cos θ); up = (0, −1)
    const ax = Math.sin(deg)
    const ay = -Math.cos(deg)
    const f = forwardOf(yaw)
    const fm = worldToMap(f.x, f.z)
    const len = Math.hypot(fm.x, fm.y)
    assert.ok(close(ax, fm.x / len, 1e-9) && close(ay, fm.y / len, 1e-9))
    assert.ok(close(mod(facingBearing(yaw), TAU), bearingOf(f.x, f.z), 1e-9))
    // right is a quarter turn clockwise from forward
    const r = rightOf(yaw)
    assert.ok(close(mod(bearingOf(r.x, r.z) - bearingOf(f.x, f.z), TAU), TAU / 4, 1e-9))
  }
})

test('sector states: locked by default, ?states gives the sample mix', () => {
  assert.equal(statesMode(''), 'normal')
  assert.equal(statesMode('?perf&states'), 'sample')
  assert.equal(statesMode('?states=all'), 'all')
  const plain = applyStates(makeSectors(), 'normal')
  assert.ok(plain.every((s) => (s.ring === 0 ? s.state === 'open' : s.state === 'locked')))
  const mix = applyStates(makeSectors(), 'sample')
  const count = (st) => mix.filter((s) => s.ring > 0 && s.state === st).length
  assert.equal(count('new'), 1)
  assert.ok(mix.some((s) => s.state === 'solved' && s.bit === 1))
  assert.ok(mix.some((s) => s.state === 'solved' && s.bit === 0))
  assert.ok(count('locked') > 0)
})

test('near sectors: the distance to a sector is 0 inside it and grows outside', () => {
  for (const s of sectors) assert.equal(distanceToSector(s, s.center.x, s.center.z), 0)
  const s1 = sectors.find((s) => s.id === 1) // Ring 1, slice 1 (north, 175–220 m)
  assert.ok(close(distanceToSector(s1, 0, -150), 25, 1e-9))
  const east = sectors.find((s) => s.id === 3) // Ring 1, slice 3 (east)
  assert.ok(distanceToSector(east, 0, -200) > 100)
})

test('frame pacing: draw every Nth refresh so frames stay evenly spaced', () => {
  assert.equal(dividerFor(60, 60), 1)
  assert.equal(dividerFor(120, 60), 2) // ProMotion: every other refresh
  assert.equal(dividerFor(144, 60), 2)
  assert.equal(dividerFor(60, 30), 2)
  assert.equal(dividerFor(120, 30), 4)
  assert.equal(dividerFor(90, 60), 1)
  const ladder = buildLadder()
  if (config.performance.quality === 'auto') {
    assert.deepEqual(
      ladder.map((s) => `${s.level}@${s.fps}`),
      ['high@60', 'medium@60', 'low@60', 'low@30'],
    )
  }
})
