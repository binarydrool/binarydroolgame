import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from 'three'
import { limitMs, startStep, timed } from '../engine/startGuard.js'

// THE DIGITS the binary rain and the floating bits are drawn with: a tiny
// picture with "0" on its left half and "1" on its right half, with
// mipmaps, so far ones sample it blurred for free. (Run 8: moved here from
// the painted frame, which is gone.)
// (Run 21) the digits' font (Noto Sans Mono, shipped), loaded once under the black (World.jsx waits for it)
let fontPromise = null
export function loadDigitFont() {
  // (Run 34) never longer than config.start.guard.fontSeconds: past it the digits are drawn in the fallback mono font
  if (!fontPromise) fontPromise = startStep('the fonts', timed(Promise.resolve().then(() => document.fonts?.load?.('600 104px "Noto Sans Mono"', '01')), limitMs('fontSeconds'), null, 'the digits font'))
  return fontPromise
}
export function makeDigitAtlas() {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 128
  const tex = new CanvasTexture(c)
  tex.minFilter = LinearMipmapLinearFilter
  tex.magFilter = LinearFilter
  tex.generateMipmaps = true
  const draw = () => {
    const g = c.getContext('2d')
    g.clearRect(0, 0, 256, 128)
    g.fillStyle = '#fff'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = '600 104px "Noto Sans Mono", ui-monospace, Menlo, monospace'
    g.fillText('0', 64, 68)
    g.fillText('1', 192, 68)
    tex.needsUpdate = true
  }
  // (Run 21) drawn once, with its font already loaded (loadDigitFont: the
  // world waits for it under the black), before the warm up uploads it: no
  // redraw (a re-upload) when the font arrived after landing
  draw()
  return tex
}

// Crowding toward the gate: d is a share of the way out (0 = at the gate,
// 1 = the outer edge); c (0..0.9) packs evenly spread shares toward the gate.
export const clusterShare = (d, c) => d * (1 - c) + c * d * d
