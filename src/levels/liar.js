import config from '../game.config.js'
import { newPieces } from './pieces.js'

// LESSON 6, THE LIAR (sector 3, Ring 1 slice 3): parity. A 4 by 4 grid of
// carved stone shutters stands in the branch's path, each lit (1) or dark
// (0), with one carved parity stone at the end of each row and at the foot
// of each column (fixed, never clickable). Three small example grids on
// plinths nearby always have an even number of lit stones in every row and
// column counting their parity stone, and glow content. In the main grid
// exactly one data stone lies (it was flipped), so one row and one column
// are odd. The player gets ONE flip: flip the liar and every row and
// column is even: it completes, and the shutters slide down so the branch
// passes. A wrong flip makes it worse; after a moment it clacks back (no
// game over). Plain JavaScript: the Node tests try all 16 flips.
//
// A grid is a 16 bit number: bit (row × 4 + col) is that stone (1 = lit).

export const SIZE = 4
export const CODEX_ID = 'liar-parity'
export const CODEX = 'You just used parity: an extra bit that tells you when one bit has lied.'

const toBits = (rows) => rows.flat().reduce((v, b, i) => v | (b << i), 0)
export const stone = (grid, row, col) => (grid >> (row * SIZE + col)) & 1
export const rowParity = (grid, r) => stone(grid, r, 0) ^ stone(grid, r, 1) ^ stone(grid, r, 2) ^ stone(grid, r, 3)
export const colParity = (grid, c) => stone(grid, 0, c) ^ stone(grid, 1, c) ^ stone(grid, 2, c) ^ stone(grid, 3, c)
// the parity stones that make a grid's every row and column even
export const parityOf = (grid) => ({ rows: [0, 1, 2, 3].map((r) => rowParity(grid, r)), cols: [0, 1, 2, 3].map((c) => colParity(grid, c)) })

// The true message, and the one stone that lies (row 1, column 2).
export const TRUTH = toBits([
  [1, 0, 1, 1],
  [0, 1, 1, 0],
  [1, 1, 0, 1],
  [0, 0, 1, 0],
])
export const LIAR = { row: 1, col: 2 }
export const LIAR_INDEX = LIAR.row * SIZE + LIAR.col
// the fixed parity stones (carved for the true message)
export const PARITY = parityOf(TRUTH)
// what the grid shows at the start: the truth with the liar flipped
export const START = TRUTH ^ (1 << LIAR_INDEX)

// The three example grids (each with its own parity stones: all even).
export const EXAMPLES = [
  [[1, 1, 0, 0], [0, 1, 0, 1], [1, 0, 0, 0], [0, 0, 1, 1]],
  [[0, 1, 1, 1], [1, 0, 0, 1], [0, 0, 0, 0], [1, 1, 0, 1]],
  [[1, 0, 0, 1], [1, 1, 1, 1], [0, 1, 0, 0], [0, 0, 1, 0]],
].map((rows) => {
  const grid = toBits(rows)
  return { grid, parity: parityOf(grid) }
})

// Every row and column even, counting the parity stones?
export function isEven(grid, parity = PARITY) {
  for (let i = 0; i < SIZE; i++) if ((rowParity(grid, i) ^ parity.rows[i]) !== 0 || (colParity(grid, i) ^ parity.cols[i]) !== 0) return false
  return true
}
// The rows and columns that are odd (for the tests).
export function oddLines(grid, parity = PARITY) {
  const rows = []
  const cols = []
  for (let i = 0; i < SIZE; i++) {
    if (rowParity(grid, i) !== parity.rows[i]) rows.push(i)
    if (colParity(grid, i) !== parity.cols[i]) cols.push(i)
  }
  return { rows, cols }
}

// The puzzle: { grid, solved, wrong (the stone flipped wrongly, −1: none), backAt (seconds) }.
// Changed in place (a flip is an event, the clack back a frame's check).
export function createLiar(solved = false) {
  const s = { grid: solved ? TRUTH : START, solved, wrong: -1, backAt: 0.5 }
  s.backAt = 0
  return s
}
// Flip stone i (row × 4 + col) at time `now`. Returns 'match' (it solved
// it), 'wrong' (it made it worse: it clacks back soon), 'flip' or ''
// (ignored: solved, or a wrong flip still waiting to clack back).
export function flipLiar(s, i, now) {
  if (s.solved || s.wrong >= 0 || !Number.isInteger(i) || i < 0 || i >= SIZE * SIZE) return ''
  s.grid ^= 1 << i
  if (isEven(s.grid)) {
    s.solved = true
    return 'match'
  }
  s.wrong = i
  s.backAt = now + config.liar.backSeconds
  return 'wrong'
}
// A frame: a wrong flip clacks back once its moment is up. Returns true the frame it does.
export function stepLiar(s, now) {
  if (s.wrong < 0 || now < s.backAt) return false
  s.grid ^= 1 << s.wrong
  s.wrong = -1
  return true
}

// THE LOOK (no garbage): each stone turns over (lit face, dark face) when
// flipped, and once solved the whole grid slides down into its sill (as far
// as fx.slide says, 0..1: the branch machine eases it, levels/act2.js, so
// the branch passes the moment the grid is down). piece i (0..15): stone i
// (angle: 0 shows its lit face, π its dark face; slide: the grid's slide
// down); piece 16: the frame and the parity stones (slide). Set fx.dt and
// fx.slide, then stepLiarFx(fx, s).
export const PIECE_FRAME = SIZE * SIZE
export function createLiarFx(s) {
  const fx = { piece: newPieces(), shown: new Float64Array(SIZE * SIZE), slide: s.solved ? 1 : 0.5, now: 0.5, dt: 0.5 }
  if (!s.solved) fx.slide = 0
  for (let i = 0; i < SIZE * SIZE; i++) fx.shown[i] = (s.grid >> i) & 1 ? 0 : Math.PI
  fx.now = 0
  fx.dt = 0
  return fx
}
export function stepLiarFx(fx, s) {
  const k = Math.min(1, (fx.dt / Math.max(0.05, config.act2.pieceSeconds)) * 2.2)
  const P = fx.piece
  const e = fx.slide * fx.slide * (3 - 2 * fx.slide)
  const slide = -config.liar.slide * e
  for (let i = 0; i < SIZE * SIZE; i++) {
    const target = (s.grid >> i) & 1 ? 0 : Math.PI
    const d = target - fx.shown[i]
    fx.shown[i] += Math.abs(d) < 0.003 ? d : d * k
    P[i * 4] = fx.shown[i]
    P[i * 4 + 1] = slide
  }
  P[PIECE_FRAME * 4 + 1] = slide
}
