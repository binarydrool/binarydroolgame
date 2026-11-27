import { ADD, JUMP, LOAD, argMax, lineOf, sameMoves, wheelLevel } from './program.js'

// LESSON 29, LOOPS (Run 14: sector 30, Ring 4 slice 6): a program that
// counts. A roll of only 4 lines, the opcodes punched: LOAD, ADD, ADD,
// JUMP. The target board carves an 8 step cycle (step digits 1 to 8, and
// a carved arrow from 8 back to 1): 0, 5, 4, 9, 8, D, C, 1, then 0 again.
// It completes when the run never ends and its first 32 moves are that
// cycle four times: LOAD 0, ADD 5, ADD F, JUMP 1 (the only one of 16 × 16
// × 16 × 5: tested); it shows complete the moment the bot comes round to
// step 1 again. Its top mirror, in a ring of small mirrors where a bead of
// light then runs round, turns.

export const LINES = 4
export const OPS = [LOAD, ADD, ADD, JUMP]
export const CYCLE = [0, 5, 4, 9, 8, 0xd, 0xc, 1] // the target board's carved cycle (step 1 on cell 0, ...)
export const MOVES = 32 // four times round
const HEX16 = Array.from({ length: 16 }, (_, i) => i)
const upTo = (m) => Array.from({ length: m + 1 }, (_, i) => i)
export const WHEELS = [0, 1, 2, 3].map((line) => ({ line, field: 'arg', faces: OPS[line] === JUMP ? upTo(argMax(JUMP, LINES)) : HEX16 }))
export const ANSWER = [0, 5, 0xf, 1]
const FOUR = [...CYCLE, ...CYCLE, ...CYCLE, ...CYCLE]
export const level = wheelLevel({
  base: OPS.map((op) => lineOf(op, 0)),
  wheels: WHEELS,
  check: (r) => !r.ended && !r.stung && sameMoves(r.moves, FOUR),
  done: (r) => r.at[CYCLE.length], // the beat the bot is back on step 1
  maxMoves: MOVES,
  maxBeats: 400,
})
export const GOAL = level.encode(level.facesOf(ANSWER))
export const START = 0
export const CODEX_ID = 'loops-counting'
export const CODEX = 'You just wrote a loop: a few lines run again and again, so a short program can count on forever.'
