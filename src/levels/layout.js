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

// LEVEL 1, THE LANTERN: the post (and its sign), the 8 stones in an arc in
// front of it, and Master's button stone. Every y is where that piece's
// base sits (meters, world).
export function lanternLayout(center) {
  const L = config.lantern
  const f = sceneFrame(center)
  const place = (lx, lz) => {
    const w = f.toWorld(lx, lz)
    return { lx, lz, x: w.x, z: w.z, y: groundAt(w.x, w.z) }
  }
  const stones = Array.from({ length: 8 }, (_, k) => {
    const a = (-L.arcDegrees / 2 + (L.arcDegrees * k) / 7) * DEG
    return { ...place(Math.sin(a) * L.arcRadius, Math.cos(a) * L.arcRadius), r: L.stoneRadius * 1.08 }
  })
  const post = { ...place(0, 0), r: 0.13 }
  return {
    turn: f.turn,
    post,
    stones,
    button: { ...place(L.buttonAt[0], L.buttonAt[1]), r: 0.26 },
    // the carved sign hangs on the post's Gate side (facing the stones)
    sign: { lx: 0, ly: L.sign.height, lz: L.sign.offset, y: post.y + L.sign.height },
  }
}
