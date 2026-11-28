import config from '../game.config.js'
import { DISC } from '../sectors/geometry.js'
import { FOOTPRINTS, sandInto } from './drifts.js'
import { keepOffLegs } from './props.js'
import { START } from '../sectors/start.js'
import { makeSectors } from '../sectors/sectors.js'
import { allBeamLegs } from '../beam/legs.js'
import { crystalPlan } from './crystals.js'
import { buildLeadField, createLeadField, leadAlong } from './leadPath.js'
import { WALL, wallHas, wallPush, wallsCrossed } from '../levels/gates/wallRule.js'

// (Run 18) THE WHITE RABBIT AND THE CLOCKWORK JESTER, in plain JavaScript
// (no three.js: the Node tests walk them for a long while and run their
// frame update 10,000 times for garbage). Neither is ever saved or in a
// close view's way; both stand on the sand (sandAt: the hills and the
// drifts) and keep to the walker's rules (the Gate column, every machine's
// circles, the wall).
//  THE RABBIT (Run 19; Run 24: it plays) keeps you company: while you
//    walk it stays anywhere 3 to 15 m from you, mostly behind or beside
//    you, on spots of its own, and every few seconds it plays a little
//    (sniffs, chases a bubble, digs, hops a loop, rolls on its back, grooms,
//    a binky). When you stop it plays on near you, or hops to a spot about
//    3 m from you inside a cone 100° wide round where you look and sits
//    facing you until you have moved 1.5 m. Never under the center dot
//    while you aim at a machine. Left far behind (a jump, a flight) it pops
//    in near you, out of view. Click it (Critters.jsx): it sits up, its
//    ears up, and its hint card shows (progress/hints.js).
//  THE JESTER (Run 19) is a real walking character (critterParts.js: one
//    SkinnedMesh, a small skeleton built in code): he roams near you and
//    stays findable, 12 to 35 m from you, often crossing ahead of you where
//    you can see him; now and then he stops at a machine and fiddles with
//    it (sparks, a tiny tick when near), juggles three brass balls on open
//    sand, or peeks out from behind a machine at you, then skips off. Come
//    within 8 m and he skips away (you are a keep out while he does: he
//    never runs into you). Never in a beam's way, on a machine's usable
//    front, through a machine or the column, or on the landing spot's view
//    north. Hidden in the final shot (Critters.jsx).
// Every number a frame changes lives in the walkers' own fields: no number
// is handed to a call or returned (V8 would box it).

const TAU = Math.PI * 2
const DEG = Math.PI / 180
const COLUMN = { x: 0, z: 0, r: config.world.gate.radius + config.player.gateClearance }
// the landing spot's view north as a chain of circles (the jester walks round it)
const VIEW_KEEP = []
for (let z = -38; z <= 9; z += 3.5) VIEW_KEEP.push({ x: 0, z, r: config.furniture.viewHalfWidth + 0.4 })

// slide w out of circle b (grown by w.pad): the walker's rule; 1 if it moved
function pushOut(w, b) {
  if (b.wedge === 1) return pushWedge(w, b) // (Run 25) a shut wall of light: its whole wedge (grown by w.pad)
  const r = b.r + w.pad
  const dx = w.x - b.x
  const dz = w.z - b.z
  const d2 = dx * dx + dz * dz
  if (d2 >= r * r) return 0
  const d = Math.sqrt(d2)
  const nx = d > 1e-4 ? dx / d : 0
  const nz = d > 1e-4 ? dz / d : 1
  w.x = b.x + nx * r
  w.z = b.z + nz * r
  return 1
}
// the walker's keep outs: the column, the blockers, the wall (a few rounds:
// out of one circle can be into the next; still inside after them, it
// stays where it was, w.ox, w.oz). (Run 27) Then the wall rule's step check
// (levels/gates/wallRule.js, the same as yours): a step from (w.ox, w.oz)
// whose line crosses a shut wall is not taken: it stays where it was (w.cut 1).
function keepOut(w, blockers) {
  keepOutOf(w, blockers)
  stepCut(w, blockers)
}
function stepCut(w, blockers) {
  WALL.ox = w.ox
  WALL.oz = w.oz
  WALL.x = w.x
  WALL.z = w.z
  if (wallsCrossed(blockers) === 0) {
    w.cut = 0
    return
  }
  w.cut = 1
  w.x = w.ox
  w.z = w.oz
}
// (Run 27) are the lines from you (w.px, w.pz) and from the walker itself (w.x, w.z) to (sx, sz) clear of every shut
// wall? (a spot on your side of every wall, reached without crossing one; rare: a spot's choice)
let FROM_ME = 1 // (0 while the jester pops in: only your line counts, he is not walking there)
function sameSide(w, sx, sz, blockers) {
  WALL.x = sx
  WALL.z = sz
  WALL.ox = w.px
  WALL.oz = w.pz
  if (wallsCrossed(blockers) === 1) return false
  if (FROM_ME === 0) return true
  WALL.ox = w.x
  WALL.oz = w.z
  return wallsCrossed(blockers) === 0
}
// (Run 27) is q (its x, z) within lead.wallKeep of any shut wall? (the jester's lead keeps that far off every wall)
function nearShutWall(q, blockers) {
  WALL.x = q.x
  WALL.z = q.z
  WALL.pad = config.jester.lead.wallKeep - config.fences.keep
  WALL.extra = 0
  for (let i = 0; i < blockers.length; i++) if (blockers[i].wedge === 1 && wallHas(blockers[i])) return true
  return false
}
function keepOutOf(w, blockers) {
  for (let round = 0; round < 4; round++) {
    let moved = pushOut(w, COLUMN)
    for (let i = 0; i < blockers.length; i++) moved += pushOut(w, blockers[i])
    if (w.flee === 1) moved += pushOut(w, w.you)
    if (w.view === 1) for (let i = 0; i < VIEW_KEEP.length; i++) moved += pushOut(w, VIEW_KEEP[i])
    const wall = DISC.edge - config.world.wallInset - w.pad
    const r = Math.sqrt(w.x * w.x + w.z * w.z)
    if (r > wall) {
      w.x *= wall / r
      w.z *= wall / r
    }
    if (moved === 0) return
  }
  if (inside(w, blockers)) {
    // back where it was, if that was free (Run 19: a machine that turned solid on top of it: it works its way out)
    const nx = w.x
    const nz = w.z
    w.x = w.ox
    w.z = w.oz
    if (inside(w, blockers)) {
      w.x = nx
      w.z = nz
    }
  }
}
function inside(w, blockers) {
  if (isIn(w, COLUMN)) return true
  for (let i = 0; i < blockers.length; i++) if (isIn(w, blockers[i])) return true
  return false
}
function isIn(w, b) {
  if (b.wedge === 1) return hasWedge(b, w)
  const r = b.r + w.pad - 1e-9
  const dx = w.x - b.x
  const dz = w.z - b.z
  return dx * dx + dz * dz < r * r
}
// (Run 25) A SHUT WALL OF LIGHT (levels/gates/fences.js wedgeZone: its whole wedge, a polar shape). (Run 27) Through
// the one wall rule (levels/gates/wallRule.js: the same as yours), its numbers through its scratch WALL.
// Is walker w (its x, z) inside zone b, grown by its pad?
function hasWedge(b, w) {
  WALL.x = w.x
  WALL.z = w.z
  WALL.pad = w.pad
  WALL.extra = 0
  return wallHas(b)
}
// Slides walker w out of zone b (grown by its pad) by the shortest way: 1 if it moved.
function pushWedge(w, b) {
  WALL.x = w.x
  WALL.z = w.z
  WALL.vx = 0
  WALL.vz = 0
  WALL.pad = w.pad
  if (wallPush(b) === 0) return 0
  w.x = WALL.x
  w.z = WALL.z
  return 1
}
// (Run 24) the sand's height for the rabbit and the jester: a scratch of the player's foot's own shape ({ x, z, y }), so sandInto stays monomorphic
const FOOT = { x: 0.5, z: 0.5, y: 0.5 }
// a candidate spot (scratch: no garbage): the jester's next spot, the rabbit's sit spot
const spot ={ x: 0.5, z: 0.5, fx: 0.5, fz: 0.5, pad: 0.5, act: 0, m: -1, side: 1 }
// a little seeded wobble (never Math.random: the tests replay it), into w.rnd (0..1; never returned: V8 would box it)
function wob(w, k) {
  w.seed = (w.seed * 9301 + 49297 + k) % 233280
  w.rnd = w.seed / 233280
}
// the turn from a toward b (radians, −π..π), into w.dyaw
function turnTo(w) {
  let d = w.wantYaw - w.yaw
  d -= Math.round(d / TAU) * TAU
  w.dyaw = d
}

// ── THE RABBIT ──────────────────────────────────────────────────────────
// (Run 24) THE RABBIT PLAYS (rabbit.play). While you walk it stays
// anywhere play.area (3 to 15 m) from you, mostly behind or beside you,
// never straight ahead in your path. It picks its own spots in that area:
// each one is a bearing off your back and a distance, kept in the frame of
// the way you are going, so it keeps its place as you walk. Every few
// seconds it plays a little: one kind from the list (seeded, never the same
// one twice in a row, 1 to 4 s):
//  0 sniff  at a crystal cluster or a lantern's foot near it (else the sand)
//  1 chase  a drifting bubble for a few hops (Critters.jsx: a bubble
//           emitter of the particle pool rides it)
//  2 dig    a little: its forepaws scrabble and sand puffs up (another emitter)
//  3 loop   a quick loop of hops round you (if you stand still), else
//           round a prop near it, else a little circle of its own
//  4 roll   on its back in the sand
//  5 groom  sitting up
//  6 binky  a twisting jump
// More than play.area away it bounds back with long hops. Past popFar (a
// jump, a flight) it pops in near you, out of view.
// When you stop it may keep playing near you (play.stillDist), or hop to a
// spot about 3 m from you inside a cone 100° wide round where you look and
// sit facing you, as in Run 19. Either way it is never under the center dot
// while you aim at a machine. Click it (Critters.jsx): it sits up, its ears
// up, and its hint card shows (progress/hints.js).
// state: 0 resting, 1 a hop. mode: 0 with you (playing: r.pk ≥ 0), 1
// hopping to its sit spot, 2 sitting. Set r.dt, r.px, r.pz (you), r.pyaw
// (where you face), r.eyeX, r.eyeZ → r.lookX, r.lookZ (your sight line:
// from your eyes along the center dot, rabbit.sight meters, or a close
// view's camera to what it looks at), r.alt (your feet over the sand),
// r.now; then stepRabbit(r, blockers). rabbitAlert(r): clicked (it sits up).
export const PLAYS = ['sniff', 'chase', 'dig', 'loop', 'roll', 'groom', 'binky']
export function createRabbit(px = START.x, pz = START.z) {
  // (only constants in the literal: a computed value in it makes V8 keep every number field tagged, each store then a new heap number)
  const r = { cut: 0, skipSit: 0, hops: 0, x: 0.5, z: 0.5, y: 0.5, yaw: 0.5, state: 0, mode: 0, hop: 0.5, hopT: 0.5, hopK: 0.5, fromX: 0.5, fromZ: 0.5, toX: 0.5, toZ: 0.5, rest: 0.5, sit: 0.5, ear: 0.5, earT: 0.5, look: 0.5, lookT: 0.5, groom: 0.5, groomT: 0.5, groomK: 0.5, alert: 0.5, alertK: 0.5, side: 1, dt: 0.5, px: 0.5, pz: 0.5, pyaw: 0.5, eyeX: 0.5, eyeZ: 0.5, lookX: 0.5, lookZ: 0.5, alt: 0.5, now: 0.5, lastPX: 0.5, lastPZ: 0.5, still: 0.5, ax: 0.5, az: 0.5, sx: 0.5, sz: 0.5, aim: 0, pops: 0, seed: 0.5, rnd: 0.5, shown: 1, pad: 0.5, ox: 0.5, oz: 0.5, qx: 0.5, qz: 0.5, wantYaw: 0.5, dyaw: 0.5, flee: 0, view: 0, you: null, far: 0.5, hx: 0.5, hz: 0.5, rb: 0.5, rd: 0.5, spT: 0.5, stay: 0, pk: -1, pLast: -1, pT: 0.5, pDur: 0.5, pNext: 0.5, pPhase: 0, tgx: 0.5, tgz: 0.5, tgy: 0.5, tvx: 0.5, tvz: 0.5, cx: 0.5, cz: 0.5, ang: 0.5, lr: 0.5, lsg: 1, onYou: 0, binkT: 0.5, tw: 1, roll: 0.5, twist: 0.5, dig: 0.5, sniff: 0.5, puff: 0, mote: 0, puffX: 0.5, puffY: 0.5, puffZ: 0.5, mx: 0.5, my: 0.5, mz: 0.5, mroll: 0.5, myaw: 0.5, starts: 0, repeats: 0, plays: null }
  r.x = px + 2.5
  r.z = pz + 3.5
  r.y = 0
  r.yaw = 0
  r.hop = 0
  r.hopT = 0
  r.hopK = 1
  r.fromX = r.x
  r.fromZ = r.z
  r.toX = r.x
  r.toZ = r.z
  r.rest = 0
  r.sit = 1
  r.ear = 0
  r.earT = 1
  r.look = 0
  r.lookT = 2
  r.groom = 0
  r.groomT = config.jester.rabbit.groomEvery
  r.groomK = 0
  r.alert = 0
  r.alertK = 0
  r.dt = 0
  r.px = px
  r.pz = pz
  r.pyaw = 0
  r.eyeX = px
  r.eyeZ = pz
  r.lookX = px
  r.lookZ = pz - 4
  r.alt = 0
  r.now = 0
  r.lastPX = px
  r.lastPZ = pz
  r.still = 0
  r.ax = px
  r.az = pz
  r.sx = r.x
  r.sz = r.z
  r.seed = 0.37
  r.pad = config.jester.rabbit.radius
  r.ox = r.x
  r.oz = r.z
  r.qx = r.x
  r.qz = r.z
  r.wantYaw = 0
  r.dyaw = 0
  r.far = 0
  // the way you are going (a unit vector: north to begin with) and its spot off your back
  r.hx = 0
  r.hz = -1
  r.rb = 0.6
  r.rd = 5
  r.spT = 0
  r.pT = 0
  r.pDur = 1
  r.pNext = config.jester.rabbit.play.every[0]
  r.tgx = r.x
  r.tgz = r.z
  r.tgy = 0
  r.tvx = 0
  r.tvz = 0
  r.cx = r.x
  r.cz = r.z
  r.ang = 0
  r.lr = 1
  r.binkT = 0
  r.roll = 0
  r.twist = 0
  r.dig = 0
  r.sniff = 0
  r.puffX = r.x
  r.puffY = 0
  r.puffZ = r.z
  r.mx = r.x
  r.my = 0
  r.mz = r.z
  r.mroll = 0
  r.myaw = 0
  r.plays = new Uint32Array(PLAYS.length) // (how often each play has begun: the tests read it)
  return r
}
// is (r.qx, r.qz) under the center dot (or a close view's look): near your sight line?
function inSight(r) {
  const vx = r.lookX - r.eyeX
  const vz = r.lookZ - r.eyeZ
  let t = ((r.qx - r.eyeX) * vx + (r.qz - r.eyeZ) * vz) / (vx * vx + vz * vz || 1)
  t = t < 0 ? 0 : t > 1 ? 1 : t // (no Math.min / max: a rare call, never optimized all the way, would box its numbers handing them over)
  const qx = r.qx - (r.eyeX + vx * t)
  const qz = r.qz - (r.eyeZ + vz * t)
  const c = config.jester.rabbit.sightClear
  return qx * qx + qz * qz < c * c
}
// are you aiming at a machine? (the center dot's line meets one of its circles within rabbit.aimRange) → r.aim
function aiming(r, blockers) {
  const R = config.jester.rabbit
  let vx = r.lookX - r.eyeX
  let vz = r.lookZ - r.eyeZ
  const l = Math.sqrt(vx * vx + vz * vz) || 1
  vx /= l
  vz /= l
  r.aim = 0
  for (let i = 0; i < blockers.length; i++) {
    const b = blockers[i]
    if (b.wedge === 1) continue // (Run 25: a wall of light is no machine to aim at)
    const dx = b.x - r.eyeX
    const dz = b.z - r.eyeZ
    const reach = R.aimRange + b.r
    if (dx * dx + dz * dz > reach * reach) continue
    let t = dx * vx + dz * vz
    if (t < 0) continue
    if (t > R.aimRange) t = R.aimRange
    const qx = dx - vx * t
    const qz = dz - vz * t
    if (qx * qx + qz * qz < b.r * b.r) {
      r.aim = 1
      return
    }
  }
}
// is (r.qx, r.qz) a free spot for it? (off the column, every machine, the wall; its scratch is the jester's spot: one shape for keepOut's helpers)
function rabbitFree(r, blockers) {
  spot.x = r.qx
  spot.z = r.qz
  spot.pad = r.pad + 0.05
  if (inside(spot, blockers)) return false
  const wall = DISC.edge - config.world.wallInset - spot.pad
  if (spot.x * spot.x + spot.z * spot.z >= wall * wall) return false
  return sameSide(r, spot.x, spot.z, blockers) // (Run 27: on your side of every shut wall, reached without crossing one)
}
// where it sits once you stop: about sitDist from you, sitAngles to one side of where you look (its own side first; never under the dot), else beside you, else behind
function pickSit(r, blockers) {
  const R = config.jester.rabbit
  const A = R.sitAngles
  const n = A.length * 2
  for (let k = r.skipSit; k < n * 2; k++) {
    const side = k % 2 === 0 ? r.side : -r.side
    const a = r.pyaw + side * A[(k % n) >> 1] * DEG // (+: to your left)
    const dist = k < n ? R.sitDist : R.sitDistNear // (about 3 m; nearer if a machine you face is in the way)
    r.qx = r.px - Math.sin(a) * dist
    r.qz = r.pz - Math.cos(a) * dist
    if (!rabbitFree(r, blockers) || inSight(r)) continue
    r.side = side
    r.sx = r.qx
    r.sz = r.qz
    r.skipSit = k
    return
  }
  for (let k = 0; k < 2; k++) {
    const side = k === 0 ? r.side : -r.side
    const a = r.pyaw + side * 90 * DEG
    r.qx = r.px - Math.sin(a) * R.besideDist
    r.qz = r.pz - Math.cos(a) * R.besideDist
    if (!rabbitFree(r, blockers)) continue
    r.side = side
    r.sx = r.qx
    r.sz = r.qz
    return
  }
  r.sx = r.px + Math.sin(r.pyaw) * R.besideDist
  r.sz = r.pz + Math.cos(r.pyaw) * R.besideDist
}
// (Run 24) its landing (r.x, r.z) under the center dot while you aim at a machine: out to the line's side it is on (by
// sightClear and a little more), else the other side, kept to the walker's rules
function clearSight(r, blockers) {
  const R = config.jester.rabbit
  const vx = r.lookX - r.eyeX
  const vz = r.lookZ - r.eyeZ
  let t = ((r.x - r.eyeX) * vx + (r.z - r.eyeZ) * vz) / (vx * vx + vz * vz || 1)
  t = t < 0 ? 0 : t > 1 ? 1 : t
  const cx = r.eyeX + vx * t
  const cz = r.eyeZ + vz * t
  let nx = r.x - cx
  let nz = r.z - cz
  let nl = Math.sqrt(nx * nx + nz * nz)
  if (nl < 1e-3) {
    // right on the line: to its own side
    const l = Math.sqrt(vx * vx + vz * vz) || 1
    nx = (-vz / l) * r.side
    nz = (vx / l) * r.side
    nl = 1
  }
  nx /= nl
  nz /= nl
  const k = R.sightClear + 0.15
  for (let s = 0; s < 2; s++) {
    const sg = s === 0 ? 1 : -1
    r.x = cx + nx * k * sg
    r.z = cz + nz * k * sg
    keepOut(r, blockers)
    r.qx = r.x
    r.qz = r.z
    if (!inSight(r)) return
  }
}
// clicked: it sits up, its ears up (and stops playing)
export function rabbitAlert(r) {
  r.alert = config.jester.rabbit.alertSeconds
  r.groom = 0
  endPlay(r)
}

// (Run 24) ITS OWN SPOT while it is with you: a bearing off your back (within play.behind either side: mostly behind or
// beside you, never ahead in your path) and a distance (walking: play.walkDist; you stopped: play.stillDist), free, off the
// dot while you aim at a machine (none: it keeps the old one and tries again soon)
function rabbitSpot(r, blockers) {
  const Q = config.jester.rabbit.play
  const stopped = r.still > config.jester.rabbit.settleAfter ? 1 : 0
  const d0 = stopped === 1 ? Q.stillDist[0] : Q.walkDist[0]
  const d1 = stopped === 1 ? Q.stillDist[1] : Q.walkDist[1]
  const b0 = r.rb
  const dd0 = r.rd
  for (let k = 0; k < 10; k++) {
    wob(r, 103 + k)
    r.rb = (2 * r.rnd - 1) * Q.behind * DEG
    wob(r, 107)
    r.rd = d0 + (d1 - d0) * r.rnd
    spotAt(r)
    if (!rabbitFree(r, blockers) || (r.aim === 1 && inSight(r))) continue
    wob(r, 109)
    r.spT = Q.spotEvery[0] + (Q.spotEvery[1] - Q.spotEvery[0]) * r.rnd
    return
  }
  r.rb = b0 // (none: the old one, tried again soon)
  r.rd = dd0
  r.spT = 0.5
}
// its spot's world point (r.qx, r.qz): r.rb off your back (+: to the right of the way you go), r.rd meters from you (read from its fields: numbers handed to a call are boxed)
function spotAt(r) {
  const c = Math.cos(r.rb)
  const s = Math.sin(r.rb)
  r.qx = r.px - r.hx * c * r.rd - r.hz * s * r.rd
  r.qz = r.pz - r.hz * c * r.rd + r.hx * s * r.rd
}
// is (r.qx, r.qz) ahead of you in your path while you walk? (within play.ahead degrees of the way you go)
function inPath(r) {
  const dx = r.qx - r.px
  const dz = r.qz - r.pz
  const d = Math.sqrt(dx * dx + dz * dz)
  if (d < 1e-3) return false
  return (dx * r.hx + dz * r.hz) / d > Math.cos(config.jester.rabbit.play.ahead * DEG)
}

// (Run 24) A PLAY BEGINS: its kind (seeded; never the one before; `force` ≥ 0 picks it: the warm up), its length, its target
let SNIFF = null // the crystal clusters and the lanterns' feet it may sniff at (worked out once)
function sniffSpots() {
  if (SNIFF) return SNIFF
  const out = []
  for (const c of crystalPlan(makeSectors(), allBeamLegs()).clusters) out.push({ x: c.x, z: c.z, r: config.crystals.spread + 0.3, f: null })
  for (const f of FOOTPRINTS) if (f.kind === 'lantern') out.push({ x: f.x, z: f.z, r: f.hw + 0.2, f })
  SNIFF = out
  return out
}
function startPlay(r, blockers, force) {
  const Q = config.jester.rabbit.play
  let k = force
  if (k < 0) {
    wob(r, 113)
    if (r.pLast < 0) k = Math.floor(r.rnd * PLAYS.length)
    else {
      k = Math.floor(r.rnd * (PLAYS.length - 1))
      if (k >= r.pLast) k++ // (never the one before)
    }
    if (k >= PLAYS.length) k = PLAYS.length - 1
  }
  if (k === r.pLast) r.repeats++
  r.pk = k
  r.pLast = k
  r.starts++
  r.plays[k]++
  const S = Q.seconds[k]
  wob(r, 127)
  r.pDur = S[0] + (S[1] - S[0]) * r.rnd
  r.pT = r.pDur
  r.pPhase = 0
  r.tgx = r.x
  r.tgz = r.z
  r.tgy = r.y
  r.binkT = 0
  if (k === 0) {
    // sniff: the nearest crystal cluster or lantern foot within its reach (and still in its area of you, not in your path); else the sand right here
    const L = sniffSpots()
    let best = -1
    let bd = Q.sniffReach * Q.sniffReach
    for (let i = 0; i < L.length; i++) {
      const s = L[i]
      if (s.f !== null && s.f.k < 0.99) continue // (a lantern not drawn now)
      const dx = s.x - r.x
      const dz = s.z - r.z
      const d2 = dx * dx + dz * dz
      if (d2 >= bd) continue
      r.qx = s.x
      r.qz = s.z
      const yx = s.x - r.px
      const yz = s.z - r.pz
      const yd = yx * yx + yz * yz
      if (yd > Q.abort * Q.abort * 0.8 || (r.still <= config.jester.rabbit.settleAfter && inPath(r))) continue
      bd = d2
      best = i
    }
    if (best >= 0) {
      const s = L[best]
      const dx = r.x - s.x
      const dz = r.z - s.z
      const d = Math.sqrt(dx * dx + dz * dz) || 1
      r.tgx = s.x + (dx / d) * s.r
      r.tgz = s.z + (dz / d) * s.r
      r.cx = s.x
      r.cz = s.z
    } else {
      r.pPhase = 1 // (nothing near: it sniffs the sand where it is)
      r.cx = r.x + Math.sin(r.yaw)
      r.cz = r.z + Math.cos(r.yaw)
    }
  } else if (k === 1) {
    // chase: a bubble drifting off just in front of it, away from your path
    wob(r, 131)
    const a = r.yaw + (r.rnd - 0.5) * 2.4
    r.tgx = r.x + Math.sin(r.yaw) * Q.mote.start
    r.tgz = r.z + Math.cos(r.yaw) * Q.mote.start
    r.tvx = Math.sin(a) * Q.mote.speed
    r.tvz = Math.cos(a) * Q.mote.speed
    r.tgy = r.y + Q.mote.height
  } else if (k === 3) {
    // loop: round you (you stand still), else round a prop near it, else a little circle of its own
    r.onYou = 0
    let best = -1
    let bd = Q.loopReach * Q.loopReach
    for (let i = 0; i < blockers.length; i++) {
      const b = blockers[i]
      if (b.r < Q.propSize[0] || b.r > Q.propSize[1]) continue
      const dx = b.x - r.x
      const dz = b.z - r.z
      const d2 = dx * dx + dz * dz
      if (d2 < bd) {
        bd = d2
        best = i
      }
    }
    const yx = r.x - r.px
    const yz = r.z - r.pz
    const yd = Math.sqrt(yx * yx + yz * yz)
    if (r.still > config.jester.rabbit.settleAfter && yd < Q.youLoop[1] + 1) {
      r.onYou = 1
      r.cx = r.px
      r.cz = r.pz
      r.lr = yd < Q.youLoop[0] ? Q.youLoop[0] : yd > Q.youLoop[1] ? Q.youLoop[1] : yd
    } else if (best >= 0) {
      const b = blockers[best]
      r.cx = b.x
      r.cz = b.z
      r.lr = b.r + Q.propGap
    } else {
      r.cx = r.x + Math.cos(r.yaw) * Q.ownLoop
      r.cz = r.z - Math.sin(r.yaw) * Q.ownLoop
      r.lr = Q.ownLoop
    }
    r.ang = Math.atan2(r.x - r.cx, r.z - r.cz)
    wob(r, 137)
    r.lsg = r.rnd < 0.5 ? 1 : -1
  } else if (k === 6) {
    r.binkT = 0.05 // (its first jump straight away)
  }
}
// the play is over (or cut short): back with you, a new spot soon, the next play in a few seconds
function endPlay(r) {
  if (r.pk < 0) return
  const Q = config.jester.rabbit.play
  r.pk = -1
  r.pPhase = 0
  r.puff = 0
  r.mote = 0
  wob(r, 139)
  r.pNext = Q.every[0] + (Q.every[1] - Q.every[0]) * r.rnd
  r.spT = 0
}

// (Run 27) its pop's tries: behind you, then behind to either side, then nearer (shares of rabbit.popBehind and its side offset)
const POP_BACK = new Float64Array([1, 1, 1, 0.5, 0.5, 0.5])
const POP_SIDE = new Float64Array([1, -1, 0, 1, -1, 0])
const POP_TRIES = POP_BACK.length
export function stepRabbit(r, blockers) {
  if (!warmedAll) warmCritters(blockers)
  const R = config.jester.rabbit
  const Q = R.play
  const dt = r.dt
  // a machine turned solid on it: out the shortest way first
  if (r.state === 0 && inside(r, blockers)) {
    r.ox = r.x
    r.oz = r.z
    keepOut(r, blockers)
    r.fromX = r.toX = r.x
    r.fromZ = r.toZ = r.z
  }
  const fx = -Math.sin(r.pyaw)
  const fz = -Math.cos(r.pyaw) // forward (north at yaw 0)
  const sx = Math.cos(r.pyaw)
  const sz = -Math.sin(r.pyaw) // right
  // you moved? (a stop: it plays near you or sits; a jump or a flight leaves it behind)
  const mx = r.px - r.lastPX
  const mz = r.pz - r.lastPZ
  const moved = Math.sqrt(mx * mx + mz * mz)
  r.lastPX = r.px
  r.lastPZ = r.pz
  r.still = moved < R.stillSpeed * dt ? r.still + dt : 0
  if (r.still === 0) r.stay = 0
  // (Run 24) the way you are going (eased; kept while you stand)
  if (r.still === 0 && moved > 1e-4 && moved < R.popJump) {
    const k = dt * Q.heading < 1 ? dt * Q.heading : 1
    r.hx += (mx / moved - r.hx) * k
    r.hz += (mz / moved - r.hz) * k
    const hl = Math.sqrt(r.hx * r.hx + r.hz * r.hz) || 1
    r.hx /= hl
    r.hz /= hl
  }
  let ox = r.x - r.px
  let oz = r.z - r.pz
  let far = Math.sqrt(ox * ox + oz * oz)
  if ((far > R.popFar || moved > R.popJump) && r.alt < 0.5) {
    // it pops back in behind you, out of view (on a free spot; Run 27: on your side of every shut wall: the first of a
    // few spots behind you whose line from you crosses none; none: right beside you)
    endPlay(r)
    for (let k = 0; k < POP_TRIES; k++) {
      // (the same ops every try, from tables: no branch V8 has not seen by the first)
      const bk = R.popBehind * POP_BACK[k]
      const sd = POP_SIDE[k] * R.side * r.side
      r.x = r.px - fx * bk + sx * sd
      r.z = r.pz - fz * bk + sz * sd
      r.ox = r.px
      r.oz = r.pz
      keepOut(r, blockers)
      if (r.cut === 0 && !inside(r, blockers)) break
    }
    r.state = 0
    r.mode = 0
    r.hop = 0
    r.fromX = r.toX = r.x
    r.fromZ = r.toZ = r.z
    r.rest = 0.3
    r.spT = 0
    r.pops++
    ox = r.x - r.px
    oz = r.z - r.pz
    far = Math.sqrt(ox * ox + oz * oz)
  }
  r.far = far
  aiming(r, blockers)
  // its mode: with you while you walk; once you stop, it plays on near you or hops to its sit spot, then sits until you have moved sitMove
  if (r.mode !== 0) {
    const ax = r.px - r.ax
    const az = r.pz - r.az
    if (ax * ax + az * az > R.sitMove * R.sitMove) r.mode = 0
  }
  if (r.mode === 0 && r.still > R.settleAfter && r.alt < 0.5 && r.stay === 0) {
    r.stay = 1
    wob(r, 101)
    if (r.rnd < Q.sitChance) {
      endPlay(r)
      r.ax = r.px
      r.az = r.pz
      r.skipSit = 0
      r.hops = 0
      pickSit(r, blockers)
      r.mode = 1
    } else r.spT = 0 // (it plays on near you: a spot nearer you)
  }
  // can't get to its spot (a machine in the way)? the next one; none left: it sits where it is (off the dot), or beside you
  if (r.mode === 1 && r.hops > R.sitHops) {
    r.hops = 0
    r.skipSit++
    r.qx = r.x
    r.qz = r.z
    const ux = r.x - r.px
    const uz = r.z - r.pz
    const ud = ux * ux + uz * uz
    if (!inSight(r) && ud > 2.25 && ud < 20.25) {
      r.sx = r.x // (near enough, and off the dot: it sits right here)
      r.sz = r.z
      r.mode = 2
    } else if (r.skipSit >= R.sitAngles.length * 4) {
      if (!inSight(r)) {
        r.sx = r.x
        r.sz = r.z
        r.mode = 2
      } else {
        r.skipSit = 0
        r.side = -r.side
        pickSit(r, blockers)
      }
    } else pickSit(r, blockers)
  }
  if (r.mode === 2 && r.aim === 1 && r.state === 0) {
    // under the dot while you aim at a machine: it hops aside
    r.qx = r.x
    r.qz = r.z
    if (inSight(r)) {
      r.side = -r.side
      pickSit(r, blockers)
      r.mode = 1
    }
  }
  // (Run 24) WITH YOU: its own spot now and then, its plays
  r.qx = r.x
  r.qz = r.z
  const underDot = r.aim === 1 && inSight(r) ? 1 : 0
  if (r.mode === 0) {
    if (r.pk >= 0) {
      r.pT -= dt
      // over, too far from you, clicked, under the dot while you aim at a machine, or (walking) in your path: cut short
      if (r.pT <= 0 || far > Q.abort || r.alert > 0 || underDot === 1 || (r.still === 0 && (far < Q.area[0] - 0.5 || (far < Q.pathClear && inPath(r))))) endPlay(r)
    } else if (r.state === 0 && r.alt < 0.5) {
      r.pNext -= dt
      if (r.pNext <= 0 && far < Q.startMax && far > Q.area[0] - 0.5 && underDot === 0 && r.alert <= 0) startPlay(r, blockers, -1)
    }
    r.spT -= dt
    spotAt(r)
    if (r.spT <= 0 || (r.aim === 1 && inSight(r))) rabbitSpot(r, blockers)
  }
  let tx = r.sx
  let tz = r.sz
  let near = r.mode === 1 ? R.sitNear : R.near
  let hopper = 1 // (it hops toward its target)
  if (r.mode === 0 && r.pk < 0) {
    spotAt(r)
    tx = r.qx
    tz = r.qz
  } else if (r.mode === 0) {
    // the play's own target, by its kind
    const k = r.pk
    near = Q.playNear
    if (k === 0) {
      // sniffing: to its crystal or lantern first, then its nose down
      const ex = r.tgx - r.x
      const ez = r.tgz - r.z
      const there = ex * ex + ez * ez < (Q.playNear + 0.15) * (Q.playNear + 0.15) ? 1 : 0 // (Run 27: worked out every sniff frame, so V8 has seen it: a rare first time deoptimized stepRabbit)
      if (r.pPhase === 0 && there === 1) r.pPhase = 1
      const slow = r.pDur - r.pT > Q.approach ? 1 : 0 // (Run 27: worked out every sniff frame too)
      if (r.pPhase === 0 && slow === 1) r.pPhase = 1 // (taking too long: it sniffs where it got to)
      hopper = r.pPhase === 0 ? 1 : 0
      tx = r.tgx
      tz = r.tgz
    } else if (k === 1) {
      // the bubble drifts on (a wobbling line), a little faster when the rabbit is right under it
      const wv = Math.sin(r.now * Q.mote.wobble) * Q.mote.turn * dt
      const c = Math.cos(wv)
      const s = Math.sin(wv)
      const vx = r.tvx * c - r.tvz * s
      r.tvz = r.tvx * s + r.tvz * c
      r.tvx = vx
      const ex = r.tgx - r.x
      const ez = r.tgz - r.z
      const boost = ex * ex + ez * ez < 0.36 ? Q.mote.boost : 1
      r.tgx += r.tvx * dt * boost
      r.tgz += r.tvz * dt * boost
      r.tgy = r.y + Q.mote.height + 0.08 * Math.sin(r.now * 2.3)
      r.mote = 1
      tx = r.tgx
      tz = r.tgz
    } else if (k === 3) {
      // round and round: its next point on the circle
      if (r.onYou === 1) {
        r.cx = r.px
        r.cz = r.pz
      }
      r.ang += (r.lsg * TAU * Q.loopTurns * dt) / r.pDur
      tx = r.cx + Math.sin(r.ang + r.lsg * Q.loopLead) * r.lr
      tz = r.cz + Math.cos(r.ang + r.lsg * Q.loopLead) * r.lr
      near = Q.playNear * 0.5
    } else {
      // in place: dig, roll, groom, binky (its own jumps)
      hopper = 0
      tx = r.x
      tz = r.z
    }
  }
  if (r.state === 1) {
    // a hop: an arc from `from` to `to`
    r.hopT += dt / (r.pk === 6 ? Q.binkySeconds : R.hopSeconds)
    const t = Math.min(1, r.hopT)
    const e = t * t * (3 - 2 * t)
    r.ox = r.x
    r.oz = r.z
    r.x = r.fromX + (r.toX - r.fromX) * e
    r.z = r.fromZ + (r.toZ - r.fromZ) * e
    keepOut(r, blockers) // (a hop's arc never cuts through a keep out)
    r.hop = Math.sin(Math.PI * t) * r.hopK
    if (t >= 1) {
      r.state = 0
      r.hop = 0
      wob(r, 3)
      r.rest = (far > Q.boundAt ? Q.boundRest : R.restSeconds) * (0.5 + r.rnd)
    }
  } else if (r.mode === 0 && r.pk === 6) {
    // binky: a high jump, twisting in the air, now and then
    r.binkT -= dt
    if (r.binkT <= 0) {
      wob(r, 149)
      const a = r.yaw + (r.rnd - 0.5) * 2
      r.fromX = r.x
      r.fromZ = r.z
      r.ox = r.x
      r.oz = r.z
      r.x += Math.sin(a) * Q.binkyLength
      r.z += Math.cos(a) * Q.binkyLength
      keepOut(r, blockers)
      r.toX = r.x
      r.toZ = r.z
      r.x = r.fromX
      r.z = r.fromZ
      r.yaw = a
      r.hopK = Q.binkyHop
      r.state = 1
      r.hopT = 0
      wob(r, 151)
      r.tw = r.rnd < 0.5 ? 1 : -1
      r.binkT = Q.binkySeconds + Q.binkyEvery
    }
  } else {
    r.rest -= dt
    const dx = tx - r.x
    const dz = tz - r.z
    const d = Math.sqrt(dx * dx + dz * dz)
    r.qx = r.x
    r.qz = r.z
    const away = ((r.mode === 0 && r.pk < 0) || r.mode === 1) && r.aim === 1 && inSight(r) // under the dot while you aim at a machine: out of it (Run 24: on its way to its sit spot too)
    if (r.mode === 1 && d <= near && !away) r.mode = 2 // arrived: it sits (Run 24: never under the dot: it hops on to its spot)
    if ((r.rest <= 0 || away) && hopper === 1 && (d > near || away) && r.alt < 0.5 && r.mode !== 2) { // (Run 24: under the dot it hops out at once, its rest cut short)
      if (away && d <= R.near && r.mode === 0) {
        rabbitSpot(r, blockers) // (another spot of its own, off the dot)
        spotAt(r)
        tx = r.qx
        tz = r.qz
      }
      const ex = tx - r.x
      const ez = tz - r.z
      const el = Math.sqrt(ex * ex + ez * ez) || 1
      wob(r, 1)
      // a hop covers part of the way: short when it is near, long bounds when it has ground to make up (Run 24: past its area, longer still)
      const cap = far > Q.boundAt ? Q.bound : R.hopMax
      let len = Math.max(R.hopLength * (0.75 + 0.5 * r.rnd), el * R.hopGain)
      if (far > Q.boundAt) len = el
      if (len > cap) len = cap
      if (len > el) len = el
      r.hopK = 0.8 + 0.5 * (len / R.hopMax)
      if (r.hopK > 1.6) r.hopK = 1.6
      r.fromX = r.x
      r.fromZ = r.z
      // the landing, kept to the walker's rules (and out of your sight line while you aim at a machine)
      const save = r.x
      const savez = r.z
      r.ox = r.x
      r.oz = r.z
      r.x += (ex / el) * len
      r.z += (ez / el) * len
      keepOut(r, blockers)
      // pushed straight back (a circle in the way)? round it: the same hop turned aside, its own way, else the other
      // (one loop for both tries: the same code, so V8 never meets an op it hasn't seen)
      const c = Math.cos(R.roundTurn * DEG)
      const sn0 = Math.sin(R.roundTurn * DEG)
      for (let k = 0; k < 2; k++) {
        const gx = r.x - save
        const gz = r.z - savez
        if (gx * gx + gz * gz >= len * len * 0.0625) break
        const sg = r.side * (1 - 2 * k)
        const sn = sn0 * sg
        r.x = save + ((ex * c - ez * sn) / el) * len
        r.z = savez + ((ex * sn + ez * c) / el) * len
        r.ox = save
        r.oz = savez
        keepOut(r, blockers)
        r.side = sg
      }
      r.qx = r.x
      r.qz = r.z
      if (r.aim === 1 && inSight(r)) clearSight(r, blockers) // (Run 24: clear of the line on its own side, else the other)
      r.toX = r.x
      r.toZ = r.z
      r.x = save
      r.z = savez
      r.yaw = Math.atan2(r.toX - r.fromX, r.toZ - r.fromZ)
      r.state = 1
      r.hopT = 0
      if (r.mode === 1) r.hops++
    }
  }
  // sitting (or grooming, sniffing, digging): it turns to face you, its sniff or its dig
  const groomPlay = r.mode === 0 && r.pk === 5 ? 1 : 0
  const sitting = r.state === 0 && (r.mode === 2 || groomPlay === 1 || (r.rest < 0 && r.pk !== 4)) ? 1 : 0
  if (r.state === 0 && (r.mode === 2 || groomPlay === 1 || (r.pk === 0 && r.pPhase === 1) || r.pk === 2)) {
    if (r.mode === 2 || groomPlay === 1) r.wantYaw = Math.atan2(r.px - r.x, r.pz - r.z)
    else r.wantYaw = Math.atan2(r.cx - r.x, r.cz - r.z)
    if (r.pk === 2) r.wantYaw = r.yaw // (digging: it keeps facing its hole)
    turnTo(r)
    const k = R.turnRate * dt
    r.yaw += r.dyaw > k ? k : r.dyaw < -k ? -k : r.dyaw
  }
  r.sit += (sitting - r.sit) * Math.min(1, dt * 4)
  r.sniff += ((r.pk === 0 && r.pPhase === 1 && r.state === 0 ? 1 : 0) - r.sniff) * Math.min(1, dt * 6)
  r.dig += ((r.pk === 2 && r.state === 0 ? 1 : 0) - r.dig) * Math.min(1, dt * 6)
  r.puff = r.pk === 2 && r.dig > 0.6 ? 1 : 0
  // rolling on its back: over and back (eased in and out), wriggling
  let rollTo = 0
  if (r.pk === 4 && r.state === 0) {
    const u = 1 - r.pT / r.pDur
    let w = u * 4
    if (w > 1) w = 1
    let w2 = (1 - u) * 4
    if (w2 > 1) w2 = 1
    rollTo = (w < w2 ? w : w2) * (Q.rollAngle + 0.18 * Math.sin(r.now * 9))
  }
  r.roll += (rollTo - r.roll) * Math.min(1, dt * 8)
  r.twist = r.pk === 6 && r.state === 1 ? Math.sin(Math.PI * (r.hopT < 1 ? r.hopT : 1)) * Q.binkyTwist * r.tw : r.twist * (1 - Math.min(1, dt * 10))
  // its ears twitch now and then, it looks round, and sitting it grooms; clicked it sits up
  r.earT -= dt
  if (r.earT <= 0) {
    wob(r, 5)
    r.earT = R.earEvery * (0.5 + r.rnd)
    r.ear = 1
  }
  r.ear = Math.max(0, r.ear - dt * 5)
  r.lookT -= dt
  if (r.lookT <= 0) {
    wob(r, 7)
    r.lookT = R.lookEvery * (0.5 + r.rnd)
    wob(r, 9)
    r.look = (r.rnd - 0.5) * 2 * R.lookTurn * r.sit
  }
  r.groomT -= dt * (r.mode === 2 ? 1 : 0)
  if (r.groomT <= 0) {
    wob(r, 13)
    r.groomT = R.groomEvery * (0.6 + 0.8 * r.rnd)
    r.groom = R.groomSeconds
  }
  if (groomPlay === 1 && r.groom <= 0) r.groom = R.groomSeconds
  r.groom = (r.mode === 2 || groomPlay === 1) && r.alert <= 0 ? Math.max(0, r.groom - dt) : 0
  r.groomK += ((r.groom > 0 ? 1 : 0) - r.groomK) * Math.min(1, dt * 6)
  r.alert = Math.max(0, r.alert - dt)
  r.alertK += ((r.alert > 0 ? 1 : 0) - r.alertK) * Math.min(1, dt * 7)
  const ft = FOOT // (Run 24: its sand through the foot-shaped scratch, as the jester's)
  ft.x = r.x
  ft.z = r.z
  sandInto(ft)
  r.y = ft.y + r.hop * R.hopHeight
  r.shown = r.alt < 0.5 ? 1 : 0
  // its puff of sand (digging: at its forepaws), its mesh's place and turn (Critters.jsx): rolled round its middle, twisted in a binky
  r.puffX = r.x + Math.sin(r.yaw) * Q.puffAhead
  r.puffZ = r.z + Math.cos(r.yaw) * Q.puffAhead
  r.puffY = r.y + 0.04
  const h = Q.rollPivot * (R.size / 0.35)
  const th = r.roll
  r.myaw = r.yaw + r.twist
  r.mroll = th
  const rs = Math.sin(th)
  r.mx = r.x + h * rs * Math.cos(r.myaw)
  r.my = r.y + h * (1 - Math.cos(th))
  r.mz = r.z - h * rs * Math.sin(r.myaw)
}

// The rabbit's moving pieces into its pieces array (world/Critters.jsx:
// angle, slide, slide2, glow a piece): 0 its body (a tilt in the hop; up
// when it sits up; nose down sniffing and digging), 1 its hind legs, 2 its
// forelegs (scrabbling as it digs), 3 and 4 its ears, 5 its head (looking
// round; it and the ears rise when it sits up, dip as it sniffs), 6 its tail.
export function rabbitPose(r, piece) {
  const R = config.jester.rabbit
  const h = r.hop
  const up = r.state === 1 ? Math.sin(TAU * r.hopT) : 0
  const a = r.alertK
  const g = r.groomK
  const sn = r.sniff
  const dg = r.dig
  piece[0] = -0.25 * up * (1 - r.sit) - R.alertTilt * a - 0.12 * g + 0.32 * sn + 0.42 * dg
  piece[4] = 0.9 * h - 0.2 * r.sit + 0.25 * r.roll * Math.sin(r.now * 11) // hind legs push out (kicking, on its back)
  piece[8] = -0.8 * h + 0.15 * r.sit - 0.7 * a - (1.25 + 0.15 * Math.sin(r.now * 14)) * g + dg * (-0.55 + 0.65 * Math.sin(r.now * 26)) // forelegs reach; up to its face grooming; scrabbling as it digs
  // the ears turn with the head, and flick; up when it sits up
  const lift = R.alertUp * a + 0.02 * g - 0.012 * (1 - a) - 0.02 * sn
  const look = r.look * (1 - g) * (1 - sn) + 0.12 * Math.sin(r.now * 9) * g + 0.1 * Math.sin(r.now * 17) * sn
  piece[12] = look + 0.35 * r.ear * Math.sin(r.now * 31)
  piece[13] = lift
  piece[16] = look - 0.3 * r.ear * Math.sin(r.now * 27)
  piece[17] = lift
  piece[20] = look
  piece[21] = R.alertUp * a + 0.02 * g - 0.03 * sn + 0.006 * Math.sin(r.now * 23) * sn // (a sniff: its nose bobbing)
  piece[24] = 0.3 * Math.sin(r.now * 9) * r.ear + 0.4 * Math.sin(r.now * 13) * dg
}

// ── THE JESTER ──────────────────────────────────────────────────────────
// His skeleton (critterParts.js builds his body on it; jesterPose turns
// its joints): each bone's name, its parent, where it sits (meters, he
// faces +z standing on y = 0; +x his right hand, the wrench's).
export const JESTER_BONES = [
  ['root', -1, 0, 0, 0],
  ['pelvis', 0, 0, 0.6, 0],
  ['chest', 1, 0, 0.74, 0],
  ['neck', 2, 0, 1.1, 0],
  ['head', 3, 0, 1.16, 0],
  ['capL', 4, -0.05, 1.33, 0],
  ['capC', 4, 0, 1.35, 0],
  ['capR', 4, 0.05, 1.33, 0],
  ['shoulderL', 2, -0.2, 1.04, 0],
  ['elbowL', 8, -0.2, 0.78, 0],
  ['wristL', 9, -0.2, 0.57, 0],
  ['shoulderR', 2, 0.2, 1.04, 0],
  ['elbowR', 11, 0.2, 0.78, 0],
  ['wristR', 12, 0.2, 0.57, 0],
  ['hipL', 1, -0.085, 0.6, 0],
  ['kneeL', 14, -0.085, 0.31, 0],
  ['ankleL', 15, -0.085, 0.07, 0],
  ['hipR', 1, 0.085, 0.6, 0],
  ['kneeR', 17, 0.085, 0.31, 0],
  ['ankleR', 18, 0.085, 0.07, 0],
  ['key', 2, 0, 0.9, -0.2],
  ['wrench', 13, 0.2, 0.53, 0.03],
  ['ball0', 0, 0, 1.0, 0.3],
  ['ball1', 0, 0, 1.0, 0.3],
  ['ball2', 0, 0, 1.0, 0.3],
]
export const JB = Object.fromEntries(JESTER_BONES.map((b, i) => [b[0], i]))
// The pose array (jesterPose writes it, Critters.jsx reads it): 3 angles a
// bone (x, y, z: Euler, radians), then the root's height offset, the three
// balls' places (x, y, z: his own space), the balls shown, the wrench shown.
export const POSE = { rootY: JESTER_BONES.length * 3, balls: JESTER_BONES.length * 3 + 1, ballsOn: JESTER_BONES.length * 3 + 10, wrenchOn: JESTER_BONES.length * 3 + 11, length: JESTER_BONES.length * 3 + 12 }
const THIGH = 0.6 - 0.31
const SHIN = 0.31 - 0.07

// state: 0 not placed yet, 1 walking to a spot, 2 there (j.act: 0 fiddling
// with a machine, 1 juggling, 2 peeking), 3 skipping away from you, (Run 26)
// 4 leading you (chased: closing on him for lead.chase seconds within
// lead.within, he skips lead.ahead meters ahead of you along the way to the
// next step's machine, j.field: world/leadPath.js, glancing back, waiting
// while you are more than lead.wait behind; near it he steps aside and
// juggles). Set j.dt, j.px, j.pz (you), j.pyaw (where you face), j.now, and
// j.field (Critters.jsx: the way to the next step; null or not ready: he
// never leads); then stepJester(j, blockers).
export function createJester() {
  const j = { cut: 0, retry: 0.5, check: 0.5, x: 0.5, z: 0.5, y: 0.5, yaw: 0.5, wantYaw: 0.5, dyaw: 0.5, state: 0, act: 0, tx: 0.5, tz: 0.5, faceX: 0.5, faceZ: 0.5, work: 0.5, skip: 0, crouch: 0.5, juggle: 0.5, jugT: 0.5, peek: 0.5, peekSide: 1, lean: 0.5, walkT: 0.5, speed: 0.5, gait: 0.5, stuck: 0.5, lastD: 0.5, key: 0.5, dt: 0.5, px: 0.5, pz: 0.5, pyaw: 0.5, lastPX: 0.5, lastPZ: 0.5, now: 0.5, seed: 0.5, tick: 0, ticks: 0.5, sparkOn: 0, sparkX: 0.5, sparkY: 0.5, sparkZ: 0.5, flees: 0, pops: 0, shown: 0, rnd: 0.5, pad: 0.5, ox: 0.5, oz: 0.5, flee: 0, view: 1, you: null, pd: 0.5, side: 1, lead: 0, chase: 0.5, lastPd: 0.5, cool: 0.5, waiting: 0, aside: 0, look: null, leadLen: 0.5, leads: 0, arrivals: 0, field: null, way: null }
  j.retry = 0
  j.x = 1e4
  j.z = 1e4
  j.y = 0
  j.yaw = 0
  j.wantYaw = 0
  j.dyaw = 0
  j.tx = 0
  j.tz = 0
  j.faceX = 0
  j.faceZ = 0
  j.work = 0
  j.crouch = 0
  j.juggle = 0
  j.jugT = 0
  j.peek = 0
  j.lean = 0
  j.walkT = 0
  j.speed = 0
  j.gait = 0
  j.stuck = 0
  j.lastD = 0
  j.key = 0
  j.dt = 0
  j.px = 0
  j.pz = 0
  j.pyaw = 0
  j.lastPX = 0
  j.lastPZ = 0
  j.now = 0
  j.seed = 0.61
  j.ticks = 0
  j.sparkX = 0
  j.sparkY = 0
  j.sparkZ = 0
  j.pad = config.jester.walker.radius
  j.ox = j.x
  j.oz = j.z
  j.pd = 0
  j.you = { x: 0.5, z: 0.5, r: config.jester.walker.flee + config.jester.walker.fleeMargin - 0.2 - config.jester.walker.radius } // you: a keep out to him (he never runs into you)
  j.chase = 0 // (Run 26) how long you have been closing on him (seconds)...
  j.lastPd = 0
  j.cool = 0 // ...and how long before he may lead again (seconds)
  // his glance back at you while he leads: [0] how much (0..1), [1] its turn (radians off his body), [2] its phase (seconds)
  // (a typed array: V8 kept these fields tagged, every write a new heap number: CLAUDE.md's number fields a frame writes)
  j.look = new Float64Array(3)
  j.leadLen = 0 // how far ahead of you he skips this lead (meters)
  j.way = { fromX: 0.5, fromZ: 0.5, ahead: 0.5, x: 0.5, z: 0.5, total: 0.5, ok: 0 } // (leadPath.js leadAlong's in and out)
  return j
}
// the machines he may visit: every machine and stone footprint shown
const MACHINES = FOOTPRINTS.filter((f) => f.kind === 'machine' || f.kind === 'stone')
let LEGS = null
const legs = () => LEGS ?? (LEGS = keepOffLegs())
// crystals.js inLandingView, reading p (no number handed over)
function inView(p) {
  const P = config.player
  const dz = p.z - P.startDistance
  return (Math.abs(p.x) < config.furniture.viewHalfWidth && p.z > -config.world.disc.gateRadius && p.z < P.startDistance + 1) || p.x * p.x + dz * dz < config.furniture.landingClear * config.furniture.landingClear
}
// is p within `clear` of any beam leg or surge path? (an indexed loop: no garbage)
function nearLeg(p, clear) {
  const L = legs()
  for (let i = 0; i < L.length; i++) {
    const s = L[i]
    const vx = s.bx - s.ax
    const vz = s.bz - s.az
    const t = Math.max(0, Math.min(1, ((p.x - s.ax) * vx + (p.z - s.az) * vz) / (vx * vx + vz * vz || 1)))
    const qx = p.x - (s.ax + vx * t)
    const qz = p.z - (s.az + vz * t)
    if (qx * qx + qz * qz < clear * clear) return true
  }
  return false
}
let BLOCKERS = [] // (this frame's: stepJester sets it; the candidate spot is up top)
// is the spot fine for him to stand at? (off every keep out, the landing view, the beams; within the wall; 12 to 35 m from you)
function spotOk(j) {
  const J = config.jester.walker
  spot.pad = J.radius + 0.05
  if (inView(spot) || nearLeg(spot, J.beamClear) || inside(spot, BLOCKERS)) return false
  const wall = DISC.edge - config.world.wallInset - spot.pad - 0.5
  if (spot.x * spot.x + spot.z * spot.z > wall * wall) return false
  const dx = spot.x - j.px
  const dz = spot.z - j.pz
  const d2 = dx * dx + dz * dz
  if (d2 <= (J.near + 1) * (J.near + 1) || d2 >= (J.far - 2) * (J.far - 2)) return false
  return sameSide(j, spot.x, spot.z, BLOCKERS) // (Run 27: on your side of every shut wall, reached without crossing one)
}
// at machine m: a fiddling spot at its side or back (never its front: its usable parts are there), facing it
function fiddleSpot(j, m) {
  const J = config.jester.walker
  wob(j, 23)
  const pick = Math.floor(j.rnd * 3)
  for (let k = 0; k < 3; k++) {
    const which = (pick + k) % 3
    const lx = which === 0 ? -(m.hw + J.atBase) : which === 1 ? m.hw + J.atBase : (pick % 2 ? 0.4 : -0.4) * m.hw
    const lz = which === 2 ? -(m.hd + J.atBase) : (pick % 2 ? -0.3 : 0.2) * m.hd
    spot.x = m.x + lx * m.c + lz * m.s
    spot.z = m.z - lx * m.s + lz * m.c
    if (!spotOk(j)) continue
    spot.fx = m.x
    spot.fz = m.z
    spot.act = 0
    return true
  }
  return false
}
// at machine m: a peeking spot just behind it as you see it, a little to one side (he leans out at you)
function peekSpot(j, m) {
  const J = config.jester.walker
  let ux = m.x - j.px
  let uz = m.z - j.pz
  const l = Math.sqrt(ux * ux + uz * uz) || 1
  ux /= l
  uz /= l
  const back = Math.max(m.hw, m.hd) + J.atBase + J.radius
  for (let k = 0; k < 2; k++) {
    const side = k === 0 ? j.side : -j.side
    const off = Math.min(m.hw, m.hd) * 0.7 * side
    spot.x = m.x + ux * back - uz * off
    spot.z = m.z + uz * back + ux * off
    // never on its front (its usable parts are there: you stand behind it, he doesn't peek)
    if ((spot.x - m.x) * m.s + (spot.z - m.z) * m.c > 0) continue
    if (!spotOk(j)) continue
    spot.side = side
    spot.fx = j.px
    spot.fz = j.pz
    spot.act = 2
    return true
  }
  return false
}
// THE NEXT SPOT: `away` (skipping off: away from you) or not (ahead of you,
// mostly on your other side, so he crosses ahead of you where you can see
// him). A spot near a machine is a visit to it (fiddle or peek); else he
// juggles there, on open sand. False if none fits (he stays put).
function pickSpot(j, away) {
  const J = config.jester.walker
  const yourSide = (j.x - j.px) * Math.cos(j.pyaw) - (j.z - j.pz) * Math.sin(j.pyaw) > 0 ? 1 : -1 // (which side of where you look he is on: + your right)
  // half the time a machine ahead of you (to fiddle with, or peek from behind)
  wob(j, 67)
  if (!away && j.rnd < J.machineChance) {
    const fx = -Math.sin(j.pyaw)
    const fz = -Math.cos(j.pyaw)
    let best = -1
    let bs = -1
    const cosMax = Math.cos((J.cross + 20) * DEG)
    for (let i = 0; i < MACHINES.length; i++) {
      const m = MACHINES[i]
      if (m.k < 0.99) continue
      const dx = m.x - j.px
      const dz = m.z - j.pz
      const d = Math.sqrt(dx * dx + dz * dz)
      if (d < J.near + 3 || d > J.far - 5) continue
      wob(j, i)
      const score = j.rnd + ((dx * fx + dz * fz) / d >= cosMax ? 1 : 0) // (ahead of you first)
      if (score > bs) {
        bs = score
        best = i
      }
    }
    if (best >= 0) {
      const m = MACHINES[best]
      wob(j, 41)
      if ((j.rnd < J.fiddleChance && fiddleSpot(j, m)) || peekSpot(j, m) || fiddleSpot(j, m)) return setGoal(j)
    }
  }
  for (let k = 0; k < 14; k++) {
    wob(j, 29 + k)
    let a
    let dist
    if (away) {
      a = Math.atan2(j.x - j.px, j.z - j.pz) + (j.rnd - 0.5) * 100 * DEG
      wob(j, 31)
      dist = J.fleeTo[0] + (J.fleeTo[1] - J.fleeTo[0]) * j.rnd
      spot.x = j.px + Math.sin(a) * dist
      spot.z = j.pz + Math.cos(a) * dist
    } else {
      // ahead of you (bearing from where you look), mostly over on your other side
      const s = k < 8 ? -yourSide : (j.rnd < 0.5 ? 1 : -1)
      a = j.pyaw - s * (0.2 + 0.8 * j.rnd) * J.cross * DEG
      wob(j, 37)
      dist = J.prefer[0] + (J.prefer[1] - J.prefer[0]) * j.rnd
      spot.x = j.px - Math.sin(a) * dist
      spot.z = j.pz - Math.cos(a) * dist
    }
    // a machine near it? a visit to it
    let best = -1
    let bd = J.machineNear * J.machineNear
    for (let i = 0; i < MACHINES.length; i++) {
      const m = MACHINES[i]
      if (m.k < 0.99) continue
      const dx = m.x - spot.x
      const dz = m.z - spot.z
      const d2 = dx * dx + dz * dz
      if (d2 < bd) {
        bd = d2
        best = i
      }
    }
    if (best >= 0 && !away) {
      const m = MACHINES[best]
      const sx = spot.x
      const sz = spot.z
      wob(j, 41)
      if ((j.rnd < J.fiddleChance && fiddleSpot(j, m)) || peekSpot(j, m) || fiddleSpot(j, m)) return setGoal(j)
      spot.x = sx
      spot.z = sz
    }
    // open sand: he juggles there (well off any machine)
    if (!spotOk(j)) continue
    spot.pad = J.radius + J.openClear
    if (inside(spot, BLOCKERS)) continue
    spot.fx = j.px
    spot.fz = j.pz
    spot.act = 1
    return setGoal(j)
  }
  return false
}
function setGoal(j) {
  j.tx = spot.x
  j.tz = spot.z
  j.faceX = spot.fx
  j.faceZ = spot.fz
  j.act = spot.act
  j.peekSide = spot.side
  j.stuck = 0
  j.lastD = 1e9
  return true
}
function jKeepOut(j, blockers, fleeing) {
  j.flee = fleeing ? 1 : 0
  j.you.x = j.px
  j.you.z = j.pz
  keepOut(j, blockers)
}
// pops in out of your view (to one side of you, or behind), then walks into view
function popIn(j, blockers) {
  const J = config.jester.walker
  for (let k = 0; k < 16; k++) {
    wob(j, 43 + k)
    const s = j.rnd < 0.5 ? 1 : -1
    wob(j, 47)
    const a = j.pyaw + s * (75 + 80 * j.rnd) * DEG // (out of a 140° view)
    wob(j, 53)
    const dist = J.popDist[0] + (J.popDist[1] - J.popDist[0]) * j.rnd
    spot.x = j.px - Math.sin(a) * dist
    spot.z = j.pz - Math.cos(a) * dist
    FROM_ME = 0
    const ok = spotOk(j)
    FROM_ME = 1
    if (!ok) continue
    j.x = spot.x
    j.z = spot.z
    j.ox = j.x
    j.oz = j.z
    jKeepOut(j, blockers, false)
    j.yaw = Math.atan2(j.px - j.x, j.pz - j.z)
    j.pops++
    j.state = 1
    j.lead = 0 // (Run 26: a pop ends a lead)
    j.aside = 0
    j.lastPd = Math.sqrt((j.x - j.px) * (j.x - j.px) + (j.z - j.pz) * (j.z - j.pz))
    if (!pickSpot(j, false)) {
      j.state = 2
      j.act = 1
      j.work = J.juggleSeconds[0]
    }
    return true
  }
  return false
}
// how long an act takes (into j.work)
function actTime(j) {
  const J = config.jester.walker
  const r = j.act === 0 ? J.fiddleSeconds : j.act === 1 ? J.juggleSeconds : J.peekSeconds
  wob(j, 59)
  j.work = r[0] + (r[1] - r[0]) * j.rnd
}
// on to a new spot: flee (skipping away: you are a keep out), leave (away from you, a light skip) or neither (ahead of you)
function walkOn(j, away, leave = false) {
  const J = config.jester.walker
  // (Run 27) no spot fitted a moment ago: he waits walker.retry seconds before he looks again (a skip away from you never waits),
  // so a place where nothing fits never has him looking every frame
  if (j.retry > 0 && !away) return false
  if (!pickSpot(j, away || leave)) {
    j.retry = J.retry
    return false
  }
  j.state = away ? 3 : 1
  wob(j, 61)
  j.skip = away || leave || j.rnd < J.skipChance ? 1 : 0
  if (away) j.flees++
  return true
}

// (Run 19) THE WARM UP: their rare branches (a choice of a new spot every
// 10 s or so, the rabbit settling, a pop, a click) would otherwise run
// unoptimized the first times (every number a new heap number) and make V8
// recompile mid game. Once, at load (under the black), a stand-in rabbit
// and jester go through every one: walking, stopping, aiming at a machine,
// a jump, a flight, a click, and many choices of a spot.
// (Run 24) The stand-ins are kept for good (WARM_KEEP): the optimized code holds their object shapes (maps) weakly,
// and once they died the first full collection cleared those shapes and threw away every optimized critter
// function at once ("embedded weak objects cleared"); the big stepRabbit then ran unoptimized for thousands of
// frames, every number a new heap number (megabytes of garbage).
const WARM_KEEP = []
let warmedAll = false
export function warmCritters(blockers) {
  if (warmedAll) return
  warmedAll = true
  warmJester(blockers)
  warmLead(blockers)
  const r = createRabbit(40, 40)
  const j = createJester()
  WARM_KEEP.push(r, j)
  const b = blockers.find((o) => o.wedge !== 1) ?? { x: 30, z: 30, r: 1 } // (Run 25: a machine, never a wall's wedge)
  for (let i = 0; i < config.jester.walker.warmFrames; i++) {
    const phase = Math.floor(i / 300) % 6 // walk, stop, aim at a machine, a jump, a flight, walk on
    const t = i / 30
    const a = t * 0.05
    const px = phase === 3 ? b.x + 60 + (i % 300) * 0.01 : phase === 1 || phase === 2 ? b.x + 4 : b.x + Math.sin(a) * 25
    const pz = phase === 3 ? b.z + 60 : phase === 1 || phase === 2 ? b.z : b.z + Math.cos(a) * 25
    const yaw = phase === 2 ? Math.atan2(-(b.x - px), -(b.z - pz)) + Math.sin(t * 2) * 0.4 : -a
    r.dt = 1 / 30
    r.now = t
    r.px = px
    r.pz = pz
    r.pyaw = yaw
    r.alt = phase === 4 ? 2 : 0
    r.eyeX = px
    r.eyeZ = pz
    r.lookX = px - Math.sin(yaw) * config.jester.rabbit.sight
    r.lookZ = pz - Math.cos(yaw) * config.jester.rabbit.sight
    if (i % 450 === 200) rabbitAlert(r)
    if (i % 150 === 75 && r.mode === 0 && r.state === 0) startPlay(r, blockers, (i / 150) % PLAYS.length | 0) // (Run 24: every play, often)
    stepRabbit(r, blockers)
    rabbitPose(r, POSE_SCRATCH)
    j.dt = 1 / 30
    j.now = t
    j.px = px
    j.pz = pz
    j.pyaw = yaw
    stepJester(j, blockers)
  }
  // the rabbit's rare turns: standing in front of machines, facing them (aiming), it starting behind or beside each one: it gets stuck, goes round, gives up a spot, sits, hops out from under the dot
  const W = config.jester.walker
  const step = Math.max(1, Math.floor(blockers.length / W.warmMachines))
  for (let m = 0, n = 0; m < blockers.length && n < W.warmMachines; m += step, n++) {
    const b = blockers[m]
    if (b.wedge === 1) continue // (Run 25: a wall's wedge is no machine)
    for (let k = 0; k < 2; k++) {
      const s0 = k === 0 ? 1 : -1
      const px = b.x + (b.r + 2.6) * s0
      const pz = b.z + 0.7 * s0
      const q = createRabbit(b.x - (b.r + 0.8) * s0, b.z - 0.4 * s0)
      WARM_KEEP.push(q)
      for (let i = 0; i < 150; i++) {
        const yaw = Math.atan2(-(b.x - px), -(b.z - pz)) + Math.sin(i * 0.11) * 0.5
        q.dt = 1 / 30
        q.now = i / 30
        q.px = px
        q.pz = pz
        q.pyaw = yaw
        q.alt = 0
        q.eyeX = px
        q.eyeZ = pz
        q.lookX = px - Math.sin(yaw) * config.jester.rabbit.sight
        q.lookZ = pz - Math.cos(yaw) * config.jester.rabbit.sight
        stepRabbit(q, blockers)
        rabbitPose(q, POSE_SCRATCH)
      }
    }
  }
  // (Run 24) its rare calls on their own, many times (a play beginning and ending, a new spot of its own, a sit spot):
  // in the game they come only every few seconds, too seldom for V8 to optimize them, and unoptimized every number they
  // touch is a new heap number
  const q = createRabbit(b.x + 6, b.z + 6)
  WARM_KEEP.push(q)
  for (let i = 0; i < W.warmPlays; i++) {
    const a = i * 0.37
    q.px = b.x + Math.sin(a) * 6
    q.pz = b.z + Math.cos(a) * 6
    q.pyaw = a
    q.x = q.px + Math.sin(a * 1.7) * 4
    q.z = q.pz + Math.cos(a * 1.7) * 4
    q.still = i % 2 === 0 ? 0 : 3
    q.aim = i % 3 === 0 ? 1 : 0
    q.eyeX = q.px
    q.eyeZ = q.pz
    q.lookX = q.px - Math.sin(a) * config.jester.rabbit.sight
    q.lookZ = q.pz - Math.cos(a) * config.jester.rabbit.sight
    startPlay(q, blockers, i % 2 === 0 ? i % PLAYS.length : -1)
    endPlay(q)
    rabbitSpot(q, blockers)
    spotAt(q)
    if (i % 4 === 0) pickSit(q, blockers)
  }
  // (Run 27) every play run through to its end in stepRabbit (a sniff's approach to its crystal too): a play cut short at
  // once in the walk above never reached its own frame code, and its first time later deoptimized stepRabbit
  const sn = sniffSpots()
  for (let k = 0; k < PLAYS.length * 4; k++) {
    const c = sn[(k * 7) % sn.length]
    const w = createRabbit(c.x + 1.2, c.z + 0.8)
    WARM_KEEP.push(w)
    for (let i = 0; i < 300; i++) {
      // you stroll round it (never still, so it plays rather than sits)
      const a = i * 0.006 + k
      const px = c.x + Math.sin(a) * 7
      const pz = c.z + Math.cos(a) * 7
      w.dt = 1 / 30
      w.now = i / 30
      w.px = px
      w.pz = pz
      w.pyaw = a + Math.PI / 2
      w.alt = 0
      w.eyeX = px
      w.eyeZ = pz
      w.lookX = px - Math.sin(w.pyaw) * config.jester.rabbit.sight
      w.lookZ = pz - Math.cos(w.pyaw) * config.jester.rabbit.sight
      if (i > 2 && w.pk < 0 && w.state === 0 && w.mode === 0) startPlay(w, blockers, k % 2 === 0 ? 0 : k % PLAYS.length)
      stepRabbit(w, blockers)
      rabbitPose(w, POSE_SCRATCH)
    }
  }
}
// (Run 26) his lead's rare turns (chased, leading, you falling behind, waiting, arriving, stepping aside), once at load:
// a stand-in chased to a machine across the disc with every wall shut
function warmLead(blockers) {
  const F = createLeadField()
  const m = MACHINES.find((f) => Math.hypot(f.x, f.z) > 120) ?? MACHINES[0]
  buildLeadField(F, m.x, m.z, {})
  const w = createJester()
  WARM_KEEP.push(F, w)
  w.field = F
  let px = -m.x * 0.6
  let pz = -m.z * 0.6
  const keep = BLOCKERS
  for (let i = 0; i < config.jester.walker.warmLeads; i++) {
    const t = i / 30
    // walking at him (a chase), now and then stopping (he waits), now and then a jump back
    const stop = i % 200 > 150
    const dx = w.x - px
    const dz = w.z - pz
    const d = Math.sqrt(dx * dx + dz * dz) || 1
    if (w.shown === 1 && !stop) {
      px += (dx / d) * 3.4 / 30
      pz += (dz / d) * 3.4 / 30
    }
    if (i % 300 === 299) {
      px = -m.x * 0.6
      pz = -m.z * 0.6
    }
    w.dt = 1 / 30
    w.now = t
    w.px = px
    w.pz = pz
    w.pyaw = Math.atan2(-dx, -dz)
    stepJester(w, blockers)
    jesterPose(w, POSE_SCRATCH)
  }
  BLOCKERS = keep
}
const POSE_SCRATCH = new Float32Array(160)
let warmed = false
function warmJester(blockers) {
  if (warmed) return
  warmed = true
  const w = createJester()
  WARM_KEEP.push(w)
  const keep = BLOCKERS
  BLOCKERS = blockers
  for (let i = 0; i < config.jester.walker.warmPicks; i++) {
    const a = i * 2.39996
    const r = 15 + (i % 9) * 22
    w.px = Math.sin(a) * r
    w.pz = Math.cos(a) * r
    w.pyaw = a * 1.7
    w.x = w.px + Math.sin(a * 3.1) * 16
    w.z = w.pz + Math.cos(a * 3.1) * 16
    w.seed = (i * 0.618) % 1
    pickSpot(w, i % 3 === 0)
    walkOn(w, i % 4 === 1, i % 4 === 2)
    if (i % 5 === 0) popIn(w, blockers)
    actTime(w)
  }
  BLOCKERS = keep
}

// (Run 26) HE LEADS YOU. Chased (stepJester): the way from you to the next step's machine, and he skips there
function startLead(j) {
  const D = config.jester.lead
  const w = j.way
  w.fromX = j.px
  w.fromZ = j.pz
  w.ahead = 0
  leadAlong(j.field, w)
  j.chase = 0
  if (w.ok === 0 || w.total < D.arrive + D.start) return // (no way, or you are nearly there already)
  wob(j, 107)
  j.leadLen = D.ahead[0] + (D.ahead[1] - D.ahead[0]) * j.rnd
  j.lead = 1
  j.state = 4
  j.waiting = 0
  j.aside = 0
  j.skip = 1
  j.leads++
}
function endLead(j) {
  j.lead = 0
  j.waiting = 0
  j.chase = 0
  j.cool = config.jester.lead.cool
  if (j.state === 4) {
    // (he juggles where he is, until something else comes up)
    j.state = 2
    j.act = 1
    actTime(j)
  }
}
// near the goal: a spot beside it, off your way to it, where he juggles (else he juggles where he is)
function arriveLead(j) {
  const D = config.jester.lead
  const J = config.jester.walker
  const F = j.field
  let ux = F.gx - j.px
  let uz = F.gz - j.pz
  const l = Math.sqrt(ux * ux + uz * uz) || 1
  ux /= l
  uz /= l
  let ok = 0
  for (let k = 0; k < 24 && ok === 0; k++) {
    wob(j, 109 + k)
    const side = k % 2 === 0 ? 1 : -1
    const a = D.aside[0] + (D.aside[1] - D.aside[0]) * j.rnd
    // (Run 27) round it from its far side (past it as you come: you never walk through him on your way to it) to beside
    // it, either side, until one is wallKeep off every wall (a gate machine stands by its wall)
    const t = k >> 1
    const ang = (D.asideFrom - t * D.asideStep) * DEG
    const cs = Math.cos(ang)
    const sn = Math.sin(ang) * side
    // (the way from it back toward you, −u, turned by ang to one side)
    spot.x = F.gx + (-ux * cs + uz * sn) * a
    spot.z = F.gz + (-ux * sn - uz * cs) * a
    spot.pad = J.radius + 0.05
    if (inView(spot) || nearLeg(spot, J.beamClear) || inside(spot, BLOCKERS)) continue
    if (nearShutWall(spot, BLOCKERS) || !sameSide(j, spot.x, spot.z, BLOCKERS)) continue // (Run 27: wallKeep off every shut wall, on your side)
    const dx = spot.x - j.px
    const dz = spot.z - j.pz
    if (dx * dx + dz * dz < (J.flee + 2) * (J.flee + 2)) continue
    ok = 1
  }
  endLead(j)
  j.arrivals++
  if (ok === 1) {
    spot.fx = j.px
    spot.fz = j.pz
    spot.act = 1
    setGoal(j)
    j.state = 1
    j.skip = 1
    j.aside = 1 // (walking there: no other spot until he is there)
  } else {
    j.state = 2
    j.act = 1
    actTime(j)
  }
}
function stepLead(j, blockers) {
  const D = config.jester.lead
  const J = config.jester.walker
  const dt = j.dt
  const w = j.way
  w.fromX = j.px
  w.fromZ = j.pz
  w.ahead = j.leadLen + D.push // (a point a little past where he means to be: his pace holds him leadLen ahead of you)
  leadAlong(j.field, w)
  if (w.ok === 0) {
    endLead(j)
    j.state = 1
    walkOn(j, false)
    return
  }
  // (Run 27) near it: by the way's length, or straight (the way's cost counts the band along a wall many times over, and a
  // gate machine stands by its wall)
  const gx = j.field.gx - j.px
  const gz = j.field.gz - j.pz
  if (w.total < D.arrive || gx * gx + gz * gz < D.arrive * D.arrive) {
    arriveLead(j)
    return
  }
  // not ahead of you along the way yet: he skips on to get ahead (fast); ahead: at his pace. Either way (Run 27) he
  // follows the way on from where he stands, a few meters at a time (smoothed: lead.look ahead along it, round every
  // wall and wallKeep off it), never straight at a point across open sand (that could run him along a wall)
  const yours = w.total
  const ax = w.x
  const az = w.z
  w.fromX = j.x
  w.fromZ = j.z
  w.ahead = D.look
  leadAlong(j.field, w)
  const behind = w.ok === 0 || w.total > yours - D.behind ? 1 : 0
  j.tx = w.ok === 0 ? ax : w.x
  j.tz = w.ok === 0 ? az : w.z
  // fallen behind: he waits for you (juggling: come on), until you are near again
  if (j.pd > D.wait) j.waiting = 1
  else if (j.pd < D.resume) j.waiting = 0
  // his pace holds him leadLen ahead of you: quicker as you close in (at most his skip away), still once you lag
  let speed = behind === 1 ? J.skipAway : D.speed + (j.leadLen - j.pd) * D.gain
  speed = j.waiting === 1 || speed < 0 ? 0 : speed > J.skipAway ? J.skipAway : speed
  j.speed += (speed - j.speed) * Math.min(1, dt * 3)
  const ex = j.tx - j.x
  const ez = j.tz - j.z
  const d = Math.sqrt(ex * ex + ez * ez)
  j.ox = j.x
  j.oz = j.z
  if (j.waiting === 1 || d < 0.3) {
    j.wantYaw = Math.atan2(j.px - j.x, j.pz - j.z)
    turnTo(j)
    const k = J.turnRate * dt
    j.yaw += j.dyaw > k ? k : j.dyaw < -k ? -k : j.dyaw
  } else {
    j.wantYaw = Math.atan2(ex, ez)
    turnTo(j)
    const k = J.turnRate * dt * D.turn
    j.yaw += j.dyaw > k ? k : j.dyaw < -k ? -k : j.dyaw
    const c = Math.cos(j.dyaw)
    const step = Math.min(d, j.speed * dt * (c > 0.2 ? c : 0.2))
    j.x += Math.sin(j.yaw) * step
    j.z += Math.cos(j.yaw) * step
    j.walkT += step * J.stride
  }
  jKeepOut(j, blockers, true)
  // (Run 27) leading, he keeps lead.wallKeep off every shut wall even when you press him toward one: out of that band the
  // shortest way (the wall rule's keep out, grown to it), then back out of anything that put him in
  const ox = j.x
  const oz = j.z
  WALL.pad = config.jester.lead.wallKeep - config.fences.keep
  let moved = 0
  for (let i = 0; i < blockers.length; i++) {
    const b = blockers[i]
    if (b.wedge !== 1) continue
    WALL.x = j.x
    WALL.z = j.z
    WALL.vx = 0
    WALL.vz = 0
    if (wallPush(b) === 1) {
      j.x = WALL.x
      j.z = WALL.z
      moved = 1
    }
  }
  if (moved === 1) {
    // (out of the machines again; you no longer count here: pressed between you and a wall, he lets you nearer for a moment)
    j.ox = ox
    j.oz = oz
    j.flee = 0
    keepOut(j, blockers)
  }
  // he glances back at you now and then (waiting: all the time)
  const G = D.glance
  const lk = j.look
  lk[2] += dt
  if (lk[2] > G.every) lk[2] -= G.every
  const gl = j.waiting === 1 || lk[2] < G.hold ? 1 : 0
  lk[0] += (gl - lk[0]) * Math.min(1, dt * 5)
  let h = Math.atan2(j.px - j.x, j.pz - j.z) - j.yaw
  h -= Math.round(h / TAU) * TAU
  lk[1] = h > G.turn ? G.turn : h < -G.turn ? -G.turn : h
  j.crouch = Math.max(0, j.crouch - dt * 3)
}

export function stepJester(j, blockers) {
  if (!warmedAll) warmCritters(blockers)
  const J = config.jester.walker
  const dt = j.dt
  BLOCKERS = blockers
  j.tick = 0
  j.sparkOn = 0
  j.retry = j.retry > dt ? j.retry - dt : 0
  // where you are (a jump or a flight: he pops in again, out of view)
  const mx = j.px - j.lastPX
  const mz = j.pz - j.lastPZ
  const jumped = mx * mx + mz * mz > 36
  j.lastPX = j.px
  j.lastPZ = j.pz
  let dx = j.x - j.px
  let dz = j.z - j.pz
  j.pd = Math.sqrt(dx * dx + dz * dz)
  if (j.state === 0 || jumped || j.pd > J.popFar) {
    if (!popIn(j, blockers)) {
      j.shown = 0
      j.state = 0
      return
    }
    dx = j.x - j.px
    dz = j.z - j.pz
    j.pd = Math.sqrt(dx * dx + dz * dz)
  }
  j.shown = 1
  // (Run 26) chased (closing on him, within lead.within, for lead.chase seconds), he leads you to the next step's machine
  const D = config.jester.lead
  const closing = (j.lastPd - j.pd) / (dt > 1e-4 ? dt : 1e-4)
  j.lastPd = j.pd
  j.cool = j.cool > dt ? j.cool - dt : 0
  if (j.lead === 0) {
    if (j.field !== null && j.field.ready === 1 && j.cool === 0 && j.pd < D.within && closing > D.closing) j.chase += dt
    else j.chase = j.chase > dt * 2 ? j.chase - dt * 2 : 0
    if (j.chase >= D.chase) startLead(j)
  } else if (j.field === null || j.field.ready !== 1) endLead(j) // (the next step changed, or everything is done)
  if (j.lead === 1) stepLead(j, blockers)
  // you come near: he skips away (as you reach flee + fleeMargin, so you never get within flee: you are a keep out to him)
  else if (j.pd < J.flee + J.fleeMargin && j.state !== 3) {
    if (!walkOn(j, true)) {
      j.state = 3 // (nowhere to go: he still keeps you out)
      j.tx = j.x
      j.tz = j.z
      j.flees++
    }
  } else if (j.state === 2 && j.pd < J.near) walkOn(j, false, true) // nearer than he likes: he skips off, away from you
  else if ((j.state === 1 || j.state === 2) && j.pd > J.far) walkOn(j, false) // too far: back toward you
  // walking to a spot that has gone stale (you moved on: it is out of his range of you now)? another, now and then
  // (Run 26: not on his way to juggle beside the machine he led you to)
  if (j.state === 1 && j.aside === 0) {
    j.check -= dt
    if (j.check <= 0) {
      j.check = J.recheck
      const gx = j.tx - j.px
      const gz = j.tz - j.pz
      const g2 = gx * gx + gz * gz
      if (g2 > (J.far - 2) * (J.far - 2) || g2 < J.near * J.near) walkOn(j, false)
    }
  }
  if (j.state === 1 || j.state === 3) {
    const hurry = j.pd > J.prefer[1] ? 1 : 0 // (you are pulling away: he skips to catch up)
    const speed = j.state === 3 ? J.skipAway : hurry === 1 ? J.catchUp : j.skip === 1 ? J.skip : J.walk
    if (hurry === 1) j.skip = 1
    j.speed += (speed - j.speed) * Math.min(1, dt * 3)
    const ex = j.tx - j.x
    const ez = j.tz - j.z
    const d = Math.sqrt(ex * ex + ez * ez)
    if (d < 0.2) {
      // there (a skip away goes straight on to a new spot; none yet: it tries again next frame, still keeping you out)
      if (j.state === 3) {
        walkOn(j, false)
        jKeepOut(j, blockers, true)
      } else {
        j.state = 2
        j.aside = 0
        actTime(j)
      }
    } else {
      // he turns smoothly toward his spot and walks the way he faces (slowing in sharp turns)
      j.wantYaw = Math.atan2(ex, ez)
      turnTo(j)
      const k = J.turnRate * dt * (j.state === 3 ? 1.6 : 1)
      j.yaw += j.dyaw > k ? k : j.dyaw < -k ? -k : j.dyaw
      const c = Math.cos(j.dyaw)
      const step = Math.min(d, j.speed * dt * (c > 0.2 ? c : 0.2))
      j.ox = j.x
      j.oz = j.z
      j.x += Math.sin(j.yaw) * step
      j.z += Math.cos(j.yaw) * step
      jKeepOut(j, blockers, true)
      j.walkT += step * J.stride
      // held up (sliding round something that won't let him by)? another spot
      j.stuck = d > j.lastD - step * 0.2 ? j.stuck + dt : 0
      j.lastD = d
      if (j.stuck > J.stuckSeconds) {
        j.stuck = 0
        walkOn(j, j.state === 3) // (none: he keeps trying the one he has)
      }
    }
    j.crouch = Math.max(0, j.crouch - dt * 3)
  } else if (j.state === 2) {
    // there: fiddling (crouched, facing the machine), juggling (facing you) or peeking (leaning out at you)
    j.speed = 0
    if (j.act !== 0) {
      j.faceX = j.px
      j.faceZ = j.pz
    }
    j.wantYaw = Math.atan2(j.faceX - j.x, j.faceZ - j.z)
    turnTo(j)
    const k = J.turnRate * dt
    j.yaw += j.dyaw > k ? k : j.dyaw < -k ? -k : j.dyaw
    j.crouch = j.act === 0 ? Math.min(1, j.crouch + dt * 2) : Math.max(0, j.crouch - dt * 3)
    j.work -= dt
    if (j.act === 0) {
      j.ticks -= dt
      if (j.ticks <= 0 && j.crouch > 0.9) {
        wob(j, 19)
        j.ticks = J.tickEvery * (0.6 + 0.8 * j.rnd)
        j.tick = j.pd < J.hear ? 1 : 0
      }
      j.sparkOn = j.crouch > 0.9 && j.pd < J.sparkRange ? 1 : 0
    }
    if (j.work <= 0) {
      if (!walkOn(j, false)) actTime(j)
      else if (j.act === 2 || j.rnd < 0.5) j.skip = 1 // (after a peek he always skips off)
    }
    j.ox = j.x
    j.oz = j.z
    jKeepOut(j, blockers, true)
  }
  // cornered (squeezed into the landing view, or within flee of you, between keep outs)? he pops away, out of your view
  const cx = j.x - j.px
  const cz = j.z - j.pz
  if (inView(j) || cx * cx + cz * cz < J.flee * J.flee) popIn(j, blockers)
  // (Run 26: leading, he skips while he goes and juggles while he waits for you; his glance back eases out after)
  const leading = j.state === 4 ? 1 : 0
  j.juggle += (((j.state === 2 && j.act === 1) || (leading === 1 && j.waiting === 1) ? 1 : 0) - j.juggle) * Math.min(1, dt * 4)
  j.peek += ((j.state === 2 && j.act === 2 ? 1 : 0) - j.peek) * Math.min(1, dt * 3)
  j.gait += ((j.state === 1 || j.state === 3 || (leading === 1 && j.waiting === 0 && j.speed > 0.3) ? 1 : 0) - j.gait) * Math.min(1, dt * 5)
  if (leading === 0) j.look[0] -= j.look[0] * Math.min(1, dt * 5)
  j.jugT += dt
  j.key += dt * J.keyTurns * TAU
  // (Run 24) the sand under him through a foot-shaped scratch (CLAUDE.md: sandInto sees only the player's foot's shape, never megamorphic)
  const f = FOOT
  f.x = j.x
  f.z = j.z
  sandInto(f)
  j.y = f.y
  // the wrench's tip (the sparks): in front of him, low
  j.sparkX = j.x + Math.sin(j.yaw) * 0.45
  j.sparkZ = j.z + Math.cos(j.yaw) * 0.45
  j.sparkY = j.y + 0.3
}

// HIS POSE: every joint's angles into `out` (POSE: 3 a bone, x y z), from
// his state: a real gait (legs bend, arms swing opposite, his cap's points
// bounce, the body bobs; a skip lifts his knees and bounds), a crouch at a
// machine (hips, knees and ankles fold so his feet stay flat; the wrench
// works), juggling (the hands toss, three balls in a cascade), peeking (he
// leans out, his head turned to you). No garbage: every number written in place.
// (each bone's three angles at 3 × its index: written straight into the array, never handed to a call)
const I = Object.fromEntries(Object.entries(JB).map(([k, v]) => [k, v * 3]))
export function jesterPose(j, out) {
  const J = config.jester.walker
  const g = j.gait
  const skip = j.state === 3 ? 1 : j.skip === 1 ? 0.6 : 0
  const ph = j.walkT
  const s = Math.sin(ph)
  const c = Math.cos(ph)
  const cr = j.crouch
  const ju = j.juggle
  const pk = j.peek
  const ps = j.peekSide
  // the legs: the stride (hips swing, the knee bends as the leg swings through, the foot rolls), folded crouched
  const A = (0.42 + 0.18 * skip) * g
  const K = (0.55 + 0.45 * skip) * g
  const a = J.crouch * cr
  const kL = K * Math.max(0, Math.sin(ph + 1.3)) + 0.08 * g
  const kR = K * Math.max(0, Math.sin(ph + 1.3 + Math.PI)) + 0.08 * g
  out[I.hipL] = -A * s - a
  out[I.hipL + 1] = 0
  out[I.hipL + 2] = -0.03
  out[I.kneeL] = kL + 2 * a
  out[I.kneeL + 1] = 0
  out[I.kneeL + 2] = 0
  out[I.ankleL] = -0.25 * kL + 0.15 * A * s - a
  out[I.ankleL + 1] = 0
  out[I.ankleL + 2] = 0
  out[I.hipR] = A * s - a
  out[I.hipR + 1] = 0
  out[I.hipR + 2] = 0.03
  out[I.kneeR] = kR + 2 * a
  out[I.kneeR + 1] = 0
  out[I.kneeR + 2] = 0
  out[I.ankleR] = -0.25 * kR - 0.15 * A * s - a
  out[I.ankleR + 1] = 0
  out[I.ankleR + 2] = 0
  // the body: it bobs with each step (bounds in a skip), drops into the crouch (his feet stay flat), leans in, twists a little with the stride
  out[POSE.rootY] = (0.025 + 0.09 * skip) * g * Math.abs(c) - (THIGH + SHIN) * (1 - Math.cos(a))
  out[I.root] = 0
  out[I.root + 1] = 0
  out[I.root + 2] = 0
  out[I.pelvis] = 0.05 * g
  out[I.pelvis + 1] = 0.1 * s * g
  out[I.pelvis + 2] = 0
  out[I.chest] = 0.08 * g + 0.12 * skip * g + J.crouchLean * cr + 0.05 * Math.sin(j.now * 1.7) * (1 - g)
  out[I.chest + 1] = -0.16 * s * g
  out[I.chest + 2] = pk * J.peekLean * ps
  // the arms: swinging opposite the legs (sneaky: elbows bent); crouched the wrench works; juggling the hands toss
  const B = (0.5 + 0.2 * skip) * g
  const w = (TAU / J.juggle.period) * j.jugT
  const tL = 0.18 * Math.sin(w * 1.5)
  const tR = 0.18 * Math.sin(w * 1.5 + Math.PI)
  const work = Math.sin(j.now * 7.5) * 0.35 * cr
  out[I.shoulderL] = B * s - 0.6 * cr - (0.75 + tL) * ju - 0.9 * pk
  out[I.shoulderL + 1] = 0
  out[I.shoulderL + 2] = -0.12 - 0.15 * cr + 0.1 * ju
  out[I.elbowL] = -0.35 - 0.25 * g - 0.5 * cr - (0.7 - tL) * ju - 0.6 * pk
  out[I.elbowL + 1] = 0
  out[I.elbowL + 2] = 0
  out[I.wristL] = 0
  out[I.wristL + 1] = 0
  out[I.wristL + 2] = 0
  out[I.shoulderR] = -B * s - 1.1 * cr - (0.75 + tR) * ju
  out[I.shoulderR + 1] = 0
  out[I.shoulderR + 2] = 0.12 + 0.1 * cr - 0.1 * ju
  out[I.elbowR] = -0.35 - 0.25 * g - 0.4 * cr + work - (0.7 - tR) * ju
  out[I.elbowR + 1] = 0
  out[I.elbowR + 2] = 0
  out[I.wristR] = 0.3 * cr
  out[I.wristR + 1] = 0
  out[I.wristR + 2] = 0
  // the head: bobbing a little with the steps, down at his work, up after the balls, turned to you peeking
  out[I.neck] = 0.25 * cr - 0.2 * ju
  out[I.neck + 1] = 0
  out[I.neck + 2] = 0
  out[I.head] = -0.06 * c * g - 0.15 * ju
  out[I.head + 1] = 0.25 * Math.sin(j.now * 0.7) * (1 - g) * (1 - pk) - pk * 0.5 * ps + j.look[0] * j.look[1] // (Run 26: leading, he glances back at you)
  out[I.head + 2] = -pk * 0.25 * ps
  // his cap's three points bounce with every step (and sway when still)
  const bo = (0.12 + 0.2 * skip) * g
  const sw = 0.06 * Math.sin(j.now * 2.1)
  out[I.capL] = 0.1 * Math.sin(ph * 2 + 0.6) * bo
  out[I.capL + 1] = 0
  out[I.capL + 2] = -bo * Math.abs(Math.sin(ph * 2)) + sw
  out[I.capC] = -0.15 * Math.abs(Math.sin(ph * 2 + 1.1)) * bo - sw * 0.5
  out[I.capC + 1] = 0
  out[I.capC + 2] = 0
  out[I.capR] = 0.1 * Math.sin(ph * 2 + 2.2) * bo
  out[I.capR + 1] = 0
  out[I.capR + 2] = bo * Math.abs(Math.sin(ph * 2 + 0.5)) + sw
  // his wind up key turns; the wrench and the balls ride their hands and his space
  out[I.key] = 0
  out[I.key + 1] = 0
  out[I.key + 2] = j.key % TAU
  out[I.wrench] = 0
  out[I.wrench + 1] = 0
  out[I.wrench + 2] = 0
  // the three balls: a cascade from hand to hand up over his head (his own space)
  const Jg = J.juggle
  for (let b = 0; b < 3; b++) {
    const t = w + (b * TAU) / 3
    const k = POSE.balls + b * 3
    const up = Math.sin(t)
    out[I.ball0 + b * 3] = 0
    out[I.ball0 + b * 3 + 1] = 0
    out[I.ball0 + b * 3 + 2] = 0
    out[k] = Jg.wide * Math.cos(t)
    out[k + 1] = 0.98 + Jg.high * (up > 0 ? up * up : 0) + 0.04 * (up < 0 ? up : 0)
    out[k + 2] = Jg.out
  }
  out[POSE.ballsOn] = ju > 0.05 ? ju : 0
  out[POSE.wrenchOn] = ju > 0.5 ? 0 : 1
}
// (his feet stay on the sand when he crouches: the root drops by POSE.rootY)
