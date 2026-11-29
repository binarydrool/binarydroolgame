import { useEffect, useRef } from 'react'
import config from '../game.config.js'
import { touch } from '../engine/touch.js'

// (Run 29) THE TOUCH CONTROLS (phones and tablets only: App.jsx mounts this on a touch screen; engine/touch.js the
// gestures, Player.jsx the rest). HTML over the world, nothing in 3D:
//  • the move ring: a small floating brass ring with a glass knob (touch.ring.size) where the left thumb lands,
//    fading away when lifted (redrawn by touch.view after a finger moves: an input event, never a frame)
//  • small brass icons in the mute button's style (touch.icon.size, inside the safe area): top right the map and the
//    Codex (and mute: MuteButton.jsx); top left a back arrow, only in a close view, the map or the Codex; with Fly, a
//    rise button bottom right above the corner map (held: up)
// Their presses never reach the world (stopPropagation), and they let go of the focus.
const icon = {
  map: (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="5.6" />
      <circle cx="8" cy="8" r="2.4" />
      <path d="M8 2.4 V5.6 M8 10.4 V13.6 M2.4 8 H5.6 M10.4 8 H13.6" />
    </svg>
  ),
  codex: (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 4.2 C6.4 3.2 4.4 3 2.6 3.4 V12.6 C4.4 12.2 6.4 12.4 8 13.4 C9.6 12.4 11.6 12.2 13.4 12.6 V3.4 C11.6 3 9.6 3.2 8 4.2 Z" />
      <path d="M8 4.2 V13.4" />
    </svg>
  ),
  back: (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M9.8 3.6 L5.4 8 L9.8 12.4" />
    </svg>
  ),
  rise: (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M4 9.6 L8 5.6 L12 9.6" />
      <path d="M4 13 L8 9 L12 13" />
    </svg>
  ),
}

function Icon({ kind, label, style, onClick, onDown, onUp }) {
  return (
    <button
      type="button"
      className={`touch-icon is-${kind}`}
      style={style}
      aria-label={label}
      onPointerDown={(e) => {
        e.stopPropagation()
        onDown?.(e)
      }}
      onPointerUp={(e) => {
        e.stopPropagation()
        onUp?.(e)
      }}
      onPointerCancel={(e) => onUp?.(e)}
      onPointerLeave={(e) => onUp?.(e)}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => {
        e.stopPropagation()
        e.currentTarget.blur()
        onClick?.()
      }}
    >
      {icon[kind]}
    </button>
  )
}

export default function TouchControls({ back, onBack, onMap, onCodex, canRise, hidden }) {
  const ring = useRef(null)
  const knob = useRef(null)
  // the move ring follows touch's state after every finger event
  useEffect(() => {
    const R = config.touch.ring
    touch.view = () => {
      const r = ring.current
      const k = knob.current
      if (!r || !k) return
      const on = touch.ring >= 0
      r.classList.toggle('is-on', on)
      if (on) {
        r.style.left = `${touch.rx - R.size / 2}px`
        r.style.top = `${touch.ry - R.size / 2}px`
        k.style.transform = `translate(${touch.kx.toFixed(1)}px, ${touch.ky.toFixed(1)}px)`
      }
    }
    return () => {
      touch.view = null
      touch.rise = 0
    }
  }, [])
  // (Run 29 scan) the rise arrow gone while held (a view or the map opened, the final shot): its hold lets go too
  useEffect(() => {
    if (!canRise || hidden) touch.rise = 0
  }, [canRise, hidden])
  const I = config.touch.icon
  const R = config.touch.ring
  const top = `calc(env(safe-area-inset-top, 0px) + ${I.margin}px)`
  const right = (i) => `calc(env(safe-area-inset-right, 0px) + ${I.margin + i * (I.size + I.gap)}px)`
  const size = { width: I.size, height: I.size, '--hit-pad': `${Math.max(0, (I.hit - I.size) / 2)}px` } // (Run 34: the finger target, styles.css ::before)
  // (Run 33) the rise is held by the finger that pressed it: another finger's lift or leave never lets it go
  const riser = useRef(-1)
  const lift = (e) => {
    riser.current = e.pointerId
    touch.rise = 1
    touch.jump = 1
  }
  const drop = (e) => {
    if (e.pointerId !== riser.current) return
    riser.current = -1
    touch.rise = 0
  }
  return (
    <div className={`touch-controls${hidden ? ' is-hidden' : ''}`} style={{ '--ring-fade': `${R.fadeSeconds}s` }}>
      <div ref={ring} className="touch-ring" style={{ width: R.size, height: R.size }} aria-hidden="true">
        <div ref={knob} className="touch-knob" style={{ width: R.knob, height: R.knob, left: (R.size - R.knob) / 2, top: (R.size - R.knob) / 2 }} />
      </div>
      {!hidden && (
        <>
          <Icon kind="codex" label="the Codex" style={{ ...size, top, right: right(0) }} onClick={onCodex} />
          <Icon kind="map" label="the map" style={{ ...size, top, right: right(1) }} onClick={onMap} />
          {back && <Icon kind="back" label="back" style={{ ...size, top, left: `calc(env(safe-area-inset-left, 0px) + ${I.margin}px)` }} onClick={onBack} />}
          {canRise && <Icon kind="rise" label="rise (hold)" style={{ ...size, right: right(0), bottom: `calc(env(safe-area-inset-bottom, 0px) + ${config.map.legendMargin + config.map.legendSize + I.gap}px)` }} onDown={lift} onUp={drop} />}
        </>
      )}
    </div>
  )
}
