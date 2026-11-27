import config from '../game.config.js'
import { pointAt } from '../sectors/geometry.js'
import { allBeamLegs, legDistance } from '../beam/legs.js'
import { inLandingView } from './crystals.js'
import { groundAt } from './ground.js'
import { rand } from './rand.js'
import { inGateKeep } from '../levels/gateLayout.js'

// THE GATE'S FURNITURE (Run 9), placed in plain JavaScript (Node tests it:
// on the sand, never in the beam's legs, never blocking the landing spot's
// view north). Seeded: the same every visit.
//  grass  clumps of sea grass blades round the Gate
//  rocks  noise shaped rocks round the Gate (the big ones are walked round)
//  ruins  the sunken old world pieces (config.furniture.ruins): broken
//         carved columns, fallen drums, half buried brass pipes and gears,
//         an old valve wheel (world/Furniture.jsx builds them)
// The travelling scatter (rocks and grass across the disc) is placed by the
// GPU round you (Furniture.jsx), small enough to stay under the beam.
// FURNITURE_BLOCKERS: the circles you walk round (and map jumps avoid).

const DEG = Math.PI / 180
const at = (bearingDeg, r) => pointAt(bearingDeg * DEG, r)

// (Run 14: every beam's legs: the branch's last leg runs in from Ring Lock E to the Gate's ring)
export function furniturePlan(legs = allBeamLegs()) {
  const F = config.furniture
  const r = rand(777)
  const lerp = (a, b, t) => a + (b - a) * t
  const clear = (x, z, size) => !inLandingView(x, z) && legDistance(legs, x, z) > F.beamClear + size && !inGateKeep(x, z, size) // (Run 15: off the processor, its rods and the jar's spot)
  const R = F.ruins
  const ruins = {
    columns: R.columns.map(([b, d, h]) => ({ ...at(b, d), h })),
    fallen: R.fallen.map(([b, d, len], i) => ({ ...at(b, d), len, yaw: (b + 70 + i * 40) * DEG })),
    pipes: R.pipes.map(([b, d, rad]) => ({ ...at(b, d), rad, yaw: (b + 90) * DEG })),
    gears: R.gears.map(([b, d, rad], i) => ({ ...at(b, d), rad, yaw: (b + 25 * (i + 1)) * DEG })),
    valve: { ...at(R.valve[0], R.valve[1]), rad: R.valve[2], yaw: (R.valve[0] + 180) * DEG },
  }
  for (const list of [ruins.columns, ruins.fallen, ruins.pipes, ruins.gears, [ruins.valve]]) for (const p of list) p.y = groundAt(p.x, p.z)

  // rocks round the Gate (clear of the ruins and each other)
  const taken = [...ruins.columns.map((p) => ({ ...p, s: 1.2 })), ...ruins.fallen.map((p) => ({ ...p, s: p.len / 2 + 0.5 })), ...ruins.pipes.map((p) => ({ ...p, s: p.rad + 0.6 })), ...ruins.gears.map((p) => ({ ...p, s: p.rad + 0.4 })), { ...ruins.valve, s: 1 }]
  const rocks = []
  for (let tries = 0; tries < 2000 && rocks.length < F.rocks.gate; tries++) {
    const p = pointAt(r() * Math.PI * 2, lerp(F.rocks.gateRing[0], F.rocks.gateRing[1], Math.sqrt(r())))
    const size = lerp(F.rocks.gateSize[0], F.rocks.gateSize[1], r() * r())
    if (!clear(p.x, p.z, size)) continue
    if (taken.some((t) => Math.hypot(t.x - p.x, t.z - p.z) < t.s + size * 0.6)) continue
    const sy = size * lerp(0.45, 0.8, r())
    rocks.push({ x: p.x, z: p.z, y: groundAt(p.x, p.z), yaw: r() * Math.PI * 2, sx: size * lerp(0.4, 0.6, r()), sy: sy * 0.5, sz: size * lerp(0.35, 0.55, r()), size })
    taken.push({ x: p.x, z: p.z, s: size * 0.6 })
  }

  // sea grass clumps round the Gate
  const grass = []
  const G = F.grass
  let clumps = 0
  for (let tries = 0; tries < 3000 && clumps < G.gateClumps; tries++) {
    const p = pointAt(r() * Math.PI * 2, lerp(G.gateRing[0], G.gateRing[1], Math.sqrt(r())))
    if (!clear(p.x, p.z, 1.2)) continue
    if (taken.some((t) => Math.hypot(t.x - p.x, t.z - p.z) < t.s * 0.8)) continue
    clumps++
    const n = Math.round(G.gateBlades / G.gateClumps)
    const spread = lerp(0.3, 1.1, r())
    for (let k = 0; k < n; k++) {
      const a = r() * Math.PI * 2
      const d = Math.sqrt(r()) * spread
      const x = p.x + Math.cos(a) * d
      const z = p.z + Math.sin(a) * d
      if (!clear(x, z, 0)) continue // every blade itself out of the beam and the landing view
      grass.push({ x, z, y: groundAt(x, z), yaw: r() * Math.PI * 2, h: lerp(G.height[0], G.height[1], r() * (1 - (d / spread) * 0.5)), phase: r() * Math.PI * 2 })
    }
  }

  const blockers = []
  for (const k of rocks) if (k.size >= F.rocks.block) blockers.push({ x: k.x, z: k.z, r: k.size * 0.5 })
  for (const c of ruins.columns) blockers.push({ x: c.x, z: c.z, r: 0.75 })
  for (const f of ruins.fallen) blockers.push({ x: f.x, z: f.z, r: f.len / 2 })
  for (const g of ruins.gears) blockers.push({ x: g.x, z: g.z, r: g.rad * 0.8 })
  blockers.push({ x: ruins.valve.x, z: ruins.valve.z, r: 0.35 })
  return { ruins, rocks, grass, blockers }
}

export const FURNITURE = furniturePlan()
export const FURNITURE_BLOCKERS = FURNITURE.blockers
