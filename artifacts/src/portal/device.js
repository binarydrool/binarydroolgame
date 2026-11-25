import { useEffect, useState } from 'react'
import config from './portal.config.js'

function read() {
  const w = window.innerWidth
  const h = window.innerHeight
  const art = w / h < config.phoneWhenShapeBelow ? 'phone' : 'desktop'
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  // "low" quality = phones and small touch screens: fewer particles, simpler shaders
  const low = art === 'phone' || (coarse && Math.min(w, h) < 820)
  return { art, low, coarse, reducedMotion, width: w, height: h }
}

// Which picture to use (by screen shape), quality level and reduced-motion flag.
// Updates live when the window is resized or the phone is rotated.
export function useDevice() {
  const [d, setD] = useState(read)
  useEffect(() => {
    let raf = 0
    const update = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const n = read()
        setD((o) => (o.art === n.art && o.low === n.low && o.reducedMotion === n.reducedMotion && o.coarse === n.coarse ? o : n))
      })
    }
    window.addEventListener('resize', update)
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    mq?.addEventListener?.('change', update)
    return () => {
      window.removeEventListener('resize', update)
      mq?.removeEventListener?.('change', update)
    }
  }, [])
  return d
}

export function webglAvailable() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}
