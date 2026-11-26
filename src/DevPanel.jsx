import { live } from './engine/live.js'
import { sectorIdAt } from './sectors/geometry.js'
import { CODEX_ENTRY } from './levels/switchboard.js'
import { addCodex, finishLayer, unlockAll } from './progress/progress.js'
import { resetProgress, updateProgress } from './progress/store.js'

// ?dev only: a small panel to test with. Reset progress (a fresh game),
// solve the sector you stand in (its Learn and Prove layers, so the next
// one in the chain becomes new), or unlock everything (every locked sector
// opens; nothing is marked solved). Esc frees the mouse to click it.
export default function DevPanel({ sectors }) {
  const solveHere = () => {
    const id = sectorIdAt(live.x, live.z)
    const s = sectors.find((x) => x.id === id)
    if (!s || s.ring === 0) return
    updateProgress((p) => {
      let q = finishLayer(finishLayer(p, id, 'learn'), id, 'prove')
      if (s.level === 1) q = addCodex(q, CODEX_ENTRY)
      return q
    })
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
      <span>click a sector on a map to jump there</span>
    </div>
  )
}
