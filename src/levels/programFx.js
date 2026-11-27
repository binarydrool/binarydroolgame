import config from '../game.config.js'
import { newPieces, newSelects } from './pieces.js'
import { END, SEL_DEMO, SEL_DEMO_POINTER, SEL_OPEN, SEL_POINTER, SEL_PUNCHED, SEL_REG, SEL_STATUS, SEL_STUNG, SEL_TRAIL, beatAt, createBoard, litOf, restartBoard, stepBoard, writeLines } from './program.js'

// THE PROGRAM MACHINES' LOOK (Run 14), in plain JavaScript (no garbage):
// Instructions, Loops, Choices and The Broken Program share it. It steps
// the main board's run (and a demo board's) with the Gate's beat, eases
// the wheels round to their faces and the bot from cell to cell, and
// writes the pieces and the selects (program.js SEL_*) for the pieces
// shader. spec (fixed for a machine): { n (lines), wheels ([{ piece, step
// (a 4 faced step wheel) }]), bot, cell (the board's cell, meters), demo
// ({ prog, n, bot, cell } or null), hornets ([{ piece, cell }]), mask
// (the hornets' cells), bellows, flywheel, piston, bead (Loops' bead of
// light, or −1), shutter (Choices' shutter, or −1), lift (how far it
// lifts) }. Set fx.now and fx.dt, then stepProgramFx(fx).

const TAU = Math.PI * 2
const faceStep = (w) => (w.step ? TAU / 4 : TAU / 16)

export function createProgramFx(spec, prog, faces) {
  const nw = spec.wheels.length
  const fx = {
    spec,
    piece: newPieces(),
    sel: newSelects(),
    prog: new Uint8Array(12),
    n: spec.n,
    board: createBoard(0),
    demo: spec.demo ? createBoard(config.program.demoKeep) : null,
    ang: new Float64Array(nw), // each wheel's angle shown...
    goal: new Float64Array(nw), // ...easing to this (it only ever turns on)
    face: new Int16Array(nw), // each wheel's face now (a hex wheel: its digit; a step wheel: its face)
    v: new Float64Array(4), // [0] solved (the bead runs), [1] how far the shutter is open (0..1), [2] the sting's red, [3] spare
    punched: 0, // the lines whose wheels are pinned (bit i)
    open: -1, // the open line (The Broken Program), or −1
    now: 0.5,
    dt: 0.5,
  }
  fx.now = 0
  fx.dt = 0
  setProgramFx(fx, prog, faces)
  return fx
}
// The program set from outside (a load, the dev panel): the wheels snap,
// the board clears and runs again on the next beat.
export function setProgramFx(fx, prog, faces) {
  for (let i = 0; i < fx.n; i++) fx.prog[i] = prog[i]
  writeLines(fx.sel, fx.prog, fx.n)
  const W = fx.spec.wheels
  for (let w = 0; w < W.length; w++) {
    fx.face[w] = faces[w]
    fx.goal[w] = faces[w] * faceStep(W[w])
    fx.ang[w] = fx.goal[w]
  }
  fx.board.beat = -1 // (restarted on its next frame)
}
// A wheel turned (on, to `face`; dir −1: back, Run 15) and the program is
// now `prog`: the board clears now and its run starts on the next beat.
export function turnProgramFx(fx, prog, w, face, dir = 1) {
  turnWheelFx(fx, w, face, dir)
  changeProgramFx(fx, prog)
}
// Wheel w turns (on, or back for dir −1) to `face` (the board is left as it is).
export function turnWheelFx(fx, w, face, dir = 1) {
  const W = fx.spec.wheels[w]
  const steps = W.step ? 4 : 16
  const d = dir < 0 ? (((fx.face[w] - face) % steps) + steps) % steps : (((face - fx.face[w]) % steps) + steps) % steps
  fx.face[w] = face
  fx.goal[w] += (dir < 0 ? -d : d) * faceStep(W)
}
// The program changed (a line opened or closed): the board clears, the run starts on the next beat.
export function changeProgramFx(fx, prog) {
  for (let i = 0; i < fx.n; i++) fx.prog[i] = prog[i]
  writeLines(fx.sel, fx.prog, fx.n)
  restartBoard(fx.board, beatAt(fx.now))
}

export function stepProgramFx(fx) {
  const S = fx.spec
  const A = config.act5
  const G = config.program
  const P = fx.piece
  const sel = fx.sel
  const dt = fx.dt
  const beat = Math.floor(fx.now / A.beat) // (beatAt, inline: no double crosses a call)
  // the boards' runs, a line a beat
  const b = fx.board
  b.v[4] = dt
  stepBoard(b, fx.prog, fx.n, S.mask, beat)
  const r = b.run
  sel[SEL_TRAIL] = litOf(b)
  sel[SEL_POINTER] = r.line
  sel[SEL_REG] = r.a
  sel[SEL_STATUS] = r.status
  sel[SEL_STUNG] = b.stung
  sel[SEL_PUNCHED] = fx.punched
  sel[SEL_OPEN] = fx.open
  let j = S.bot * 4
  P[j + 1] = b.v[0] * S.cell
  P[j + 2] = b.v[1] * S.cell
  P[j + 3] = G.botGlow[0] + (G.botGlow[1] - G.botGlow[0]) * b.v[2]
  if (fx.demo) {
    const d = fx.demo
    d.v[4] = dt
    stepBoard(d, S.demo.prog, S.demo.n, 0, beat)
    sel[SEL_DEMO] = litOf(d)
    sel[SEL_DEMO_POINTER] = d.run.line
    j = S.demo.bot * 4
    P[j + 1] = d.v[0] * S.demo.cell
    P[j + 2] = d.v[1] * S.demo.cell
    P[j + 3] = G.botGlow[0] + (G.botGlow[1] - G.botGlow[0]) * (d.run.status === END ? 1 : 0)
  }
  // the sting: the machine flushes red, the hornet it landed on shakes
  fx.v[2] = b.v[3] * G.red
  for (let h = 0; h < S.hornets.length; h++) {
    const q = S.hornets[h]
    P[q.piece * 4] = q.cell === b.stung ? Math.sin(fx.now * 70) * G.hornetBuzz * b.v[3] : 0
  }
  // the wheels ease round (on) to their faces
  const k = Math.min(1, (dt * 3) / Math.max(0.05, G.wheelSeconds))
  for (let w = 0; w < S.wheels.length; w++) {
    fx.ang[w] += (fx.goal[w] - fx.ang[w]) * k
    if (fx.goal[w] > 64 * TAU || fx.goal[w] < -64 * TAU) {
      // (keep the numbers small: whole turns off both)
      const k = fx.goal[w] > 0 ? 32 * TAU : -32 * TAU
      fx.goal[w] -= k
      fx.ang[w] -= k
    }
    P[S.wheels[w].piece * 4] = fx.ang[w] % TAU
  }
  // Loops' bead of light runs round its ring of mirrors once solved; Choices' shutter lifts
  if (S.bead >= 0) {
    P[S.bead * 4] = ((fx.now * Math.round(300 / Math.max(0.3, config.loops.mirrorRing.beadSeconds)) * TAU) / 300) % TAU
    P[S.bead * 4 + 3] = fx.v[0]
  }
  if (S.shutter >= 0) {
    const e = fx.v[1]
    P[S.shutter * 4 + 1] = e * e * (3 - 2 * e) * S.lift
  }
  // the engine hall: the bellows breathe, the flywheel turns, its piston rides the crank
  const br = 0.5 - 0.5 * Math.cos((fx.now / Math.max(0.5, A.bellowsSeconds)) * TAU)
  P[S.bellows * 4 + 1] = br * A.bellowsRise
  const fw = (fx.now * Math.round(A.flywheelTurns) * TAU) / 300
  P[S.flywheel * 4] = fw % TAU
  P[S.piston * 4 + 1] = Math.cos(fw) * A.pistonStroke
}
