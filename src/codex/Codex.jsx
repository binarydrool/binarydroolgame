import { useEffect, useMemo, useState } from 'react'
import config from '../game.config.js'
import { codexPages, earnedCount, ALL } from '../progress/codex.js'

// THE CODEX (Run 16): a brass bound book over the world (an HTML overlay:
// nothing in the 3D world costs anything while it is closed). C opens it
// (or the Codex button on the M map); the mouse is freed and walking
// stops; C or Esc closes it (App.jsx). Its pages go by act (Act 1 to 5,
// then the Gate): each solved lesson's entry shows its name, its real name
// (e.g. "a half adder"), its Codex line and a small drawing of its rule
// where it helps; an unsolved one shows "???" in its place. A page count
// and the gems sit at its foot. "Make a cheat sheet" opens the one page
// sheet to print (CheatSheet.jsx).

// A small drawing of a rule: rows of bytes (lamps, lit = 1) or a small table.
export function Figure({ figure }) {
  if (!figure) return null
  if (figure.kind === 'bytes') {
    return (
      <div className="fig-bytes">
        {figure.rows.map(([label, bits], i) => (
          <div className="fig-byte" key={i}>
            <span className="fig-label">{label}</span>
            <span className="fig-lamps">
              {[...bits].map((b, j) => (
                <i key={j} className={b === '1' ? 'is-on' : ''} />
              ))}
            </span>
            <span className="fig-bits">{bits}</span>
          </div>
        ))}
      </div>
    )
  }
  return (
    <table className="fig-table">
      <thead>
        <tr>
          {figure.head.map((h, i) => (
            <th key={i}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {figure.rows.map((r, i) => (
          <tr key={i}>
            {r.map((c, j) => (
              <td key={j}>{c}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Entry({ e }) {
  if (!e.earned) {
    return (
      <li className="codex-entry is-unknown">
        <h3>???</h3>
        <p className="codex-lesson">{e.extra ? 'something to find' : `lesson ${e.lesson}`}</p>
      </li>
    )
  }
  return (
    <li className={`codex-entry ${e.extra ? 'is-extra' : ''}`}>
      <h3>{e.name}</h3>
      <p className="codex-real">{e.real}</p>
      <p className="codex-text">{e.text}</p>
      <Figure figure={e.figure} />
    </li>
  )
}

export default function Codex({ progress, onClose, onSheet, onLook }) {
  const pages = useMemo(() => codexPages(progress), [progress])
  // open on the last page with something earned
  const [page, setPage] = useState(() => {
    let last = 0
    pages.forEach((pg, i) => {
      if (pg.entries.some((e) => e.earned)) last = i
    })
    return last
  })
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'ArrowRight' || e.key === 'PageDown') setPage((v) => Math.min(pages.length - 1, v + 1))
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') setPage((v) => Math.max(0, v - 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pages.length])
  const pg = pages[page]
  const got = earnedCount(progress)
  return (
    <div className="codex-overlay" onClick={onLook} role="dialog" aria-label="The Codex">
      <div className="codex-book" onClick={(e) => e.stopPropagation()}>
        <i className="codex-corner is-tl" />
        <i className="codex-corner is-tr" />
        <i className="codex-corner is-bl" />
        <i className="codex-corner is-br" />
        <header className="codex-head">
          <h1>The Codex</h1>
          <nav className="codex-tabs">
            {pages.map((p, i) => (
              <button type="button" key={i} className={i === page ? 'is-here' : ''} onClick={() => setPage(i)}>
                {p.title.split(':')[0]}
              </button>
            ))}
          </nav>
        </header>
        <section className="codex-page">
          <h2>{pg.title}</h2>
          <ul className="codex-entries">
            {pg.entries.map((e) => (
              <Entry key={e.id} e={e} />
            ))}
          </ul>
        </section>
        <footer className="codex-foot">
          <button type="button" className="codex-turn" disabled={page === 0} onClick={() => setPage(page - 1)} aria-label="the page before">
            ‹
          </button>
          <span>
            page {page + 1} of {pages.length}
          </span>
          <span>
            {got} of {ALL.length} entries
          </span>
          <span>
            gems {progress.gems} / {config.map.gems}
          </span>
          <button type="button" className="codex-sheet-button" onClick={onSheet}>
            make a cheat sheet
          </button>
          <button type="button" className="codex-turn" disabled={page === pages.length - 1} onClick={() => setPage(page + 1)} aria-label="the next page">
            ›
          </button>
          <button type="button" className="codex-close" onClick={onClose}>
            close
          </button>
        </footer>
        <p className="codex-help">C or Esc closes the Codex · ‹ › or the arrow keys turn the page · click outside it to look around</p>
      </div>
    </div>
  )
}
