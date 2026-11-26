// A small seeded random number generator (plain JS; the same as
// shaders.js rand, here so plain modules and Node tests can use it).
export function rand(seed) {
  let s = seed >>> 0
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296
}
