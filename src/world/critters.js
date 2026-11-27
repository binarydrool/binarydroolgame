import config from '../game.config.js'
import { wedgeHas, wedgeOut } from '../levels/gates/fences.js'
import { DISC } from '../sectors/geometry.js'
import { FOOTPRINTS, sandInto } from './drifts.js'
import { keepOffLegs } from './props.js'
import { START } from '../sectors/start.js'
import { buildGrid, createGrid, fieldTo, lineClear, steerOn } from './gridPath.js'

// (Run 18) THE WHITE RABBIT AND THE CLOCKWORK JESTER, in plain JavaScript
// (no three.js: the Node tests walk them for a long while and run their
// frame update 10,000 times for garbage). Neither is ever saved or in a
// close view's way; both stand on the sand (sandAt: the hills and the
// drifts) and keep to the walker's rules (the Gate column, every machine's
// circles, the wall).
//  THE RABBIT (Run 19) keeps you company: while you walk it hops alongside
//    you, 2 to 4 m away, a little ahead or to one side (never straight
//    behind). When you stop it hops to a spot about 3 m from you inside a
//    cone 100° wide round where you look (else beside you) and sits facing
//    you, ears twitching, now and then looking round or grooming, until you
//    have moved 1.5 m. Never under the center dot while you aim at a
//    machine. Left far behind (a jump, a flight) it pops in near you, out
//    of view. Click it (Critters.jsx): it sits up, its ears up, and its hint
//    card shows (progress/hints.js).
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
  if (b.wedge === 1) return wedgeOut(w, b) // (Run 21) a shut fence: its whole wedge (grown by w.pad)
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
// stays where it was, w.ox, w.oz)
function keepOut(w, blockers) {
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
// (Run 20) the same, but a light installation (a small soft keep out: b.soft 1) only counts by its own circle, never the open sand's clearance
function insideMachines(w, blockers) {
  if (isIn(w, COLUMN)) return true
  const pad = w.pad
  for (let i = 0; i < blockers.length; i++) {
    const b = blockers[i]
    w.pad = b.soft === 1 ? config.jester.walker.radius + 0.05 : pad
    const hit = isIn(w, b)
    w.pad = pad
    if (hit) return true
  }
  return false
}
function isIn(w, b) {
  if (b.wedge === 1) return wedgeHas(b, w)
  const r = b.r + w.pad - 1e-9
  const dx = w.x - b.x
  const dz = w.z - b.z
  return dx * dx + dz * dz < r * r
}
// a candidate spot (scratch: no garbage): the jester's next spot, the rabbit's sit spot
const spot = { x: 0.5, z: 0.5, fx: 0.5, fz: 0.5, pad: 0.5, act: 0, m: -1, side: 1 }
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
// state: 0 resting, 1 a hop. mode: 0 alongside you, 1 hopping to its sit
// spot, 2 sitting. Set r.dt, r.px, r.pz (you), r.pyaw (where you face),
// r.eyeX, r.eyeZ → r.lookX, r.lookZ (your sight line: from your eyes along
// the center dot, rabbit.sight meters, or a close view's camera to what it
// looks at), r.alt (your feet over the sand), r.now; then
// stepRabbit(r, blockers). rabbitAlert(r): clicked (it sits up).
export function createRabbit(px = START.x, pz = START.z) {
  const r = { skipSit: 0, hops: 0, x: 0.5, z: 0.5, y: 0.5, yaw: 0.5, state: 0, mode: 0, hop: 0.5, hopT: 0.5, hopK: 0.5, fromX: 0.5, fromZ: 0.5, toX: 0.5, toZ: 0.5, rest: 0.5, sit: 0.5, ear: 0.5, earT: 0.5, look: 0.5, lookT: 0.5, groom: 0.5, groomT: 0.5, groomK: 0.5, alert: 0.5, alertK: 0.5, side: 1, dt: 0.5, px: 0.5, pz: 0.5, pyaw: 0.5, eyeX: 0.5, eyeZ: 0.5, lookX: 0.5, lookZ: 0.5, alt: 0.5, now: 0.5, lastPX: 0.5, lastPZ: 0.5, still: 0.5, ax: 0.5, az: 0.5, sx: 0.5, sz: 0.5, aim: 0, pops: 0, seed: 0.5, rnd: 0.5, shown: 1, pad: 0.5, ox: 0.5, oz: 0.5, qx: 0.5, qz: 0.5, wantYaw: 0.5, dyaw: 0.5, flee: 0, view: 0, you: null }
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
    if (b.wedge === 1) continue // (a shut fence is no machine to aim at)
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
  return spot.x * spot.x + spot.z * spot.z < wall * wall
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
// clicked: it sits up, its ears up
export function rabbitAlert(r) {
  r.alert = config.jester.rabbit.alertSeconds
  r.groom = 0
}

export function stepRabbit(r, blockers) {
  if (!warmedAll) warmCritters(blockers)
  const R = config.jester.rabbit
  const dt = r.dt
  // (Run 21) a fence rose on it (or a machine turned solid): out the shortest way first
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
  // you moved? (a stop makes it sit; a jump or a flight leaves it behind)
  const mx = r.px - r.lastPX
  const mz = r.pz - r.lastPZ
  const moved = Math.sqrt(mx * mx + mz * mz)
  r.lastPX = r.px
  r.lastPZ = r.pz
  r.still = moved < R.stillSpeed * dt ? r.still + dt : 0
  const ox = r.x - r.px
  const oz = r.z - r.pz
  const far = Math.sqrt(ox * ox + oz * oz)
  if ((far > R.popFar || moved > R.popJump) && r.alt < 0.5) {
    // it pops back in behind you, out of view (on a free spot)
    r.x = r.px - fx * R.popBehind + sx * R.side * r.side
    r.z = r.pz - fz * R.popBehind + sz * R.side * r.side
    r.ox = r.px
    r.oz = r.pz
    keepOut(r, blockers)
    r.state = 0
    r.mode = 0
    r.hop = 0
    r.fromX = r.toX = r.x
    r.fromZ = r.toZ = r.z
    r.rest = 0.3
    r.pops++
  }
  aiming(r, blockers)
  // its mode: alongside you while you walk; once you stop, to its sit spot, then sitting until you have moved sitMove
  if (r.mode !== 0) {
    const ax = r.px - r.ax
    const az = r.pz - r.az
    if (ax * ax + az * az > R.sitMove * R.sitMove) r.mode = 0
  }
  if (r.mode === 0 && r.still > R.settleAfter && r.alt < 0.5) {
    r.ax = r.px
    r.az = r.pz
    r.skipSit = 0
    r.hops = 0
    pickSit(r, blockers)
    r.mode = 1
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
  let tx = r.sx
  let tz = r.sz
  if (r.mode === 0) {
    tx = r.px + fx * R.ahead + sx * R.side * r.side
    tz = r.pz + fz * R.ahead + sz * R.side * r.side
  }
  if (r.state === 1) {
    // a hop: an arc from `from` to `to`
    r.hopT += dt / R.hopSeconds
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
      r.rest = R.restSeconds * (0.5 + r.rnd)
    }
  } else {
    r.rest -= dt
    const dx = tx - r.x
    const dz = tz - r.z
    const d = Math.sqrt(dx * dx + dz * dz)
    const near = r.mode === 1 ? R.sitNear : R.near
    if (r.mode === 1 && d <= near) r.mode = 2 // arrived: it sits
    r.qx = r.x
    r.qz = r.z
    const away = r.mode === 0 && r.aim === 1 && inSight(r) // under the dot while you aim at a machine: out of it
    if (r.rest <= 0 && (d > near || away) && r.alt < 0.5 && r.mode !== 2) {
      if (away && d <= R.near) {
        r.side = -r.side // the other side of you
        tx = r.px + fx * R.ahead + sx * R.side * r.side
        tz = r.pz + fz * R.ahead + sz * R.side * r.side
      }
      const ex = tx - r.x
      const ez = tz - r.z
      const el = Math.sqrt(ex * ex + ez * ez) || 1
      wob(r, 1)
      // a hop covers part of the way: short when it is near, long bounds when it has ground to make up
      let len = Math.max(R.hopLength * (0.75 + 0.5 * r.rnd), el * R.hopGain)
      if (len > R.hopMax) len = R.hopMax
      if (len > el) len = el
      r.hopK = 0.8 + 0.5 * (len / R.hopMax)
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
      if (r.aim === 1 && inSight(r)) {
        r.x += sx * R.sightClear * r.side
        r.z += sz * R.sightClear * r.side
        keepOut(r, blockers)
      }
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
  // sitting: it turns to face you
  const sitting = r.state === 0 && (r.mode === 2 || r.rest < 0) ? 1 : 0
  if (r.mode === 2 && r.state === 0) {
    r.wantYaw = Math.atan2(r.px - r.x, r.pz - r.z)
    turnTo(r)
    const k = R.turnRate * dt
    r.yaw += r.dyaw > k ? k : r.dyaw < -k ? -k : r.dyaw
  }
  r.sit += (sitting - r.sit) * Math.min(1, dt * 4)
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
  r.groom = r.mode === 2 && r.alert <= 0 ? Math.max(0, r.groom - dt) : 0
  r.groomK += ((r.groom > 0 ? 1 : 0) - r.groomK) * Math.min(1, dt * 6)
  r.alert = Math.max(0, r.alert - dt)
  r.alertK += ((r.alert > 0 ? 1 : 0) - r.alertK) * Math.min(1, dt * 7)
  sandInto(r)
  r.y += r.hop * R.hopHeight
  r.shown = r.alt < 0.5 ? 1 : 0
}

// The rabbit's moving pieces into its pieces array (world/Critters.jsx:
// angle, slide, slide2, glow a piece): 0 its body (a tilt in the hop; up
// when it sits up), 1 its hind legs, 2 its forelegs, 3 and 4 its ears, 5
// its head (looking round; it and the ears rise when it sits up), 6 its tail.
export function rabbitPose(r, piece) {
  const R = config.jester.rabbit
  const h = r.hop
  const up = r.state === 1 ? Math.sin(TAU * r.hopT) : 0
  const a = r.alertK
  const g = r.groomK
  piece[0] = -0.25 * up * (1 - r.sit) - R.alertTilt * a - 0.12 * g
  piece[4] = 0.9 * h - 0.2 * r.sit // hind legs push out
  piece[8] = -0.8 * h + 0.15 * r.sit - 0.7 * a - (1.25 + 0.15 * Math.sin(r.now * 14)) * g // forelegs reach; up to its face grooming
  // the ears turn with the head, and flick; up when it sits up
  const lift = R.alertUp * a + 0.02 * g - 0.012 * (1 - a)
  const look = r.look * (1 - g) + 0.12 * Math.sin(r.now * 9) * g
  piece[12] = look + 0.35 * r.ear * Math.sin(r.now * 31)
  piece[13] = lift
  piece[16] = look - 0.3 * r.ear * Math.sin(r.now * 27)
  piece[17] = lift
  piece[20] = look
  piece[21] = R.alertUp * a + 0.02 * g
  piece[24] = 0.3 * Math.sin(r.now * 9) * r.ear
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
// with a machine, 1 juggling, 2 peeking), 3 skipping away from you. Set
// j.dt, j.px, j.pz (you), j.pyaw (where you face), j.now; then
// stepJester(j, blockers).
export function createJester() {
  const j = { check: 0.5, x: 0.5, z: 0.5, y: 0.5, yaw: 0.5, wantYaw: 0.5, dyaw: 0.5, state: 0, act: 0, tx: 0.5, tz: 0.5, faceX: 0.5, faceZ: 0.5, work: 0.5, skip: 0, crouch: 0.5, juggle: 0.5, jugT: 0.5, peek: 0.5, peekSide: 1, lean: 0.5, walkT: 0.5, speed: 0.5, gait: 0.5, stuck: 0.5, lastD: 0.5, key: 0.5, dt: 0.5, px: 0.5, pz: 0.5, pyaw: 0.5, lastPX: 0.5, lastPZ: 0.5, now: 0.5, seed: 0.5, tick: 0, ticks: 0.5, sparkOn: 0, sparkX: 0.5, sparkY: 0.5, sparkZ: 0.5, flees: 0, pops: 0, shown: 0, rnd: 0.5, pad: 0.5, ox: 0.5, oz: 0.5, flee: 0, view: 1, you: null, pd: 0.5, side: 1, chase: 0.5, lastPd: 0.5, ti: -1, all: 0, look: 0.5, lookYaw: 0.5, glance: 0.5, present: 0.5, point: 0.5, pathT: 0.5, leads: 0, shows: 0, eyeX: 0.5, eyeZ: 0.5, lookX: 0.5, lookZ: 0.5, alt: 0.5, still: 0.5, wx: 0.5, wz: 0.5, lon: null, lx: null, lz: null, grid: null }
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
  // (Run 23) leading you to the little jesters left (set j.lon[i] 1 for each one not collected, at j.lx[i], j.lz[i]); all 7: j.all 1 (the parade)
  j.chase = 0
  j.lastPd = 0
  j.look = 0
  j.lookYaw = 0
  j.glance = 0
  j.present = 0
  j.point = 0
  j.pathT = 0
  j.eyeX = 0
  j.eyeZ = 0
  j.lookX = 0
  j.lookZ = 0
  j.alt = 0
  j.still = 0
  j.wx = 0
  j.wz = 0
  j.lon = new Uint8Array(7)
  j.lx = new Float64Array(7)
  j.lz = new Float64Array(7)
  const L = config.jester.walker.lead
  j.grid = createGrid(L.cell, config.world.gate.radius + config.player.gateClearance, config.jester.walker.radius + 0.3)
  j.grid.ahead = 4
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
  return d2 > (J.near + 1) * (J.near + 1) && d2 < (J.far - 2) * (J.far - 2)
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
    if (insideMachines(spot, BLOCKERS)) continue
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
    if (!spotOk(j)) continue
    j.x = spot.x
    j.z = spot.z
    j.ox = j.x
    j.oz = j.z
    jKeepOut(j, blockers, false)
    j.yaw = Math.atan2(j.px - j.x, j.pz - j.z)
    j.pops++
    j.state = 1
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
  if (!pickSpot(j, away || leave)) return false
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
let warmedAll = false
export function warmCritters(blockers) {
  if (warmedAll) return
  warmedAll = true
  warmJester(blockers)
  const r = createRabbit(40, 40)
  const j = createJester()
  const b = blockers.length ? blockers[0] : { x: 30, z: 30, r: 1 }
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
    stepRabbit(r, blockers)
    j.dt = 1 / 30
    j.now = t
    j.px = px
    j.pz = pz
    j.pyaw = yaw
    stepJester(j, blockers)
  }
  // (Run 23) leading: a stand-in jester chased toward little ones left, pointing and juggling by one; then the parade
  const lj = createJester()
  for (let i = 0; i < 7; i++) {
    lj.lon[i] = 1
    lj.lx[i] = b.x + 40 + i * 25
    lj.lz[i] = b.z + 30 - i * 12
  }
  let cx = b.x + 30
  let cz = b.z
  for (let i = 0; i < 2400; i++) {
    lj.dt = 1 / 30
    lj.now = i / 30
    const chase = i % 600 < 450
    if (chase && lj.state !== 0) {
      const dx = lj.x - cx
      const dz = lj.z - cz
      const d = Math.sqrt(dx * dx + dz * dz) || 1
      cx += (dx / d) * 4.8 / 30
      cz += (dz / d) * 4.8 / 30
    }
    lj.px = cx
    lj.pz = cz
    lj.pyaw = Math.atan2(-(lj.x - cx), -(lj.z - cz))
    lj.eyeX = cx
    lj.eyeZ = cz
    lj.lookX = cx - Math.sin(lj.pyaw) * 7
    lj.lookZ = cz - Math.cos(lj.pyaw) * 7
    lj.all = i > 2000 ? 1 : 0
    if (i === 1500) lj.lon[0] = 0
    stepJester(lj, blockers)
    jesterPose(lj, POSE_SCRATCH)
  }
  // the rabbit's rare turns: standing in front of machines, facing them (aiming), it starting behind or beside each one: it wedges, goes round, gives up a spot, sits, hops out from under the dot
  const W = config.jester.walker
  const step = Math.max(1, Math.floor(blockers.length / W.warmMachines))
  for (let m = 0, n = 0; m < blockers.length && n < W.warmMachines; m += step, n++) {
    const b = blockers[m]
    for (let k = 0; k < 2; k++) {
      const s0 = k === 0 ? 1 : -1
      const px = b.x + (b.r + 2.6) * s0
      const pz = b.z + 0.7 * s0
      const q = createRabbit(b.x - (b.r + 0.8) * s0, b.z - 0.4 * s0)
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
}
const POSE_SCRATCH = new Float32Array(160)
let warmed = false
function warmJester(blockers) {
  if (warmed) return
  warmed = true
  const w = createJester()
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

// ── (Run 23) LEADING YOU TO THE LITTLE ONES, AND THE PARADE ────────────
// the nearest little jester left (to him) → j.ti (−1: none left)
function nearestLeft(j) {
  let best = -1
  let bd = 1e18
  for (let i = 0; i < 7; i++) {
    if (j.lon[i] === 0) continue
    const dx = j.lx[i] - j.x
    const dz = j.lz[i] - j.z
    const d = dx * dx + dz * dz
    if (d < bd) {
      bd = d
      best = i
    }
  }
  j.ti = best
}
// steer for (j.tx, j.tz) round the keep outs: straight when the line is clear, else down his grid path → (j.wx, j.wz)
function jSteer(j, blockers) {
  const g = j.grid
  buildGrid(g, blockers)
  g.qx = j.x
  g.qz = j.z
  g.wx = j.tx
  g.wz = j.tz
  lineClear(g)
  if (g.clear === 1) {
    j.wx = j.tx
    j.wz = j.tz
    return
  }
  if (j.pathT <= 0 || g.goal < 0) {
    j.pathT = config.jester.walker.lead.path
    g.gx = j.tx
    g.gz = j.tz
    fieldTo(g)
  }
  g.qx = j.x
  g.qz = j.z
  steerOn(g)
  j.wx = g.ok === 1 ? g.wx : j.tx
  j.wz = g.ok === 1 ? g.wz : j.tz
}
// he turns toward j.wantYaw (at most his turn rate, a bit quicker) and steps j.speed along the way he faces
function jWalk(j, blockers, quick) {
  const J = config.jester.walker
  turnTo(j)
  const k = J.turnRate * j.dt * quick
  j.yaw += j.dyaw > k ? k : j.dyaw < -k ? -k : j.dyaw
  const c = Math.cos(j.dyaw)
  const step = j.speed * j.dt * (c > 0.2 ? c : 0.2)
  j.ox = j.x
  j.oz = j.z
  j.x += Math.sin(j.yaw) * step
  j.z += Math.cos(j.yaw) * step
  jKeepOut(j, blockers, j.state !== 6)
  j.walkT += step * J.stride
}
// state 4: skipping toward the nearest little jester left, 9 to 16 m ahead of you, glancing back, waiting if you fall behind
function leadJester(j, blockers) {
  const J = config.jester.walker
  const L = J.lead
  const dt = j.dt
  if (j.ti < 0 || j.lon[j.ti] === 0) {
    nearestLeft(j)
    j.grid.goal = -1
    if (j.ti < 0) {
      j.state = 1
      walkOn(j, false)
      return
    }
  }
  j.tx = j.lx[j.ti]
  j.tz = j.lz[j.ti]
  let ex = j.tx - j.x
  let ez = j.tz - j.z
  if (ex * ex + ez * ez < (L.there + 4) * (L.there + 4)) {
    // nearly there: he steps aside, off your way to the little one (L.aside to its side of the line from you to him)
    let ux = j.tx - j.px
    let uz = j.tz - j.pz
    const ul = Math.sqrt(ux * ux + uz * uz) || 1
    ux /= ul
    uz /= ul
    const side = (j.x - j.tx) * -uz + (j.z - j.tz) * ux >= 0 ? 1 : -1
    j.tx += -uz * L.aside * side
    j.tz += ux * L.aside * side
    ex = j.tx - j.x
    ez = j.tz - j.z
    if (ex * ex + ez * ez < 2.25 || j.stuck > 1.5) {
      // there: he stops by him, points at him and juggles in turn
      j.stuck = 0
      j.state = 5
      j.present = 0
      j.shows++
      return
    }
  }
  const want = j.pd < L.ahead[0] ? L.fast : j.pd < L.ahead[1] ? L.steady : j.pd < L.wait ? L.slow : 0
  j.skip = want >= L.steady ? 1 : 0
  j.speed += (want - j.speed) * Math.min(1, dt * 3)
  jSteer(j, blockers)
  if (want === 0 && j.speed < 0.3) j.wantYaw = Math.atan2(j.px - j.x, j.pz - j.z) // (waiting for you: facing you)
  else j.wantYaw = Math.atan2(j.wx - j.x, j.wz - j.z)
  const d0 = Math.sqrt(ex * ex + ez * ez)
  jWalk(j, blockers, 1.4)
  const e1x = j.tx - j.x
  const e1z = j.tz - j.z
  j.stuck = j.speed > 0.5 && d0 - Math.sqrt(e1x * e1x + e1z * e1z) < j.speed * dt * 0.2 ? j.stuck + dt : 0
  if (j.pathT > 0) j.pathT -= dt
  // a glance back at you now and then
  j.glance -= dt
  if (j.glance < -L.glanceSeconds) j.glance = L.glanceEvery
  j.crouch = Math.max(0, j.crouch - dt * 3)
}
// state 5: by the little one: pointing at him, then juggling, in turn (he skips off as you come near: the flee rule)
function presentJester(j, blockers) {
  const L = config.jester.walker.lead
  const dt = j.dt
  j.speed = 0
  j.present += dt
  if (j.ti < 0 || j.lon[j.ti] === 0) {
    // (collected meanwhile) on his way
    j.state = 1
    walkOn(j, false)
    return
  }
  const ph = j.present % (L.pointSeconds + L.juggleSeconds)
  const pointing = ph < L.pointSeconds ? 1 : 0
  j.point += (pointing - j.point) * Math.min(1, dt * 4)
  j.wantYaw = pointing === 1 ? Math.atan2(j.lx[j.ti] - j.x, j.lz[j.ti] - j.z) : Math.atan2(j.px - j.x, j.pz - j.z)
  jWalk(j, blockers, 1)
}
// state 6: the parade (all 7 collected): beside you and the rabbit, behind you to your left, never under the center dot
function paradeJester(j, blockers) {
  const P = config.jester.walker.parade
  const dt = j.dt
  const fx = -Math.sin(j.pyaw)
  const fz = -Math.cos(j.pyaw)
  let gx = j.px - fx * P.back - Math.cos(j.pyaw) * P.side
  let gz = j.pz - fz * P.back + Math.sin(j.pyaw) * P.side
  // never under the center dot: his place off its line
  const vx = j.lookX - j.eyeX
  const vz = j.lookZ - j.eyeZ
  const L2 = vx * vx + vz * vz || 1
  let t = ((gx - j.eyeX) * vx + (gz - j.eyeZ) * vz) / L2
  t = t < 0 ? 0 : t > 1 ? 1 : t
  const ox = gx - (j.eyeX + vx * t)
  const oz = gz - (j.eyeZ + vz * t)
  const od = Math.sqrt(ox * ox + oz * oz)
  const clear = config.dwarves.sightClear + 0.4
  if (od < clear) {
    const L = Math.sqrt(L2)
    gx += (-vz / L) * (clear - od) * 1.5
    gz += (vx / L) * (clear - od) * 1.5
  }
  const ex = gx - j.x
  const ez = gz - j.z
  const far = Math.sqrt(ex * ex + ez * ez)
  if (far > P.popFar || j.stuck > 1) {
    // left behind (a jump, a flight, a ride) or held up behind something a moment: he pops in at his place, out of view behind you
    j.stuck = 0
    j.x = gx
    j.z = gz
    j.ox = j.px
    j.oz = j.pz
    jKeepOut(j, blockers, false)
    j.pops++
    j.speed = 0
  } else if (far > P.near) {
    // straight for his place (as the little ones walk), turning to face the way he goes
    let v = far * P.gain
    if (v > P.maxSpeed) v = P.maxSpeed
    let step = v * dt
    if (step > far) step = far
    j.speed = v
    j.skip = v > 3 ? 1 : 0
    j.ox = j.x
    j.oz = j.z
    j.x += (ex / far) * step
    j.z += (ez / far) * step
    jKeepOut(j, blockers, false)
    const mx = j.x - j.ox
    const mz = j.z - j.oz
    const got = Math.sqrt(mx * mx + mz * mz)
    j.walkT += got * P.stride
    j.stuck = got < step * 0.3 ? j.stuck + dt : 0
    if (got > 0.2 * dt) j.wantYaw = Math.atan2(mx, mz)
    turnTo(j)
    const k = config.jester.walker.turnRate * dt * 2.5
    j.yaw += j.dyaw > k ? k : j.dyaw < -k ? -k : j.dyaw
  } else {
    j.speed = 0
    j.stuck = 0
    j.wantYaw = Math.atan2(j.px - j.x, j.pz - j.z)
    turnTo(j)
    const k = config.jester.walker.turnRate * dt
    j.yaw += j.dyaw > k ? k : j.dyaw < -k ? -k : j.dyaw
  }
  j.still = j.speed < 0.2 ? j.still + dt : 0
}

export function stepJester(j, blockers) {
  if (!warmedAll) warmCritters(blockers)
  const J = config.jester.walker
  const dt = j.dt
  BLOCKERS = blockers
  j.tick = 0
  j.sparkOn = 0
  // where you are (a jump or a flight: he pops in again, out of view)
  const mx = j.px - j.lastPX
  const mz = j.pz - j.lastPZ
  const jumped = mx * mx + mz * mz > 36
  j.lastPX = j.px
  j.lastPZ = j.pz
  let dx = j.x - j.px
  let dz = j.z - j.pz
  j.pd = Math.sqrt(dx * dx + dz * dz)
  // (Run 23) all 7 collected: he walks in the parade (no fleeing)
  if (j.all === 1) {
    if (j.state !== 6) {
      j.state = 6
      j.still = 0
    }
    j.shown = 1
    paradeJester(j, blockers)
    jesterTail(j)
    return
  }
  if (j.state === 6) j.state = 0 // (a reset: back to roaming)
  // (Run 23) chased (closing on him within lead.chaseRange for lead.chaseSeconds) while a little one is left: he leads you to him
  const LD = J.lead
  if (j.state >= 1 && j.state <= 3 && j.pd < LD.chaseRange && dt > 0 && (j.lastPd - j.pd) / dt > LD.closing) j.chase += dt
  else if (j.chase > 0) j.chase -= dt
  j.lastPd = j.pd
  if (j.chase >= LD.chaseSeconds && j.state >= 1 && j.state <= 3 && !jumped) {
    j.chase = 0
    nearestLeft(j)
    if (j.ti >= 0) {
      j.state = 4
      j.leads++
      j.pathT = 0
      j.grid.goal = -1
    }
  }
  if (j.state === 0 || jumped || j.pd > J.popFar) {
    j.chase = 0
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
  // you come near: he skips away (as you reach flee + fleeMargin, so you never get within flee: you are a keep out to him; Run 23: leading, he skips on fast and breaks off only nearer)
  if (j.pd < (j.state === 4 ? J.flee + 0.4 : J.flee + J.fleeMargin) && j.state !== 3) {
    j.chase = 0
    if (!walkOn(j, true)) {
      j.state = 3 // (nowhere to go: he still keeps you out)
      j.tx = j.x
      j.tz = j.z
      j.flees++
    }
  } else if (j.state === 2 && j.pd < J.near) walkOn(j, false, true) // nearer than he likes: he skips off, away from you
  else if ((j.state === 1 || j.state === 2) && j.pd > J.far) walkOn(j, false) // too far: back toward you
  // walking to a spot that has gone stale (you moved on: it is out of his range of you now)? another, now and then
  if (j.state === 1) {
    j.check -= dt
    if (j.check <= 0) {
      j.check = J.recheck
      const gx = j.tx - j.px
      const gz = j.tz - j.pz
      const g2 = gx * gx + gz * gz
      if (g2 > (J.far - 2) * (J.far - 2) || g2 < J.near * J.near) walkOn(j, false)
    }
  }
  if (j.state === 4) leadJester(j, blockers)
  else if (j.state === 5) presentJester(j, blockers)
  else if (j.state === 1 || j.state === 3) {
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
  jesterTail(j)
}
// (Run 23) the end of every frame: his acts' blends, his key, the sand under him, his wrench's sparks' place
function jesterTail(j) {
  const J = config.jester.walker
  const dt = j.dt
  const jug = (j.state === 2 && j.act === 1) || (j.state === 5 && j.point < 0.5) || (j.state === 6 && j.still > J.parade.juggleAfter) ? 1 : 0
  j.juggle += (jug - j.juggle) * Math.min(1, dt * 4)
  j.peek += ((j.state === 2 && j.act === 2 ? 1 : 0) - j.peek) * Math.min(1, dt * 3)
  const walking = j.state === 1 || j.state === 3 || ((j.state === 4 || j.state === 6) && j.speed > 0.25) ? 1 : 0
  j.gait += (walking - j.gait) * Math.min(1, dt * 5)
  if (j.state !== 5) j.point += (0 - j.point) * Math.min(1, dt * 4)
  // a glance back at you (leading), his head turned to you (never past his shoulder)
  let a = Math.atan2(j.px - j.x, j.pz - j.z) - j.yaw
  a = Math.atan2(Math.sin(a), Math.cos(a))
  j.lookYaw = a > 1.3 ? 1.3 : a < -1.3 ? -1.3 : a
  j.look += ((j.state === 4 && j.glance < 0 ? 1 : 0) - j.look) * Math.min(1, dt * 6)
  j.jugT += dt
  j.key += dt * J.keyTurns * TAU
  sandInto(j)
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
  // (Run 23) pointing at the little jester (his right arm up and out, straight)
  out[I.shoulderR] += (-1.45 - out[I.shoulderR]) * j.point
  out[I.elbowR] += (-0.05 - out[I.elbowR]) * j.point
  out[I.wristR + 1] = 0
  out[I.wristR + 2] = 0
  // the head: bobbing a little with the steps, down at his work, up after the balls, turned to you peeking
  out[I.neck] = 0.25 * cr - 0.2 * ju
  out[I.neck + 1] = 0
  out[I.neck + 2] = 0
  out[I.head] = -0.06 * c * g - 0.15 * ju
  out[I.head + 1] = 0.25 * Math.sin(j.now * 0.7) * (1 - g) * (1 - pk) - pk * 0.5 * ps + j.look * j.lookYaw // (Run 23: a glance back at you, leading)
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
