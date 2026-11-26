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
// levers, the 3 lamps, Master's button, the orb on top, the sign on its
// side, the cables running toward the Gate and the circles you can't walk
// through. Local x runs along the panel (left to right as you face it),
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
  const lamps = Array.from({ length: 3 }, (_, k) => ({ ...place((k - 1) * B.lamps.spacing, face), ly: B.lamps.height }))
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
  return {
    turn: f.turn,
    toWorld: f.toWorld,
    panel,
    levers,
    lamps,
    button: { ...place(0, face), ly: B.button.height },
    orb: { ...place(0, B.orb.out), ly: B.orb.height },
    // the carved sign on the panel's right side (as you face it), at eye height, facing out
    sign: { ...place(P.width / 2 + B.sign.depth / 2, 0), ly: B.sign.height },
    cables,
    blockers,
  }
}
