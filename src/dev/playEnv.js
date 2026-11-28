import config from '../game.config.js'
import { live, setReading } from '../engine/live.js'
import { createFlight } from '../engine/fly.js'
import { finaleMachine } from '../levels/finale.js'
import { getProgress, getVeiled, updateProgress } from '../progress/store.js'
import { allObstacles } from '../sectors/obstacles.js'
import { cheatOf } from './cheats.js'
import { standFor } from './walkthrough.js'

// (Run 23) THE 3D SIDE'S WORLD FOR "PLAY THE WHOLE GAME" (?dev): how
// dev/playthrough.js moves you and works the machines in the real game.
// A glide is a map flight (engine/fly.js createFlight: round the column,
// rising play.rise, 2 to 4 s at 1x) that turns you to face the machine as
// you go (Player.jsx); a close view opens as a click on the machine does
// (its scene's cheat entry: open); its cheat is its scene's own click; the
// light is followed by easing the camera (live.lookAt); a little jester and
// the spider are clicked through their own use.
const DEG = Math.PI / 180
export function createBrowserEnv() {
  const C = config.dev.play
  const obs = allObstacles()
  return {
    progress: getProgress,
    stand: (step, p) => standFor(step, obs, p),
    glide: (s, speed) => {
      if (live.reading) setReading(null)
      live.lookAt.on = 0
      const f = createFlight(live.x, live.z, live.alt, s.x, s.z)
      f.peak = C.rise
      f.seconds = Math.max(C.glide[0], Math.min(C.glide[1], f.length / C.glideSpeed)) / speed
      f.turn = 1
      f.yaw0 = live.yaw
      f.yaw1 = s.yaw
      f.pitch0 = 0
      f.pitch1 = (s.pitch ?? 0) * DEG
      live.flight = f
    },
    gliding: () => !!live.flight,
    ready: (owner) => {
      const e = cheatOf(owner)
      return !!e && (!e.ready || e.ready())
    },
    open: (owner) => {
      live.lookAt.on = 0
      cheatOf(owner)?.open?.()
    },
    close: () => {
      live.lookAt.on = 0
      if (live.reading) setReading(null)
    },
    cheat: cheatOf,
    lookAt: (x, y, z) => {
      const L = live.lookAt
      L.x = x
      L.y = y
      L.z = z
      L.on = 1
    },
    turn: (rad) => (live.turnBy += rad),
    collect: (key) => cheatOf(`dwarf ${key}`)?.use(0),
    awake: () => !getVeiled().includes('wake'),
    spider: (on) => (live.walkthrough = !on),
    spiderTo: (x, z) => (live.spiderTo = { x, z }),
    mount: () => cheatOf('spider')?.use(0),
    ride: (f, turn, fast) => {
      const A = live.rideAuto
      A.on = f || turn ? 1 : 0
      A.f = f
      A.turn = turn
      A.fast = fast
    },
    dismount: () => {
      live.rideAuto.on = 0
      if (live.ride.on) live.ride.off = true
    },
    jarLanded: () => finaleMachine.landed,
    openNote: () => live.openNote?.(),
    solve: (step) => updateProgress(step.solve),
  }
}
