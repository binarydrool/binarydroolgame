// (Run 19) THE RABBIT'S HINT CARD: what the card shows now (or null), for
// the HTML overlay (codex/HintCard.jsx). Plain JS: the rabbit's click
// (world/Critters.jsx) shows one; the frame puts it away after
// rabbit.cardSeconds, or as soon as you move rabbit.cardMove, or a new
// click replaces it. Never saved.
let card = null
const subs = new Set()
export const getCard = () => card
// c: { title, text, level, n, at (seconds: the world's clock), x, z (where you stood) }
export function showCard(c) {
  card = c
  for (const f of subs) f(card)
}
export function hideCard() {
  if (!card) return
  card = null
  for (const f of subs) f(card)
}
export function onCard(f) {
  subs.add(f)
  return () => subs.delete(f)
}
