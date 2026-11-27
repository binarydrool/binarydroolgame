import { ADD, JUMP, JZ, LOAD, argMax, lineOf, maskOf, wheelLevel } from './program.js'

// LESSON 30, CHOICES (Run 14: sector 31, Ring 4 slice 7): jump if zero
// walks the bot through the hornet maze. A demo plinth runs 13 2F 44 31
// forever: the bot counts down 3, 2, 1, 0 and the jump if zero line lets
// it out (cell 0 flashes, it rests, it runs again). The main roll has 5
// lines: line 0 punched LOAD F; then ADD, ADD, jump if zero and JUMP, the
// player setting their numbers. The ADD wheels are step wheels with only 4
// faces, 1, 4, C and F (a carved arrow under each: right, down, up,
// left). The nest is cell 0; brass clockwork hornets sit on cells 2, 3,
// 4, 8, 9, D and E (a run that lands on one stops red). It completes when
// a run ends with the bot on 0 and no sting: ADD C, ADD F, jump if zero to
// 5 (the end stop), JUMP 1 (the path F, B, A, 6, 5, 1, 0; the only one of
// 4 × 4 × 6 × 6: tested). A blocker: a great iron shutter stands in the
// branch, its glass eye red, until solved; then it lifts. 1 gem.

export const LINES = 5
export const OPS = [LOAD, ADD, ADD, JZ, JUMP]
export const STEPS = [1, 4, 0xc, 0xf] // a step wheel's 4 faces (right, down, up, left)
export const NEST = 0
export const HORNET_CELLS = [2, 3, 4, 8, 9, 0xd, 0xe]
export const HORNETS = maskOf(HORNET_CELLS)
export const DEMO = Uint8Array.from([0x13, 0x2f, 0x44, 0x31]) // the demo plinth's program
const upTo = (m) => Array.from({ length: m + 1 }, (_, i) => i)
export const WHEELS = [
  { line: 1, field: 'arg', faces: STEPS, step: true },
  { line: 2, field: 'arg', faces: STEPS, step: true },
  { line: 3, field: 'arg', faces: upTo(argMax(JZ, LINES)) },
  { line: 4, field: 'arg', faces: upTo(argMax(JUMP, LINES)) },
]
export const ANSWER = [0xc, 0xf, 5, 1]
export const PATH = [0xf, 0xb, 0xa, 6, 5, 1, 0] // the answer's moves
export const level = wheelLevel({
  base: [lineOf(LOAD, 0xf), lineOf(ADD, STEPS[0]), lineOf(ADD, STEPS[0]), lineOf(JZ, 0), lineOf(JUMP, 0)],
  wheels: WHEELS,
  hornets: HORNETS,
  check: (r) => r.ended && !r.stung && r.cell === NEST && r.a === 0,
  done: (r) => r.beats,
  maxMoves: 64,
  maxBeats: 200,
})
export const GOAL = level.encode(level.facesOf(ANSWER))
export const START = 0
export const CODEX_ID = 'choices-jump-if-zero'
export const CODEX = 'You just made a choice: jump if zero lets a program stop when it gets there.'
