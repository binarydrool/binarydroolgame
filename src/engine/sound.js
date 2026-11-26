import { track } from './busy.js'

// Soft sounds made on the spot with Web Audio (no sound files). Browsers
// only allow sound after a click or key. The sound system starts on the
// first sound that's wanted (a stone flip is always a click or a key), not
// on the first click of the page: starting it can take a moment, and the
// first click is the one that lands you in the world.
let ctx = null
let noise = null // the click's short noise, made once

function audio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume()
    return ctx
  }
  return track('sound start', () => {
    try {
      const AC = window.AudioContext || window.webkitAudioContext
      if (!AC) return null
      ctx = new AC()
      if (ctx.state === 'suspended') ctx.resume()
    } catch {
      ctx = null
    }
    return ctx
  })
}

// Kept for older callers: wakes the sound only if it already started.
export function wakeAudio() {
  if (ctx && ctx.state === 'suspended') ctx.resume()
}

function bell(c, out, t, freq, level, length) {
  const osc = c.createOscillator()
  const g = c.createGain()
  osc.type = 'sine'
  osc.frequency.value = freq
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(level, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + length)
  osc.connect(g)
  g.connect(out)
  osc.start(t)
  osc.stop(t + length + 0.05)
}

// A soft chime: three gentle bell partials that fade out (volume 0 to 1).
export function chime(volume = 0.2) {
  if (volume <= 0) return
  const c = audio()
  if (!c) return
  const t = c.currentTime + 0.01
  const out = c.createGain()
  out.gain.value = volume
  out.connect(c.destination)
  bell(c, out, t, 659.25, 0.5, 2.2)
  bell(c, out, t, 987.77, 0.3, 1.8)
  bell(c, out, t, 1318.5, 0.16, 1.3)
}

// A clear chime for a layer done: four rising bell notes (E, G#, B, high E),
// each with a soft octave above it, ringing out together.
export function success(volume = 0.3) {
  if (volume <= 0) return
  const c = audio()
  if (!c) return
  const t = c.currentTime + 0.02
  const out = c.createGain()
  out.gain.value = volume
  out.connect(c.destination)
  ;[659.25, 830.61, 987.77, 1318.5].forEach((f, i) => {
    bell(c, out, t + i * 0.11, f, 0.42, 2.4 - i * 0.2)
    bell(c, out, t + i * 0.11, f * 2, 0.08, 1.2)
  })
}

// A soft click (a stone flipping): a short knock of filtered noise with a
// tiny low thump under it (volume 0 to 1).
export function click(volume = 0.2) {
  if (volume <= 0) return
  const c = audio()
  if (!c) return
  const t = c.currentTime + 0.005
  const out = c.createGain()
  out.gain.value = volume
  out.connect(c.destination)
  if (!noise) {
    const len = Math.floor(c.sampleRate * 0.05)
    noise = c.createBuffer(1, len, c.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4)
  }
  const src = c.createBufferSource()
  src.buffer = noise
  const band = c.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = 1800
  band.Q.value = 1.2
  src.connect(band)
  band.connect(out)
  src.start(t)
  const osc = c.createOscillator()
  const g = c.createGain()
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
