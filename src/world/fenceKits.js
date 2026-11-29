import { BoxGeometry } from 'three'
import config from '../game.config.js'
import { clack, click } from '../engine/sound.js'
import { openFence, setFence } from '../progress/progress.js'
import { getProgress, updateProgress } from '../progress/store.js'
import { FENCED, fenceAt } from '../levels/gates/fences.js'
import { PUZZLES, clickGate, settingsCount } from '../levels/gates/index.js'
import { createGateLook, setGateReading, stepGateLook } from '../levels/gates/look.js'
import { decode, encode } from '../levels/gates/circuit.js'
import { newPieces, newSelects } from '../levels/pieces.js'
import { buildCircuit } from './circuitParts.js'
import { needle } from './motion.js'

// (Run 20) THE SECTOR GATES' MACHINES, one kit each, for FinaleScene.jsx
// (like the power ups' stones, powerKits.js): where it stands (beside its
// fence's arch: levels/gates/fences.js), its one merged geometry, the boxes
// a click is tested against (every one at least circuit.hit), its close
// view and its rule (levels/gates/), started from the save. It shows with
// its fence (always), and can be used once its sector has opened; solved,
// its fence opens for good (progress.js openFence: its Codex line too).
//  click(control)  a knife switch, plug or lever flips; a drum turns a face (a right click: back)
//  tick()          (every frame, drawn or not) Light Jars' burnt fuse clacks its plug back out; Loops' jar
//                  must blink in time with the Gate's beat lamp once its drums are right
//  poll()          'match' once

const aimBox = (w, h, d, x, y, z) => new BoxGeometry(w, h, d).translate(x, y, z)
const poseOf = (lay, V) => () => {
  const cam = lay.toWorld(V.x, V.distance)
  const to = lay.toWorld(V.x, 0)
  return { x: cam.x, y: lay.center.y + V.height, z: cam.z, lookX: to.x, lookY: lay.center.y + V.lookHeight, lookZ: to.z, seconds: V.seconds }
}
const HINTS = { switch: 'click a knife switch', plug: 'click a plug', lever: 'click a lever', cells: 'click a lever', tiny: 'click a lever, the plug or the switch', drum: 'click a drum to turn it (right click: back)', diode: 'click a glass diode to flip it' }

function gateMachine(key) {
  const fc = fenceAt(key)
  const lay = fc.machine
  const P = PUZZLES[key]
  const C = config.circuit
  const k = { key: `fence:${key}`, fence: key, owner: `gate ${key}`, lay, origin: lay.center, hint: HINTS[P.KINDS[0]] ?? 'click a part', lit: [C.lit[fc.act], C.litGlow], height: C.board.y + C.board.height + 0.2, backs: P.KINDS.includes('drum'), pending: '' }
  const built = buildCircuit(key, lay)
  k.geo = built.geo
  // the boxes in control order first (a pick's value is its control: kit.picks[control] is its own box), then any more
  const firsts = P.CONTROLS.map((_, c) => built.picks.find((p) => p.pick === c))
  k.picks = [...firsts, ...built.picks.filter((p) => !firsts.includes(p))]
  const top = C.board.y + C.board.height + 0.25
  k.aim = aimBox(C.base.width + 0.1, top, C.base.depth + 0.3, 0, top / 2, 0)
  k.pose = poseOf(lay, C.view)
  k.near = lay.center
  k.motion = (m) => {
    needle(m, 0)
    needle(m, 1)
  }
  k.shows = () => true // (it stands with its fence, always)
  k.solid = () => true
  k.usable = () => getProgress().sectors[fc.id].state !== 'locked' && !getProgress().fences[key].open // (Run 20: its sector open, its gate shut)
  // (Run 31) its turn not come yet (the beam has not reached its sector): still aimed at, a click shows the "not yet" card
  k.waiting = () => getProgress().sectors[fc.id].state === 'locked' && !getProgress().fences[key].open
  k.start = (p) => {
    k.piece = newPieces()
    k.sel = newSelects()
    k.look = createGateLook(key, k.piece)
    k.open = p.fences[key].open
    k.set = p.fences[key].set
    k.right = P.read(k.set).right
    k.since = -1
    setGateReading(k.look, k.set, true)
  }
  k.sync = (p) => {
    const f = p.fences[key]
    if (f.open !== k.open || f.set !== k.set) {
      k.open = f.open
      k.set = f.set
      k.right = P.read(k.set).right
      setGateReading(k.look, k.set, false)
    }
  }
  k.click = (control, now, dir = 1) => {
    if (k.open || !k.usable()) return ''
    const c = Math.max(0, Math.min(P.CONTROLS.length - 1, control))
    const next = clickGate(key, k.set, c, P.KINDS[c] === 'drum' ? dir : 1)
    if (next === k.set) return ''
    k.set = next
    const r = setGateReading(k.look, next)
    k.look.now = now
    clack(config.switchboard.levers.clackVolume * 0.45, 0.06)
    if (r.burn) {
      k.look.burnAt = now // (the fuse burns: its plug clacks back out after a moment)
      click(0.25)
    }
    if (r.jam) {
      k.look.jamAt = now // (too strong a pull: the latch rattles, jammed)
      clack(0.15, 0.02, 3)
    }
    updateProgress((q) => setFence(q, key, next), true)
    k.right = r.right
    k.since = k.look.dumps
    if (r.right && key !== 'Lp') return 'match'
    return 'move'
  }
  // every frame, drawn or not
  k.tick = () => {
    const L = k.look
    const now = k.t[0]
    if (k.open) return
    // Light Jars: a burnt fuse's plug clacks back out
    if (L.burn && now - L.burnAt > C.fuseSeconds) {
      const st = decode(P.CONTROLS, k.set)
      st[1] = 0
      const next = encode(P.CONTROLS, st)
      k.set = next
      setGateReading(L, next)
      clack(0.3, 0.02)
      updateProgress((q) => setFence(q, key, next), true)
    }
    // Loops: right, it completes once its jar has blinked in time with the beat lamp (the next dump)
    if (key === 'Lp' && k.right && L.dumps > k.since) k.pending = 'match'
  }
  k.poll = () => {
    const r = k.pending
    k.pending = ''
    return r
  }
  k.solve = () => updateProgress((q) => openFence(q, key))
  // (Run 23) its cheat: the fewest clicks from its setting now to its answer (a search over every setting by its own
  // click rule; never through a setting that burns its fuse), then (Loops' gate) wait for the jar's blink on the beat
  k.cheat = () => gatePlan(key, k.set)
  k.frame = (now, dt, m) => {
    const L = k.look
    L.now = now
    L.dt = dt
    stepGateLook(L)
    m.target[0] = L.needle[0]
    m.target[1] = L.needle[1]
  }
  k.note = 'world: sector gates'
  return k
}
export const FENCE_KITS = Object.fromEntries(FENCED.map((key) => [`fence:${key}`, () => gateMachine(key)]))

// (Run 23) the clicks from setting v to gate `key`'s answer: a breadth first search over its settings (a few hundred at most)
export function gatePlan(key, v) {
  const P = PUZZLES[key]
  const n = settingsCount(key)
  const from = new Int32Array(n).fill(-2)
  const how = new Int32Array(n)
  from[v] = -1
  const queue = [v]
  for (let q = 0; q < queue.length && from[P.ANSWER] === -2; q++) {
    const at = queue[q]
    for (let c = 0; c < P.CONTROLS.length; c++) {
      for (const dir of P.KINDS[c] === 'drum' ? [1, -1] : [1]) {
        const next = clickGate(key, at, c, dir)
        if (next === at || from[next] !== -2 || P.read(next).burn) continue
        from[next] = at
        how[next] = dir > 0 ? c + 1 : -(c + 1)
        queue.push(next)
      }
    }
  }
  const out = []
  for (let at = P.ANSWER; from[at] >= 0 || (from[at] === -1 && at !== v); at = from[at]) {
    if (from[at] === -1) break
    const h = how[at]
    out.unshift({ pick: Math.abs(h) - 1, dir: h > 0 ? 1 : -1 })
  }
  return out
}
