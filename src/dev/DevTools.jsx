import config from '../game.config.js'
import { devState } from '../engine/env.js'
import { live } from '../engine/live.js'
import { getProgress } from '../progress/store.js'
import { fenceBlockers, outsideFences } from '../levels/gates/fences.js'
import { freeSpot } from '../sectors/jump.js'
import { allObstacles } from '../sectors/obstacles.js'
import { cheating, startCheat, stepDev, stopDev } from './devPlay.js'
import DevPanel from './DevPanel.jsx'
import PerfMeter from './PerfMeter.jsx'

// (Run 27) THE DEV CHUNK: everything only the dev switch shows (engine/env.js:
// Shift and ? three times), in its own file the build splits off, downloaded
// by a dynamic import the first time the switch turns on, so a player never
// downloads it. It is all HTML (and plain JS run on the frame loop): the
// world's programs are already built, so loading it compiles nothing.
//  • DevPanel (next step, play the whole game, the skips, the solves ...)
//  • PerfMeter (the frame meter's full view; F hides or shows it)
//  • CheatButton (a close view's "cheat": its machine's click script)
//  • devJump (the big map's exact jumps)
//  • its frame's work (devState.step: World.jsx's DevDriver calls it while the switch is on)
devState.step = stepDev
devState.stop = stopDev

export { DevPanel, PerfMeter }

// in every close view a small brass "cheat" button runs its machine's click script
export function CheatButton() {
  return (
    <button type="button" className="cheat-button" onPointerDown={(e) => e.stopPropagation()} onClick={() => !cheating() && live.reading && startCheat(live.reading.owner)}>
      cheat
    </button>
  )
}

// a click on the big map drops you on the exact spot under it, always facing
// north (pushed to the nearest free spot only if that is inside the Gate
// column, a machine or past the wall: sectors/jump.js; inside a shut wall's
// wedge: out past its gate spot instead)
const OBSTACLES = allObstacles()
export function devJump(p) {
  const q = getProgress()
  const o = outsideFences(q, p.x, p.z, config.dev.jumpClearance)
  const s = freeSpot(o.x, o.z, [...OBSTACLES, ...fenceBlockers(q)])
  live.teleport = { x: s.x, z: s.z, yaw: 0 }
}
