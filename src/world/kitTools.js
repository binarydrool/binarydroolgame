import { BRANCH_IDS } from '../beam/branch.js'
import { branchMachine } from '../levels/act2.js'
import { setAct2 } from '../progress/progress.js'
import { updateProgress } from '../progress/store.js'

// THE MACHINE KITS' SHARED TOOLS (Run 10's act2Kits.js, Run 11's act3Kits.js).
// one plain box a click is tested against: [w, h, d] at [x, y, z]
export const pick = (p, piece, w, h, d, x, y, z) => ({ pick: p, piece, w, h, d, x, y, z })
// a lever's box: it points out (+z) from its pivot
export const lever = (p, x, y, z, len, piece = p) => pick(p, piece, 0.12, 0.42, len + 0.1, x, y, z + (len + 0.1) / 2)
// the mirror's open angle in the scene (its world angle at turn 0 minus the scene's turn)
export const openAngle = (key, lay) => branchMachine.branch.cubes[key].angle0 - lay.turn
// a machine's setting saved (quietly: the machine already shows it)
export const save = (change) => updateProgress((p) => setAct2(p, change), true)
export const solvedIn = (p, key) => p.sectors[BRANCH_IDS[key]]?.state === 'solved'
