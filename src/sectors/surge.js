// THE SURGE'S PATH: when a sector is solved, a surge of light leaves its
// puzzle and runs across the sand to the sector it opens, where that
// sector's hologram rises. Run 7 (the beam spine): it runs in a straight
// line, along the line the beam will later take (from the Switchboard
// that is straight through the Gate's middle to Sector A). Plain
// JavaScript (the tests check it starts at the puzzle, ends at the next
// sector's middle and runs straight).

// Points every `step` meters (at most), from `start` (the puzzle, {x, z}) to
// the next sector's middle: { points: [{ x, z, s }], length } (s = meters along).
export function surgePath(start, to, step = 0.5) {
  const end = to.center
  const length = Math.hypot(end.x - start.x, end.z - start.z)
  const n = Math.max(1, Math.ceil(length / step))
  const points = []
  for (let i = 0; i <= n; i++) {
    const u = i / n
    points.push({ x: start.x + (end.x - start.x) * u, z: start.z + (end.z - start.z) * u, s: length * u })
  }
  return { points, length }
}
