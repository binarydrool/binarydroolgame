import config from '../game.config.js'
import { DISC } from '../sectors/geometry.js'
import { freeSpot } from '../sectors/jump.js'
import { middleOfSector } from '../beam/branch.js'
import { GROUND_MAX } from '../world/ground.js'
import { START } from '../sectors/start.js'
import { closedFenceAt, fenceAt, fenceBlockers, fenceOfSector, inWedge } from '../levels/gates/fences.js'
import { WALL, wallPush, wallsCrossed } from '../levels/gates/wallRule.js'

// HOW YOU MOVE (Run 16), in plain JavaScript (no three.js, no React):
// Player.jsx runs it every frame, the Node tests run it 10,000 times (no
// garbage) and check its rules. Every number a frame changes lives in the
// walker's own fields (set them, then call).
//  • walking: W A S D relative to where you look; Shift jogs, or (the Run
//    power up) runs at player.runSpeed. The Gate column, the machines'
//    circles (blockers) and the invisible wall at the disc's edge stop you,
//    at any height (you never fly through the column or a machine).
//  • flying (the Fly power up): Space jumps; held, you rise (player.fly.lift)
//    to the ceiling (player.fly.ceiling over the sand, never past the dome
//    less shot.domeClear) and hover there, gliding at glideSpeed; let go and
//    you settle back to the sand (a tap is a small hop).
//  • the map flight: with Fly, a click on an unlocked sector of the M map
//    flies you there in a smooth arc (round the column: the path goes by
//    angle and radius, so it never comes nearer the Gate's middle than
//    where it starts or ends), landing on a free spot.

const TAU = Math.PI * 2

export function createWalker(x = START.x, z = START.z) {
  const m = { x: 0.5, z: 0.5, vx: 0.5, vz: 0.5, yaw: 0.5, alt: 0.5, vy: 0.5, dt: 0.5, run: 0, fly: 0, hold: 0, jump: 0, ox: 0.5, oz: 0.5, cut: 0 }
  m.x = x
  m.z = z
  m.vx = 0
  m.vz = 0
  m.yaw = 0
  m.alt = 0
  m.vy = 0
  m.dt = 0
  return m
}

// round things you can't walk (or fly) into: slide round them (b: { x, z, r }; numbers never cross a call: V8 would box them)
function pushOut(m, b) {
  if (b.wedge === 1) {
    pushWedge(m, b) // (Run 21) a shut fence: its whole wedge (its velocity into it goes too)
    return
  }
  const min = b.r
  const ddx = m.x - b.x
  const ddz = m.z - b.z
  const d = Math.sqrt(ddx * ddx + ddz * ddz)
  if (d >= min) return
  const nx = d > 1e-4 ? ddx / d : 0
  const nz = d > 1e-4 ? ddz / d : 1
  m.x = b.x + nx * min
  m.z = b.z + nz * min
  const inward = m.vx * nx + m.vz * nz
  if (inward < 0) {
    m.vx -= nx * inward
    m.vz -= nz * inward
  }
}

// (Run 21) out of a shut wall's wedge (fences.js wedgeZone) the shortest way, your velocity into it gone.
// (Run 27) THE ONE WALL RULE (levels/gates/wallRule.js), the same for the rabbit, the jester and the spider:
// your numbers go through its one scratch (WALL), so the rule sees one shape only.
function pushWedge(m, b) {
  WALL.x = m.x
  WALL.z = m.z
  WALL.vx = m.vx
  WALL.vz = m.vz
  WALL.pad = 0
  if (wallPush(b) === 0) return
  m.x = WALL.x
  m.z = WALL.z
  m.vx = WALL.vx
  m.vz = WALL.vz
}

// The highest your feet may be here (meters over the sand): the ceiling,
// and never so high your eyes come within shot.domeClear of the dome (the
// sand is never taller than GROUND_MAX: Run 18's hills, and the drifts).
const COLUMN = { x: 0, z: 0, r: config.world.gate.radius + config.player.gateClearance }
const DOME_R2 = config.world.dome.radius ** 2
const DOME_KEEP = config.shot.domeClear + config.player.eyeHeight + GROUND_MAX + config.contact.drift.column
export function ceilingAt(x, z) {
  const dome = Math.sqrt(Math.max(0, DOME_R2 - x * x - z * z)) - DOME_KEEP
  return Math.max(0, Math.min(config.player.fly.ceiling, dome))
}

// One frame: k is the keys ({ f, b, l, r, jog }: true or false), blockers
// the circles you can't pass ({ x, z, r }). Set m.dt, m.yaw, m.run (Run
// unlocked), m.fly (Fly unlocked), m.hold (Space held), m.jump (Space just
// pressed: 1 once) first.
export function stepWalker(m, k, blockers) {
  const P = config.player
  const F = P.fly
  const dt = m.dt
  // up and down (only with Fly)
  if (!m.fly) {
    m.alt = 0
    m.vy = 0
    m.jump = 0
  } else {
    if (m.jump) {
      m.jump = 0
      if (m.alt <= 1e-3 && m.vy <= 0) m.vy = F.jump
    }
    const air = m.alt > 1e-3 || m.vy > 0
    if (m.hold && air) m.vy += (F.lift - m.vy) * (1 - Math.exp(-F.ease * dt))
    else if (air) m.vy = Math.max(-F.sink, m.vy - F.gravity * dt)
    m.alt += m.vy * dt
    const cap = Math.max(0, Math.min(F.ceiling, Math.sqrt(Math.max(0, DOME_R2 - m.x * m.x - m.z * m.z)) - DOME_KEEP)) // (ceilingAt, inline)
    if (m.alt >= cap) {
      m.alt = cap
      if (m.vy > 0) m.vy = 0
    }
    if (m.alt <= 0) {
      m.alt = 0
      if (m.vy < 0) m.vy = 0
    }
  }
  // along the sand (or the air)
  let fx = (k.f ? 1 : 0) - (k.b ? 1 : 0)
  let sx = (k.r ? 1 : 0) - (k.l ? 1 : 0)
  // (Run 29) a touch screen's move ring (engine/touch.js): its way (k.tf forward, k.ts right) and how fast (k.tk, 0 .. 1:
  // walking speed at 1; k.jog past the ring's edge); the keys' object has no tk on a desktop: exactly as before
  let amt = 1
  if (k.tk > 0) {
    fx = k.tf
    sx = k.ts
    amt = k.tk
  }
  const len = Math.sqrt(fx * fx + sx * sx)
  if (len > 0) {
    fx /= len
    sx /= len
  }
  const fast = m.run ? P.runSpeed : P.jogSpeed
  const speed = (m.alt > 0.05 ? (k.jog && m.run ? P.runSpeed : F.glideSpeed) : k.jog ? fast : P.walkSpeed) * (k.jog ? 1 : amt)
  // forward is north (−z) at yaw 0; right is east (+x) (geometry.js forwardOf / rightOf)
  const sy = Math.sin(m.yaw)
  const cy = Math.cos(m.yaw)
  const tx = (-sy * fx + cy * sx) * speed
  const tz = (-cy * fx - sy * sx) * speed
  const a = 1 - Math.exp(-P.acceleration * dt)
  m.vx += (tx - m.vx) * a
  m.vz += (tz - m.vz) * a
  // near the wall, the outward part of the step slows to nothing
  const wall = DISC.edge - config.world.wallInset
  let r = Math.sqrt(m.x * m.x + m.z * m.z)
  if (r > 0.001) {
    const nx = m.x / r
    const nz = m.z / r
    const out = m.vx * nx + m.vz * nz
    if (out > 0) {
      // (smoothstep from the wall in, inline: numbers handed to a call can be boxed)
      const soft = Math.max(0.1, config.world.wallSoftness)
      const q = Math.max(0, Math.min(1, (wall - r) / soft))
      const keep = q * q * (3 - 2 * q)
      m.vx -= nx * out * (1 - keep)
      m.vz -= nz * out * (1 - keep)
    }
  }
  m.ox = m.x
  m.oz = m.z
  m.x += m.vx * dt
  m.z += m.vz * dt
  pushOut(m, COLUMN)
  for (let i = 0; i < blockers.length; i++) pushOut(m, blockers[i])
  r = Math.sqrt(m.x * m.x + m.z * m.z)
  if (r > wall) {
    m.x *= wall / r
    m.z *= wall / r
  }
  // (Run 27) the wall rule's step check: a step whose line crosses a shut wall is not taken (you stop where you were)
  WALL.ox = m.ox
  WALL.oz = m.oz
  WALL.x = m.x
  WALL.z = m.z
  m.cut = wallsCrossed(blockers)
  if (m.cut === 1) {
    m.x = m.ox
    m.z = m.oz
    m.vx = 0
    m.vz = 0
  }
}

// ── THE MAP FLIGHT ──────────────────────────────────────────────────────
// From (x, z, alt) to a free spot by `sector`'s machine (its middle; Take
// Away, The Broken Program and the shifted Ring Locks: the machine's own),
// or null if it can't (a locked sector is never flown to: App.jsx).
// (Run 20) Given the progress `p`, a sector behind a shut fence is flown to
// outside its arch (and no flight ends inside a shut fence). (Run 25) Nor
// does one pass through a shut wall of light on its way (at any height):
// the short way round, else the long way round, else it lands just short of
// the first wall in its way, outside it.
export function flightTo(x, z, alt, sector, obstacles, p = null) {
  if (!sector || sector.state === 'locked') return null
  const L = config.player.flight
  const mid = (sector.ring > 0 && middleOfSector(sector.id)) || sector.center
  // (the Gate's own area: land just south of the column, by the landing spot)
  let aim = sector.ring === 0 ? { x: 0, z: config.player.startDistance } : mid
  let obs = obstacles
  const walls = p ? fenceBlockers(p) : []
  if (p) {
    const fk = fenceOfSector(sector.id)
    if (fk && closedFenceAt(p, aim.x, aim.z, L.landClear)) aim = fenceAt(fk).stand
    obs = [...obstacles, ...walls]
  }
  const to = freeSpot(aim.x, aim.z, obs, L.landClear)
  if (!walls.length) return createFlight(x, z, alt, to.x, to.z)
  for (const way of [0, 1]) {
    const f = createFlight(x, z, alt, to.x, to.z, way)
    if (flightCrosses(f, walls) < 0) return f
  }
  // through a wall either way round: as far as just short of the first wall (the short way), outside it
  const f = createFlight(x, z, alt, to.x, to.z, 0)
  const s = Math.max(0, flightCrosses(f, walls) - L.wallBack / Math.max(1, f.length))
  const q = freeSpot(Math.sin(f.a0 + f.da * s) * (f.r0 + f.dr * s), Math.cos(f.a0 + f.da * s) * (f.r0 + f.dr * s), obs, L.landClear)
  return createFlight(x, z, alt, q.x, q.z, 0)
}
// (Run 25) where along flight f (a share of its way on the ground, 0..1) it first comes within the walker's reach of a shut
// wall's wedge (walls: fences.js fenceBlockers), or −1 if never (sampled about every half meter; rare: a map flight)
export function flightCrosses(f, walls) {
  const n = Math.max(8, Math.ceil(f.length / 0.5))
  const pad = config.player.flight.wallPad
  for (let k = 1; k <= n; k++) {
    const s = k / n
    const a = f.a0 + f.da * s
    const r = f.r0 + f.dr * s
    const x = Math.sin(a) * r
    const z = Math.cos(a) * r
    for (const b of walls) if (inWedge(b, x, z, pad)) return s
  }
  return -1
}
// `way` 0: the short way round the column; 1: the long way
export function createFlight(x0, z0, alt0, x1, z1, way = 0) {
  const L = config.player.flight
  const r0 = Math.hypot(x0, z0)
  const r1 = Math.hypot(x1, z1)
  const a0 = Math.atan2(x0, z0)
  let da = Math.atan2(x1, z1) - a0
  da = Math.atan2(Math.sin(da), Math.cos(da)) // the short way round
  if (way === 1) da = da > 0 ? da - TAU : da + TAU // (Run 25) the long way round
  const length = Math.abs(da) * (r0 + r1) * 0.5 + Math.abs(r1 - r0)
  const peak = Math.min(L.peak[1], Math.max(L.peak[0], length * L.peakShare))
  const f = { a0, da, r0, dr: r1 - r0, alt0, peak, seconds: Math.max(L.minSeconds, length / L.speed), t: 0.5, x: x0, z: z0, alt: alt0, done: 0, tx: x1, tz: z1, length, dt: 0.5 }
  f.t = 0
  f.dt = 0
  return f
}
// One frame of a flight (set f.dt, seconds): its x, z and alt (your feet over the sand). 1 the frame it lands.
export function stepFlight(f) {
  if (f.done) return 0
  f.t = Math.min(1, f.t + f.dt / f.seconds)
  const t = f.t
  const s = t * t * (3 - 2 * t) // along the ground: easing in and out
  const a = f.a0 + f.da * s
  const r = f.r0 + f.dr * s
  f.x = Math.sin(a) * r
  f.z = Math.cos(a) * r
  // up: a quick rise and a soft landing (it clears what stands by its ends), never past the ceiling over the dome
  const lift = Math.sqrt(Math.max(0, Math.sin(Math.PI * t)))
  const cap = Math.sqrt(Math.max(0, DOME_R2 - r * r)) - DOME_KEEP
  f.alt = Math.min(cap, f.alt0 * (1 - s) + f.peak * lift)
  if (t >= 1) {
    f.done = 1
    f.x = f.tx
    f.z = f.tz
    f.alt = 0
    return 1
  }
  return 0
}
// (for the tests) every point of a whole flight, a step of dt
export function flightPath(f, dt = 1 / 30) {
  const out = []
  const g = { ...f, t: 0, done: 0, dt }
  while (!g.done) {
    stepFlight(g)
    out.push({ x: g.x, z: g.z, alt: g.alt, t: g.t })
  }
  return out
}
export { TAU }
