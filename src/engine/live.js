import { START } from '../sectors/start.js'

// Live, per-frame game state shared outside React (no re-renders): where
// you are and which way you face (written by Player.jsx, read by the maps
// about 15 times a second), and whether the full map is open.
export const live = {
  x: START.x, // meters (world x: east +) (Run 22: you start near the far south wall)
  z: START.z, // meters (world z: south +)
  yaw: START.yaw, // radians (0 = facing north, + = turned left)
  mapOpen: false,
  codexOpen: false, // (Run 16) the Codex (or its cheat sheet) is open: walking stops, the mouse is free
  sheetOpen: false, // (Run 16) ...its cheat sheet is open over it (Esc goes back to the Codex)
  power: { run: false, fly: false }, // (Run 16) the power ups (App.jsx copies them from the progress): Shift runs; Space flies, map flights
  flight: null, // (Run 16) a map flight under way (engine/fly.js createFlight), flown by Player.jsx
  alt: 0, // (Run 16) how high your feet are over the sand (meters: flying)
  lockMouse: null, // locks the mouse (set by Player.jsx; a click handler)
  near: null, // { full: [ids], cheap: [ids] }: the sectors near you (World → SectorLod, 4 times a second)
  started: false, // the black has begun to fade: you are in the world (App.jsx); walking and using things wait for it
  landing: { x: START.x, z: START.z }, // where you start (Player.jsx: sectors/start.js)
  teleport: null, // ?dev: { x, z, yaw, pitch? (degrees) } — Player.jsx moves you there on its next frame
  openNote: null, // (Run 17) opens the jar's note's close view (world/Finale.jsx sets it; ?dev's "next step" button calls it)
  blockers: [], // upright posts you can't walk through: { x, z, r, h } (meters)
  // the laser, for ?perf (world/Laser.jsx writes it from Act 1's machine,
  // levels/act1.js): on, where it ends, how long the loop has been held
  // (seconds) and whether it locked
  laser: { on: false, end: '', held: 0, locked: false, reaimed: 0 },
  // a close view (set with setReading, eased in by Player.jsx): a puzzle
  // machine's close view. { x, y, z (camera), lookX, lookY, lookZ, seconds
  // (the glide), free (the mouse is freed: click what you see), owner,
  // hint (what the note at the bottom says), since (performance.now() when
  // it began) }
  reading: null,
  shot: false, // (Run 15) the final shot is flying the camera
  // (Run 22) the spider, for ?perf (world/Spider.jsx writes it): its state, speed (m/s), how far from you (m), its sight (m), how often it caught you
  // (Run 23) and for the maps: where it is (x, z), its heading (yaw: 0 north, + turned left), shown (1: on and not hidden), tame (1); its lock (0 to 1: the screen's red glow), the lock's seconds
  spider: { state: 'roaming', speed: 0, dist: 0, sight: 0, catches: 0, x: 0, z: 0, yaw: 0, shown: 0, tame: 0, lock: 0, lockSeconds: 0 },
  spiderOn: true, // (Run 22) the dev panel's "spider on/off" (on by default everywhere)
  spiderAway: false, // (Run 22) the dev panel's reset: the spider far from the start (Spider.jsx clears it)
  spiderTo: null, // (Run 23) { x, z }: the walkthrough's ride step sets the (tame) spider down there (Spider.jsx clears it)
  spiderToMe: false, // (Run 23) the dev panel's "spider to me": it comes in 40 m from you, out of view, hunting (Spider.jsx clears it)
  // (Run 23) RIDING THE TAME SPIDER (Spider.jsx and Player.jsx share it): on (you are on it); your keys for it (f, b, l, r, fast:
  // 1 or 0) and where you look (yaw) from Player.jsx; where it is (x, z, y: the sand under it) and moving (1: faster than
  // spider.ride.stopped) from Spider.jsx; off: E asked to get off (Spider.jsx sets you down beside it)
  ride: { on: false, off: false, f: 0, b: 0, l: 0, r: 0, fast: 0, yaw: 0, x: 0, z: 0, y: 0, moving: 0 },
  // (Run 23) THE WALKTHROUGH'S CAMERA (dev/playEnv.js sets them, Player.jsx eases to them): lookAt { x, y, z, on } (follow the
  // light), turnBy (radians to turn this frame: the Run Stone's cheat), standOn(x, z) (onto a plate), rideAuto { on, f, turn, fast }
  lookAt: { x: 0, y: 0, z: 0, on: 0 },
  turnBy: 0,
  standOn: null,
  rideAuto: { on: 0, f: 0, turn: 0, fast: 0 },
  walkthrough: false, // (Run 23) the dev panel's "play the whole game" is running (dev/playthrough.js): the spider is off until its last step
}

// (Run 22) a life's events for the screen (world/Spider.jsx says; codex/Lives.jsx shows): 'hit' (a short red flash), 'dim' (all lost: the screen dims), 'back' (refilled at the start)
const lifeSubs = new Set()
export function lifeEvent(kind) {
  for (const f of lifeSubs) f(kind)
}
export function onLifeEvent(f) {
  lifeSubs.add(f)
  return () => lifeSubs.delete(f)
}

// Starts or ends a close view (null ends it); App.jsx listens to show the right hint.
const readingSubs = new Set()
export function setReading(r) {
  if (live.reading === r) return
  live.reading = r
  for (const f of readingSubs) f(r)
}
export function onReading(f) {
  readingSubs.add(f)
  return () => readingSubs.delete(f)
}

// (Run 15) The final shot is flying the camera (Player.jsx says when it
// starts and ends); App.jsx hides the corner map and the dot meanwhile.
const shotSubs = new Set()
export function setShotOn(on) {
  if (live.shot === on) return
  live.shot = on
  for (const f of shotSubs) f(on)
}
export function onShot(f) {
  shotSubs.add(f)
  return () => shotSubs.delete(f)
}
