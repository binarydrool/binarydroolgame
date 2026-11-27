// THE HILLS' BEAM LEGS (Run 18), run by hand after a beam leg moves:
//   node tools/bake-terrain.mjs
// Writes src/world/terrainLegs.js: every leg the hills must stay low under
// (the held loop's, the branch's, the finale beam's level leg), as plain
// numbers. The height function (world/ground.js and the sand's shader)
// reads them from there, never from the beam code itself (the layouts stand
// pieces on the height function, and the beam's legs come from the
// layouts: reading them live would be a circle). test/run18.test.js checks
// the file still matches the live legs.
import fs from 'node:fs'
import path from 'node:path'
import { beamLegs } from '../src/beam/legs.js'
import { branchLegs } from '../src/beam/branch.js'
import { finaleGeometry } from '../src/levels/finale.js'

export function liveLegs() {
  const r = (v) => Math.round(v * 1e4) / 1e4
  const leg = (s) => [r(s.ax), r(s.az), r(s.bx), r(s.bz)]
  const g = finaleGeometry()
  return {
    loop: beamLegs().map(leg),
    branch: branchLegs().map(leg),
    finale: [[r(g.from.x), r(g.from.z), r(g.crown.x), r(g.crown.z)]],
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const L = liveLegs()
  const rows = (a) => a.map((s) => `  [${s.join(', ')}],`).join('\n')
  const out = `// THE HILLS' BEAM LEGS (Run 18): made by tools/bake-terrain.mjs (do not edit
// by hand; run it again after a beam leg moves: test/run18.test.js checks
// these still match the live legs). Each leg [ax, az, bx, bz] (meters).
// The hills stay low under them (world/ground.js capAt, config.world.sand.caps).
export const LOOP_LEGS = [
${rows(L.loop)}
]
export const BRANCH_LEGS = [
${rows(L.branch)}
]
export const FINALE_LEGS = [
${rows(L.finale)}
]
`
  fs.writeFileSync(path.join(import.meta.dirname, '../src/world/terrainLegs.js'), out)
  console.log(`terrainLegs.js: ${L.loop.length} loop legs, ${L.branch.length} branch legs, ${L.finale.length} finale leg`)
}
