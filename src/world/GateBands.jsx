import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, Vector2 } from 'three'
import config from '../game.config.js'
import { byteOf } from '../sectors/sectors.js'
import { sectorIdOf } from '../sectors/geometry.js'

// THE RINGS' BYTES ON THE GATE (Run 10: Ring Lock L; Run 11: all four
// planned). When a Ring Lock's sector opens, its ring's byte shows on the
// Gate column as 8 tall bands of light, top to bottom (lit = 1, dark = 0:
// a dark band is only a faint thin outline, so you can count 8). THE BANDS
// PLAN (config.gateBands.rings): each ring has its own height range up the
// column, in the order they open, L at the bottom (13 to 43 m, as Run 10
// had it), then O, V and E above it, each shorter than the one below (you
// read it from nearer the Gate), so all four fit at once for the finale.
// They see very little of the fog, so they read from far across the disc.
// They fade in when their sector opens and stay lit. Nobody names the
// letters: the player reads them.
// (Run 18) They are no longer a shell round the column: THE COLUMN'S OWN
// SHADER draws them as light inside its clouds (GateColumn.jsx reads
// BAND_UNIFORMS), lit ones a soft warm glow with soft top and bottom
// edges, dark ones a faint thin outline. No draw of their own; this
// component only fades each ring's bands in (uRise).
// (Run 19) THE RAY OF LIGHT: far away the column reads as one tall ray of
// light (config.gateBands.ray); a dark bit is that light, a lit bit a
// brighter, warmer stretch of it; each bit fades into the next over 25% of
// a band; between bits only a very faint thin seam (gateBands.seam: it
// fades with distance, stays countable from each Ring Lock). The
// processor's flashes are 8 soft pulses rising in a short train.

// Each ring's letter (LOVE) and the sector of its Ring Lock.
export const BAND_RINGS = [
  { letter: 'L', sector: sectorIdOf(1, 5) },
  { letter: 'O', sector: sectorIdOf(2, 4) },
  { letter: 'V', sector: sectorIdOf(3, 1) },
  { letter: 'E', sector: sectorIdOf(4, 8) },
]
// (Run 15) A byte the processor flashes runs up the column as 8 more
// bands of light, from its foot (processor.flashFrom) to flashTo: the
// processor's scene writes where it is and its bits (FLASH_UNIFORMS: x the
// lowest band's bottom, y a band's height, z how bright; its 8 bits, the
// top band the high bit). (Run 18: drawn by the column's shader too.)
// (Run 19: x the top pulse's middle, y between pulses, z how bright; uFlashK: a pulse's soft height, a dark bit's share, where the train fades in and out)
const PF = config.processor.flash
export const FLASH_UNIFORMS = { uFlash: { value: new Float32Array(4) }, uFlashBits: { value: new Float32Array(8) }, uFlashK: { value: [PF.soft, PF.dark, config.processor.flashFrom, config.processor.flashTo] } }
// All 32 bands' bits (ring r's 8 in [8r, 8r + 8), top to bottom).
export const BAND_BITS = BAND_RINGS.flatMap((r) => [...byteOf(r.letter)].map(Number))

// The bands' uniforms, spread into the Gate column's material (one set: this component writes uRise).
const G = config.gateBands
export const BAND_UNIFORMS = {
  uBits: { value: new Float32Array(BAND_BITS) },
  uRings: { value: G.rings.map(([a, b]) => new Vector2(a, b)) },
  uRise: { value: new Float32Array(4) },
  uBandColor: { value: new Color(G.color) },
  uBandK: { value: [G.strength, G.dark, G.fogLeft, G.soft] }, // a lit band's brightness, a dark band's outline, how little fog they see, their soft edges (share of a band)
  uBandLine: { value: [G.line, G.cloud, G.solid, 0] }, // the seam's width (share of a band), how much the clouds show through a lit band, how solid a lit band makes the column
  // (Run 19) the ray of light
  uRayColor: { value: new Color(G.ray.color) },
  uRay: { value: [G.ray.strength, G.ray.solid, G.seam.near, G.seam.far] },
  uRay2: { value: [G.ray.showFrom, G.ray.showTo, G.seam.fadeFrom, G.seam.fadeTo] },
  uRay3: { value: [G.ray.core, G.seam.cloud, 0, 0] },
  ...FLASH_UNIFORMS,
}
// Is any band (or a flashed byte) showing? (the column is drawn from anywhere then, so they read across the disc)
export const bandsShowing = () => {
  const r = BAND_UNIFORMS.uRise.value
  return r[0] > 0 || r[1] > 0 || r[2] > 0 || r[3] > 0 || FLASH_UNIFORMS.uFlash.value[2] > 0
}

// Is ring r's byte showing? (its Ring Lock's sector is open: unlocked and unveiled)
export const bandsOpen = (progress, veiled, r) => progress.sectors[BAND_RINGS[r].sector].state !== 'locked' && !veiled.includes(BAND_RINGS[r].sector)

export default function GateBands({ progress, veiled }) {
  const open = useRef(new Uint8Array(4))
  for (let r = 0; r < 4; r++) open.current[r] = bandsOpen(progress, veiled, r) ? 1 : 0
  // open at load: lit at once; opening now: they fade in
  const rise = BAND_UNIFORMS.uRise.value
  const first = useRef(true)
  if (first.current) {
    first.current = false
    for (let r = 0; r < 4; r++) rise[r] = open.current[r]
  }
  useFrame((_, dt) => {
    const step = dt / Math.max(0.1, G.riseSeconds)
    for (let r = 0; r < 4; r++) rise[r] = open.current[r] ? Math.min(1, rise[r] + step) : 0
  })
  return null
}
