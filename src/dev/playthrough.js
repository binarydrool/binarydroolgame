import config from '../game.config.js'
import { STEPS, nextStep, rideSpot } from './walkthrough.js'
import { createCheatRun, stepCheatRun } from './cheats.js'
import { BRANCH_IDS, STOPS, branchLayouts } from '../beam/branch.js'
import { fenceAt } from '../levels/gates/fences.js'
import { jarSpot } from '../levels/gateLayout.js'
import { SPINE_IDS } from '../beam/spine.js'
import { makeSectors } from '../sectors/sectors.js'
import { hangoutOf } from '../world/hangouts.js'

// (Run 23) PLAY THE WHOLE GAME (?dev), in plain JavaScript: a slide show
// of the whole game from the first step not done, every machine solved by
// its own cheat (dev/cheats.js: the real click handlers), at 1x, 2x or 4x.
// Each step is a short list of beats:
//  glide   a smooth flight arc there (rising play.rise, 2 to 4 s at 1x),
//          never a jump, landing on the step's front spot facing it
//  open    its close view (the scene's own: as a click on it does)
//  hold    on the unsolved machine (play.look), or on its solved state
//  cheat   its click script, a click every 0.45 s at 1x
//  until   its completion (the chime, the solved state), at most play.maxSolve
//  close   back out of the close view
//  follow  the light for a few seconds: the surge, the branch growing to its
//          next receiver, a wall draining, a Ring Lock's new bands on the column
// The loop's 9 s hold, the finale at real speed and both stones are shown; a
// little jester's step glides to him and clicks him; the ride climbs on the
// tame spider, rides a short loop and gets off. The spider is off until the
// last step. A beat that never completes falls back to the step's own solve
// (walkthrough.js: "next step"'s) and counts a miss.
// `env` is the world it plays in (the 3D side's, dev/playEnv.js, or the
// Node test's): progress(), stand(step, p), glide(stand, seconds), gliding(),
// ready(owner), open(owner), close(), cheat(owner), lookAt(x, y, z), turn(rad),
// collect(key), awake(), spider(on), spiderTo(x, z), mount(), ride(f, turn, fast),
// dismount(), jarLanded(), openNote(), solve(step).

const sectors = makeSectors()
const centerOf = (id) => sectors.find((s) => s.id === id).center
const RING_LOCKS = ['R', 'K', 'U', 'E']

export function createPlay(env) {
  return { env, on: 1, paused: 0, speed: 1, step: null, beats: [], b: 0, t: 0, run: null, misses: 0, done: 0, steps: 0, log: [], rideT: 0 }
}
// the next step's beats (from the progress: as "next step" works it out)
function beatsOf(step, P) {
  const C = config.dev.play
  const out = []
  const glide = (machine = step) => out.push({ k: 'glide', step: machine })
  const view = (owner, done) => {
    out.push({ k: 'ready', owner }, { k: 'open', owner }, { k: 'hold', s: C.look }, { k: 'cheat', owner }, { k: 'until', fn: done }, { k: 'hold', s: C.done }, { k: 'close' })
  }
  const follow = (x, y, z, s = 4) => out.push({ k: 'follow', x, y, z, s: Math.min(C.follow, s) })
  const done = (p) => step.done(p)
  if (step.n <= 4) {
    const owner = ['switchboard', 'pulley', 'turntable B', 'turntable C'][step.n - 1]
    glide()
    view(owner, done)
    const to = step.n === 1 ? centerOf(SPINE_IDS.A) : step.n === 2 ? centerOf(SPINE_IDS.B) : centerOf(SPINE_IDS.switchboard)
    follow(to.x, 2, to.z) // (the surge running to the sector it opens)
  } else if (step.n === 5) {
    glide()
    out.push({ k: 'until', fn: () => P.env.awake(), max: 20 })
    view('switchboard', done)
    follow(centerOf(SPINE_IDS.A).x, 2, centerOf(SPINE_IDS.A).z)
  } else if (step.n === 6) {
    // the aim: A's weights and dial, then the west and the east mirror, then back to watch the loop held 9 s
    for (const [n, owner] of [[2, 'pulley'], [3, 'turntable B'], [4, 'turntable C']]) {
      glide(STEPS[n - 1])
      out.push({ k: 'ready', owner }, { k: 'open', owner }, { k: 'hold', s: C.look * 0.5 }, { k: 'cheat', owner }, { k: 'hold', s: 1 }, { k: 'close' })
    }
    glide()
    out.push({ k: 'until', fn: done, max: 30 }, { k: 'hold', s: C.done })
    const h = branchLayouts().stops.H.center
    follow(h.x, 3, h.z, 6) // (the prism rising, the branch reaching Honeycomb)
  } else if (step.fence) {
    glide()
    view(`gate ${step.fence}`, done)
    const c = fenceAt(step.fence).center
    follow(c.x, 1, c.z) // (its wall draining into the sand)
  } else if (step.dwarf) {
    glide()
    out.push({ k: 'hold', s: 1 }, { k: 'do', fn: () => P.env.collect(step.dwarf) }, { k: 'until', fn: done, max: 10 }, { k: 'hold', s: C.done })
  } else if (step.key) {
    glide()
    view(`act2 ${step.key}`, done)
    if (RING_LOCKS.includes(step.key)) follow(0, 20 + 22 * RING_LOCKS.indexOf(step.key), 0, 6) // (its new byte of bands up the column)
    else {
      const i = STOPS.indexOf(step.key)
      const next = branchLayouts().stops[STOPS[i + 1]]
      if (next) follow(next.center.x, 3, next.center.z) // (the branch growing to its next receiver)
    }
  } else if (step.name === 'The gem cradle') {
    glide()
    view('gate cradle', done)
    follow(0, 30, 0, 5) // (the crown mirror riding up)
  } else if (step.name === 'The processor') {
    glide()
    view('gate processor', done)
  } else if (step.name === 'The word goes up') {
    // the finale at real speed: the beam, the word a beat a bit, the crown, the cube's petals, the jar sinking
    out.push({ k: 'follow', x: 0, y: 60, z: 0, s: 3, keep: 1 }, { k: 'until', fn: done, max: 90, real: 1 }, { k: 'hold', s: C.done })
  } else if (step.name === 'The final shot') {
    glide()
    const j = jarSpot()
    out.push({ k: 'follow', x: j.x, y: 0.5, z: j.z, s: 1.5 }, { k: 'until', fn: () => P.env.jarLanded(), max: 60, real: 1 }, { k: 'do', fn: () => P.env.openNote() }, { k: 'hold', s: C.noteHold, real: 1 }, { k: 'close' }, { k: 'until', fn: done, max: 60, real: 1 })
  } else if (step.name === 'The Run Stone') {
    glide()
    out.push({ k: 'ready', owner: 'run stone' }, { k: 'cheat', owner: 'run stone' }, { k: 'until', fn: done }, { k: 'hold', s: C.done })
  } else if (step.name === 'The Wing Stone') {
    glide()
    view('wing stone', done)
  } else if (step.ride) {
    const r = rideSpot()
    out.push({ k: 'do', fn: () => (P.env.spider(true), P.env.spiderTo(r.x, r.z)) }, { k: 'hold', s: 0.5 })
    glide()
    out.push({ k: 'hold', s: 1 }, { k: 'do', fn: () => P.env.mount() }, { k: 'ride', s: C.ride }, { k: 'do', fn: () => P.env.dismount() }, { k: 'until', fn: done, max: 10 }, { k: 'hold', s: C.done })
  } else {
    glide()
    out.push({ k: 'until', fn: done })
  }
  return out
}

// start (or after "next"): the first step not done, its beats
function begin(P) {
  const p = P.env.progress()
  const step = nextStep(p)
  P.step = step
  P.b = 0
  P.t = 0
  P.run = null
  if (!step) {
    P.done = 1
    P.on = 0
    P.env.spider(true)
    return
  }
  P.steps++
  P.beats = beatsOf(step, P)
}
export function startPlay(P) {
  P.on = 1
  P.paused = 0
  P.done = 0
  P.env.spider(false)
  begin(P)
}
// "next": the rest of this step skipped (solved by its own solve if it is not done yet), on to the next
export function skipPlay(P) {
  if (!P.step) return
  P.env.close()
  if (!P.step.done(P.env.progress())) P.env.solve(P.step)
  begin(P)
}
export function stopPlay(P) {
  P.on = 0
  P.env.close()
  P.env.spider(true)
}

// ONE FRAME (dt: real seconds)
export function stepPlay(P, dt) {
  if (!P.on || P.paused || !P.step) return
  const C = config.dev.play
  const e = P.env
  const beat = P.beats[P.b]
  if (!beat) {
    // its beats are over: done (or, if not, its own solve), then the next step
    if (!P.step.done(e.progress())) {
      P.misses++
      P.log.push(`missed: step ${P.step.n} ${P.step.name}`)
      e.solve(P.step)
    }
    begin(P)
    return
  }
  const d = dt * (beat.real ? 1 : P.speed)
  P.t += d
  const next = () => {
    P.b++
    P.t = 0
    P.run = null
  }
  switch (beat.k) {
    case 'glide': {
      if (P.t === d) {
        const s = e.stand(beat.step, e.progress())
        e.glide(s, P.speed)
      } else if (!e.gliding()) next()
      return
    }
    case 'ready':
      if (e.ready(beat.owner) || P.t > 10) next()
      return
    case 'open':
      e.open(beat.owner)
      next()
      return
    case 'hold':
      if (P.t >= beat.s) next()
      return
    case 'cheat': {
      if (!P.run) P.run = createCheatRun(beat.owner, e.cheat(beat.owner))
      stepCheatRun(P.run, dt, P.speed, (rad) => e.turn(rad))
      if (P.run.done) next()
      return
    }
    case 'until':
      if (beat.fn(e.progress()) || P.t > (beat.max ?? C.maxSolve)) next()
      return
    case 'close':
      e.close()
      next()
      return
    case 'follow':
      e.lookAt(beat.x, beat.y, beat.z)
      if (P.t >= beat.s) next()
      return
    case 'do':
      beat.fn()
      next()
      return
    case 'ride': {
      // a short loop on the tame spider: forward, turning gently, Shift for the second half
      P.rideT += d
      e.ride(1, 0.45, P.t > beat.s / 2 ? 1 : 0, d)
      if (P.t >= beat.s) {
        e.ride(0, 0, 0, d)
        next()
      }
      return
    }
    default:
      next()
  }
}
// the panel's label
export function playLabel(P) {
  if (P.done) return 'played to the end'
  if (!P.step) return ''
  return `${P.paused ? 'paused · ' : ''}step ${P.step.n} of ${STEPS.length}: ${P.step.name} · ${P.speed}x`
}
void BRANCH_IDS
void hangoutOf
