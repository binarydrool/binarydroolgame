import config from '../game.config.js'
import { KIND, makeEmitter } from './particles.js'
import { padCenter } from './ground.js'

// AMBIENT LIFE (Run 9), in plain JavaScript: the particle emitters that
// give every sector life whether or not its puzzle is built: low fog wisps
// drifting over its sand pad, a few bubbles rising from it, and glowing
// motes rising over each of its crystal clusters (in its act's color);
// bubbles round the Gate; bubble streams out of the sunken pipes. The
// particle pool (particles.js) only ever wakes the nearest ones, so far
// sectors cost nothing. Registered once at load.
export function ambientEmitters(sectors, clusters, ruins) {
  const P = config.particles
  const out = []
  for (const s of sectors) {
    if (s.ring === 0) continue
    const a = (s.id * 2.399) % (Math.PI * 2) // each pad's wisps drift their own way
    const c = padCenter(s.ring, s.slice) // (Run 14: The Broken Program's pad stands off its sector's middle)
    out.push(makeEmitter({ kind: KIND.wisp, x: c.x, y: 0, z: c.z, dx: Math.cos(a) * 0.4, dy: 0, dz: Math.sin(a) * 0.4, spread: config.world.sand.padRadius * 0.8, color: P.wisp.color }))
    out.push(makeEmitter({ kind: KIND.bubble, x: c.x, y: 0.05, z: c.z, spread: config.world.sand.padRadius * 0.7, color: P.bubble.color, strength: 0.8 }))
  }
  for (const c of clusters) out.push(makeEmitter({ kind: KIND.mote, x: c.x, y: c.y + 0.2, z: c.z, spread: config.crystals.spread + 0.3, color: c.color, size: 1 }))
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4
    out.push(makeEmitter({ kind: KIND.bubble, x: Math.cos(a) * 8, y: 0.05, z: Math.sin(a) * 8, spread: 3, color: P.bubble.color, strength: 0.9 }))
  }
  for (const p of ruins.pipes) out.push(makeEmitter({ kind: KIND.bubble, x: p.x + Math.cos(p.yaw) * p.rad, y: p.y + 0.1, z: p.z - Math.sin(p.yaw) * p.rad, spread: 0.12, color: P.bubble.color, strength: 1.2 }))
  return out
}
