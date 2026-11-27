// THE WING STONE (Run 16: an optional power up, never on the main path),
// in plain JavaScript (no three.js): the Node tests solve it, the 3D side
// (world/powerKits.js) shows it. It stands at the left edge of The Vault's
// pad (sector 11, Ring 2), so it is solvable once lesson 15 teaches
// equations: a carved slab, x + 0011 = 1010, and a row of 4 small stones
// (click one to light it: lit = 1, the left one the high bit). Light 0111
// (the only x of 16 that fits, as whole numbers: 7 + 3 = 10) and wings of
// light unfold from the slab, a chime, and Fly unlocks: Space jumps, held
// you hover and glide, and the M map flies you to unlocked sectors.

export const EQUATION = 'x+0011=1010'
export const ADDEND = 0b0011
export const TOTAL = 0b1010
export const STONES = 4
export const GOAL = 0b0111
export const fits = (x) => x + ADDEND === TOTAL // whole numbers (no wrap: 4 bits hold x, the sum is carved)
export const solutions = () => Array.from({ length: 16 }, (_, x) => x).filter(fits)
export const bitsOf = (v) => v.toString(2).padStart(STONES, '0')
export const CODEX_ID = 'wing-stone'
export const CODEX = 'You just solved for x and lit it in bits: 0111. Now Space flies.'

export function createWing(value = 0, solved = false) {
  const v = Number.isInteger(value) && value >= 0 && value < 16 ? value : 0
  return { value: solved ? GOAL : v, solved }
}
// Stone i (0 = the left: the high bit) lit or dark. Returns { state, events }:
// 'flip' (and 'match' when x now fits). Solved, the stones stay.
export function toggleStone(state, i) {
  if (state.solved || !Number.isInteger(i) || i < 0 || i >= STONES) return { state, events: [] }
  const value = state.value ^ (1 << (STONES - 1 - i))
  const solved = fits(value)
  return { state: { value, solved }, events: solved ? ['flip', 'match'] : ['flip'] }
}

// ITS LOOK (no garbage): selects (sel) 0 the stones' value, 1 solved; the
// wings' feathers are pieces (side × feathers + k), each turning out from
// the slab's shoulder as they unfold (wingStone.wing.seconds) and glowing.
// Set look.now, look.dt, look.value, look.solved, then stepWingLook(look).
export function createWingLook(piece, sel, feathers, seconds) {
  const look = { piece, sel, feathers, seconds, now: 0.5, dt: 0.5, value: 0, solved: 0, open: 0.5 }
  look.now = 0
  look.dt = 0
  look.open = 0
  return look
}
export function stepWingLook(look) {
  look.sel[0] = look.value
  look.sel[1] = look.solved
  if (look.solved && look.open < 1) look.open = Math.min(1, look.open + look.dt / Math.max(0.1, look.seconds))
  if (!look.solved) look.open = 0
  const e = look.open * look.open * (3 - 2 * look.open)
  const breathe = 0.04 * Math.sin((look.now * Math.PI * 2) / 4)
  for (let side = 0; side < 2; side++) {
    const sx = side ? -1 : 1
    for (let f = 0; f < look.feathers; f++) {
      const j = (side * look.feathers + f) * 4
      look.piece[j] = sx * e * (0.45 + f * 0.27 + breathe)
      look.piece[j + 3] = 0.4 + 1.6 * e
    }
  }
}
