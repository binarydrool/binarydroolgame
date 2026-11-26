// Soft sounds made on the spot with Web Audio (no sound files). Browsers
// only allow sound after a click or key, so the first click wakes it.
let ctx = null

export function wakeAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext
      if (!AC) return
      ctx = new AC()
    }
    if (ctx.state === 'suspended') ctx.resume()
  } catch {
    ctx = null
  }
}

// A soft chime: three gentle bell partials that fade out (volume 0 to 1).
export function chime(volume = 0.2) {
  if (!ctx || volume <= 0) return
  const t = ctx.currentTime + 0.01
  const out = ctx.createGain()
  out.gain.value = volume
  out.connect(ctx.destination)
  for (const [freq, level, length] of [
    [659.25, 0.5, 2.2],
    [987.77, 0.3, 1.8],
    [1318.5, 0.16, 1.3],
  ]) {
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = freq
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(level, t + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, t + length)
    osc.connect(g)
    g.connect(out)
    osc.start(t)
    osc.stop(t + length + 0.05)
  }
}

// A soft click (a stone flipping): a short knock of filtered noise with a
// tiny low thump under it (volume 0 to 1).
export function click(volume = 0.2) {
  if (!ctx || volume <= 0) return
  const t = ctx.currentTime + 0.005
  const out = ctx.createGain()
  out.gain.value = volume
  out.connect(ctx.destination)
  const len = Math.floor(ctx.sampleRate * 0.05)
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4)
  const src = ctx.createBufferSource()
  src.buffer = buf
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = 1800
  band.Q.value = 1.2
  src.connect(band)
  band.connect(out)
  src.start(t)
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(180, t)
  osc.frequency.exponentialRampToValueAtTime(90, t + 0.06)
  g.gain.setValueAtTime(0.5, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07)
  osc.connect(g)
  g.connect(out)
  osc.start(t)
  osc.stop(t + 0.08)
}
