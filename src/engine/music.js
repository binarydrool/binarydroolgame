import config from '../game.config.js'
import { PIECES } from './musicList.js'

// (Run 29) THE MUSIC PLAYER, in plain JavaScript (no React, no three.js: the Node tests drive it with stand-in audio
// elements). The music is cut into pieces of about 20 minutes (public/audio/, tools/cut-music.mjs; their list:
// musicList.js), played in order and looping back to the first. TWO AUDIO ELEMENTS take turns: about
// music.ahead seconds before a piece ends the other element starts loading the next one (preload 'auto'), and over
// the last music.crossfade seconds the two cross fade (each element through its own Web Audio gain), so a join is never
// heard (each piece runs that much into the next: they overlap). Only the playing piece and the next are ever fetched;
// only one plays, but for that half second.
// IT PAUSES WHENEVER YOU LEAVE (the tab hidden, the window losing focus, minimized, the screen locked, pagehide: sound.js
// calls musicAway) and resumes exactly where it stopped when you come back (musicBack), unless muted. Its place (the
// piece and the time in it) is saved every music.saveEvery seconds of play and whenever it pauses (its own localStorage
// key, try/catch), and a new visit starts there. No timers: it is driven by the elements' own timeupdate and ended
// events. Never per frame.

const M = () => config.sound.music

// the saved place: { piece, time } or null
export function readPlace(store) {
  try {
    const raw = store?.getItem(M().placeKey)
    if (!raw) return null
    const v = JSON.parse(raw)
    if (!Number.isInteger(v?.piece) || !(v.time >= 0)) return null
    return { piece: v.piece, time: v.time }
  } catch {
    return null
  }
}
function writePlace(m, piece, time) {
  m.savedPiece = piece
  m.savedTime = time
  try {
    m.io.store?.setItem(M().placeKey, JSON.stringify({ piece, time: Math.round(time * 10) / 10 }))
  } catch {
    // (a private window may refuse: the place holds for this visit)
  }
}

// io: { ctx (an AudioContext), out (the node it plays into: the music's fade gain), newEl () => an audio element,
// url (src) => its address, store (localStorage), pieces (the list; musicList.js by default) }
export function createMusic(io) {
  const pieces = io.pieces ?? PIECES
  const m = {
    io,
    pieces,
    els: [null, null], // the two audio elements
    gains: [null, null], // ...each one's own gain (the cross fade)
    pieceOf: [-1, -1], // ...the piece each holds (-1: none yet)
    cur: 0, // the element playing
    out: -1, // the element fading out (-1: none)
    piece: 0, // the piece playing
    seek: 0, // where the current piece starts once its length is known (a new visit's saved place)
    nextReady: 0, // 1 once the next piece is loading
    away: 0, // 1 while you are away (it pauses)
    muted: 0,
    started: 0, // 1 once it has been asked to play
    savedPiece: -1,
    savedTime: 0,
    lastSave: 0, // the piece's time at the last save (seconds)
    onMade: null, // (sound.js) told of each element as it is made (its fade in)
  }
  const p = readPlace(io.store)
  if (p && pieces.length) {
    m.piece = ((p.piece % pieces.length) + pieces.length) % pieces.length
    const len = pieces[m.piece].seconds
    // (saved in its last moments: the next piece from its start)
    if (len && p.time > len - M().crossfade - 1) m.piece = (m.piece + 1) % pieces.length
    else m.seek = p.time
    m.lastSave = m.seek
  }
  return m
}

const lengthOf = (m, i) => {
  const d = m.els[i]?.duration
  return d > 0 && Number.isFinite(d) ? d : m.pieces[m.pieceOf[i]]?.seconds ?? 0
}

function makeEl(m, i) {
  if (m.els[i]) return m.els[i]
  const { ctx, out, newEl } = m.io
  const el = newEl()
  el.preload = 'none'
  el.loop = false
  const g = ctx.createGain()
  g.gain.value = i === m.cur ? 1 : 0
  let src = null
  try {
    src = ctx.createMediaElementSource(el)
  } catch {
    return null
  }
  src.connect(g)
  g.connect(out)
  m.els[i] = el
  m.gains[i] = g
  el.addEventListener('timeupdate', () => musicTime(m, i))
  el.addEventListener('ended', () => musicEnded(m, i))
  el.addEventListener('loadedmetadata', () => {
    if (i === m.cur && m.seek > 0) {
      el.currentTime = m.seek
      m.seek = 0
    }
  })
  m.onMade?.(el)
  return el
}
function load(m, i, piece) {
  const el = makeEl(m, i)
  if (!el) return null
  m.pieceOf[i] = piece
  el.src = m.io.url(m.pieces[piece].src)
  return el
}
function tryPlay(el) {
  try {
    el.play()?.catch?.(() => {})
  } catch {
    // (a browser may refuse until a gesture: the next gesture tries again)
  }
}
const canPlay = (m) => m.started === 1 && m.away === 0 && m.muted === 0

// plays (or carries on) from where it is: the first call makes the first element and loads the saved piece
export function playMusic(m) {
  m.started = 1
  if (!m.pieces.length || !canPlay(m)) return
  let el = m.els[m.cur]
  if (!el || m.pieceOf[m.cur] < 0) el = load(m, m.cur, m.piece)
  if (!el) return
  if (el.paused) tryPlay(el)
}
// pauses both (a fade under way is finished at once: the new piece carries on alone); its place saved
function pauseAll(m) {
  if (m.out >= 0) finishFade(m)
  for (const el of m.els) if (el && !el.paused) el.pause()
  const el = m.els[m.cur]
  if (el && m.pieceOf[m.cur] >= 0) writePlace(m, m.piece, el.currentTime || m.seek)
}
// you left (the tab hidden, the window's focus lost, pagehide): it pauses where it is
export function musicAway(m) {
  m.away = 1
  pauseAll(m)
}
// you came back (focus, the tab visible): it carries on from there, unless muted
export function musicBack(m) {
  m.away = 0
  if (m.started === 1) playMusic(m)
}
export function musicMuted(m, v) {
  m.muted = v ? 1 : 0
  if (v) pauseAll(m)
  else if (m.started === 1) playMusic(m)
}
// how many elements are playing (the tests: one, two only while they cross fade)
export const playingCount = (m) => m.els.filter((el) => el && !el.paused).length

function finishFade(m) {
  const o = m.out
  m.out = -1
  if (o < 0) return
  const el = m.els[o]
  if (el && !el.paused) el.pause()
  const t = m.io.ctx.currentTime
  const g = m.gains[o].gain
  g.cancelScheduledValues(t)
  g.setValueAtTime(0, t)
  const h = m.gains[m.cur].gain
  h.cancelScheduledValues(t)
  h.setValueAtTime(1, t)
}
// the next piece takes over: the other element plays it from where the overlap says (`late`: how far past the fade's
// start this one already is), the two gains cross over the rest of the cross fade
function crossTo(m, late, left) {
  const n = m.pieces.length
  const j = 1 - m.cur
  const nextPiece = (m.piece + 1) % n
  let el = m.els[j]
  if (!el || m.pieceOf[j] !== nextPiece) el = load(m, j, nextPiece)
  if (!el) return
  if (m.out >= 0) finishFade(m)
  try {
    el.currentTime = late > 0 ? late : 0
  } catch {
    // (not seekable yet: it starts from its start)
  }
  const o = m.cur
  m.out = o
  m.cur = j
  m.piece = nextPiece
  m.nextReady = 0
  m.lastSave = 0
  const c = m.io.ctx
  const t = c.currentTime
  const span = Math.max(0.05, left)
  const go = m.gains[o].gain
  const gi = m.gains[j].gain
  go.cancelScheduledValues(t)
  go.setValueAtTime(1, t)
  go.linearRampToValueAtTime(0, t + span)
  gi.cancelScheduledValues(t)
  gi.setValueAtTime(0, t)
  gi.linearRampToValueAtTime(1, t + span)
  writePlace(m, m.piece, 0)
  if (canPlay(m)) tryPlay(el)
}
// an element's time moved on (its timeupdate, a few times a second while it plays)
export function musicTime(m, i) {
  if (i !== m.cur) return
  const el = m.els[i]
  const t = el.currentTime
  const d = lengthOf(m, i)
  const A = M()
  if (t - m.lastSave >= A.saveEvery || t < m.lastSave) {
    m.lastSave = t
    writePlace(m, m.piece, t)
  }
  if (!(d > 0)) return
  const left = d - t
  // about `ahead` seconds before the end, the next piece starts loading in the other element
  if (m.nextReady === 0 && left <= A.ahead) {
    m.nextReady = 1
    const next = load(m, 1 - i, (m.piece + 1) % m.pieces.length)
    if (next) {
      next.preload = 'auto'
      next.load?.()
    }
  }
  // the last `crossfade` seconds: the two cross fade (the pieces overlap by that much)
  if (left <= A.crossfade && m.out < 0) crossTo(m, A.crossfade - left, left)
}
// an element reached its end: the one fading out stops; the playing one with no fade yet (a throttled tab) hands over
export function musicEnded(m, i) {
  if (i === m.out) {
    finishFade(m)
    return
  }
  if (i === m.cur) crossTo(m, M().crossfade, 0)
}
