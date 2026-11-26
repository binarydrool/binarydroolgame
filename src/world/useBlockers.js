import { useEffect } from 'react'
import { live } from '../engine/live.js'

// A machine's circles you can't walk through (layout.js), added to
// live.blockers while it stands (Player.jsx slides you round them).
// `on`: only while the machine is there (its sector unlocked).
export function useBlockers(list, height, on = true) {
  useEffect(() => {
    if (!on) return
    const bs = list.map((b) => ({ x: b.x, z: b.z, r: b.r, h: height }))
    live.blockers.push(...bs)
    return () => {
      for (const b of bs) {
        const i = live.blockers.indexOf(b)
        if (i >= 0) live.blockers.splice(i, 1)
      }
    }
  }, [list, height, on])
}
