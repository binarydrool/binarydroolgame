import { useEffect, useState } from 'react'
import { getCard, onCard } from '../progress/hintCard.js'

// (Run 19) THE RABBIT'S HINT CARD: a small paper card at the bottom middle
// of the screen (the jar's note's old paper look, its title in the Codex's
// Caveat, the text in a clear serif: no new font file). It shows when you
// click the white rabbit and goes away after a while, when you move, or
// when a new click replaces it (world/Critters.jsx; the text:
// progress/hints.js). An HTML overlay: nothing in the 3D world.
export default function HintCard({ hidden }) {
  const [card, setCard] = useState(getCard)
  useEffect(() => onCard(setCard), [])
  if (!card || hidden) return null
  return (
    <div className={`hint-card is-${card.level}`} role="status" aria-live="polite" key={`${card.n}-${card.at}`}>
      <h3>{card.title}</h3>
      <p>{card.text}</p>
    </div>
  )
}
