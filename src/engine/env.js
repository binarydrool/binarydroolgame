import config from '../game.config.js'

// THE DEV TOOLS' ONE SWITCH (Run 27). Every dev tool is OFF for every
// player on every host (localhost too) and always starts off at a page
// load: it is never saved anywhere and no address switch turns it on (the
// old ?play, ?perf, ?dev and ?states do nothing).
// The secret: hold Shift and press ? three times within dev.secret.seconds
// (the key "?", or "/" with Shift held, for other layouts). It toggles every
// dev tool on, and again off: the dev panel, the frame meter (F) with its
// full ?perf view, the close views' cheat buttons, the big map's crosshair
// and exact jumps, "play the whole game". Never while typing in a field.
// The dev code itself (src/dev/DevTools.jsx) is its own chunk, downloaded
// by a dynamic import only the first time the switch turns on.
export const devState = {
  on: false, // the tools are on
  step: null, // (set by the dev chunk) its one frame's work: the cheat button's script and "play the whole game"
  stop: null, // (set by the dev chunk) everything it runs stopped (the switch turned off)
}
const subs = new Set()
export const devOn = () => devState.on
// a listener for every toggle (on: true or false); returns its remover
export function onDev(fn) {
  subs.add(fn)
  return () => subs.delete(fn)
}
export function setDev(on) {
  const v = !!on
  if (v === devState.on) return
  devState.on = v
  if (!v) devState.stop?.()
  for (const f of subs) f(v)
}

// the secret code's presses: one small state, `t` the times of the presses in a row
export const createSecret = () => ({ t: [] })
const typing = (el) => !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName || ''))
export const isSecretKey = (e) => !!e.shiftKey && (e.key === '?' || e.key === '/')
// one keydown (`now` in ms): true when it completes the code (the caller toggles)
export function secretPress(st, e, now) {
  const S = config.dev.secret
  if (e.repeat || e.key === 'Shift') return false // holding Shift (or a key) is not a press
  if (typing(e.target) || !isSecretKey(e)) {
    st.t.length = 0 // any other key breaks the row
    return false
  }
  while (st.t.length && now - st.t[0] > S.seconds * 1000) st.t.shift()
  st.t.push(now)
  if (st.t.length < S.presses) return false
  st.t.length = 0
  return true
}

// the dev chunk, downloaded once, the first time the switch turns on
let chunk = null
export function loadDevTools() {
  if (!chunk) chunk = import('../dev/DevTools.jsx')
  return chunk
}
