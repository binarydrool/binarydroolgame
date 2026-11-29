import { useEffect, useMemo, useRef, useState } from 'react'
import config from '../game.config.js'
import { codexPages, earnedCount, ALL } from '../progress/codex.js'
import { TOUCH, swipeOf } from '../engine/touch.js'

// THE CODEX (Run 16): a book over the world (an HTML overlay: nothing in
// the 3D world costs anything while it is closed). C opens it (or the
// Codex button on the M map); the mouse is freed and walking stops; C or
// Esc closes it (App.jsx). Its pages go by act (Act 1 to 5, then the
// Gate). (Run 29) In the game's own style (smoked glass in a riveted brass
// frame, the hint card's), every entry numbered in play order with its
// name and its place (progress/codex.js entryView); a solved one shows its
// real name (e.g. "a half adder"), its Codex line and a small drawing of
// its rule in warm gold lines; an unsolved one "not yet solved". Its foot:
// the page arrows, how many are solved, the gems, "make a cheat sheet"
// (the one page sheet to print, CheatSheet.jsx) and close.

// (Run 20) A small circuit drawing in ink (a sector gate's: levels/gates/figures.js).
function CircuitItem({ it }) {
  const [kind, ...a] = it
  switch (kind) {
    case 'w': {
      const pts = []
      for (let i = 0; i + 1 < a.length; i += 2) pts.push(`${a[i]},${a[i + 1]}`)
      return <polyline points={pts.join(' ')} />
    }
    case 'bat': {
      const [x, y] = a
      return (
        <g>
          <line x1={x} y1={y - 14} x2={x} y2={y - 4} />
          <line x1={x - 8} y1={y - 4} x2={x + 8} y2={y - 4} />
          <line x1={x - 4} y1={y} x2={x + 4} y2={y} className="thick" />
          <line x1={x - 8} y1={y + 4} x2={x + 8} y2={y + 4} />
          <line x1={x - 4} y1={y + 8} x2={x + 4} y2={y + 8} className="thick" />
          <line x1={x} y1={y + 8} x2={x} y2={y + 14} />
          <text x={x + 9} y={y - 5} className="small">+</text>
        </g>
      )
    }
    case 'lamp': {
      const [x, y, lit] = a
      return (
        <g className={lit ? 'is-lit' : ''}>
          <circle cx={x} cy={y} r="7" />
          <line x1={x - 5} y1={y - 5} x2={x + 5} y2={y + 5} />
          <line x1={x - 5} y1={y + 5} x2={x + 5} y2={y - 5} />
        </g>
      )
    }
    case 'sw': {
      const [x, y, closed, vertical] = a
      if (vertical) return <g><circle cx={x} cy={y - 8} r="1.5" /><circle cx={x} cy={y + 8} r="1.5" /><line x1={x} y1={y + 8} x2={closed ? x : x + 7} y2={y - 7} /></g>
      return <g><circle cx={x - 8} cy={y} r="1.5" /><circle cx={x + 8} cy={y} r="1.5" /><line x1={x - 8} y1={y} x2={x + 7} y2={closed ? y : y - 7} /></g>
    }
    case 'res': {
      const [x, y, up] = a
      const z = up ? `${x},${y - 10} ${x + 4},${y - 7} ${x - 4},${y - 3} ${x + 4},${y + 1} ${x - 4},${y + 5} ${x + 4},${y + 8} ${x},${y + 10}` : `${x - 12},${y} ${x - 9},${y - 4} ${x - 5},${y + 4} ${x - 1},${y - 4} ${x + 3},${y + 4} ${x + 7},${y - 4} ${x + 10},${y + 4} ${x + 12},${y}`
      return <polyline points={z} />
    }
    case 'diode': {
      const [x, y, deg] = a
      return (
        <g transform={`rotate(${deg} ${x} ${y})`}>
          <line x1={x - 10} y1={y} x2={x + 10} y2={y} />
          <polygon points={`${x - 5},${y - 5} ${x - 5},${y + 5} ${x + 4},${y}`} />
          <line x1={x + 4} y1={y - 5} x2={x + 4} y2={y + 5} />
        </g>
      )
    }
    case 'coil': {
      const [x, y] = a
      return <path d={`M ${x} ${y - 16} a 4 4 0 1 1 0 8 a 4 4 0 1 1 0 8 a 4 4 0 1 1 0 8 a 4 4 0 1 1 0 8`} />
    }
    case 'cap': {
      const [x, y] = a
      return (
        <g>
          <line x1={x} y1={y - 8} x2={x} y2={y - 2} />
          <line x1={x - 8} y1={y - 2} x2={x + 8} y2={y - 2} className="thick" />
          <line x1={x - 8} y1={y + 2} x2={x + 8} y2={y + 2} className="thick" />
          <line x1={x} y1={y + 2} x2={x} y2={y + 8} />
        </g>
      )
    }
    case 'meter': {
      const [x, y, letter] = a
      return (
        <g>
          <circle cx={x} cy={y} r="8" />
          <text x={x} y={y + 3} className="mid">{letter}</text>
        </g>
      )
    }
    case 'tr': {
      const [x, y] = a
      return (
        <g>
          <circle cx={x} cy={y} r="9" />
          <line x1={x - 3} y1={y - 6} x2={x - 3} y2={y + 6} className="thick" />
          <line x1={x - 12} y1={y} x2={x - 3} y2={y} />
          <line x1={x - 3} y1={y - 3} x2={x + 6} y2={y - 10} />
          <line x1={x - 3} y1={y + 3} x2={x + 6} y2={y + 10} />
        </g>
      )
    }
    case 'dot':
      return <circle cx={a[0]} cy={a[1]} r="1.8" className="dot" />
    case 'txt':
      return (
        <text x={a[0]} y={a[1]} className="small">
          {a[2]}
        </text>
      )
  }
  return null
}
function CircuitFigure({ figure }) {
  return (
    <svg className="fig-circuit" viewBox={`0 0 ${figure.w} ${figure.h}`} aria-hidden="true">
      {figure.items.map((it, i) => (
        <CircuitItem key={i} it={it} />
      ))}
    </svg>
  )
}

// A small drawing of a rule: rows of bytes (lamps, lit = 1) or a small table.
export function Figure({ figure }) {
  if (!figure) return null
  if (figure.kind === 'circuit') return <CircuitFigure figure={figure} />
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

// (Run 29) an entry (progress/codex.js entryView: only what it may show): its number in play order, its own name and its
// place (as the map has it), where to look for an extra; solved, its real name, its line and its drawing; else "not yet solved"
function Entry({ e }) {
  return (
    <li className={`codex-entry${e.extra ? ' is-extra' : ''}${e.earned ? '' : ' is-unknown'}`}>
      <h3>
        <span className="codex-n">{e.n}</span>
        {e.name}
      </h3>
      <p className="codex-place">
        {e.place}
        {e.where && <span> · {e.where}</span>}
      </p>
      {e.earned ? (
        <>
          <p className="codex-real">{e.real}</p>
          <p className="codex-text">{e.text}</p>
          <Figure figure={e.figure} />
        </>
      ) : (
        <p className="codex-status">{e.status}</p>
      )}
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
  // (Run 29) a swipe across the page turns it (engine/touch.js swipeOf); a finger only, the mouse as before
  const swipe = useRef({ id: -1, x: 0, y: 0, t: 0 })
  const onDown = (e) => {
    if (e.pointerType !== 'touch') return
    swipe.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }
  }
  const onUp = (e) => {
    const s = swipe.current
    if (e.pointerId !== s.id) return
    s.id = -1
    const dir = swipeOf(e.clientX - s.x, e.clientY - s.y, performance.now() - s.t)
    if (dir !== 0) setPage((v) => Math.max(0, Math.min(pages.length - 1, v + dir)))
  }
  return (
    <div className="codex-overlay" onClick={onLook} role="dialog" aria-label="The Codex">
      {/* (Run 29) the game's own style: smoked glass in a riveted brass frame, filigree corners (the hint card's) */}
      <div className="codex-book brass-panel" onClick={(e) => e.stopPropagation()}>
        {['tl', 'tr', 'bl', 'br'].map((c) => (
          <span key={c} className={`hint-corner codex-corner is-${c}`} aria-hidden="true" />
        ))}
        <header className="codex-head">
          <h2>The Codex</h2>
          <nav className="codex-tabs">
            {pages.map((p, i) => (
              <button type="button" key={i} className={`brass-button codex-tab${i === page ? ' is-here' : ''}`} onClick={() => setPage(i)}>
                {p.title.split(':')[0]}
              </button>
            ))}
          </nav>
        </header>
        <section className="codex-page" onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={(e) => e.pointerId === swipe.current.id && (swipe.current.id = -1)}>
          <h3 className="codex-page-title">{pg.title}</h3>
          <ul className="codex-entries">
            {pg.entries.map((e) => (
              <Entry key={e.id} e={e} />
            ))}
          </ul>
        </section>
        <footer className="codex-foot">
          <button type="button" className="brass-button codex-turn" disabled={page === 0} onClick={() => setPage(page - 1)} aria-label="the page before">
            ‹
          </button>
          <span className="codex-count">
            page {page + 1} of {pages.length}
          </span>
          <button type="button" className="brass-button codex-turn" disabled={page === pages.length - 1} onClick={() => setPage(page + 1)} aria-label="the next page">
            ›
          </button>
          <span className="codex-count">
            solved {got} of {ALL.length}
          </span>
          <span className="codex-count">
            gems {progress.gems} of {config.map.gems}
          </span>
          <button type="button" className="codex-sheet-button brass-button" onClick={onSheet}>
            make a cheat sheet
          </button>
          <button type="button" className="brass-button codex-close" onClick={onClose}>
            close
          </button>
        </footer>
        <p className="codex-help">{TOUCH ? 'the back arrow closes · swipe to turn pages' : 'C or Esc closes · arrows turn pages'}</p>
      </div>
    </div>
  )
}
