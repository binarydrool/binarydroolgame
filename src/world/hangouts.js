import config from '../game.config.js'
import { DISC } from '../sectors/geometry.js'
import { makeSectors } from '../sectors/sectors.js'
import { legDistance } from '../beam/legs.js'
import { FENCED, fenceBlockers, inWedge, nearFenceLine } from '../levels/gates/fences.js'
import { freshProgress, unlockAll } from '../progress/progress.js'
import { jumpObstacles } from '../sectors/jump.js'
import { START, inStartView } from '../sectors/start.js'
import { inLandingView } from './crystals.js'
import { FURNITURE_BLOCKERS } from './furniture.js'
import { groundAt, padDist } from './ground.js'
import { installPlan } from './installs.js'
import { keepOffLegs } from './props.js'
import { rand } from './rand.js'

// (Run 23) THE LITTLE JESTERS' HANGOUTS, in plain JavaScript (the Node
// tests check every rule): each of the 7 hangs out on his own spot of open
// sand, no longer at his gate, so you can run round and collect them any
// time. A seeded plan (config.dwarves.hangouts): one near each of 7
// bearings spread round the disc, at least `apart` from each other and
// `startClear` from the start, never inside a gated sector's wedge, off
// every pad, beam leg, surge path, installation and machine, and out of
// the start's and the Gate spot's views. Worked out once.
// { key, x, z, y, face (radians: he faces the Gate's middle) } in FENCED's order.
let PLAN = null
export function hangoutPlan() {
  if (PLAN) return PLAN
  const H = config.dwarves.hangouts
  const sectors = makeSectors()
  const legs = keepOffLegs()
  const obstacles = [...jumpObstacles(sectors, FURNITURE_BLOCKERS), ...installPlan().list.map((q) => ({ x: q.x, z: q.z, r: q.foot }))]
  const wedges = fenceBlockers(unlockAll(freshProgress())) // (every gated sector's wedge, shut)
  const r = rand(H.seed)
  const ok = (x, z, list) => {
    const rr = Math.hypot(x, z)
    if (rr < H.ring[0] || rr > Math.min(H.ring[1], DISC.edge - 6)) return false
    for (const w of wedges) if (inWedge(w, x, z, H.wallClear)) return false
    if (nearFenceLine(x, z, H.wallClear)) return false
    if (padDist(x, z) < config.world.sand.padRadius + H.padClear) return false
    if (legDistance(legs, x, z) < H.legClear) return false
    if (inStartView(x, z) || inLandingView(x, z)) return false
    if (Math.hypot(x - START.x, z - START.z) < H.startClear) return false
    for (const o of obstacles) if (Math.hypot(x - o.x, z - o.z) < o.r + H.clear) return false
    for (const q of list) if (Math.hypot(x - q.x, z - q.z) < H.apart) return false
    return true
  }
  const list = []
  for (let i = 0; i < FENCED.length; i++) {
    const want = ((i + 0.5) / FENCED.length) * Math.PI * 2 + (H.turn * Math.PI) / 180
    let spot = null
    for (let tries = 0; tries < 4000 && !spot; tries++) {
      const spread = 0.25 + Math.min(1.6, tries / 600) // (near its bearing first, wider if it must)
      const a = want + (r() - 0.5) * spread
      const d = H.ring[0] + (H.ring[1] - H.ring[0]) * r()
      const x = Math.sin(a) * d
      const z = -Math.cos(a) * d
      if (ok(x, z, list)) spot = { x, z }
    }
    if (!spot) throw new Error(`no hangout for ${FENCED[i]}`)
    const key = FENCED[i]
    list.push({ key, x: spot.x, z: spot.z, y: groundAt(spot.x, spot.z), face: Math.atan2(-spot.x, -spot.z) })
  }
  PLAN = list
  return PLAN
}
export const hangoutOf = (key) => hangoutPlan().find((h) => h.key === key)
// a jump never lands on a little jester at his hangout
export const hangoutBlockers = () => hangoutPlan().map((h) => ({ x: h.x, z: h.z, r: config.dwarves.hangouts.keep }))
