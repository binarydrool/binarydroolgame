import config from '../game.config.js'
import { track } from './busy.js'
import { live } from './live.js'
import { createMusic, musicAway, musicBack, musicMuted, playMusic, playingCount } from './music.js'

// Soft sounds made on the spot with Web Audio (no sound files). Browsers
// only allow sound after a click or key. The sound system starts on the
// first sound that's wanted (a stone flip is always a click or a key), not
// on the first click of the page: starting it can take a moment, and the
// first click is the one that lands you in the world. (Run 27: the music,
// the one sound file, below, starts it at your first click in the world,
// once the black has gone; every sound goes out through one master gain.)
let ctx = null
let noise = null // the click's short noise, made once
let thud = null // the clack's longer, heavier noise, made once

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

// (Run 27) THE MASTER GAIN: every sound's one way out to the speakers (the
// music and every effect below), made with the sound system. Muted, it is 0.
// The mute is remembered (its own localStorage key: config.sound.mute.key).
let master = null
let muted = readMuted()
const muteFns = new Set()
function readMuted() {
  try {
    return globalThis.localStorage?.getItem(config.sound.mute.key) === '1'
  } catch {
    return false
  }
}
function masterOf(c) {
  if (!master) {
    master = c.createGain()
    master.gain.value = muted ? 0 : 1
    master.connect(c.destination)
  }
  return master
}
export const isMuted = () => muted
// a listener for the mute (MuteButton.jsx); returns its remover
export function onMute(fn) {
  muteFns.add(fn)
  return () => muteFns.delete(fn)
}
// mutes or unmutes all sound (the master gain), remembered; the music pauses while muted (no download)
// and plays again on unmute (a click on the mute button is a user gesture: the music may start there)
export function setMuted(v) {
  muted = !!v
  try {
    globalThis.localStorage?.setItem(config.sound.mute.key, muted ? '1' : '0')
  } catch {
    // (private windows may refuse: the mute still holds for this visit)
  }
  if (master && ctx) {
    const t = ctx.currentTime
    master.gain.cancelScheduledValues(t)
    master.gain.setValueAtTime(muted ? 0 : 1, t)
  }
  if (music.player) musicMuted(music.player, muted)
  else if (!muted) startMusic()
  for (const fn of muteFns) fn(muted)
}

// (Run 27) THE MUSIC (config.sound.music), started (Run 28) the moment the black lifts if the browser allows, else at
// your first gesture of any kind, never under the black: its audio elements are made only then (preload 'none' until
// they play), so the page's loading and the warm up never fetch it. (Run 29) In pieces of about 20 minutes
// (public/audio/, engine/musicList.js), played in order by two audio elements taking turns with a short cross fade
// (engine/music.js, the player), looping back to the first: element → its own gain (the cross fade) → the music's gain
// (the fade in over fadeSeconds, a Web Audio ramp, at your first play of a visit) → the master gain. It pauses whenever
// you leave (the tab hidden, the window losing focus, minimized, the screen locked, pagehide) and resumes exactly where
// it stopped when you come back, unless muted; its place is kept across a reload.
export const music = { el: null, gain: null, player: null }
export const musicUrl = (src) => `${import.meta.env?.BASE_URL ?? './'}${src}`
// (Run 29) the events that mean you left or came back (on the window: focus and the page's own; on the document: its visibility)
export const LEAVE_EVENTS = ['blur', 'pagehide']
export const BACK_EVENTS = ['focus', 'pageshow']
function onVisible() {
  const p = music.player
  if (!p) return
  if (globalThis.document?.hidden) musicAway(p)
  else musicBack(p)
}
function onLeave() {
  if (music.player) musicAway(music.player)
}
function onBack() {
  if (!music.player || globalThis.document?.hidden) return
  if (ctx && ctx.state === 'suspended') ctx.resume()
  musicBack(music.player)
}
// (Run 28) AS EARLY AS THE BROWSER ALLOWS: App.jsx tries the moment the black lifts (live.started); a browser that
// blocks sound without a gesture refuses that play, and then the very first gesture of any kind (MUSIC_GESTURES,
// listened for on the whole page from the start: a click, any key, a touch, the wheel) starts it. One music only,
// never two copies; muted, nothing starts. A gesture under the black only counts for the browser's own leave to play.
export function startMusic() {
  if (!live.started) return // (under the black: the try at landing starts it)
  const p = music.player
  if (p) {
    if (ctx && ctx.state === 'suspended') ctx.resume()
    if (p.away === 1 && !globalThis.document?.hidden && globalThis.document?.hasFocus?.() !== false) p.away = 0 // (a gesture: you are here)
    if (playingCount(p) === 0) playMusic(p) // (made: a blocked or paused one plays again; a playing one is left alone)
    return
  }
  if (muted) return // (muted: nothing downloads until you unmute)
  const c = audio()
  if (!c || typeof Audio === 'undefined') return
  const M = config.sound.music
  const gain = c.createGain()
  gain.gain.value = 0
  gain.connect(masterOf(c))
  const player = createMusic({ ctx: c, out: gain, newEl: () => new Audio(), url: musicUrl, store: globalThis.localStorage })
  music.player = player
  music.gain = gain
  // the fade in starts when it really plays (a slow first fetch never eats it): once a visit
  let faded = false
  const fadeIn = () => {
    if (faded) return
    faded = true
    const t = c.currentTime
    gain.gain.cancelScheduledValues(t)
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(M.volume, t + M.fadeSeconds)
  }
  player.onMade = (el) => {
    el.addEventListener('playing', fadeIn)
    el.addEventListener('playing', () => (music.el = player.els[player.cur])) // (music.el: the one playing now)
  }
  const doc = globalThis.document
  doc?.addEventListener?.('visibilitychange', onVisible)
  const win = globalThis.window
  for (const k of LEAVE_EVENTS) win?.addEventListener?.(k, onLeave)
  for (const k of BACK_EVENTS) win?.addEventListener?.(k, onBack)
  if (doc?.hidden) player.away = 1
  playMusic(player)
  music.el = player.els[player.cur]
}
// (Run 28) every kind of gesture a browser may count as leave to play sound (some count only a few of them: all are
// listened for, each just tries again; Esc, a wheel or a touch's start may not count, the next one will)
export const MUSIC_GESTURES = ['pointerdown', 'pointerup', 'mousedown', 'keydown', 'touchstart', 'touchend', 'wheel']
// listens on `target` (the window) for every one of them, from the start; returns the remover
export function listenForMusic(target) {
  const on = () => {
    wakeAudio()
    startMusic()
  }
  const opts = { capture: true, passive: true }
  for (const k of MUSIC_GESTURES) target.addEventListener(k, on, opts)
  return () => {
    for (const k of MUSIC_GESTURES) target.removeEventListener(k, on, opts)
  }
}

// Every sound gets its own output gain; once its last voice ends it is
// disconnected, so the sound graph never grows (Run 6 left every one
// connected: thousands of idle nodes after a long play).
function release(out, last) {
  last.onended = () => out.disconnect()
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
  return osc
}

// A soft chime: three gentle bell partials that fade out (volume 0 to 1).
export function chime(volume = 0.2) {
  if (volume <= 0) return
  const c = audio()
  if (!c) return
  const t = c.currentTime + 0.01
  const out = c.createGain()
  out.gain.value = volume
  out.connect(masterOf(c))
  release(out, bell(c, out, t, 659.25, 0.5, 2.2))
  bell(c, out, t, 987.77, 0.3, 1.8)
  bell(c, out, t, 1318.5, 0.16, 1.3)
}

// A clear chime for a layer done: four rising bell notes (E, G#, B, high E),
// each with a soft octave above it, ringing out together.
export function success(volume = 0.3, delay = 0) {
  if (volume <= 0) return
  const c = audio()
  if (!c) return
  const t = c.currentTime + 0.02 + Math.max(0, delay)
  const out = c.createGain()
  out.gain.value = volume
  out.connect(masterOf(c))
  let last = null
  ;[659.25, 830.61, 987.77, 1318.5].forEach((f, i) => {
    const o = bell(c, out, t + i * 0.11, f, 0.42, 2.4 - i * 0.2)
    bell(c, out, t + i * 0.11, f * 2, 0.08, 1.2)
    if (i === 0) last = o // (the first note rings longest: 2.4 s)
  })
  release(out, last)
}

// A soft click (a stone flipping): a short knock of filtered noise with a
// tiny low thump under it (volume 0 to 1).
function shortNoise(c) {
  if (!noise) {
    const len = Math.floor(c.sampleRate * 0.05)
    noise = c.createBuffer(1, len, c.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4)
  }
  return noise
}

export function click(volume = 0.2) {
  if (volume <= 0) return
  const c = audio()
  if (!c) return
  const t = c.currentTime + 0.005
  const out = c.createGain()
  out.gain.value = volume
  out.connect(masterOf(c))
  const src = c.createBufferSource()
  src.buffer = shortNoise(c)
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
  release(out, osc)
}

// A heavy clack (a brass lever landing in its slot), made on the spot: a
// dull knock of low noise, a deep thump under it, a short metallic ring and
// the little tick of the latch just after. `delay` seconds from now (so it
// lands with the lever); `count` levers landing together (a little spread,
// always the same, never random).
const SPREAD = [0, 0.018, 0.007, 0.026, 0.012, 0.031, 0.004, 0.022]
export function clack(volume = 0.4, delay = 0, count = 1) {
  if (volume <= 0 || count < 1) return
  const c = audio()
  if (!c) return
  const t0 = c.currentTime + 0.005 + Math.max(0, delay)
  const out = c.createGain()
  out.gain.value = (volume * (count > 1 ? 1.5 : 1)) / Math.sqrt(count)
  out.connect(masterOf(c))
  if (!thud) {
    const len = Math.floor(c.sampleRate * 0.14)
    thud = c.createBuffer(1, len, c.sampleRate)
    const d = thud.getChannelData(0)
    let seed = 7
    for (let i = 0; i < len; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0
      d[i] = ((seed / 4294967296) * 2 - 1) * Math.pow(1 - i / len, 3)
    }
  }
  const tickNoise = shortNoise(c)
  for (let k = 0; k < count; k++) {
    const t = t0 + SPREAD[k % SPREAD.length]
    // the knock
    const src = c.createBufferSource()
    src.buffer = thud
    const low = c.createBiquadFilter()
    low.type = 'lowpass'
    low.frequency.value = 1500
    const band = c.createBiquadFilter()
    band.type = 'peaking'
    band.frequency.value = 620
    band.gain.value = 9
    const kg = c.createGain()
    kg.gain.value = 0.9
    src.connect(low)
    low.connect(band)
    band.connect(kg)
    kg.connect(out)
    src.start(t)
    // the thump
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = 'sine'
    o.frequency.setValueAtTime(125, t)
    o.frequency.exponentialRampToValueAtTime(46, t + 0.13)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(0.85, t + 0.004)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17)
    o.connect(g)
    g.connect(out)
    o.start(t)
    o.stop(t + 0.2)
    if (k === count - 1) release(out, o) // (the last lever's thump ends last)
    // the brass ringing a moment
    bell(c, out, t, 1318, 0.05, 0.22)
    bell(c, out, t, 2093, 0.03, 0.22)
    // the latch's tick
    {
      const tick = c.createBufferSource()
      tick.buffer = tickNoise
      const hp = c.createBiquadFilter()
      hp.type = 'highpass'
      hp.frequency.value = 2600
      const tg = c.createGain()
      tg.gain.value = 0.3
      tick.connect(hp)
      hp.connect(tg)
      tg.connect(out)
      tick.start(t + 0.035)
    }
  }
}

// A soft ring (the beam reaching a receiver): one clear high bell with a
// quiet fifth over it, ringing out.
// A hornet's buzz (Run 14, Choices: the bot landed on one): a rough low
// sawtooth whose loudness flutters fast, fading over `seconds`.
export function buzz(volume = 0.08, seconds = 0.6) {
  if (volume <= 0) return
  const c = audio()
  if (!c) return
  const t = c.currentTime + 0.005
  const out = c.createGain()
  out.gain.setValueAtTime(volume, t)
  out.gain.exponentialRampToValueAtTime(0.0001, t + seconds)
  out.connect(masterOf(c))
  const osc = c.createOscillator()
  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(210, t)
  osc.frequency.linearRampToValueAtTime(170, t + seconds)
  const flutter = c.createOscillator()
  flutter.frequency.value = 38
  const depth = c.createGain()
  depth.gain.value = 0.5
  const amp = c.createGain()
  amp.gain.value = 0.5
  flutter.connect(depth)
  depth.connect(amp.gain)
  osc.connect(amp)
  amp.connect(out)
  osc.start(t)
  flutter.start(t)
  osc.stop(t + seconds + 0.02)
  flutter.stop(t + seconds + 0.02)
  release(out, osc)
}

export function ring(volume = 0.15) {
  if (volume <= 0) return
  const c = audio()
  if (!c) return
  const t = c.currentTime + 0.01
  const out = c.createGain()
  out.gain.value = volume
  out.connect(masterOf(c))
  release(out, bell(c, out, t, 1567.98, 0.5, 1.6))
  bell(c, out, t, 2349.3, 0.18, 1.1)
}

// The deep tone of the loop locking: a low root and its octave and fifth,
// swelling in slowly and dying away over `seconds`.
export function deepTone(volume = 0.4, seconds = 4.5) {
  if (volume <= 0) return
  const c = audio()
  if (!c) return
  const t = c.currentTime + 0.02
  const out = c.createGain()
  out.gain.value = volume
  out.connect(masterOf(c))
  let last = null
  for (const [freq, level] of [
    [55, 0.55],
    [110, 0.35],
    [164.8, 0.16],
  ]) {
    const osc = c.createOscillator()
    const g = c.createGain()
    osc.type = 'sine'
    osc.frequency.value = freq
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(level, t + 0.6)
    g.gain.exponentialRampToValueAtTime(0.0001, t + seconds)
    osc.connect(g)
    g.connect(out)
    osc.start(t)
    osc.stop(t + seconds + 0.05)
    last = osc
  }
  release(out, last)
}

// (Run 15) The deep chord when the cube takes the whole word: a low root,
// its fifth, octave, major third and fifth again, swelling in slowly and
// ringing out over `seconds`.
export function deepChord(volume = 0.45, seconds = 7) {
  if (volume <= 0) return
  const c = audio()
  if (!c) return
  const t = c.currentTime + 0.02
  const out = c.createGain()
  out.gain.value = volume
  out.connect(masterOf(c))
  let last = null
  for (const [freq, level, at] of [
    [55, 0.5, 0],
    [82.4, 0.3, 0.15],
    [110, 0.32, 0.3],
    [138.6, 0.2, 0.5],
    [164.8, 0.16, 0.7],
    [220, 0.08, 1.0],
  ]) {
    const osc = c.createOscillator()
    const g = c.createGain()
    osc.type = 'sine'
    osc.frequency.value = freq
    g.gain.setValueAtTime(0.0001, t + at)
    g.gain.linearRampToValueAtTime(level, t + at + 1.2)
    g.gain.exponentialRampToValueAtTime(0.0001, t + seconds)
    osc.connect(g)
    g.connect(out)
    osc.start(t + at)
    osc.stop(t + seconds + 0.05)
    last = osc
  }
  release(out, last)
}
