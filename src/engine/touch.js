import config from '../game.config.js'

// (Run 29) PHONES AND TABLETS: the touch controls' logic in plain JavaScript (no React, no three.js, no browser: the
// Node tests drive it). Only on a touch screen (a coarse pointer with touch points: isTouchDevice); a desktop never
// runs any of it (its mouse and keys are unchanged).
//  MOVE  a small floating brass ring appears where the left thumb lands on the left half of the screen; dragging its
//        glass knob sets the way and the speed (walking; near the ring's edge a jog; with Run, a run); lifted, it fades
//  LOOK  a drag anywhere else turns you (touch.lookSensitivity radians a pixel, eased over a few frames: smoothed)
//  USE   a short tap (under touch.tapMs, moving less than touch.slop) uses what is under it (Interact.jsx: within reach,
//        as E does, the nearest within touch.tolerance pixels counting); in a close view it works the part under it;
//        a long press (touch.longMs) turns a wheel back (the right click)
//  MAP   a two finger tap opens the map; on the big map a pinch zooms and one finger pans (createPinch)
//  CODEX a swipe turns its pages (swipeOf)
// Every number a frame or a move changes lives in the state's own fields or typed arrays (no garbage).

const T = () => config.touch

// a touch screen: the primary pointer coarse, with touch points (a desktop with a touch screen keeps the desktop)
export function isTouchDevice(win = globalThis.window, nav = globalThis.navigator) {
  try {
    return !!(win?.matchMedia?.('(pointer: coarse)')?.matches && (nav?.maxTouchPoints ?? 0) > 0)
  } catch {
    return false
  }
}
// decided once, at load (never per frame)
export const TOUCH = isTouchDevice()

export const NONE = 0
export const TAP = 1
export const LONG = 2
export const TWO_TAP = 3
const FREE = 0
const RING = 1
const LOOK = 2
const SLOTS = 6

export function createTouch() {
  const t = {
    n: SLOTS,
    id: new Float64Array(SLOTS).fill(-1), // each finger's own id (its touch identifier or pointer id; -1: a free slot; Run 33: a double, so any id the browser gives fits)
    kind: new Uint8Array(SLOTS), // 0 free, 1 the move ring, 2 a look drag
    born: new Uint8Array(SLOTS), // (Run 33) 1: it landed as the move ring (its job: walking, even while a two finger tap might still be)
    x0: new Float64Array(SLOTS), // where it landed (CSS pixels)
    y0: new Float64Array(SLOTS),
    x: new Float64Array(SLOTS), // where it is
    y: new Float64Array(SLOTS),
    t0: new Float64Array(SLOTS), // when it landed (ms)
    moved: new Uint8Array(SLOTS), // 1 once it moved past touch.slop
    pair: new Uint8Array(SLOTS), // 1: one of a two finger tap's two
    w: 1280, // the screen (CSS pixels)
    h: 720,
    ring: -1, // the move ring's slot (-1: none)
    rx: 0, // its middle (CSS pixels)
    ry: 0,
    kx: 0, // its knob, from its middle (CSS pixels)
    ky: 0,
    mf: 0, // the move: forward (−1 .. 1)...
    ms: 0, // ...and to the right
    mk: 0, // ...how fast: 0 .. 1 (1 at the jog's edge: walking speed)
    jog: 0, // 1 near the ring's edge: a jog (with Run, a run)
    lookX: 0, // the look drags not yet turned (pixels)
    lookY: 0,
    dYaw: 0, // this frame's turn (radians: stepTouch)
    dPitch: 0,
    pairUp: 0, // a two finger tap: how many of its two have lifted
    pairOk: 1, // ...0 once either moved or held too long
    ex: 0, // the last event's place (CSS pixels): a tap's, a long press's
    ey: 0,
    rise: 0, // (TouchControls.jsx) the rise button held: Space held (with Fly)
    jump: 0, // ...just pressed: a jump (Player.jsx takes it)
    view: null, // (TouchControls.jsx) redraws the ring after a finger moves (an input event, never a frame)
  }
  return t
}
// the one state the game shares (Player.jsx moves you by it, TouchControls.jsx draws the ring)
export const touch = createTouch()

const slotOf = (t, id) => {
  for (let i = 0; i < t.n; i++) if (t.id[i] === id) return i
  return -1
}
const active = (t) => {
  let n = 0
  for (let i = 0; i < t.n; i++) if (t.id[i] >= 0) n++
  return n
}

// a finger lands (x, y CSS pixels, now ms); `canMove`: the ring may appear (walking: not in a close view or the map)
export function touchStart(t, id, x, y, now, canMove = true) {
  // (Run 33) an id still held from a finger whose lift never came: that old finger ends first (never a reused slot
  // left as the ring with a look's job)
  if (slotOf(t, id) >= 0) touchCancel(t, id)
  let i = -1
  for (let k = 0; k < t.n && i < 0; k++) if (t.id[k] < 0) i = k
  if (i < 0) return -1
  const C = T()
  t.id[i] = id
  t.x0[i] = t.x[i] = x
  t.y0[i] = t.y[i] = y
  t.t0[i] = now
  t.moved[i] = 0
  t.pair[i] = 0
  t.born[i] = 0
  // a second finger soon after the first: a two finger tap, maybe
  for (let k = 0; k < t.n; k++) {
    if (k === i || t.id[k] < 0) continue
    if (now - t.t0[k] <= C.twoWindow && t.moved[k] === 0 && active(t) === 2) {
      t.pair[k] = 1
      t.pair[i] = 1
      t.pairUp = 0
      t.pairOk = 1
      // (the first had brought up the move ring: a two finger tap never walks)
      if (t.ring === k) {
        t.ring = -1
        t.kind[k] = LOOK
        t.kx = t.ky = t.mf = t.ms = t.mk = t.jog = 0
      }
    }
  }
  if (canMove && t.ring < 0 && x < t.w * C.ring.side && t.pair[i] === 0) {
    t.born[i] = 1
    placeRing(t, i)
  } else t.kind[i] = LOOK
  return i
}
// the move ring for slot i, where its finger landed (kept a little in from the screen's edges), its knob where it is
function placeRing(t, i) {
  const C = T().ring
  const r = C.size / 2 + C.margin
  const x = t.x0[i]
  const y = t.y0[i]
  t.kind[i] = RING
  t.ring = i
  t.rx = x < r ? r : x > t.w - r ? t.w - r : x
  t.ry = y < r ? r : y > t.h - r ? t.h - r : y
  t.kx = t.x[i] - t.rx
  t.ky = t.y[i] - t.ry
  moveFromKnob(t)
}
// (Run 33) a two finger tap that is not one after all (a finger moved or lifted late): the finger that landed as the
// move ring gets its walking back (a quick walk and look together never leaves both fingers doing nothing)
function unpair(t) {
  t.pairOk = 0
  if (t.ring >= 0) return
  for (let k = 0; k < t.n; k++) {
    if (t.id[k] >= 0 && t.born[k] === 1) {
      placeRing(t, k)
      return
    }
  }
}
function moveFromKnob(t) {
  const C = T().ring
  const R = C.size / 2
  const len = Math.sqrt(t.kx * t.kx + t.ky * t.ky)
  if (len > R) {
    t.kx *= R / len
    t.ky *= R / len
  }
  const mag = len > R ? 1 : len / R
  if (mag < C.dead || len < 1e-6) {
    t.mf = 0
    t.ms = 0
    t.mk = 0
    t.jog = 0
    return
  }
  const m = (mag - C.dead) / (1 - C.dead)
  t.mf = (-t.ky / Math.max(len, 1e-6)) * m
  t.ms = (t.kx / Math.max(len, 1e-6)) * m
  t.jog = m >= C.jog ? 1 : 0
  t.mk = m >= C.jog ? 1 : m / C.jog
}
// a finger moves
export function touchMove(t, id, x, y) {
  const i = slotOf(t, id)
  if (i < 0) return
  const C = T()
  const dx = x - t.x[i]
  const dy = y - t.y[i]
  t.x[i] = x
  t.y[i] = y
  if (t.moved[i] === 0) {
    const ox = x - t.x0[i]
    const oy = y - t.y0[i]
    if (ox * ox + oy * oy > C.slop * C.slop) {
      t.moved[i] = 1
      if (t.pair[i] === 1 && t.pairOk === 1) unpair(t)
    }
  }
  if (t.kind[i] === RING) {
    t.kx = x - t.rx
    t.ky = y - t.ry
    moveFromKnob(t)
  } else if (t.kind[i] === LOOK && t.moved[i] === 1 && (t.pair[i] === 0 || t.pairOk === 0)) {
    t.lookX += dx
    t.lookY += dy
  }
}
// a finger lifts: what it was (NONE, TAP, LONG or TWO_TAP; its place in t.ex, t.ey)
export function touchEnd(t, id, x, y, now) {
  const i = slotOf(t, id)
  if (i < 0) return NONE
  const C = T()
  const held = now - t.t0[i]
  const still = t.moved[i] === 0
  t.ex = t.x0[i]
  t.ey = t.y0[i]
  let ev = NONE
  if (t.pair[i] === 1) {
    if (!still || held > C.tapMs) t.pairOk = 0
    t.pairUp++
    if (t.pairUp >= 2) {
      ev = t.pairOk === 1 ? TWO_TAP : NONE
      t.pairUp = 0
    }
  } else if (still && held < C.tapMs) ev = TAP
  else if (still && held >= C.longMs) ev = LONG
  if (i === t.ring) {
    t.ring = -1
    t.kx = 0
    t.ky = 0
    t.mf = 0
    t.ms = 0
    t.mk = 0
    t.jog = 0
  }
  t.id[i] = -1
  t.kind[i] = FREE
  t.pair[i] = 0
  t.born[i] = 0
  if (t.pairOk === 0) unpair(t) // (Run 33: its partner of a two finger tap that was not one walks again)
  return ev
}
// a finger taken away by the browser (pointercancel): it lifts, never as a tap (nor a two finger tap with it)
export function touchCancel(t, id) {
  touchEnd(t, id, 0, 0, Infinity)
  return NONE
}
// every finger gone (the page hidden, the window's focus lost)
export function touchClear(t) {
  for (let i = 0; i < t.n; i++) {
    t.id[i] = -1
    t.kind[i] = FREE
    t.pair[i] = 0
    t.born[i] = 0
  }
  t.ring = -1
  t.kx = t.ky = t.mf = t.ms = t.mk = t.jog = 0
  t.lookX = t.lookY = 0
  t.dYaw = t.dPitch = 0
  t.pairUp = 0
  t.pairOk = 1
  t.rise = 0 // (Run 33: the rise button's hold goes too)
}

// (Run 33) EACH FINGER OWNS ITS JOB. The world's listeners (Player.jsx), in plain JavaScript so Node can drive them:
// a finger's job (walking if it lands as the move ring, looking anywhere else) ends only when that same finger lifts
// or is cancelled. With touch events (every phone and tablet browser) a job ends only when its finger is gone from the
// browser's own list of fingers still on the screen (e.touches): a lift or a cancel of one finger never ends another,
// and a finger whose lift never came is ended (never as a tap) at the next touch event. Pointer events are the
// fallback (a touch screen without touch events), by pointerId. Every finger's job ends when the page is hidden or
// left, the window loses focus or the screen turns. touchmove's default is prevented (no scroll, pull to refresh or
// zoom); its listener is the only one not passive. h: started() (fingers count once you are in the world), canMove()
// (a landing may bring up the move ring), lift(ev) (a TAP, LONG or TWO_TAP at a lift; its place in t.ex, t.ey),
// now() (ms; performance.now), touchEvents (true or false: which events; by default touch events where there are any).
// Returns the remover. Input events only, never a frame.
const hasId = (list, id) => {
  if (!list) return false
  for (let k = 0; k < list.length; k++) if (list[k].identifier === id) return true
  return false
}
const findId = (list, id) => {
  if (!list) return null
  for (let k = 0; k < list.length; k++) if (list[k].identifier === id) return list[k]
  return null
}
export function attachTouch(t, el, win, doc, h = {}) {
  const now = h.now || (() => performance.now())
  const started = h.started || (() => true)
  const canMove = h.canMove || (() => true)
  const lift = h.lift || (() => {})
  const view = () => t.view?.()
  const size = () => {
    t.w = win.innerWidth
    t.h = win.innerHeight
  }
  const offs = []
  const on = (target, type, fn, opts) => {
    target.addEventListener(type, fn, opts)
    offs.push(() => target.removeEventListener(type, fn, opts))
  }
  const viaTouch = h.touchEvents !== undefined ? !!h.touchEvents : 'ontouchstart' in win
  if (viaTouch) {
    // still on the screen? (the browser's list; without one, every finger not in this event's changed list)
    const down = (e, id) => (e.touches ? hasId(e.touches, id) : !hasId(e.changedTouches, id))
    // every finger we hold that the browser no longer has: lifted (in this event's changed list: maybe a tap) or lost
    const ends = (e, lifting) => {
      let n = 0
      for (let i = 0; i < t.n; i++) {
        const id = t.id[i]
        if (id < 0 || down(e, id)) continue
        n++
        const p = lifting ? findId(e.changedTouches, id) : null
        if (p) {
          const ev = touchEnd(t, id, p.clientX, p.clientY, now())
          if (ev !== NONE) lift(ev)
        } else touchCancel(t, id)
      }
      return n
    }
    on(
      el,
      'touchstart',
      (e) => {
        ends(e, false) // (a finger whose lift never came)
        if (!started()) return view()
        size()
        const c = e.changedTouches
        const tm = now()
        const mv = canMove()
        for (let k = 0; k < c.length; k++) touchStart(t, c[k].identifier, c[k].clientX, c[k].clientY, tm, mv)
        view()
      },
      { passive: true },
    )
    on(
      el,
      'touchmove',
      (e) => {
        if (e.cancelable) e.preventDefault() // (never a scroll, a pull to refresh or a zoom)
        ends(e, false)
        const c = e.changedTouches
        for (let k = 0; k < c.length; k++) touchMove(t, c[k].identifier, c[k].clientX, c[k].clientY)
        view()
      },
      { passive: false },
    )
    on(
      el,
      'touchend',
      (e) => {
        ends(e, true)
        view()
      },
      { passive: true },
    )
    on(
      el,
      'touchcancel',
      (e) => {
        ends(e, false)
        view()
      },
      { passive: true },
    )
  } else {
    const isTouch = (e) => e.pointerType === 'touch'
    on(el, 'pointerdown', (e) => {
      if (!isTouch(e) || !started()) return
      size()
      touchStart(t, e.pointerId, e.clientX, e.clientY, now(), canMove())
      try {
        el.setPointerCapture?.(e.pointerId) // (its moves and its lift reach here wherever it slides)
      } catch {
        // (a pointer already gone)
      }
      view()
    })
    on(el, 'pointermove', (e) => {
      if (!isTouch(e)) return
      touchMove(t, e.pointerId, e.clientX, e.clientY)
      view()
    })
    on(el, 'pointerup', (e) => {
      if (!isTouch(e)) return
      const ev = touchEnd(t, e.pointerId, e.clientX, e.clientY, now())
      view()
      if (ev !== NONE) lift(ev)
    })
    on(el, 'pointercancel', (e) => {
      if (!isTouch(e)) return
      touchCancel(t, e.pointerId) // (never a tap)
      view()
    })
  }
  // every job ends: the page hidden or left (another app, the screen locked), the focus lost, the screen turned
  const gone = () => {
    touchClear(t)
    view()
  }
  on(win, 'blur', gone)
  on(win, 'pagehide', gone)
  on(win, 'orientationchange', gone)
  const so = win.screen?.orientation
  if (so?.addEventListener) on(so, 'change', gone)
  on(doc, 'visibilitychange', () => {
    if (doc.hidden) gone()
  })
  on(el, 'contextmenu', (e) => e.preventDefault()) // (a long press never brings up a menu)
  return () => {
    for (const off of offs) off()
    offs.length = 0
  }
}
// one frame: this frame's share of the look drags, smoothed (touch.lookSmooth: bigger = snappier), in radians
export function stepTouch(t, dt) {
  const C = T()
  const k = 1 - Math.exp(-C.lookSmooth * dt)
  let ox = t.lookX * k
  let oy = t.lookY * k
  t.lookX -= ox
  t.lookY -= oy
  // (the last hair of it turned at once: nothing lost, nothing left creeping)
  if (t.lookX * t.lookX + t.lookY * t.lookY < 1e-4) {
    ox += t.lookX
    oy += t.lookY
    t.lookX = 0
    t.lookY = 0
  }
  t.dYaw = ox * C.lookSensitivity
  t.dPitch = oy * C.lookSensitivity
}

// A TAP WITH A TOUCH TOLERANCE: pickAt(x, y) → what is there or null; tried at the tap, then on rings round it out to
// `tol` pixels (touch.tolerance), touch.toleranceStep apart and their tries as far apart along each ring, the nearest
// ring first: the nearest part within it counts (a part as small as the step is never missed). Not per frame (a tap).
export function nearestPick(pickAt, x, y, tol = T().tolerance) {
  const hit = pickAt(x, y)
  if (hit != null) return hit
  const step = T().toleranceStep
  for (let r = Math.min(step, tol); r <= tol + 1e-9; r = r + step > tol && r < tol ? tol : r + step) {
    const n = Math.max(6, Math.ceil((Math.PI * 2 * r) / step))
    const turn = (r / step) % 2 === 1 ? Math.PI / n : 0 // (every other ring turned half a try: no gaps line up)
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + turn
      const h = pickAt(x + Math.cos(a) * r, y + Math.sin(a) * r)
      if (h != null) return h
    }
  }
  return null
}
// a press in a close view, classified at its lift: TAP, LONG or NONE (a drag, or between the two)
export function pressOf(heldMs, movedPx) {
  const C = T()
  if (movedPx > C.slop) return NONE
  if (heldMs < C.tapMs) return TAP
  if (heldMs >= C.longMs) return LONG
  return NONE
}
// a swipe on the Codex: −1 (back a page: the finger moved right), 1 (on: moved left) or 0
export function swipeOf(dx, dy, ms) {
  const S = T().swipe
  if (ms > S.ms || Math.abs(dx) < S.px || Math.abs(dx) < Math.abs(dy) * S.straight) return 0
  return dx < 0 ? 1 : -1
}

// THE BIG MAP'S PINCH: two fingers zoom round their middle; one pans (BigMap.jsx). p.scale: their spread now over
// their spread when the second landed; p.mx, p.my their middle; p.n how many are down.
export function createPinch() {
  return { id: new Int32Array(2).fill(-1), x: new Float64Array(2), y: new Float64Array(2), n: 0, d0: 1, scale: 1, mx: 0, my: 0, lx: 0, ly: 0 }
}
const spread = (p) => Math.hypot(p.x[0] - p.x[1], p.y[0] - p.y[1])
export function pinchDown(p, id, x, y) {
  let i = p.id[0] === id ? 0 : p.id[1] === id ? 1 : p.id[0] < 0 ? 0 : p.id[1] < 0 ? 1 : -1
  if (i < 0) return -1 // (a third finger: ignored, the pinch goes on as it was)
  p.id[i] = id
  p.x[i] = x
  p.y[i] = y
  p.n = (p.id[0] >= 0 ? 1 : 0) + (p.id[1] >= 0 ? 1 : 0)
  if (p.n === 2) {
    p.d0 = Math.max(1, spread(p))
    p.scale = 1
    p.mx = (p.x[0] + p.x[1]) / 2
    p.my = (p.y[0] + p.y[1]) / 2
  }
  p.lx = x
  p.ly = y
  return p.n
}
// a finger moves: with two, p.scale and the middle change; returns how many are down
export function pinchMove(p, id, x, y) {
  const i = p.id[0] === id ? 0 : p.id[1] === id ? 1 : -1
  if (i < 0) return p.n
  p.x[i] = x
  p.y[i] = y
  if (p.n === 2) {
    p.scale = spread(p) / p.d0
    p.mx = (p.x[0] + p.x[1]) / 2
    p.my = (p.y[0] + p.y[1]) / 2
  }
  return p.n
}
export function pinchUp(p, id) {
  const i = p.id[0] === id ? 0 : p.id[1] === id ? 1 : -1
  if (i >= 0) p.id[i] = -1
  p.n = (p.id[0] >= 0 ? 1 : 0) + (p.id[1] >= 0 ? 1 : 0)
  p.scale = 1
  return p.n
}
