import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from 'three'

// THE DIGITS the binary rain and the floating bits are drawn with: a tiny
// picture with "0" on its left half and "1" on its right half, with
// mipmaps, so far ones sample it blurred for free. (Run 8: moved here from
// the painted frame, which is gone.)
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
  draw()
  document.fonts?.load('600 104px "Noto Sans Mono"').then(draw).catch(() => {})
  return tex
}

// Crowding toward the gate: d is a share of the way out (0 = at the gate,
// 1 = the outer edge); c (0..0.9) packs evenly spread shares toward the gate.
export const clusterShare = (d, c) => d * (1 - c) + c * d * d
