import config from '../game.config.js'
import { groundAt } from '../world/ground.js'

// WHERE EACH PUZZLE'S PIECES STAND, in plain JavaScript (no three.js), so
// the scenes and the Node tests agree. Every piece that stands on the sand
// stands on the sand's real height at its own spot (world/ground.js), and
// every puzzle site sits on a flat sand pad (config.world.sand.padRadius),
// so nothing sinks. A scene faces the Gate: local +z points toward it.

const DEG = Math.PI / 180

// A scene at a sector's middle: its turn (radians) and local → world.
export function sceneFrame(center) {
  const turn = Math.atan2(-center.x, -center.z)
  const c = Math.cos(turn)
  const s = Math.sin(turn)
  return {
    turn,
    toWorld: (lx, lz) => ({ x: center.x + lx * c + lz * s, z: center.z - lx * s + lz * c }),
  }
}

// LEVEL 1, THE SWITCHBOARD: the panel (its plinth's footprint), its 8
// levers, its one lamp, the laser emitter, the orb on top, the cables
// running toward the Gate and the circles you can't walk through. Local x runs along the panel (left to right as you face it),
// local z out of its face toward the Gate. Every world y is the sand's real
// height under that piece (meters); `ly` is a height above the sand.
export function switchboardLayout(center) {
  const B = config.switchboard
  const P = B.panel
  const V = B.levers
  const f = sceneFrame(center)
  const place = (lx, lz) => {
    const w = f.toWorld(lx, lz)
    return { lx, lz, x: w.x, z: w.z, y: groundAt(w.x, w.z) }
  }
  const face = P.depth / 2
  const hx = P.width / 2 + P.plinthOut
  const hz = P.depth / 2 + P.plinthOut
  // the plinth's footprint: its corners and points along its edges (it must sit on the sand all round)
  const foot = []
  for (let i = 0; i <= 8; i++) {
    const u = -1 + (2 * i) / 8
    foot.push(place(u * hx, -hz), place(u * hx, hz), place(-hx, u * hz), place(hx, u * hz))
  }
  const panel = { ...place(0, 0), hx, hz, face, foot }
  const levers = Array.from({ length: 8 }, (_, k) => ({ ...place((k - 3.5) * V.spacing, face + 0.02), ly: V.height }))
  // the cables: from the plinth's front, down onto the sand, along it toward
  // the Gate, then sinking in. Each point: local lx, lz, and ly (the cable's
  // middle above the sand there), plus world x, z and y (the sand).
  const C = B.cables
  const cables = Array.from({ length: C.count }, (_, k) => {
    const x0 = (k - (C.count - 1) / 2) * C.spread
    const z0 = hz - 0.02
    const pts = []
    const n = Math.max(8, Math.round(C.length / 0.25))
    for (let i = 0; i <= n; i++) {
      const s = (i / n) * C.length
      const lx = x0 * (1 + 0.35 * (s / C.length)) + Math.sin(s * 0.7 + k * 1.9) * 0.1 * Math.min(1, s / 2)
      const lz = z0 + s
      // down the plinth's front, lying on the sand (a little sunk), then into the sand
      const drop = Math.min(1, s / 0.7)
      const top = P.plinth * 0.6
      const lying = C.radius * 0.9
      const sink = Math.max(0, (s - (C.length - 1.4)) / 1.4)
      const ly = top + (lying - top) * drop * drop * (3 - 2 * drop) - sink * C.radius * 2.6
      pts.push({ ...place(lx, lz), ly, s })
    }
    return pts
  })
  const r = P.blockRadius
  const blockers = [-1.5, -0.5, 0.5, 1.5].map((u) => ({ ...place(u * (P.width / 4) * 1.05, 0), r }))
  const lanterns = B.lanterns.map(([lx, lz]) => lanternAt(place, lx, lz))
  for (const l of lanterns) blockers.push({ x: l.x, z: l.z, r: LANTERN_BLOCK })
  return {
    turn: f.turn,
    toWorld: f.toWorld,
    panel,
    levers,
    lamp: { ...place(0, face), ly: B.lamp.height },
    // the laser leaves the panel's face here (a little out from it), toward the Gate
    emitter: { ...place(0, face + 0.03), ly: B.emitter.height },
    orb: { ...place(0, B.orb.out), ly: B.orb.height },
    cables,
    lanterns,
    blockers,
  }
}

// A LANTERN on the sand (Run 9): its foot (the sand's real height there)
// and its light (lights.js), lightY meters above its foot.
const LANTERN_BLOCK = config.lantern.blockRadius
function lanternAt(place, lx, lz) {
  const p = place(lx, lz)
  const L = config.lantern
  return { ...p, lightY: L.flameY * L.size, foot: footprintOf(place, lx, lz, L.footRadius * L.size) }
}
function footprintOf(place, lx, lz, r) {
  return Array.from({ length: 8 }, (_, k) => place(lx + Math.cos((k / 8) * Math.PI * 2) * r, lz + Math.sin((k / 8) * Math.PI * 2) * r))
}

// A placer for a scene: local (lx, lz) → { lx, lz, x, z, y (the sand there) }.
function placer(f) {
  return (lx, lz) => {
    const w = f.toWorld(lx, lz)
    return { lx, lz, x: w.x, z: w.z, y: groundAt(w.x, w.z) }
  }
}
// The corners and edge points of a footprint (half sizes hx, hz around lx, lz): it must sit on the sand all round.
function footprint(place, lx, lz, hx, hz) {
  const out = []
  for (let i = 0; i <= 4; i++) {
    const u = -1 + i / 2
    out.push(place(lx + u * hx, lz - hz), place(lx + u * hx, lz + hz), place(lx - hx, lz + u * hz), place(lx + hx, lz + u * hz))
  }
  return out
}

// THE 4 LEVER TURN DIAL (A, B and C): its pedestal and its levers' pivots
// (left = the highest bit). Local to its machine.
export function dialLayout(place) {
  const D = config.dial
  const face = D.depth / 2
  return {
    pedestal: { ...place(D.x, D.z), hx: D.width / 2, hz: D.depth / 2, foot: footprint(place, D.x, D.z, D.width / 2, D.depth / 2) },
    levers: Array.from({ length: 4 }, (_, k) => ({ ...place(D.x + (k - 1.5) * D.spacing, D.z + face + 0.02), ly: D.lever })),
    face: D.z + face,
  }
}

// SECTOR A, THE PULLEY: the plinth and the frame round the hanging cube
// (its middle is the sector's middle), the weight bar with its 4 hooks
// (weights 8, 4, 2, 1, left to right), the shelf the lifted weights rest
// on, the carved number stone in front, the backstop stone behind, the turn
// dial, and the circles you can't walk through.
export function pulleyLayout(center) {
  const U = config.pulley
  const Bm = config.beam
  const f = sceneFrame(center)
  const place = placer(f)
  const P = U.plinth
  const shelfX0 = U.hooks[0] - 0.22
  const shelfX1 = U.hooks[U.hooks.length - 1] + 0.22
  const Q = U.plaque
  const dial = dialLayout(place)
  const lanterns = U.lanterns.map(([lx, lz]) => lanternAt(place, lx, lz))
  return {
    turn: f.turn,
    toWorld: f.toWorld,
    center: place(0, 0),
    plinth: { ...place(0, 0), hx: P.width / 2, hz: P.depth / 2, foot: footprint(place, 0, 0, P.width / 2, P.depth / 2) },
    posts: [-1, 1].map((sx) => place(sx * U.postX, 0)),
    hooks: U.hooks.map((hx, k) => ({ ...place(hx, 0), weight: 8 >> k })),
    shelf: { ...place((shelfX0 + shelfX1) / 2, 0), x0: shelfX0, x1: shelfX1, foot: footprint(place, (shelfX0 + shelfX1) / 2, 0, (shelfX1 - shelfX0) / 2, U.shelfDepth / 2) },
    // the goal's brass plaque at eye level, on a bracket off the left post (Run 9: no low stone)
    plaque: { ...place(Q.x, Q.z), ly: Q.y },
    // the backstop (brass and iron, part of the Pulley): its carved stone footing on the sand
    back: { ...place(0, -Bm.receiverBack), foot: footprint(place, 0, -Bm.receiverBack, Bm.receiverSize / 2 + 0.1, 0.25) },
    // the point on its front the beam strikes (local z; the beam engine's box front)
    backFace: -Bm.receiverBack + 0.15,
    dial,
    lanterns,
    // you walk round the frame, the shelf, the backstop, the dial and the lanterns
    blockers: [
      { ...place(0, 0), r: 0.75 },
      { ...place((shelfX0 + shelfX1) / 2 - 0.35, 0), r: 0.45 },
      { ...place((shelfX0 + shelfX1) / 2 + 0.35, 0), r: 0.45 },
      { ...place(0, -Bm.receiverBack), r: 0.5 },
      { ...place(config.dial.x, config.dial.z), r: 0.5 },
      ...lanterns.map((l) => ({ x: l.x, z: l.z, r: LANTERN_BLOCK })),
    ],
  }
}

// SECTORS B AND C, THE MIRRORS: the stone drum with its 16 turn marks
// (step 0's longer, at the cube's turn 0: `angle0`, world radians, as the
// beam engine has it), the spindle and the cube on top, the carved arrow in
// the sand pointing where the mirror must face (`arrowAngle`, world
// radians: the bearing (sin a, cos a) like three.js rotation.y), the turn
// dial, and the circles you can't walk through.
export function turntableLayout(center, angle0 = 0, arrowAngle = 0) {
  const T = config.turntable
  const f = sceneFrame(center)
  const place = placer(f)
  const A = T.arrow
  const lanterns = T.lanterns.map(([lx, lz]) => lanternAt(place, lx, lz))
  // world angle → the scene's local angle (the scene group is turned by f.turn)
  const local = (a) => a - f.turn
  const la = local(arrowAngle)
  const along = (r) => place(Math.sin(la) * r, Math.cos(la) * r)
  const arrow = { angle: la, tail: along(A.from), tip: along(A.from + A.length), points: [] }
  for (let i = 0; i <= 8; i++) {
    const r = A.from + (A.length * i) / 8
    for (const side of [-1, 1]) {
      const w = (i === 8 ? 0 : r > A.from + A.length - A.headLength ? A.head / 2 : A.width / 2) * side
      arrow.points.push(place(Math.sin(la) * r + Math.cos(la) * w, Math.cos(la) * r - Math.sin(la) * w))
    }
  }
  return {
    turn: f.turn,
    toWorld: f.toWorld,
    center: place(0, 0),
    drum: { ...place(0, 0), foot: Array.from({ length: 16 }, (_, k) => place(Math.sin((k / 16) * Math.PI * 2) * T.drum, Math.cos((k / 16) * Math.PI * 2) * T.drum)) },
    angle0: local(angle0), // the cube's turn 0 in the scene's own angle
    arrow,
    dial: dialLayout(place),
    lanterns,
    blockers: [
      { ...place(0, 0), r: T.drum + 0.35 },
      { ...place(config.dial.x, config.dial.z), r: 0.5 },
      ...lanterns.map((l) => ({ x: l.x, z: l.z, r: LANTERN_BLOCK })),
    ],
  }
}
