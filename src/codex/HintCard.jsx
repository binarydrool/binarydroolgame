import { useEffect, useState } from 'react'
import { getCard, onCard } from '../progress/hintCard.js'

// (Run 19) THE RABBIT'S HINT CARD: a small card at the bottom middle of the
// screen. (Run 25) In the game's own style, no paper: dark smoked glass in
// a riveted brass frame with small filigree corners and a thin warm inner
// glow, its title in brass small caps, the text a warm gold serif (the
// Codex's text font: no new font file). It shows when you
// click the white rabbit and goes away after a while, when you move, or
// when a new click replaces it (world/Critters.jsx; the text:
// progress/hints.js). An HTML overlay: nothing in the 3D world.
export default function HintCard({ hidden }) {
  const [card, setCard] = useState(getCard)
  useEffect(() => onCard(setCard), [])
  if (!card || hidden) return null
  return (
    <div className={`hint-card is-${card.level}`} role="status" aria-live="polite" key={`${card.n}-${card.at}`}>
      {['tl', 'tr', 'bl', 'br'].map((c) => (
        <span key={c} className={`hint-corner is-${c}`} aria-hidden="true" />
      ))}
      <h3>{card.title}</h3>
      <p>{card.text}</p>
    </div>
  )
}
