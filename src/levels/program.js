import config from '../game.config.js'

// THE PROGRAM ENGINE (Run 14), shared by lessons 28 to 31 (Instructions,
// Loops, Choices, The Broken Program), in plain JavaScript (no three.js):
// the Node tests run it, the machines show it.
//
// A 4 by 4 PIXEL BOARD of lamps, cells 0 to F in reading order (top left
// 0, top right 3, bottom right F), each with its hex digit carved faint.
// A little brass PIXEL BOT rides on it. REGISTER A (4 lamps) is the bot's
// cell: the bot always stands on cell A. It starts in a dock beside the
// board, A = 0, the program pointer on line 0.
// A PROGRAM is a punched brass roll of lines (an organ roll): each line one
// byte, its high hex digit the opcode, its low one the number it works on:
//   1n LOAD           A = n
//   2n ADD            A = A + n, wrapping in 4 bits (1 is a step right,
//                     4 down, F left, C up)
//   3n JUMP           go to line n
//   4n jump if zero   go to line n if A is 0, else the next line
//   50 FLASH          (Run 15, the Gate's processor) send the byte at memory
//                     address A up the column as light (its number is punched 0);
//                     a run keeps the addresses it flashed, in order: a 5th
//                     flash clears the register red (the run stops, like a sting)
// A jump's number runs 0 to the line count: the roll's carved end stop
// (jumping there ends the run). One line runs a beat (the Gate's 0.75 s);
// a pointer lamp shows the line. After each LOAD or ADD the bot moves to
// cell A and that cell lights (the trail). The run ends when the pointer
// passes the last line (the bot rests and glows); after program.restBeats
// the board clears and it runs again. A run that never ends keeps going.
// HORNETS (Choices): a run that lands the bot on a hornet's cell stops red
// (it buzzes) and reruns after program.stingBeats. Any wheel change clears
// the board, and the run starts again on the next beat.

export const LOAD = 1
export const ADD = 2
export const JUMP = 3
export const JZ = 4
export const FLASH = 5 // (Run 15)
export const MAX_FLASH = 4 // a run's flash register holds this many bytes; the next one clears it red
export const RUN = 0 // a run's status: running...
export const END = 1 // ...ended (the bot rests and glows)...
export const STING = 2 // ...or stopped red by a hornet
export const CELLS = 16
export const SIDE = 4
export const DOCK = -1 // the bot's cell while it waits in its dock (before its first move)

export const opOf = (b) => b >> 4
export const argOf = (b) => b & 15
export const lineOf = (op, arg) => ((op & 15) << 4) | (arg & 15)
export const isJump = (op) => op === JUMP || op === JZ
// The largest number a line's wheel offers: a jump's runs to the line count (the end stop), the rest to F.
export const argMax = (op, lines) => (isJump(op) ? lines : 15)
export const HEX = '0123456789ABCDEF'
export const hexOf = (b) => HEX[b >> 4] + HEX[b & 15]
// A cell's place on the board in cells from its middle: u to the right, v up (the dock: off its bottom left).
export const cellU = (c) => (c < 0 ? -SIDE / 2 - 0.9 : (c & 3) - 1.5) // (the look works these out inline: stepBoard)
export const cellV = (c) => (c < 0 ? -1.5 : 1.5 - (c >> 2))
// A set of cells as a 16 bit mask (bit c: cell c).
export const maskOf = (cells) => cells.reduce((m, c) => m | (1 << c), 0)

// Which beat of the Gate it is at time t (seconds).
export const beatAt = (t) => Math.floor(t / config.act5.beat)

// ── THE RUN ─────────────────────────────────────────────────────────────
// Every number a beat changes lives in the run's own fields (small
// integers): stepping it makes no garbage.
export function createRun() {
  // (Run 15) flashes: how many this run, their addresses (4 bits each, the first lowest), the one this beat (−1 none)
  const r = { pc: 0, a: 0, cell: DOCK, from: DOCK, trail: 0, moves: 0, status: RUN, wait: 0, line: -1, beats: 0, moved: 0, flashes: 0, flash: 0, flashed: -1 }
  return r
}
// The board clears: the bot back in its dock, A = 0, the pointer on line 0.
export function resetRun(r) {
  r.pc = 0
  r.a = 0
  r.from = r.cell
  r.cell = DOCK
  r.trail = 0
  r.moves = 0
  r.status = RUN
  r.wait = 0
  r.line = -1
  r.beats = 0
  r.moved = 0
  r.flashes = 0
  r.flash = 0
  r.flashed = -1
}
// One beat: the line under the pointer runs (prog: the lines' bytes, n of
// them; hornets: a 16 bit mask of the cells they sit on). An ended or
// stung run waits out its beats, then the board clears (the next beat
// runs line 0 again).
export function stepRun(r, prog, n, hornets) {
  const P = config.program
  r.beats++
  r.moved = 0
  r.flashed = -1
  if (r.status !== RUN) {
    r.wait--
    if (r.wait <= 0) resetRun(r)
    return
  }
  if (r.pc >= n) {
    r.status = END
    r.wait = P.restBeats
    return
  }
  const b = prog[r.pc]
  const op = b >> 4
  const v = b & 15
  r.line = r.pc
  r.pc++
  if (op === LOAD || op === ADD) {
    r.a = op === LOAD ? v : (r.a + v) & 15
    r.from = r.cell
    r.cell = r.a
    r.trail |= 1 << r.a
    r.moves++
    r.moved = 1
    if ((hornets >> r.a) & 1) {
      r.status = STING
      r.wait = P.stingBeats
      return
    }
  } else if (op === JUMP) r.pc = v
  else if (op === JZ && r.a === 0) r.pc = v
  else if (op === FLASH) {
    if (r.flashes >= MAX_FLASH) {
      r.status = STING // (a 5th flash clears the register red)
      r.wait = P.stingBeats
      return
    }
    r.flash |= r.a << (4 * r.flashes)
    r.flashes++
    r.flashed = r.a
  }
  if (r.pc >= n) {
    r.status = END
    r.wait = P.restBeats
  }
}

// A whole run from a cleared board, for the rules and the tests (it makes
// garbage: only on clicks). It stops when the run ends or stings, after
// maxMoves moves, or after maxBeats beats (a run that never ends).
// { ended, stung, moves (the cells, in order), at (the beat of each move), trail, beats, cell, a,
//   flashes (Run 15: the addresses flashed, in order) }
export function simulate(prog, n, hornets = 0, maxBeats = 400, maxMoves = 64) {
  const r = createRun()
  const moves = []
  const at = []
  const flashes = []
  while (r.beats < maxBeats) {
    stepRun(r, prog, n, hornets)
    if (r.flashed >= 0) flashes.push(r.flashed)
    if (r.moved) {
      moves.push(r.cell)
      at.push(r.beats)
    }
    if (r.status !== RUN || moves.length >= maxMoves) break
  }
  return { ended: r.status === END, stung: r.status === STING, moves, at, trail: r.trail, beats: r.beats, cell: r.cell, a: r.a, flashes }
}
export const sameMoves = (a, b) => a.length === b.length && a.every((c, i) => c === b[i])

// ── A WHEEL LEVEL (Instructions, Loops, Choices) ────────────────────────
// A roll whose punched lines are fixed and whose open wheels the player
// turns, a face a click (round again after the last). L: { base (every
// line's byte, the open wheels at their first face), wheels ([{ line,
// field: 'arg' or 'op', faces: the values in order }]), hornets (a mask),
// check(run) (does a run from a cleared board complete it?), done(run)
// (the beat after the restart at which it shows complete), maxBeats,
// maxMoves }. The state: { vals (each wheel's face), solved, ok (the
// program works: it completes once its run gets there, by the Gate's
// clock) }. The save keeps the faces as one number (a hex digit each).
export function wheelLevel(L) {
  const n = L.base.length
  const programOf = (vals) => {
    const p = Uint8Array.from(L.base)
    L.wheels.forEach((w, i) => {
      const v = w.faces[vals[i]]
      p[w.line] = w.field === 'op' ? lineOf(v, argOf(p[w.line])) : lineOf(opOf(p[w.line]), v)
    })
    return p
  }
  const run = (prog) => simulate(prog, n, L.hornets ?? 0, L.maxBeats ?? 400, L.maxMoves ?? 64)
  const works = (prog) => L.check(run(prog))
  const doneBeats = (prog) => {
    const r = run(prog)
    return L.check(r) ? L.done(r) : -1
  }
  const encode = (vals) => vals.reduce((c, v, i) => c + v * 16 ** i, 0)
  const decode = (code) => L.wheels.map((w, i) => Math.min(w.faces.length - 1, Math.floor((Number.isInteger(code) ? code : 0) / 16 ** i) % 16))
  const create = (code = 0, solved = false) => {
    const vals = decode(code)
    return { vals, solved, ok: works(programOf(vals)) }
  }
  // Turn wheel i one face on (dir −1, Run 15: one face back: a right click or a Shift click). Returns { state, events }: 'turn'.
  const click = (state, i, dir = 1) => {
    if (state.solved || !Number.isInteger(i) || i < 0 || i >= L.wheels.length) return { state, events: [] }
    const vals = state.vals.slice()
    const m = L.wheels[i].faces.length
    vals[i] = (vals[i] + (dir < 0 ? m - 1 : 1)) % m
    return { state: { vals, solved: false, ok: works(programOf(vals)) }, events: ['turn'] }
  }
  // The faces that set the answer (the values in `answer`, wheel by wheel).
  const facesOf = (answer) => answer.map((v, i) => L.wheels[i].faces.indexOf(v))
  return { n, wheels: L.wheels, hornets: L.hornets ?? 0, programOf, run, works, doneBeats, encode, decode, create, click, facesOf, max: 16 ** L.wheels.length - 1 }
}
// The Gate's beats since `from` (−1: not started yet).
export const beatsSince = (now, from) => (from < 0 ? -1 : now - from)

// ── THE LOOK (no garbage) ───────────────────────────────────────────────
// SELECTS (the pieces shader's uSel, fixed): 0..3 the lines' bytes (three
// lines a channel: line i in channel i / 3, its byte at bit 8 (i % 3)), 4
// the trail, 5 the pointer (the line that ran this beat; −1 none), 6
// register A, 7 the punched lines (bit i: line i's wheels pinned; The
// Broken Program opens one), 8 a demo board's lit cells, 9 its pointer, 10
// the run's status, 11 the open line (−1 none), 12 the hornet that stung.
export const SEL_TRAIL = 4
export const SEL_POINTER = 5
export const SEL_REG = 6
export const SEL_PUNCHED = 7
export const SEL_DEMO = 8
export const SEL_DEMO_POINTER = 9
export const SEL_STATUS = 10
export const SEL_OPEN = 11
export const SEL_STUNG = 12
export const lineChannel = (i) => Math.floor(i / 3)
export const lineBit = (i, j) => 8 * (i % 3) + (7 - j) // line i's lamp j (0 = the left: the byte's high bit)

// Writes the program's bytes into its select channels.
export function writeLines(sel, prog, n) {
  for (let c = 0; c < 4; c++) sel[c] = 0
  for (let i = 0; i < n && i < 12; i++) sel[(i / 3) | 0] += prog[i] * (1 << (8 * (i % 3)))
}

// A BOARD's look: its run (stepped beat by beat with the Gate's clock) and
// where the bot is shown (u, v in cells, easing to its cell). keep: a demo
// board keeps only its last few cells lit (its program runs forever).
export function createBoard(keep = 0) {
  const b = { run: createRun(), beat: -1, v: new Float64Array(5), keep: new Int8Array(Math.max(1, keep)), nKeep: keep, kept: 0, stung: -1 }
  b.v[0] = cellU(DOCK)
  b.v[1] = cellV(DOCK)
  b.v[2] = 0 // the glow (0 running, 1 resting at the end)
  b.v[3] = 0 // the sting's buzz (1 the moment it stings, easing to 0)
  b.v[4] = 0 // this frame's step (seconds): set it, then stepBoard
  b.keep.fill(-1)
  return b
}
// The program changed on beat `beat`: the board clears now, and the run starts on the next beat.
export function restartBoard(b, beat) {
  resetRun(b.run)
  b.beat = beat
  b.kept = 0
  b.keep.fill(-1)
  b.stung = -1
}
const DOCK_U = -SIDE / 2 - 0.9
// Brings the board's run up to beat `now` (a beat at a time; a long gap,
// such as walking away and back, is caught up, at most 400 beats), then
// eases the bot by b.v[4] seconds. (No double crosses a call here: V8
// would box it. The cell's place is worked out inline.)
export function stepBoard(b, prog, n, hornets, now) {
  if (b.beat < 0 || now < b.beat || now - b.beat > 400) restartBoard(b, now) // (the first frame, or the clock wrapped)
  const r = b.run
  while (b.beat < now) {
    b.beat++
    stepRun(r, prog, n, hornets)
    if (r.moved && b.nKeep > 0) {
      b.keep[b.kept % b.nKeep] = r.cell
      b.kept++
    }
    if (r.status === STING && r.moved) {
      b.stung = r.cell
      b.v[3] = 1
    }
    if (r.beats === 0) {
      b.stung = -1
      b.kept = 0
      b.keep.fill(-1)
    }
  }
  const v = b.v
  const dt = v[4]
  const P = config.program
  const k = Math.min(1, (dt * 3) / Math.max(0.05, P.moveSeconds))
  const c = r.cell
  v[0] += ((c < 0 ? DOCK_U : (c & 3) - 1.5) - v[0]) * k
  v[1] += ((c < 0 ? -1.5 : 1.5 - (c >> 2)) - v[1]) * k
  v[2] += ((r.status === END ? 1 : 0) - v[2]) * Math.min(1, dt * 4)
  v[3] = Math.max(0, v[3] - dt / Math.max(0.1, P.stingBeats * config.act5.beat))
}
// A demo board's lit cells (its last few), or a main board's trail.
export function litOf(b) {
  if (b.nKeep <= 0) return b.run.trail
  let m = 0
  for (let i = 0; i < b.nKeep; i++) if (b.keep[i] >= 0) m |= 1 << b.keep[i]
  return m
}
