import { useEffect, useState } from 'react'
import { onFrame } from '../engine/loop.js'
import { endPlay, nextPlay, pausePlay, playText, playWhole, playing, speedPlay, devPlay } from './devPlay.js'
import { live } from '../engine/live.js'
import { sectorIdAt } from '../sectors/geometry.js'
import { CODEX_IDS, AFTER_PUZZLES, AIMED, machine, setLaser, setSettings, skipToLaser } from '../levels/act1.js'
import { REAL } from '../levels/shapes.js'
import { SPINE_IDS } from '../beam/spine.js'
import { addCodex, fillCradle, finishLayer, opensOf, replayFinale, setAct1, solveProcessor, unlockAll, unlockFly, unlockPowers, unlockRun } from '../progress/progress.js'
import { runStoneLayout, wingStoneLayout } from '../levels/powerLayout.js'
import config from '../game.config.js'
import { GATE_ID } from '../sectors/geometry.js'
import { getProgress, resetProgress, unveil, updateProgress, useProgress, veil } from '../progress/store.js'
import { nextStep, stepLabel } from './walkthrough.js'
import { doNextStep } from './nextStep.js'
import { branchMachine, branchOn, keyOfSector, skipToAct2, skipToAct4, skipToAct4End, skipToAct5, skipToGate, skipToRing2, solveLevel } from '../levels/act2.js'
import { FENCED, fenceAt, fenceClosed, fenceOfSector } from '../levels/gates/fences.js'
import { openFence } from '../progress/progress.js'
import { START } from '../sectors/start.js'

// (Run 27) the dev switch only (Shift ? ? ?: engine/env.js), in the dev chunk: a small panel to test with.
//  reset progress: a fresh game (Run 22: and you are set back at the start, near the far south wall)
//  solve this sector: the sector you stand in (the sectors it opens become new;
//  Run 27: beside a shut wall's gate machine, within dev.stoneReach: that gate)
//  unlock everything: every locked sector opens (nothing is marked solved)
//  skip to the laser: Act 1 solved up to the laser firing (the Switchboard,
//    A, B and C solved, the second byte matched; the machines as the first
//    puzzles left them: A at 11, B and C along their arrows)
//  fire the laser: the laser on (or off) whatever the progress says
//  aim the mirrors: A, B and C set to the solver's answers (the beam loops
//    home; held 9 s it locks), or back to where the first puzzles left them
//  skip to Act 2 (Run 10): Act 1 solved and the loop locked: the prism
//    rises and the branch fires toward Honeycomb
//  skip to Act 3 end (Run 11): everything through Mirror Rails solved
//    (Act 1, the loop, lessons 5 to 10): the branch reaches The Multiplier,
//    and all of Ring 2 (lessons 11 to 16) is left to play
//  skip to Act 4 (Run 12): everything through Ring Lock O solved (lessons 5
//    to 16, 3 gems): the branch reaches Doors, and all of Act 4 (lessons 17
//    to 22) is left to play
//  skip to Act 4 end (Run 13): everything through Full Adder solved
//    (lessons 5 to 22, 3 gems): the branch reaches The Cipher, and The
//    Cipher, Ring Lock V and Act 5's first three are left to play
//  skip to Act 5 (Run 14): everything through Addresses solved (lessons 5
//    to 27, 4 gems): the branch reaches Instructions, and the rest of Act
//    5 (Instructions, Loops, Choices, The Broken Program, Ring Lock E) is
//    left to play
//  skip to the Gate (Run 15): everything through Ring Lock E solved (7
//    gems): the branch lands in the Gate's receiver, the processor's
//    hologram rises at the Gate's foot and the cradle shows at the Pulley
//  replay the finale (Run 15): the cradle full, the processor solved, the
//    cube shut and spinning again: the word goes up again, the cube opens,
//    the jar sinks, and its note's close view plays the final shot again
//  unlock power ups (Run 16): Run and Fly (both stones done)
//  (Run 16: solve this sector next to the Run Stone or the Wing Stone, within
//  dev.stoneReach of it, does that stone: its power up unlocks)
//  (solve this sector on an Act 2, 3, 4 or 5 machine sets its real answer:
//  its mirror turns, or its door opens, and the branch reaches on to the
//  next sector; Run 15: in the Gate's area it solves the processor, and at
//  the Pulley, once the cradle shows, it sets every gem it lacks)
//  spider on / off (Run 22): the spider switched off (hidden) and on again, for testing (Run 24: a harmless spy)
//  play the whole game (Run 23): the whole game as a slide show from the first
//    step not done (dev/playthrough.js): a glide to each machine, its close
//    view, its own cheat, its completion, the light followed; pause / resume
//    (Run 25: only Esc or the button pauses), next, 1x 2x 4x, stop. The close views' "cheat"
//    button (App.jsx) runs one machine's cheat.
//  next step (Run 17): the whole game one click at a time (dev/walkthrough.js:
//    TEST_GUIDE.md section 3's 38 steps, then the Run Stone and the Wing
//    Stone): the first step the saved progress hasn't done, solved with its
//    real answer, standing you in front of its machine, facing it; its
//    label names the step the next click does ("all done" after the 40th)
// (Run 17) A click on the corner map opens the full map; a click on the
// full map drops you on the exact spot under it, facing north
// (sectors/jump.js). Esc frees the mouse to click it.
const NAME = { [SPINE_IDS.switchboard]: 'switchboard', [SPINE_IDS.A]: 'A', [SPINE_IDS.B]: 'B', [SPINE_IDS.C]: 'C' }

export default function DevPanel({ sectors }) {
  const [laser, setLaserShown] = useState(machine.devFire)
  const [aim, setAim] = useState(false)
  const [spider, setSpider] = useState(live.spiderOn) // (Run 22) the spider on or off (on by default everywhere)
  const progress = useProgress() // (Run 17: the next step's label follows the real progress: a reset, a skip, a solve)
  // (Run 23) "play the whole game": its label follows it (a few times a second); (Run 25) only Esc (or the pause button) pauses it: no other key
  const [play, setPlay] = useState('')
  useEffect(() => {
    let last = 0
    const off = onFrame((now) => {
      if (now - last < 250) return
      last = now
      const t = playText()
      setPlay((v) => (v === t ? v : t))
    })
    const key = (e) => {
      if (playing() && e.key === 'Escape') pausePlay(true)
    }
    window.addEventListener('keydown', key)
    return () => {
      off()
      window.removeEventListener('keydown', key)
    }
  }, [])
  const on = playing()
  const next = nextStep(progress)
  const solveHere = () => {
    // (Run 16) beside a power up's stone: that stone
    const near = (lay) => Math.hypot(live.x - lay.center.x, live.z - lay.center.z) < config.dev.stoneReach
    if (near(runStoneLayout())) return updateProgress(unlockRun)
    if (near(wingStoneLayout())) return updateProgress(unlockFly)
    // (Run 27) beside a shut wall's gate machine (within dev.stoneReach of it): that gate (you can never stand inside its wall)
    const p0 = getProgress()
    for (const k of FENCED) {
      const c = fenceAt(k).machine.center
      if (fenceClosed(p0, k) && Math.hypot(live.x - c.x, live.z - c.z) < config.dev.stoneReach) return updateProgress((p) => openFence(p, k))
    }
    const id = sectorIdAt(live.x, live.z)
    const s = sectors.find((x) => x.id === id)
    if (!s) return
    if (id === GATE_ID) {
      // (Run 15) the Gate's processor: its answer (the beam carries the word)
      if (p0.sectors[GATE_ID].state !== 'locked') updateProgress(solveProcessor)
      return
    }
    if (id === SPINE_IDS.A && p0.sectors[GATE_ID].state !== 'locked' && p0.gate.cradle < 7) {
      updateProgress(fillCradle) // (Run 15) the cradle at the Pulley: every gem set
      return
    }
    // (Run 20) a fenced sector whose gate is still shut: its gate machine first (the fence opens)
    const fk = fenceOfSector(id)
    if (fk && fenceClosed(p0, fk) && p0.sectors[id].state !== 'locked') return updateProgress((p) => openFence(p, fk))
    const key = keyOfSector(id)
    if (key) {
      // an Act 2 to 5 machine: its real answer; the next sector waits for the branch (if it fires)
      if (getProgress().sectors[id].state !== 'solved' && branchOn(branchMachine)) veil(opensOf(id))
      updateProgress((p) => solveLevel(p, key))
      return
    }
    updateProgress((p) => {
      let q = finishLayer(p, id, 'prove')
      if (REAL.has(s.level) && NAME[id]) q = addCodex(q, CODEX_IDS[NAME[id]])
      return q
    })
  }
  const fire = () => {
    machine.devFire = !machine.devFire
    setLaser(machine, machine.devFire || getProgress().act1.laser)
    setLaserShown(machine.devFire)
  }
  const aimMirrors = () => {
    if (machine.locked) return // (Run 19) the loop holds them: never off their aim once locked
    const next = !aim
    const s = next ? AIMED : AFTER_PUZZLES
    setSettings(machine, s, true)
    updateProgress((p) => setAct1(p, s))
    setAim(next)
  }
  const skip = () => {
    unveil()
    updateProgress(skipToLaser)
    setAim(false)
  }
  const skip2 = () => {
    unveil()
    updateProgress(skipToAct2)
    setAim(true)
  }
  const skip3 = () => {
    unveil()
    updateProgress(skipToRing2)
    setAim(true)
  }
  const skip4 = () => {
    unveil()
    updateProgress(skipToAct4)
    setAim(true)
  }
  const skip4End = () => {
    unveil()
    updateProgress(skipToAct4End)
    setAim(true)
  }
  const skip5 = () => {
    unveil()
    updateProgress(skipToAct5)
    setAim(true)
  }
  const skipGate = () => {
    unveil()
    updateProgress(skipToGate)
    setAim(true)
  }
  return (
    <div className="dev-panel" onPointerDown={(e) => e.stopPropagation()}>
      <b>dev</b>
      <button type="button" className="dev-next" onClick={doNextStep} disabled={!next}>
        next step
      </button>
      <span className="dev-step">{stepLabel(next)}</span>
      {/* (Run 23) the whole game as a slide show: every machine solved by its own cheat */}
      <button type="button" className="dev-next" onClick={() => (on ? pausePlay() : playWhole())}>
        {on ? (devPlay.play?.paused ? 'resume' : 'pause') : 'play the whole game'}
      </button>
      {on && (
        <span className="dev-play">
          <button type="button" onClick={nextPlay}>
            next
          </button>
          {config.dev.play.speeds.map((s) => (
            <button type="button" key={s} className={devPlay.play?.speed === s ? 'is-on' : ''} onClick={() => speedPlay(s)}>
              {s}x
            </button>
          ))}
          <button type="button" onClick={endPlay}>
            stop
          </button>
        </span>
      )}
      {play && <span className="dev-step">{play}</span>}
      <button type="button" onClick={() => (unveil(), resetProgress(), (live.teleport = { x: START.x, z: START.z, yaw: START.yaw }))}>
        reset progress
      </button>
      <button type="button" onClick={solveHere}>
        solve this sector
      </button>
      <button type="button" onClick={() => updateProgress(unlockAll)}>
        unlock everything
      </button>
      <button type="button" onClick={skip}>
        skip to the laser
      </button>
      <button type="button" onClick={skip2}>
        skip to Act 2
      </button>
      <button type="button" onClick={skip3}>
        skip to Act 3 end
      </button>
      <button type="button" onClick={skip4}>
        skip to Act 4
      </button>
      <button type="button" onClick={skip4End}>
        skip to Act 4 end
      </button>
      <button type="button" onClick={skip5}>
        skip to Act 5
      </button>
      <button type="button" onClick={skipGate}>
        skip to the Gate
      </button>
      <button type="button" onClick={() => updateProgress(unlockPowers)}>
        unlock power ups
      </button>
      <button type="button" onClick={() => updateProgress(replayFinale)}>
        replay the finale
      </button>
      <button type="button" onClick={() => setSpider((live.spiderOn = !live.spiderOn))}>
        {spider ? 'spider off' : 'spider on'}
      </button>
      <button type="button" onClick={fire}>
        {laser ? 'stop the dev laser' : 'fire the laser'}
      </button>
      <button type="button" onClick={aimMirrors}>
        {aim ? 'mirrors back to start' : 'aim the mirrors'}
      </button>
      <span>click the full map (M) to jump to that exact spot (facing north)</span>
    </div>
  )
}
