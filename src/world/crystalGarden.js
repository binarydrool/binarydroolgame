import config from '../game.config.js'
import { DISC, sectorIdAt } from '../sectors/geometry.js'
import { actOf, makeSectors } from '../sectors/sectors.js'
import { allBeamLegs, legDistance } from '../beam/legs.js'
import { nearFenceLine } from '../levels/gates/fences.js'
import { inGateKeep } from '../levels/gateLayout.js'
import { jumpObstacles } from '../sectors/jump.js'
import { inStartView } from '../sectors/start.js'
import { crystalPlan, inLandingView, withClusters } from './crystals.js'
import { FURNITURE_BLOCKERS } from './furniture.js'
import { padCenter, padDist } from './ground.js'
import { keepOffLegs, propPlan } from './props.js'
import { makeLight } from './lights.js'
import { rand } from './rand.js'

// (Run 25) THE CRYSTAL GARDEN, in plain JavaScript (the Node tests check every
// rule): the base plan's clusters (crystals.js: 3 round each sector's pad and
// the Gate's own), and 2 or 3 more clusters in every sector (crystals.extra:
// seeded, the same every visit), spread farther out across it, placed by the
// same rules the light installations had (Run 25 removed them): inside their
// own sector, off every pad, off every beam leg (the held loop, the branch,
// the finale beam) and Act 1's surge paths, off the start's view toward the
// Gate and the Gate spot's view north, off the Gate's machines and the jar's
// spot, clear of every machine, lantern, stone, relay, gate machine and the
// Gate's furniture, the props, the other clusters and every wall of light's
// seam; on the sand's real height. (The base clusters stay where they were:
// the gate machines, the props and the rabbit read only those.)
// THEIR LIGHT (the installations' slots, lights.js): every cluster is one
// light in the lanterns' list, in its act's color, breathing slowly
// (crystals.light: its own seeded breath, never a flicker); the nearest win
// the fixed light slots (their count never changes).

const TAU = Math.PI * 2
let PLAN = null
export function gardenPlan(sectors = makeSectors(), legs = allBeamLegs()) {
  if (PLAN) return PLAN
  const C = config.crystals
  const X = C.extra
  const base = crystalPlan(sectors, legs)
  const props = Object.values(propPlan(base.clusters).kinds).flatMap((k) => k.list)
  const keep = keepOffLegs()
  const obstacles = jumpObstacles(sectors, FURNITURE_BLOCKERS)
  const r = rand(6161)
  const spots = []
  const all = base.clusters.map((c) => ({ x: c.x, z: c.z }))
  const free = (x, z, id) => {
    const rr = Math.hypot(x, z)
    if (rr > DISC.edge - 4 || rr < DISC.gateR + 2) return false
    if (sectorIdAt(x, z) !== id) return false
    if (padDist(x, z) < config.world.sand.padRadius + X.padClear + C.spread) return false
    if (legDistance(keep, x, z) < X.legClear + C.spread || legDistance(legs, x, z) < X.legClear + C.spread) return false
    if (inLandingView(x, z) || inStartView(x, z) || inGateKeep(x, z, C.spread + 1)) return false
    if (nearFenceLine(x, z, X.wallClear + C.spread)) return false
    for (const o of obstacles) if (Math.hypot(x - o.x, z - o.z) < o.r + X.clear + C.spread) return false
    for (const p of props) if (Math.hypot(x - p.x, z - p.z) < p.s * 0.6 + X.clear + C.spread) return false
    for (const c of all) if (Math.hypot(x - c.x, z - c.z) < X.apart) return false
    return true
  }
  for (const s of sectors) {
    if (s.ring === 0) continue
    const c = padCenter(s.ring, s.slice)
    const want = X.perSector[0] + Math.floor(r() * (X.perSector[1] - X.perSector[0] + 1))
    let placed = 0
    for (let tries = 0; tries < X.tries && placed < want; tries++) {
      const a = r() * TAU
      const d = X.ring[0] + (X.ring[1] - X.ring[0]) * r()
      const x = c.x + Math.sin(a) * d
      const z = c.z + Math.cos(a) * d
      const n = Math.round(C.perCluster[0] + (C.perCluster[1] - C.perCluster[0]) * r())
      if (!free(x, z, s.id)) continue
      spots.push({ x, z, act: actOf(s.level), n, id: s.id })
      all.push({ x, z })
      placed++
    }
  }
  PLAN = { ...withClusters(base, spots, legs), spots }
  return PLAN
}

// a cluster's seeded breath: radians a second (a whole number of breaths per 300 s: the clock's wrap never shows), its phase
export function breathOf(i) {
  const B = config.crystals.light.breath
  const k = (Math.sin(i * 12.9898) * 43758.5453) % 1
  const seed = k < 0 ? k + 1 : k
  const sec = B.seconds[0] + (B.seconds[1] - B.seconds[0]) * seed
  return { rate: (TAU * Math.max(1, Math.round(300 / sec))) / 300, phase: seed * TAU, amp: B.amp }
}
// every cluster's light (one each in the lanterns' list: lights.js addLights), in its act's color, breathing
export function clusterLights(plan = gardenPlan()) {
  const L = config.crystals.light
  return plan.clusters.map((c, i) => {
    const hex = `#${c.color.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`
    return makeLight({ x: c.x, y: c.y + L.height, z: c.z, color: hex, strength: L.strength, reach: L.reach, phase: breathOf(i).phase, on: true, breath: breathOf(i) })
  })
}
