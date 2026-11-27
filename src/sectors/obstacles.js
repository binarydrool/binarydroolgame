import { makeSectors } from './sectors.js'
import { jumpObstacles } from './jump.js'
import { FURNITURE_BLOCKERS } from '../world/furniture.js'
import { installBlockers } from '../world/installs.js'
import { hangoutBlockers } from '../world/hangouts.js'

// (Run 17) THE ONE LIST of what a jump, a map flight or the "next step"
// button never stands you in: the Gate column, every machine (jump.js
// jumpObstacles) and the Gate's furniture; (Run 20) the light installations. Worked out once (nothing moves).
// Plain JavaScript (furniture.js is too): App.jsx, the dev panel and the
// Node tests share it.
let list = null
export function allObstacles() {
  if (!list) list = [...jumpObstacles(makeSectors(), FURNITURE_BLOCKERS), ...installBlockers(), ...hangoutBlockers()] // (Run 20: and the light installations: soft keep outs; Run 23: the little jesters at their hangouts)
  return list
}
