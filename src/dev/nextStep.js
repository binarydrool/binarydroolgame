import config from '../game.config.js'
import { live, setReading } from '../engine/live.js'
import { note } from '../engine/busy.js'
import { opensOf } from '../progress/progress.js'
import { getProgress, unveil, updateProgress, veil } from '../progress/store.js'
import { machine, syncMachine } from '../levels/act1.js'
import { branchMachine, branchOn, finishBranch, syncBranch } from '../levels/act2.js'
import { finalShot, finaleMachine, jarReading, shotOn, snapWon, startShot } from '../levels/finale.js'
import { BRANCH_IDS } from '../beam/branch.js'
import { sandAt } from '../world/drifts.js'
import { allObstacles } from '../sectors/obstacles.js'
import { nextStep, rideSpot, standFor } from './walkthrough.js'

// THE "NEXT STEP" BUTTON'S CLICK (Run 17, ?dev only), the 3D side of
// src/dev/walkthrough.js. A click's work, never a frame's:
//  1. a branch still growing toward its next receiver grows there at once
//     (its next frame lands: that sector's veil lifts, the landing cue)
//  2. the first step not done yet (from the real saved progress)
//  3. you stand in front of its machine, facing it (live.teleport, with
//     its yaw and pitch: the one exception to north facing jumps)
//  4. it is solved through the same code as "solve this sector" and the
//     skips; step 6 snaps the prism and the branch, step 37 fast forwards
//     the cube and the jar and opens the note's close view, step 38 plays
//     the final shot
// Returns the step it did (null: all done).

export function doNextStep() {
  const t0 = performance.now()
  // 1. the branch as it is about to be (the veil lifts when it lands next frame; and now, to be sure)
  finishBranch(branchMachine)
  unveil()
  const step = nextStep(getProgress())
  if (!step) return null
  const stand = standFor(step, allObstacles(), step.solve(getProgress())) // (Run 21: never inside a shut fence's wedge)
  const eyeY = sandAt(stand.x, stand.z) + config.player.eyeHeight
  // 2. the final shot: closing the jar's note's close view starts it from the camera (world/Finale.jsx)
  if (step.view === 'shot') {
    if (live.reading) setReading(null)
    if (!shotOn(finalShot)) {
      live.teleport = { x: stand.x, z: stand.z, yaw: stand.yaw, pitch: stand.pitch }
      startShot(finalShot, stand.x, eyeY, stand.z)
    }
    updateProgress(step.solve)
    note('dev: next step', performance.now() - t0)
    return step
  }
  // 3. you stand in front of it, facing it (out of any close view first)
  if (live.reading) setReading(null)
  live.teleport = { x: stand.x, z: stand.z, yaw: stand.yaw, pitch: stand.pitch }
  // 4. solved (a branch stop's next sector waits for the branch, as "solve this sector" does)
  if (step.key && branchOn(branchMachine)) veil(opensOf(BRANCH_IDS[step.key]))
  updateProgress(step.solve)
  const p = getProgress()
  if (step.view === 'snap') {
    // the loop locked at once: the machine red and held, the prism up, the branch at Honeycomb
    syncMachine(machine, p)
    syncBranch(branchMachine, p)
    finishBranch(branchMachine)
  } else if (step.view === 'ride') {
    // (Run 23) the tame spider waits in front of you
    live.spiderTo = rideSpot()
  } else if (step.view === 'note') {
    // the cube open and the jar on the sand at once, then its note's close
    // view, wherever you stand (Run 19: straight from levels/finale.js, so
    // it never waits on the scene)
    snapWon(finaleMachine)
    setReading(jarReading(performance.now()))
    if (typeof document !== 'undefined' && document.pointerLockElement) document.exitPointerLock?.()
  }
  note('dev: next step', performance.now() - t0)
  return step
}
