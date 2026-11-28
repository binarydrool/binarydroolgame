import { useMemo } from 'react'
import config from '../game.config.js'
import { cheatSheet } from '../progress/cheatSheet.js'

// THE CHEAT SHEET (Run 16): one printed page (it fits A4 and US Letter),
// in columns, holding every Codex entry earned so far and the reference
// tables earned (progress/cheatSheet.js works out the blocks and their
// columns, and the Node tests check the full sheet fits its line budget).
// It shows over the Codex as a preview; "print or save as PDF" opens the
// browser's print dialog, which prints only the sheet (styles.css @media
// print hides the game).

export default function CheatSheet({ progress, onClose }) {
  const S = config.cheatSheet
  const sheet = useMemo(() => cheatSheet(progress), [progress])
  const lh = `${S.lineHeight}pt`
  const style = { width: `${S.page.width}mm`, height: `${S.page.height}mm`, fontSize: `${S.font}pt`, lineHeight: lh, '--lh': lh, '--cols': S.columns }
  const empty = sheet.columns.every((c) => c.length === 0)
  return (
    <div className="sheet-overlay" role="dialog" aria-label="The cheat sheet">
      {/* (Run 27) its window in the rabbit's hint card's look: smoked glass, a riveted brass frame, filigree corners, brass buttons */}
      <div className="sheet-bar brass-panel">
        {['tl', 'tr', 'bl', 'br'].map((c) => (
          <span key={c} className={`hint-corner is-${c}`} aria-hidden="true" />
        ))}
        <h2>Cheat sheet</h2>
        <button type="button" className="brass-button" onClick={() => window.print()}>
          print or save as PDF
        </button>
        <button type="button" className="brass-button" onClick={onClose}>
          back to the Codex
        </button>
        <span>the print dialog's "Save as PDF" makes a file · A4 or US Letter</span>
      </div>
      <div className="sheet-scroll">
        <article className="cheat-sheet" style={style}>
          <header className="sheet-head">
            <h1>Cheat sheet</h1>
            <span>how the machine works, as far as you have come · gems {progress.gems} / {config.map.gems}</span>
          </header>
          {empty && <p className="sheet-empty">Nothing yet: solve a lesson and its line is written here.</p>}
          <div className="sheet-cols">
            {sheet.columns.map((col, c) => (
              <div className="sheet-col" key={c} style={{ height: `calc(${S.lines} * var(--lh))` }}>
                {col.map((b, i) =>
                  b.kind === 'entry' ? (
                    <div className="sheet-entry" key={i}>
                      {b.act && <h2>{b.act}</h2>}
                      <p className="sheet-entry-head">
                        <b>{b.name}</b>: <i>{b.real}</i>
                      </p>
                      <p>{b.text}</p>
                    </div>
                  ) : (
                    <div className="sheet-table" key={i}>
                      {b.act && <h2>{b.act}</h2>}
                      <p className="sheet-entry-head">
                        <b>{b.title}</b>
                      </p>
                      {b.rows.map((r, j) => (
                        <pre key={j}>{r}</pre>
                      ))}
                    </div>
                  ),
                )}
              </div>
            ))}
          </div>
        </article>
      </div>
    </div>
  )
}
