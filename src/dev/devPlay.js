import { live } from '../engine/live.js'
import { createCheatRun, stepCheatRun } from './cheats.js'
import { createPlay, playLabel, skipPlay, startPlay, stepPlay, stopPlay } from './playthrough.js'
import { createBrowserEnv } from './playEnv.js'

// (Run 23) the dev tools' cheat button and "play the whole game": their one state,
// stepped every frame by World.jsx's DevDriver (on the frame loop's beat).
export const devPlay = { play: null, cheat: null }
const turn = (rad) => (live.turnBy += rad)
// the close view's cheat button: its machine's click script, from where it is now
export function startCheat(owner) {
  devPlay.cheat = createCheatRun(owner)
}
export const cheating = () => !!devPlay.cheat && !devPlay.cheat.done
// play the whole game (from the first step not done), pause / resume, next, a speed, stop
export function playWhole() {
  if (!devPlay.play) devPlay.play = createPlay(createBrowserEnv())
  startPlay(devPlay.play)
}
export const playing = () => !!devPlay.play && devPlay.play.on === 1
export function pausePlay(on = !devPlay.play?.paused) {
  if (!devPlay.play) return
  devPlay.play.paused = on ? 1 : 0
}
export function nextPlay() {
  if (devPlay.play?.on) skipPlay(devPlay.play)
}
export function speedPlay(s) {
  if (devPlay.play) devPlay.play.speed = s
}
export function endPlay() {
  if (devPlay.play) stopPlay(devPlay.play)
  live.lookAt.on = 0
}
export const playText = () => (devPlay.play ? playLabel(devPlay.play) : '')
// ONE FRAME (dt seconds)
export function stepDev(dt) {
  const c = devPlay.cheat
  if (c && !c.done) stepCheatRun(c, dt, devPlay.play?.on ? devPlay.play.speed : 1, turn)
  const P = devPlay.play
  if (P && P.on) {
    stepPlay(P, dt)
    if (!P.on) {
      live.lookAt.on = 0
    }
  }
}
// (Run 27) the dev switch turned off: whatever it runs stops (the cheat button's script, the whole game's play)
export function stopDev() {
  devPlay.cheat = null
  if (devPlay.play?.on) endPlay()
}
