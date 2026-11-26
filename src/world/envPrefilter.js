// THE ENVIRONMENT'S PREFILTER (Run 9), in plain JavaScript (Node tests it):
// the HDR (linear RGBA floats, rows from the top) is sized down by box
// averaging into a small equirectangular picture whose row 0 looks straight
// down (so the shader's v = asin(y) / π + 0.5), tinted toward the water's
// color by tintShare (it keeps its brightness: a sea world, not a sky), and
// stored as sqrt(value / max) in bytes (more steps for the dark values).
// The GPU then builds its mips once (rougher metal reads blurrier mips).
const hex = (h) => {
  const n = parseInt(h.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

export function prefilterEnv(src, w, h, outW, outH, tintHex, tintShare, max) {
  const out = new Uint8Array(outW * outH * 4)
  const tint = hex(tintHex)
  const tl = tint[0] * 0.3 + tint[1] * 0.59 + tint[2] * 0.11 || 1
  for (let j = 0; j < outH; j++) {
    const sy0 = Math.floor(((outH - 1 - j) * h) / outH)
    const sy1 = Math.max(sy0 + 1, Math.floor(((outH - j) * h) / outH))
    for (let i = 0; i < outW; i++) {
      const sx0 = Math.floor((i * w) / outW)
      const sx1 = Math.max(sx0 + 1, Math.floor(((i + 1) * w) / outW))
      let r = 0
      let g = 0
      let b = 0
      let n = 0
      for (let y = sy0; y < sy1; y++) {
        for (let x = sx0; x < sx1; x++) {
          const k = (y * w + x) * 4
          r += src[k]
          g += src[k + 1]
          b += src[k + 2]
          n++
        }
      }
      r /= n
      g /= n
      b /= n
      const lum = r * 0.3 + g * 0.59 + b * 0.11
      r += ((lum * tint[0]) / tl - r) * tintShare
      g += ((lum * tint[1]) / tl - g) * tintShare
      b += ((lum * tint[2]) / tl - b) * tintShare
      const o = (j * outW + i) * 4
      out[o] = Math.round(Math.sqrt(Math.min(1, Math.max(0, r / max))) * 255)
      out[o + 1] = Math.round(Math.sqrt(Math.min(1, Math.max(0, g / max))) * 255)
      out[o + 2] = Math.round(Math.sqrt(Math.min(1, Math.max(0, b / max))) * 255)
      out[o + 3] = 255
    }
  }
  return { data: out, width: outW, height: outH }
}
