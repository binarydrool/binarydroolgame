import config from '../game.config.js'
import { bearingOf, mod, pointAt, TAU } from './geometry.js'

// LOAD ONLY WHAT'S NEAR: how much detail each sector gets, from how far you
// are from its nearest edge. 'full' within performance.detailRange, 'cheap'
// within cheapRange, 'none' beyond. Worked out a few times a second (World →
// SectorLod), not every frame. In M2 the sectors' look lives in the sand
// (constant cost anywhere); M3's holograms and props mount on 'full'/'cheap'.
// The Gate's own column, binary and orb are culled by the fog (shaders.js).

function segDist(px, pz, a, b) {
  const vx = b.x - a.x
  const vz = b.z - a.z
  const t = Math.max(0, Math.min(1, ((px - a.x) * vx + (pz - a.z) * vz) / (vx * vx + vz * vz || 1)))
  return Math.hypot(px - (a.x + vx * t), pz - (a.z + vz * t))
}

// Meters from a point to a sector's area (0 inside it).
export function distanceToSector(s, x, z) {
  const r = Math.hypot(x, z)
  const { inner, outer, from, to } = s.bounds
  if (s.ring === 0) return Math.max(0, r - outer)
  const within = mod(bearingOf(x, z) - from, TAU) < to - from
  if (within) return Math.max(0, inner - r, r - outer)
  return Math.min(
    segDist(x, z, pointAt(from, inner), pointAt(from, outer)),
    segDist(x, z, pointAt(to, inner), pointAt(to, outer)),
  )
}

export function detailOf(s, x, z) {
  const d = distanceToSector(s, x, z)
  const P = config.performance
  return d <= P.detailRange ? 'full' : d <= P.cheapRange ? 'cheap' : 'none'
}
