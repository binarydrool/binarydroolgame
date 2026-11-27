import { useEffect, useRef, useState } from 'react'
import config from '../game.config.js'
import { live, onLifeEvent } from '../engine/live.js'
import { onFrame } from '../engine/loop.js'

// (Run 22) YOUR 3 LIVES: three small brass bulbs beside the corner map, lit
// warm (no words); one goes dark each time the spider catches you
// (world/Spider.jsx). Caught: a short red flash at the screen's edge. All 3
// lost: the screen dims, then you are set back at the start with all three
// lit again (your progress kept). HTML and CSS only: no 3D cost.
// (Run 23) THE LOCK'S GLOW: while the spider's laser holds you a red glow
// builds at the screen's edges (live.spider.lock, 0 to 1), over a close
// view too, so you can back out and run. Its strength is one of a fixed
// table of strings (spider.lock.glow.steps: no garbage), written only when
// it changes a step.
export default function Lives({ lives, hidden }) {
  const L = config.lives
  const M = config.map
  const [fx, setFx] = useState({ kind: '', n: 0 })
  useEffect(() => onLifeEvent((kind) => setFx((f) => ({ kind, n: f.n + 1 }))), [])
  const bulbs = []
  for (let i = 0; i < L.count; i++) bulbs.push(<i key={i} className={`life-bulb ${i < lives ? 'is-lit' : ''}`} style={{ width: L.bulb, height: L.bulb * 1.3 }} />)
  return (
    <>
      <div className={`lives ${hidden ? 'is-hidden' : ''}`} style={{ right: M.legendMargin + M.legendSize + 12, bottom: M.legendMargin + 6, gap: L.gap }} aria-hidden="true">
        {bulbs}
      </div>
      <LockGlow />
      {fx.kind === 'hit' && <div key={fx.n} className="life-flash" style={{ animationDuration: `${L.flashSeconds}s` }} aria-hidden="true" />}
      {fx.kind === 'dim' && <div key={fx.n} className="life-dim" style={{ animationDuration: `${L.dimSeconds}s` }} aria-hidden="true" />}
    </>
  )
}

const G = config.spider.lock.glow
const LEVELS = Array.from({ length: G.steps + 1 }, (_, i) => ((i / G.steps) * G.max).toFixed(3))
export function LockGlow() {
  const el = useRef(null)
  useEffect(() => {
    let shown = -1
    return onFrame(() => {
      const k = Math.round(Math.max(0, Math.min(1, live.spider.lock)) * G.steps)
      if (k === shown || !el.current) return
      shown = k
      el.current.style.opacity = LEVELS[k]
    })
  }, [])
  return <div ref={el} className="lock-glow" style={{ opacity: 0, '--lock': G.color }} aria-hidden="true" />
}
