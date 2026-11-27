import { ADD, JUMP, LOAD, argMax, lineOf, sameMoves, wheelLevel } from './program.js'

// LESSON 28, INSTRUCTIONS (Run 14: sector 28, Ring 4 slice 4): hex
// opcodes move a little pixel bot (the program engine, program.js). A demo
// plinth runs a fixed program on a small board forever: 10 21 24 31 (LOAD
// 0, ADD 1, ADD 4, JUMP 1: the bot staircases, its pointer shows each
// line). The main roll has 6 lines, their opcodes punched: LOAD, ADD,
// ADD, JUMP, ADD, ADD; line 4's number is punched too, 8 (a trap: JUMP 4
// would run it). The player sets the other numbers. The target board
// carves the path as step digits: 1 on cell 9, 2 on 8, 3 on 4, 4 on 5. It
// completes when the run's moves are exactly 9, 8, 4, 5 and it ends:
// LOAD 9, ADD F, ADD C, JUMP 5, (ADD 8), ADD 1 (the only one of all 16 ×
// 16 × 16 × 7 × 16 settings: tested). Its top mirror then turns.

export const LINES = 6
export const OPS = [LOAD, ADD, ADD, JUMP, ADD, ADD]
export const TRAP = 8 // line 4's punched number
export const STEPS = [9, 8, 4, 5] // the target board's carved path (step 1 on cell 9, ...)
export const DEMO = Uint8Array.from([0x10, 0x21, 0x24, 0x31]) // the demo plinth's program
const HEX16 = Array.from({ length: 16 }, (_, i) => i)
const upTo = (m) => Array.from({ length: m + 1 }, (_, i) => i)
// the open wheels: the numbers of lines 0, 1, 2, 3 (a jump: 0 to the end stop, 6) and 5
export const WHEELS = [0, 1, 2, 3, 5].map((line) => ({ line, field: 'arg', faces: OPS[line] === JUMP ? upTo(argMax(JUMP, LINES)) : HEX16 }))
export const ANSWER = [9, 0xf, 0xc, 5, 1] // the answer's numbers, wheel by wheel
export const level = wheelLevel({
  base: OPS.map((op, i) => lineOf(op, i === 4 ? TRAP : 0)),
  wheels: WHEELS,
  check: (r) => r.ended && !r.stung && sameMoves(r.moves, STEPS),
  done: (r) => r.beats, // it shows complete the beat its run ends
  maxMoves: STEPS.length + 1,
  maxBeats: 64,
})
export const GOAL = level.encode(level.facesOf(ANSWER)) // the saved answer
export const START = 0
export const CODEX_ID = 'instructions-opcodes'
export const CODEX = 'You just ran a program: each line is one byte, a hex opcode and the number it works on.'
