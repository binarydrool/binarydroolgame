import { useCallback, useState } from 'react'
import config from './portal.config.js'
import OrbLabel from './OrbLabel.jsx'

// Backup portal for browsers without 3D graphics (WebGL): the still picture
// (the poster behind this) plus a CSS orb in the same spot, hugging its words.
export default function StaticPortal({ box, lay, device, onEnter, entering }) {
  const [fit, setFit] = useState(6)
  const onFit = useCallback((v) => setFit(v.d), [])
  const x = box.left + (lay.orb.x / 100) * box.W
  const y = box.top + (lay.orb.y / 100) * box.H
  const tpx = (config.orb.textSize / 100) * box.W
  const d = tpx * fit
  return (
    <div
      className="orb-static"
      style={{ left: x, top: y, width: d, height: d, '--d': `${d}px`, '--t': `${tpx}px`, transitionDuration: `${config.orb.changeSeconds}s` }}
    >
      <OrbLabel onEnter={onEnter} onFit={onFit} entering={entering} calm={device.reducedMotion} />
    </div>
  )
}
