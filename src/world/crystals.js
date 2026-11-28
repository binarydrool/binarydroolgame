import config from '../game.config.js'
import { DISC, pointAt } from '../sectors/geometry.js'
import { actOf } from '../sectors/sectors.js'
import { legDistance } from '../beam/legs.js'
import { inGateKeep } from '../levels/gateLayout.js'
import { groundAt, padCenter } from './ground.js'
import { rand } from './rand.js'

// WHERE THE CRYSTALS GROW (Run 9), in plain JavaScript (Node tests it):
// thin obelisk crystals in same colored clusters round each sector's sand
// pad, in its act's color (config.themes), and the Gate's own pale gold and
// white clusters round it. Seeded (the same every visit). Every crystal's
// foot is on the sand's real height (sunk crystals.sink, so no edge floats),
// never within crystals.beamClear of the beam's legs, never on the way in
// from the Gate, never in the landing spot's view north.
// Each crystal: { x, y (its foot), z, yaw, h, r, tiltX, tiltZ, color [r,g,b], phase, cluster, act }.
// Clusters: { x, z, y, color, act } (the motes rise over them).

const hex = (h) => {
  const n = parseInt(h.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}
export const actColor = (act) => hex(config.themes[act ? `act${act}` : 'gate'].crystal)

// The landing spot (a circle round it) and its view north (a band in front
// of it, out to the Gate area's edge) stay clear.
export function inLandingView(x, z) {
  const P = config.player
  return (Math.abs(x) < config.furniture.viewHalfWidth && z > -config.world.disc.gateRadius && z < P.startDistance + 1) || Math.hypot(x, z - P.startDistance) < config.furniture.landingClear
}

// a cluster's crystals grown round (cx, cz) into the lists, by the seeded random r (never in a beam leg's way)
function grower(r, crystals, clusters, legs) {
  const C = config.crystals
  const lerp = (a, b, t) => a + (b - a) * t
  return (cx, cz, act, n) => {
    const color = actColor(act)
    const ci = clusters.length
    clusters.push({ x: cx, z: cz, y: groundAt(cx, cz), color, act })
    for (let k = 0; k < n; k++) {
      const a = r() * Math.PI * 2
      const d = Math.sqrt(r()) * C.spread * (k === 0 ? 0.2 : 1)
      const x = cx + Math.cos(a) * d
      const z = cz + Math.sin(a) * d
      const h = lerp(C.height[0], C.height[1], k === 0 ? 0.85 + 0.15 * r() : r() * r())
      const rad = lerp(C.radius[0], C.radius[1], r()) * (0.7 + 0.3 * (h / C.height[1]))
      if (legDistance(legs, x, z) < C.beamClear + rad) continue
      const tilt = (C.tilt * Math.PI) / 180
      crystals.push({ x, y: groundAt(x, z) - C.sink, z, yaw: r() * Math.PI * 2, h, r: rad, tiltX: (r() - 0.5) * 2 * tilt * (k === 0 ? 0.3 : 1), tiltZ: (r() - 0.5) * 2 * tilt * (k === 0 ? 0.3 : 1), color, phase: r() * Math.PI * 2, cluster: ci, act })
    }
  }
}
function shuffle(r, list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    const t = list[i]
    list[i] = list[j]
    list[j] = t
  }
}

// THE BASE PLAN (Run 9): the clusters round every pad and the Gate's own. (Run 25: the gate machines, the props and the
// rabbit's sniffing spots read only these, so they stand where they stood; the garden's extra clusters: crystalGarden.js)
export function crystalPlan(sectors, legs) {
  const C = config.crystals
  const r = rand(4242)
  const crystals = []
  const clusters = []
  const lerp = (a, b, t) => a + (b - a) * t
  const grow = grower(r, crystals, clusters, legs)
  for (const s of sectors) {
    if (s.ring === 0) continue
    const act = actOf(s.level)
    const c = padCenter(s.ring, s.slice) // (Run 14: The Broken Program's pad stands off its sector's middle; its clusters go with it)
    const toGate = Math.atan2(-c.x, -c.z) // the bearing (sin, cos) from the sector to the Gate
    let placed = 0
    for (let tries = 0; tries < 40 && placed < C.clusters; tries++) {
      const a = r() * Math.PI * 2
      const off = Math.abs(Math.atan2(Math.sin(a - toGate), Math.cos(a - toGate)))
      if (off < (C.clearToGate * Math.PI) / 180) continue
      const d = lerp(C.ring[0], C.ring[1], r())
      const cx = c.x + Math.sin(a) * d
      const cz = c.z + Math.cos(a) * d
      const rr = Math.hypot(cx, cz)
      if (rr > DISC.edge - 3 || rr < DISC.gateR + 1.5) continue
      if (legDistance(legs, cx, cz) < C.beamClear + C.spread + 0.3) continue
      grow(cx, cz, act, Math.round(lerp(C.perCluster[0], C.perCluster[1], r())))
      placed++
    }
  }
  // the Gate's own clusters
  let placed = 0
  for (let tries = 0; tries < 200 && placed < C.gateClusters; tries++) {
    const p = pointAt(r() * Math.PI * 2, lerp(C.gateRing[0], C.gateRing[1], r()))
    if (inLandingView(p.x, p.z) || legDistance(legs, p.x, p.z) < C.beamClear + C.spread + 0.5 || inGateKeep(p.x, p.z, C.spread + 0.4)) continue // (Run 15: off the processor and the jar)
    if (clusters.some((c) => Math.hypot(c.x - p.x, c.z - p.z) < 6)) continue
    grow(p.x, p.z, 0, Math.round(lerp(C.perCluster[0], C.perCluster[1], r())))
    placed++
  }
  // shuffled (seeded), so a lower quality's shorter instance count thins every cluster evenly
  shuffle(r, crystals)
  return { crystals, clusters }
}

// (Run 25) A PLAN WITH MORE CLUSTERS: the base plan's, then each spot of `extra` ({ x, z, act, n }) grown by its own
// seeded random (so the base clusters' crystals are the same ones), every crystal shuffled again (the quality's share
// thins every cluster evenly). { crystals, clusters, base (how many of the clusters are the base plan's) }
export function withClusters(plan, extra, legs) {
  const r = rand(5151)
  const crystals = [...plan.crystals]
  const clusters = [...plan.clusters]
  const grow = grower(r, crystals, clusters, legs)
  for (const e of extra) grow(e.x, e.z, e.act, e.n)
  shuffle(r, crystals)
  return { crystals, clusters, base: plan.clusters.length }
}
