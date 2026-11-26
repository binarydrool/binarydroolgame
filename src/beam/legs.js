import { createTrace, traceBeam } from './beam.js'
import { applySettings, makeSpine } from './spine.js'
import { AFTER_PUZZLES, AIMED } from '../levels/act1.js'
import { branchLegs } from './branch.js'

// THE BEAM'S LEGS (Run 9), for keeping the world's furniture out of the
// laser's way: every straight piece the Act 1 beam runs along, as the first
// puzzles leave it (the Switchboard straight through the Gate to the
// Pulley's backstop) and fully aimed (A → B → C → home). Plain JS.
// Each leg: { ax, az, bx, bz, y } (meters).
export function beamLegs(spine = makeSpine()) {
  const tr = createTrace(8)
  const legs = []
  for (const s of [AFTER_PUZZLES, AIMED]) {
    applySettings(spine, s)
    traceBeam(spine.world, spine.laser, tr)
    for (let i = 0; i < tr.n; i++) {
      const g = tr.segs[i]
      legs.push({ ax: g.ax, az: g.az, bx: g.bx, bz: g.bz, y: tr.y })
    }
  }
  return legs
}

// Every beam's legs (Run 10): Act 1's and the branch's (all of it open),
// for keeping the crystals out of every beam's way.
export function allBeamLegs() {
  return [...beamLegs(), ...branchLegs()]
}

// Meters from (x, z) to the nearest leg (on the sand's map).
export function legDistance(legs, x, z) {
  let best = Infinity
  for (const s of legs) {
    const vx = s.bx - s.ax
    const vz = s.bz - s.az
    const t = Math.max(0, Math.min(1, ((x - s.ax) * vx + (z - s.az) * vz) / (vx * vx + vz * vz || 1)))
    best = Math.min(best, Math.hypot(x - (s.ax + vx * t), z - (s.az + vz * t)))
  }
  return best
}
