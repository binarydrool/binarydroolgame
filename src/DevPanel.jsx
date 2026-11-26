import { useState } from 'react'
import { live } from './engine/live.js'
import { sectorIdAt } from './sectors/geometry.js'
import { CODEX_ENTRY } from './levels/switchboard.js'
import { addCodex, finishLayer, unlockAll } from './progress/progress.js'
import { resetProgress, updateProgress } from './progress/store.js'

// ?dev only (on by default locally): a small panel to test with. Reset
// progress (a fresh game), solve the sector you stand in (so the sectors it
// opens become new), unlock everything (every locked sector opens; nothing
// is marked solved), fire the laser (from the Switchboard's emitter
// straight through the Gate to Sector A) and aim the mirrors (the solver
// turns and lifts A, B and C so the beam loops back into the Switchboard;
// held 9 s it locks: ?perf shows it). Esc frees the mouse to click it.
export default function DevPanel({ sectors }) {
  const [laser, setLaser] = useState(live.laser.on)
  const [aim, setAim] = useState(live.laser.aim)
  const solveHere = () => {
    const id = sectorIdAt(live.x, live.z)
    const s = sectors.find((x) => x.id === id)
    if (!s || s.ring === 0) return
    updateProgress((p) => {
      let q = finishLayer(p, id, 'prove')
      if (s.level === 1) q = addCodex(q, CODEX_ENTRY)
      return q
    })
  }
  const fire = () => {
    live.laser.on = !live.laser.on
    live.laser.version++
    setLaser(live.laser.on)
  }
  const aimMirrors = () => {
    live.laser.aim = !live.laser.aim
    live.laser.version++
    setAim(live.laser.aim)
  }
  return (
    <div className="dev-panel" onPointerDown={(e) => e.stopPropagation()}>
      <b>dev</b>
      <button type="button" onClick={resetProgress}>
        reset progress
      </button>
      <button type="button" onClick={solveHere}>
        solve this sector
      </button>
      <button type="button" onClick={() => updateProgress(unlockAll)}>
        unlock everything
      </button>
      <button type="button" onClick={fire}>
        {laser ? 'stop the laser' : 'fire the laser'}
      </button>
      <button type="button" onClick={aimMirrors}>
        {aim ? 'mirrors back to start' : 'aim the mirrors'}
      </button>
      <span>click a sector on a map to jump there</span>
    </div>
  )
}
