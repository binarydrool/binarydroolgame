import { useEffect, useState } from 'react'
import config from '../game.config.js'
import { isMuted, onMute, setMuted } from '../engine/sound.js'
import { TOUCH } from '../engine/touch.js'

// (Run 27) THE MUTE TOGGLE: a small round brass button with a glass face and a
// fine engraved speaker (a thin slash across it when muted), bottom left
// (config.sound.mute; styles.css .mute-button). It mutes all sound, the music
// and every effect (engine/sound.js setMuted: the master gain to 0, the music
// paused so it downloads nothing), remembered in its own localStorage key.
// Clickable while the mouse is free; its press never reaches the world (it
// never locks the mouse), and it lets go of the focus (Space flies, never
// presses it again). An HTML overlay: nothing in the 3D world.
// (Run 29) On a touch screen it sits top right with the map and the Codex icons
// (touch.icon's size, inside the safe area: styles.css .mute-button.is-touch).
const touchSpot = () => {
  const I = config.touch.icon
  return { top: `calc(env(safe-area-inset-top, 0px) + ${I.margin}px)`, right: `calc(env(safe-area-inset-right, 0px) + ${I.margin + 2 * (I.size + I.gap)}px)`, width: I.size, height: I.size, '--hit-pad': `${Math.max(0, (I.hit - I.size) / 2)}px` } // (Run 34: its 44 px finger target)
}
export default function MuteButton({ hidden }) {
  const [muted, setM] = useState(isMuted)
  useEffect(() => onMute(setM), [])
  if (hidden) return null
  const M = config.sound.mute
  return (
    <button
      type="button"
      className={`mute-button ${muted ? 'is-muted' : ''}${TOUCH ? ' is-touch' : ''}`}
      style={TOUCH ? touchSpot() : { left: M.left, bottom: M.bottom, width: M.size, height: M.size }}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation()
        e.currentTarget.blur()
        setMuted(!muted)
      }}
      aria-pressed={muted}
      aria-label={muted ? 'sound off' : 'sound on'}
      title={muted ? 'sound off (click to turn it on)' : 'sound on (click to mute)'}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2.4 6.1 H4.9 L8.3 3.3 V12.7 L4.9 9.9 H2.4 Z" />
        {!muted && <path d="M10.4 6 A2.9 2.9 0 0 1 10.4 10 M12.2 4.1 A5.4 5.4 0 0 1 12.2 11.9" />}
        {muted && <path className="mute-slash" d="M2.3 13.7 L13.7 2.3" />}
      </svg>
    </button>
  )
}
