import config from '../game.config.js'
import { clack, click, success } from '../engine/sound.js'
import { BYTE, BYTE2, CODEX_ENTRY, CODEX_ENTRY2, flip, swingLever } from '../levels/switchboard.js'
import { CODEX_ENTRY as PULLEY_CODEX, GOAL, WEIGHTS, moveWeight, toggleWeight, totalOf } from '../levels/pulley.js'
import { flipDial } from '../levels/dial.js'
import { swingTo } from '../levels/levers.js'
import { AIMED, CODEX_IDS, machine, setSettings } from '../levels/act1.js'
import { ARROW_TURNS } from '../beam/spine.js'
import { addCodex, finishLayer, fireLaser, opensOf, setAct1 } from '../progress/progress.js'
import { getProgress, updateProgress, veil } from '../progress/store.js'

// (Run 23) ACT 1'S CLICK HANDLERS, in plain JavaScript: the Switchboard's
// levers, the Pulley's weights and dial levers, a turntable's dial levers.
// Their scenes (SwitchboardScene.jsx, PulleyScene.jsx, TurntableScene.jsx)
// call these on a click, the cheats (dev/cheats.js) call the very same
// ones, and the Node tests run them. Each takes its scene's context `c`:
// the refs it already keeps ({ current }) and its look objects, and
// `surge(name, ids)` (Surges.jsx startSurge: the scene hands it in).
// Their cheats' plans are here too (each from the machine's state now).

export const firstPhase = (ph) => ph === 'first' || ph === 'firstDone'

// THE SWITCHBOARD: c { game, look, phase (refs), f (its fx: now, lampAt, stepBackAt, surgeAt, landed), hasNext, id }
export function switchboardClick(c, k) {
  const V = config.switchboard.levers
  const B = config.switchboard
  const f = c.f
  const before = c.game.current
  const second = !firstPhase(c.phase.current)
  const r = flip(before, k, second ? BYTE2 : BYTE)
  if (r.state === before) return
  const now = f.now
  swingLever(c.look.current, k, r.state.switches[k], now)
  clack(V.clackVolume, V.flipSeconds)
  c.game.current = r.state
  if (!r.events.includes('match')) return
  // solved: it lands, the chime rises, the lamp turns green, the orb locks green
  const landed = now + V.flipSeconds
  c.look.current.lockAt = landed
  f.lampAt = landed
  success(B.chime, V.flipSeconds)
  if (B.stepBackAfterSolve > 0) f.stepBackAt = now + B.stepBackAfterSolve
  if (second) {
    // the second byte: the laser fires from the center light (Laser.jsx draws it)
    c.phase.current = 'secondDone'
    updateProgress((p) => addCodex(fireLaser(p), CODEX_ENTRY2))
    return
  }
  c.phase.current = 'firstDone'
  if (c.hasNext) {
    f.surgeAt = landed + B.surge.delay
    f.landed = false
    veil(opensOf(c.id)) // Sector A looks locked until the surge reaches it
  }
  updateProgress((p) => addCodex(finishLayer(p, c.id, 'prove'), CODEX_ENTRY))
}
// its cheat: every lever whose bit differs from the byte the orb shows (the first or, awake, the second)
export function switchboardPlan(c) {
  const g = c.game.current
  if (g.solved || c.phase.current === 'firstDone' || c.phase.current === 'secondDone') return []
  const byte = firstPhase(c.phase.current) ? BYTE : BYTE2
  const out = []
  for (let i = 0; i < 8; i++) if (g.switches[i] !== (byte[i] === '1')) out.push({ pick: i }) // (the byte is its bits as a string, left lever first)
  return out
}

// THE PULLEY: c { game, dial, look (refs), f (now, stepBackAt), id, surge }
const savePulley = (change) => {
  setSettings(machine, change)
  updateProgress((p) => setAct1(p, change), true) // (saved, without redrawing everything)
}
export function pulleyWeight(c, i) {
  const U = config.pulley
  const lk = c.look.current
  if (machine.locked) return click(config.loop.lockedClick) // the loop holds it: nothing moves
  const before = c.game.current
  const r = toggleWeight(before, i)
  if (r.state === before) return
  c.game.current = r.state
  const total = totalOf(r.state.hung)
  moveWeight(lk.pulley, i, r.state.hung[i], total)
  clack(U.clackVolume, U.moveSeconds * 0.9)
  savePulley({ weights: total })
  if (!r.events.includes('match')) return
  // solved: the chime, the codex, and surges to B and C (veiled until they land)
  success(config.switchboard.chime, U.moveSeconds + Math.abs(total - lk.pulley.shown) / U.riseSpeed)
  c.f.stepBackAt = c.f.now + U.stepBack
  const opens = opensOf(c.id)
  veil(opens)
  c.surge('A-B', [opens[0]])
  c.surge('A-C', [opens[1]])
  updateProgress((p) => addCodex(finishLayer(p, c.id, 'prove'), PULLEY_CODEX))
}
export function pulleyLever(c, i) {
  const D = config.dial
  const V = config.switchboard.levers
  const lk = c.look.current
  if (machine.locked) return click(config.loop.lockedClick)
  const r = flipDial(c.dial.current, i)
  c.dial.current = r.state
  swingTo(lk.levers, i, ((r.state.value >> (3 - i)) & 1) === 1)
  lk.turn.target = r.state.value
  clack(D.clackVolume, V.flipSeconds)
  savePulley({ turnA: r.state.value })
}
// its cheat: the puzzle's weights (11); once the laser fires and the loop is still to aim: A's aimed weights and dial
export function pulleyPlan(c) {
  if (machine.locked) return []
  const p = getProgress()
  const aim = p.act1.laser && !p.act1.loop
  const want = aim ? AIMED.weights : GOAL
  const out = []
  const hung = c.game.current.hung
  for (let i = 0; i < WEIGHTS.length; i++) if (hung[i] !== ((want & WEIGHTS[i]) !== 0)) out.push({ pick: { kind: 'w', i } })
  if (aim) for (let i = 0; i < 4; i++) if (((c.dial.current.value >> (3 - i)) & 1) !== ((AIMED.turnA >> (3 - i)) & 1)) out.push({ pick: { kind: 'l', i } })
  return out
}

// A TURNTABLE (B or C): c { dial, look (refs), f (now, stepBackAt), id, key ('turnB' | 'turnC'), which, other (the other turntable's id), surge }
export function turntableLever(c, i) {
  const D = config.dial
  const V = config.switchboard.levers
  const T = config.turntable
  const lk = c.look.current
  const f = c.f
  if (machine.locked) return click(config.loop.lockedClick) // the loop holds it: nothing moves
  const r = flipDial(c.dial.current, i)
  c.dial.current = r.state
  swingTo(lk.levers, i, ((r.state.value >> (3 - i)) & 1) === 1)
  lk.turn.target = r.state.value
  clack(D.clackVolume, V.flipSeconds)
  const change = { [c.key]: r.state.value }
  setSettings(machine, change)
  updateProgress((p) => setAct1(p, change), true)
  if (!r.events.includes('match')) return
  // solved: the chime, the codex; the second of B and C wakes the Switchboard (once the surge lands)
  success(config.switchboard.chime, config.turntable.turnSeconds)
  f.stepBackAt = f.now + T.stepBack
  const bothDone = getProgress().sectors[c.other].state === 'solved'
  if (bothDone) {
    veil(['wake'])
    c.surge(c.which === 'B' ? 'B-home' : 'C-home', ['wake'])
  }
  updateProgress((p) => addCodex(finishLayer(p, c.id, 'prove'), CODEX_IDS[c.which]))
}
// its cheat: its levers to the arrow's turn (the puzzle) or, with the laser firing and the loop still to aim, to its aimed turn
export function turntablePlan(c) {
  if (machine.locked) return []
  const p = getProgress()
  const want = p.act1.laser && !p.act1.loop ? AIMED[c.key] : ARROW_TURNS[c.which]
  const out = []
  for (let i = 0; i < 4; i++) if (((c.dial.current.value >> (3 - i)) & 1) !== ((want >> (3 - i)) & 1)) out.push({ pick: i })
  return out
}
