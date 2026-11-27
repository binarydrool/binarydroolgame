import config from '../game.config.js'
import { DISC } from '../sectors/geometry.js'
import { FOOTPRINTS, sandInto } from './drifts.js'
import { keepOffLegs } from './props.js'

// (Run 18) THE WHITE RABBIT AND THE CLOCKWORK JESTER, in plain JavaScript
// (no three.js: the Node tests walk them for a long while and run their
// frame update 10,000 times for garbage). Neither is ever used, saved or in
// a close view's way; both stand on the sand (sandAt: the hills and the
// drifts) and keep to the walker's rules (the Gate column, every machine's
// circles, the wall).
//  THE RABBIT follows you a few meters behind and to one side, hopping in
//    arcs; it sits when you stop, twitches its ears, looks round. It keeps
//    out from under the center dot (and a close view's line of sight).
//    Left too far behind (a map jump, a flight), it pops back in behind
//    you, out of view. Hidden in the final shot.
//  THE JESTER creeps from machine to machine among those shown within
//    jester.walker.range of you, crouches at one's base (its side or back,
//    never its front: you stand there) and tinkers with a little wrench
//    (sparks, a tiny tick when near). Come within jester.walker.flee and he
//    scurries off to another (you are a keep out while he runs). Never in a
//    beam's way, never on the landing spot's view north. Off when you are
//    farther than jester.walker.range from every machine.
// Every number a frame changes lives in the walkers' own fields.

const TAU = Math.PI * 2
const COLUMN = { x: 0, z: 0, r: config.world.gate.radius + config.player.gateClearance }
// the landing spot's view north as a chain of circles (the jester walks round it)
const VIEW_KEEP = []
for (let z = -38; z <= 9; z += 3.5) VIEW_KEEP.push({ x: 0, z, r: config.furniture.viewHalfWidth + 0.4 })
// (no number is handed to a call: V8 would box it. A critter carries its own pad, w.pad)

// slide w out of circle b (grown by w.pad): the walker's rule; 1 if it moved
function pushOut(w, b) {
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
    w.x = w.ox
    w.z = w.oz
  }
}
function inside(w, blockers) {
  if (isIn(w, COLUMN)) return true
  for (let i = 0; i < blockers.length; i++) if (isIn(w, blockers[i])) return true
  return false
}
function isIn(w, b) {
  const r = b.r + w.pad - 1e-9
  const dx = w.x - b.x
  const dz = w.z - b.z
  return dx * dx + dz * dz < r * r
}

// ── THE RABBIT ──────────────────────────────────────────────────────────
// state: 0 sitting, 1 hopping. Set r.dt, r.px, r.pz (you), r.pyaw (where
// you face), r.eyeX, r.eyeZ → r.lookX, r.lookZ (your sight line: from your
// eyes along the center dot, rabbit.sight meters, or a close view's camera
// to what it looks at), r.alt (your feet over the sand), r.now; then
// stepRabbit(r, blockers).
export function createRabbit(px = 0, pz = config.player.startDistance) {
  const r = { x: 0.5, z: 0.5, y: 0.5, yaw: 0.5, state: 0, hop: 0.5, hopT: 0.5, fromX: 0.5, fromZ: 0.5, toX: 0.5, toZ: 0.5, rest: 0.5, sit: 0.5, ear: 0.5, earT: 0.5, look: 0.5, lookT: 0.5, side: 1, dt: 0.5, px: 0.5, pz: 0.5, pyaw: 0.5, eyeX: 0.5, eyeZ: 0.5, lookX: 0.5, lookZ: 0.5, alt: 0.5, now: 0.5, lastPX: 0.5, lastPZ: 0.5, still: 0.5, pops: 0, seed: 0.5, rnd: 0.5, shown: 1, pad: 0.5, ox: 0.5, oz: 0.5, qx: 0.5, qz: 0.5, flee: 0, view: 0, you: null }
  r.x = px + 2.5
  r.z = pz + 3.5
  r.y = 0
  r.yaw = 0
  r.hop = 0
  r.hopT = 0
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
  r.seed = 0.37
  r.pad = config.jester.rabbit.radius
  r.ox = r.x
  r.oz = r.z
  r.qx = r.x
  r.qz = r.z
  return r
}
// a little seeded wobble (never Math.random: the tests replay it), into w.rnd (0..1; never returned: V8 would box it)
function wob(w, k) {
  w.seed = (w.seed * 9301 + 49297 + k) % 233280
  w.rnd = w.seed / 233280
}
// is (r.qx, r.qz) under the center dot (or a close view's look): near your sight line?
function inSight(r) {
  const vx = r.lookX - r.eyeX
  const vz = r.lookZ - r.eyeZ
  const t = Math.max(0, Math.min(1, ((r.qx - r.eyeX) * vx + (r.qz - r.eyeZ) * vz) / (vx * vx + vz * vz || 1)))
  const qx = r.qx - (r.eyeX + vx * t)
  const qz = r.qz - (r.eyeZ + vz * t)
  const c = config.jester.rabbit.sightClear
  return qx * qx + qz * qz < c * c
}

export function stepRabbit(r, blockers) {
  const R = config.jester.rabbit
  const dt = r.dt
  // where it wants to be: behind you and to one side
  const fx = -Math.sin(r.pyaw)
  const fz = -Math.cos(r.pyaw) // forward (north at yaw 0)
  const sx = Math.cos(r.pyaw)
  const sz = -Math.sin(r.pyaw) // right
  let tx = r.px - fx * R.behind + sx * R.side * r.side
  let tz = r.pz - fz * R.behind + sz * R.side * r.side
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
    // pop back in behind you, out of view (on a free spot)
    r.x = r.px - fx * R.popBehind + sx * R.side * r.side
    r.z = r.pz - fz * R.popBehind + sz * R.side * r.side
    r.ox = r.px
    r.oz = r.pz
    keepOut(r, blockers)
    r.state = 0
    r.hop = 0
    r.fromX = r.toX = r.x
    r.fromZ = r.toZ = r.z
    r.rest = 0.3
    r.pops++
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
    r.hop = Math.sin(Math.PI * t)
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
    r.qx = r.x
    r.qz = r.z
    const away = inSight(r) // under the center dot: hop out of it
    if (r.rest <= 0 && (d > R.near || away) && r.alt < 0.5) {
      if (away && d <= R.near) {
        r.side = -r.side // the other side of you
        tx = r.px - fx * R.behind + sx * R.side * r.side
        tz = r.pz - fz * R.behind + sz * R.side * r.side
      }
      const ex = tx - r.x
      const ez = tz - r.z
      const el = Math.sqrt(ex * ex + ez * ez) || 1
      wob(r, 1)
      const len = Math.min(el, R.hopLength * (0.75 + 0.5 * r.rnd))
      r.fromX = r.x
      r.fromZ = r.z
      // the landing, kept to the walker's rules (and out of your sight line)
      const save = r.x
      const savez = r.z
      r.ox = r.x
      r.oz = r.z
      r.x += (ex / el) * len
      r.z += (ez / el) * len
      keepOut(r, blockers)
      r.qx = r.x
      r.qz = r.z
      if (inSight(r)) {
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
    }
  }
  // sitting: it settles, twitches its ears now and then, looks round
  const sitting = r.state === 0 && r.rest < 0 ? 1 : 0
  r.sit += (sitting - r.sit) * Math.min(1, dt * 4)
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
  sandInto(r)
  r.y += r.hop * R.hopHeight
  r.shown = r.alt < 0.5 ? 1 : 0
}

// The rabbit's moving pieces into its pieces array (world/Critters.jsx:
// angle, slide, slide2, glow a piece): 0 its body (a tilt in the hop), 1 its
// hind legs, 2 its forelegs, 3 and 4 its ears, 5 its head (looking round), 6 its tail.
export function rabbitPose(r, piece) {
  const h = r.hop
  const up = r.state === 1 ? Math.sin(TAU * r.hopT) : 0
  piece[0] = -0.25 * up * (1 - r.sit)
  piece[4] = 0.9 * h - 0.2 * r.sit // hind legs push out
  piece[8] = -0.8 * h + 0.15 * r.sit // forelegs reach
  // the ears turn with the head, and flick
  piece[12] = r.look + 0.35 * r.ear * Math.sin(r.now * 31)
  piece[16] = r.look - 0.3 * r.ear * Math.sin(r.now * 27)
  piece[20] = r.look
  piece[24] = 0.3 * Math.sin(r.now * 9) * r.ear
}

// ── THE JESTER ──────────────────────────────────────────────────────────
// state: 0 off, 1 creeping to a machine, 2 crouched tinkering, 3 fleeing.
// Set j.dt, j.px, j.pz (you), j.now; then stepJester(j, blockers).
export function createJester() {
  const j = { x: 0.5, z: 0.5, y: 0.5, yaw: 0.5, state: 0, target: -1, tx: 0.5, tz: 0.5, faceX: 0.5, faceZ: 0.5, work: 0.5, crouch: 0.5, walkT: 0.5, stuck: 0.5, lastD: 0.5, key: 0.5, dt: 0.5, px: 0.5, pz: 0.5, now: 0.5, seed: 0.5, tick: 0, ticks: 0.5, sparkOn: 0, sparkX: 0.5, sparkY: 0.5, sparkZ: 0.5, flees: 0, shown: 0, rnd: 0.5, pad: 0.5, ox: 0.5, oz: 0.5, flee: 0, view: 1, you: null }
  j.x = 1e4
  j.z = 1e4
  j.y = 0
  j.yaw = 0
  j.tx = 0
  j.tz = 0
  j.faceX = 0
  j.faceZ = 0
  j.work = 0
  j.crouch = 0
  j.walkT = 0
  j.stuck = 0
  j.lastD = 0
  j.key = 0
  j.dt = 0
  j.px = 0
  j.pz = 0
  j.now = 0
  j.seed = 0.61
  j.ticks = 0
  j.sparkX = 0
  j.sparkY = 0
  j.sparkZ = 0
  j.pad = config.jester.walker.radius
  j.ox = j.x
  j.oz = j.z
  j.you = { x: 0.5, z: 0.5, r: config.jester.walker.flee + 0.5 - config.jester.walker.radius } // you, while he flees
  return j
}
// the machines he may visit: every machine footprint shown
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
// a working spot at machine m's side or back (never its front), clear of the beams, the landing view and every keep out; false if none
const spot = { x: 0.5, z: 0.5, fx: 0.5, fz: 0.5, pad: 0.5 }
let BLOCKERS = [] // (this frame's: stepJester sets it)
function workSpot(m, pick) {
  const J = config.jester.walker
  for (let k = 0; k < 6; k++) {
    // local: left side, right side, back (the front is +z: where you stand)
    const which = (pick + k) % 3
    const lx = which === 0 ? -(m.hw + J.atBase) : which === 1 ? m.hw + J.atBase : (pick % 2 ? 0.4 : -0.4) * m.hw
    const lz = which === 2 ? -(m.hd + J.atBase) : (pick % 2 ? -0.3 : 0.2) * m.hd
    const x = m.x + lx * m.c + lz * m.s
    const z = m.z - lx * m.s + lz * m.c
    spot.x = x
    spot.z = z
    if (inView(spot) || nearLeg(spot, J.beamClear)) continue
    spot.x = x
    spot.z = z
    spot.pad = J.radius + 0.05
    if (inside(spot, BLOCKERS)) continue
    // he faces the machine
    spot.fx = m.x
    spot.fz = m.z
    return true
  }
  return false
}
function pickMachine(j, fleeing) {
  const J = config.jester.walker
  let best = -1
  let bestScore = -Infinity
  for (let i = 0; i < MACHINES.length; i++) {
    const m = MACHINES[i]
    if (m.k < 0.99 || i === j.target) continue
    const dx = m.x - j.px
    const dz = m.z - j.pz
    const d = Math.sqrt(dx * dx + dz * dz)
    if (d > J.range) continue
    if (fleeing && d < J.flee + 3) continue
    wob(j, i)
    const score = (fleeing ? d : -Math.abs(d - J.prefer)) + j.rnd * J.wander
    if (score > bestScore) {
      bestScore = score
      best = i
    }
  }
  return best
}
function setTarget(j, i) {
  j.target = i
  if (i < 0) return false
  wob(j, 11)
  if (!workSpot(MACHINES[i], Math.floor(j.rnd * 3))) {
    j.target = -1
    return false
  }
  j.tx = spot.x
  j.tz = spot.z
  j.faceX = spot.fx
  j.faceZ = spot.fz
  j.stuck = 0
  j.lastD = 1e9
  return true
}
// is any machine shown within range of you?
function anyNear(j) {
  const R2 = config.jester.walker.range ** 2
  for (let i = 0; i < MACHINES.length; i++) {
    const m = MACHINES[i]
    if (m.k < 0.99) continue
    const dx = m.x - j.px
    const dz = m.z - j.pz
    if (dx * dx + dz * dz < R2) return true
  }
  return false
}
function jKeepOut(j, blockers, fleeing) {
  j.flee = fleeing ? 1 : 0
  j.you.x = j.px
  j.you.z = j.pz
  keepOut(j, blockers)
}

export function stepJester(j, blockers) {
  const J = config.jester.walker
  const dt = j.dt
  BLOCKERS = blockers
  j.tick = 0
  j.sparkOn = 0
  if (!anyNear(j)) {
    j.state = 0
    j.shown = 0
    j.target = -1
    return
  }
  const pdx = j.x - j.px
  const pdz = j.z - j.pz
  const pd = Math.sqrt(pdx * pdx + pdz * pdz)
  if (j.state === 0 || pd > J.range + 10) {
    // (re)appear at a machine's base, out of your way
    const i = pickMachine(j, true)
    if (i < 0 || !setTarget(j, i)) {
      j.shown = 0
      return
    }
    j.x = j.tx
    j.z = j.tz
    j.ox = j.x
    j.oz = j.z
    jKeepOut(j, blockers, false)
    j.state = 2
    wob(j, 13)
    j.work = J.workSeconds * (0.6 + 0.8 * j.rnd)
  }
  j.shown = 1
  // you come near: he scurries off
  if (pd < J.flee && j.state !== 3) {
    const i = pickMachine(j, true)
    if (i >= 0 && setTarget(j, i)) {
      j.state = 3
      j.flees++
    }
  }
  if (j.state === 1 || j.state === 3) {
    const speed = j.state === 3 ? J.scurry : J.creep
    const dx = j.tx - j.x
    const dz = j.tz - j.z
    const d = Math.sqrt(dx * dx + dz * dz)
    if (d < 0.15) {
      j.state = 2
      wob(j, 17)
      j.work = J.workSeconds * (0.6 + 0.8 * j.rnd)
    } else {
      const step = Math.min(d, speed * dt)
      j.ox = j.x
      j.oz = j.z
      j.x += (dx / d) * step
      j.z += (dz / d) * step
      jKeepOut(j, blockers, j.state === 3)
      j.yaw = Math.atan2(dx, dz)
      j.walkT += dt * speed * J.stride
      // stuck (sliding round something that won't let him by)? another machine
      j.stuck = d > j.lastD - speed * dt * 0.2 ? j.stuck + dt : 0
      j.lastD = d
      if (j.stuck > J.stuckSeconds) {
        setTarget(j, pickMachine(j, false))
        if (j.target < 0) j.state = 2
      }
    }
    j.crouch = Math.max(0, j.crouch - dt * 3)
  } else if (j.state === 2) {
    // crouched at the machine's base, tinkering
    j.yaw = Math.atan2(j.faceX - j.x, j.faceZ - j.z)
    j.crouch = Math.min(1, j.crouch + dt * 2)
    j.work -= dt
    j.ticks -= dt
    if (j.ticks <= 0 && j.crouch > 0.9) {
      wob(j, 19)
      j.ticks = J.tickEvery * (0.6 + 0.8 * j.rnd)
      j.tick = pd < J.hear ? 1 : 0
    }
    j.sparkOn = j.crouch > 0.9 && pd < J.sparkRange ? 1 : 0
    if (j.work <= 0) {
      const i = pickMachine(j, false)
      if (i >= 0 && setTarget(j, i)) j.state = 1
      else j.work = J.workSeconds
    }
    j.ox = j.x
    j.oz = j.z
    jKeepOut(j, blockers, false)
  }
  j.key += dt * J.keyTurns * TAU
  sandInto(j)
  // the wrench's tip (the sparks): in front of him, low
  j.sparkX = j.x + Math.sin(j.yaw) * 0.42
  j.sparkZ = j.z + Math.cos(j.yaw) * 0.42
  j.sparkY = j.y + 0.38
}

// The jester's moving pieces (world/critterParts.js buildJester): 0 his
// wind up key, 1 his head, 2 and 3 his left arm (upper, fore), 4 and 5 his
// right arm with the wrench, 6 and 7 his left leg (thigh, shin), 8 and 9
// his right leg (his crouch: his root drops and leans, crouchDrop). Each limb's
// lower piece turns about its own joint and slides with the joint as the
// upper piece turns it (the pieces shader has no chains: slide2 and slide
// carry the joint).
const LIMB = { shoulderY: 0.98, elbowL: 0.24, hipY: 0.56, kneeL: 0.27 }
function chain(piece, up, lo, a1, a2, len) {
  // upper piece: angle a1 about its joint; lower: a1 + a2 about its own, carried round by a1
  piece[up * 4] = a1
  piece[lo * 4] = a1 + a2
  // the lower joint's move (turned about x: in y, z)
  piece[lo * 4 + 1] = -len * (Math.cos(a1) - 1) // slide (along y)
  piece[lo * 4 + 2] = -len * Math.sin(a1) // slide2 (along x × y = z)
}
export function jesterPose(j, piece) {
  const c = j.crouch
  const moving = j.state === 1 || j.state === 3 ? 1 - c : 0
  const s = Math.sin(j.walkT)
  piece[0] = j.key
  piece[4] = 0.25 * Math.sin(j.now * 0.7) * c + (j.state === 3 ? 0.2 * s : 0)
  // the left arm: swinging as he walks, resting on his knee crouched
  chain(piece, 2, 3, 0.5 * s * moving - 0.6 * c, -0.4 - 0.5 * c, LIMB.elbowL)
  // the right arm: the wrench working (crouched), swinging otherwise
  const work = Math.sin(j.now * 7.5) * 0.35 * c
  chain(piece, 4, 5, -0.5 * s * moving - 1.1 * c, -0.5 - 0.4 * c + work, LIMB.elbowL)
  // the legs: a creeping stride, folded when crouched
  chain(piece, 6, 7, 0.55 * s * moving - 1.2 * c, Math.max(0, -0.6 * s) * moving + 2.0 * c, LIMB.kneeL)
  chain(piece, 8, 9, -0.55 * s * moving - 1.0 * c, Math.max(0, 0.6 * s) * moving + 1.8 * c, LIMB.kneeL)
}
// how far the whole jester drops and leans into his crouch (Critters.jsx moves his root by these)
export const crouchDrop = (j) => config.jester.walker.crouchDrop * j.crouch
export const crouchLean = (j) => config.jester.walker.crouchLean * j.crouch
export const JESTER_LIMB = LIMB
