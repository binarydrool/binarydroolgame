import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import config from './portal.config.js'
import { fontStack, fontWeight } from './fonts.js'

// The clickable part of the orb and its cycling words. It's a real HTML
// button (so keyboards and screen readers can use it), drawn over the
// glowing 3D orb. The browser draws the text, so every script is shaped
// properly (Arabic joining, Tamil and Devanagari vowel signs, etc).
//
// Sizes: the 3D orb (or the backup orb) sets CSS sizes on a parent:
// --t (the base text size in pixels) and --d (the orb's diameter). The orb is SMALL
// (orb.smallSize) for every word and a little bigger for the binary block
// (orb.binaryGrow); this tells it which. Every word is measured once its
// font loads (the letters' real ink, not the line box) and its text is
// shrunk, if needed, to fit inside the orb with its buffer to spare on each
// side (orb.bufferEnter, bufferLanguages, bufferBlock). The block's digits
// are sized to fill its orb the same way.
//
// The look (orb.look): every word and digit is mostly white with a little
// transparency, a slow pearly shimmer drifting across the letters (soft
// gold, rose and pale blue) and a soft glow. All CSS (portal.css, "pearl").
//
// The opening (config.intro): with an `intro` timeline the binary block is
// the first thing on screen (intro.block), big, alone on black, scrambling
// and locking in. When its time is up it fades out completely (the 3D orb
// calls intro.cue.onBlockOut, the same frame the line fires) and the orb
// stays EMPTY while it forms. After the quiet beat the up arrow fades in
// (intro.cue.onArrive), and only then can it be clicked. Then the normal
// loop goes on: the up arrow, ENTER, the languages, back to the arrow. The
// block is openingOnly: the loop skips it.

// "Binary Drool" → 12 bytes of 8-bit ASCII, e.g. B = 66 = 01000010.
export function toBytes(text) {
  return [...text].map((c) => {
    const code = c.charCodeAt(0)
    if (code > 255) throw new Error(`orb binary: "${c}" isn't 8-bit ASCII`)
    return code.toString(2).padStart(8, '0')
  })
}

const isFitWord = (w) => !!w.binary // the binary block (sized like Run 2, not by the text size)
const inLoop = (w) => !w.openingOnly // the block plays only in the opening

// the next word in the loop after word i (skips opening-only words)
function nextInLoop(words, i) {
  for (let k = 1; k <= words.length; k++) {
    const j = (i + k) % words.length
    if (inLoop(words[j])) return j
  }
  return (i + 1) % words.length
}

// The space between a word and the ring, each side (share of the orb's
// width). Never under 2%, so the text never touches the ring.
function bufferOf(w, o) {
  // English (enter) keeps orb.bufferEnter even when it's centered by its ink
  const pct = w.buffer ?? (w.binary ? o.bufferBlock : w.lang === 'en' ? o.bufferEnter : w.centerInk ? (o.bufferArrow ?? o.bufferEnter) : o.bufferLanguages) ?? o.buffer ?? 7
  return Math.min(0.4, Math.max(0.02, pct / 100))
}

// The pearly text look as CSS variables (orb.look): a soft white with a
// little transparency and faint tints of gold, rose and pale blue that drift
// slowly across the letters. shimmer 0 = plain white.
function pearlVars(o, calm) {
  const L = o.look ?? {}
  const a = Math.min(1, Math.max(0.2, L.opacity ?? 0.88))
  const k = Math.min(1, Math.max(0, L.shimmer ?? 0.35))
  const tint = (r, g, b) => `rgba(${[r, g, b].map((v) => Math.round(255 + (v - 255) * k)).join(', ')}, ${a})`
  const W = `rgba(255, 253, 248, ${a})`
  const G = tint(255, 206, 128) // gold
  const R = tint(255, 176, 198) // rose
  const B = tint(166, 204, 255) // pale blue
  const glow = Math.max(0, L.glow ?? 1)
  return {
    '--pearl': `linear-gradient(100deg, ${W} 0%, ${W} 10%, ${G} 22%, ${W} 34%, ${R} 48%, ${W} 60%, ${B} 74%, ${W} 86%, ${W} 100%)`,
    '--pearl-seconds': `${Math.max(1, (L.shimmerSeconds ?? 12) * (calm ? 3 : 1))}s`,
    '--glow-near': `rgba(255, 248, 232, ${(0.55 * glow).toFixed(3)})`,
    '--glow-far': `rgba(255, 206, 130, ${(0.4 * glow).toFixed(3)})`,
    '--glow-gold': `rgba(255, 192, 92, ${Math.min(1, 0.5 * glow).toFixed(3)})`, // the big opening block's warm glow
  }
}

// A timer that pauses while the tab is hidden (like the 3D scene does).
// Each one removes itself from `set` when it fires or is cancelled.
function later(set, fn, ms) {
  let due = performance.now() + ms
  let left = ms
  let id = 0
  const done = () => {
    clearTimeout(id)
    document.removeEventListener('visibilitychange', onVis)
    set.delete(done)
  }
  const fire = () => {
    done()
    fn()
  }
  const onVis = () => {
    if (document.hidden) {
      left = Math.max(0, due - performance.now())
      clearTimeout(id)
    } else {
      due = performance.now() + left
      id = setTimeout(fire, left)
    }
  }
  if (!document.hidden) id = setTimeout(fire, ms)
  document.addEventListener('visibilitychange', onVis)
  set.add(done)
}

// The real ink of a word (at a 100px font), as the radius of the smallest
// circle around the word's middle that holds every letter. In "em".
// With centerInk the circle is taken around the ink's own middle instead,
// and shift (em, + = right/down) moves the ink onto the box's middle, so
// a glyph whose ink sits high or low in its line box is still centered.
let measureCtx = null
function inkFit(w) {
  measureCtx ??= document.createElement('canvas').getContext('2d')
  const g = measureCtx
  if (!g || !w.text) return { r: 0, shift: null }
  g.font = `${fontWeight(w.font) ?? 500} 100px ${fontStack(w.font)}`
  g.direction = w.dir === 'rtl' ? 'rtl' : 'ltr'
  g.textAlign = 'left'
  g.textBaseline = 'alphabetic'
  const m = g.measureText(w.text)
  if (m.fontBoundingBoxAscent == null || !(m.actualBoundingBoxLeft + m.actualBoundingBoxRight > 0)) return { r: 0, shift: null }
  const midY = (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 // where the word's box is centered, above the baseline
  const cx = m.width / 2
  const pad = 0.01 * [...w.text].length * 0.5 // + a hair for the letter spacing
  if (w.centerInk) {
    const iw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight
    const ih = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent
    const inkX = (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2
    const inkY = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 // ink middle, above the baseline
    return { r: Math.hypot(iw, ih) / 200 + pad, shift: [(cx - inkX) / 100, (inkY - midY) / 100] }
  }
  let r = 0
  for (const x of [-m.actualBoundingBoxLeft - cx, m.actualBoundingBoxRight - cx])
    for (const y of [midY - m.actualBoundingBoxAscent, midY + m.actualBoundingBoxDescent]) r = Math.max(r, Math.hypot(x, y))
  return { r: r / 100 + pad, shift: null }
}

export default function OrbLabel({ onEnter, onHover, onFit, onArm, entering, calm, intro = null, className = '' }) {
  const o = config.orb
  const words = o.words
  const blockIdx = words.findIndex(isFitWord)
  // the loop starts on the first loop word after the block (the up arrow):
  // the opening ends there, and Back from the store and reduced motion start there
  const loopStart = nextInLoop(words, blockIdx >= 0 ? blockIdx : words.length - 1)
  const introRef = useRef(intro) // fixed when the label first shows
  const playing = !!introRef.current
  const [state, setState] = useState(() => (playing ? { i: blockIdx >= 0 ? blockIdx : loopStart, prev: null, n: 0, hidden: true } : { i: loopStart, prev: null, n: 0, hidden: false }))
  const [armed, setArmed] = useState(!playing)
  const [fit, setFit] = useState({ diam: [], fill: {}, block: null, shift: {} })
  const measureRef = useRef(null)

  // ── word cycle: each word stays (its seconds or wordSeconds) + the change.
  // Pauses while the tab is hidden.
  const current = useRef(state.i)
  // opening steps done so far (survives effect re-runs, e.g. React's dev double-run)
  const steps = useRef({ t0: performance.now(), shown: false, entered: false, armed: false })
  useEffect(() => {
    const timers = new Set()
    let i = current.current
    const stay = (k) => ((calm ? config.reducedMotion.wordSeconds : (words[k].seconds ?? o.wordSeconds)) + o.changeSeconds) * 1000
    const next = () => {
      const prev = i
      i = nextInLoop(words, i)
      current.current = i
      setState((s) => ({ i, prev, n: s.n + 1, hidden: false }))
      later(timers, next, stay(i))
    }
    const it = introRef.current
    const st = steps.current
    if (it && !st.entered) {
      const at = (ms) => Math.max(0, ms - (performance.now() - st.t0))
      if (blockIdx >= 0 && !st.shown && !st.out)
        later(
          timers,
          () => {
            if (st.out) return
            st.shown = true
            setState((s) => ({ ...s, hidden: false, n: s.n + 1, phase: 'block' }))
          },
          at(it.blockAt),
        )
      // the block fades out completely and the orb is left empty: the 3D
      // orb calls cue.onBlockOut on the frame the line fires
      const blockOut = () => {
        if (st.out || st.entered) return
        st.out = true
        if (it.cue) it.cue.onBlockOut = null
        i = loopStart
        current.current = i
        setState((s) => ({ i, prev: st.shown ? blockIdx : null, n: s.n + 1, hidden: false, empty: true, phase: 'blockOut' }))
      }
      // the up arrow fades in (and the orb becomes clickable) after the
      // quiet beat that follows the last bit's landing: the 3D orb calls
      // cue.onArrive on that frame
      const arrive = () => {
        if (st.entered) return
        st.entered = st.armed = st.out = true
        if (it.cue) it.cue.onArrive = it.cue.onBlockOut = null
        setArmed(true)
        i = loopStart
        current.current = i
        setState((s) => ({ i, prev: null, n: s.n + 1, hidden: false, empty: false, phase: 'arrow' }))
        later(timers, next, stay(i))
      }
      if (it.cue?.blockOut) blockOut()
      else if (it.cue) it.cue.onBlockOut = blockOut
      if (it.cue?.arrived) arrive()
      else {
        if (it.cue) it.cue.onArrive = arrive
        later(timers, arrive, at(it.fallbackAt)) // safety net only (the scene stopped drawing)
      }
    } else {
      if (!it || st.armed || st.entered) setArmed(true)
      later(timers, next, stay(i))
    }
    return () => {
      if (it?.cue) it.cue.onBlockOut = it.cue.onArrive = null
      ;[...timers].forEach((done) => done())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calm, words, o.wordSeconds, o.changeSeconds])

  useEffect(() => {
    if (armed) onArm?.()
  }, [armed, onArm])

  // ── measure every word once fonts are in, and on font loads
  useLayoutEffect(() => {
    const measure = () => {
      const root = measureRef.current
      if (!root) return
      const els = [...root.children]
      const diag = els.map((el) => Math.hypot(el.offsetWidth, el.offsetHeight) / 100) // in base text sizes
      // orb sizes in base text sizes
      const small = (o.smallSize ?? 5) / o.textSize
      const blockD = small * (1 + (o.binaryGrow ?? 0.25))
      const fill = {} // each word's font size, in base text sizes
      const diam = []
      const shift = {} // centerInk words: how far to move the ink onto the orb's middle (em)
      let block = null
      words.forEach((w, i) => {
        const size = w.size ?? 1
        const b = bufferOf(w, o)
        if (isFitWord(w)) {
          // the block's corners sit on the circle inside the buffer
          fill[i] = diag[i] > 0 ? ((blockD * (1 - 2 * b)) / diag[i]) * size : 0.4
          diam[i] = blockD
          block ??= { w: (els[i].offsetWidth / 100) * fill[i], h: (els[i].offsetHeight / 100) * fill[i], font: fill[i], d: blockD }
        } else {
          // its ink diameter at font size 1 (the measured copy is drawn at its own size)
          const { r, shift: sh } = inkFit(w)
          const ink = r > 0 ? 2 * r : diag[i] / size
          fill[i] = ink > 0 ? Math.min(size, (small * (1 - 2 * b)) / ink) : size
          diam[i] = small
          if (sh) {
            // nudge: percent of the orb's width (+ = down), turned into em of this word
            const nudge = fill[i] > 0 ? (((w.nudge ?? 0) / 100) * small) / fill[i] : 0
            shift[i] = [+sh[0].toFixed(4), +(sh[1] + nudge).toFixed(4)]
          }
        }
      })
      setFit((f) => (JSON.stringify(f) === JSON.stringify({ diam, fill, block, shift }) ? f : { diam, fill, block, shift }))
    }
    measure()
    document.fonts?.ready.then(measure)
    document.fonts?.addEventListener?.('loadingdone', measure)
    return () => document.fonts?.removeEventListener?.('loadingdone', measure)
  }, [words, o.buffer, o.bufferEnter, o.bufferBlock, o.bufferArrow, o.bufferLanguages, o.smallSize, o.binaryGrow, o.textSize])

  // tell the orb how big to be for the word on show
  useEffect(() => {
    if (fit.diam.length) onFit?.({ d: fit.diam[state.i] ?? 6, block: fit.block })
  }, [fit, state.i, onFit])

  const hover = (v) => () => onHover?.(v)

  // font size of word i: base text size (--t) × its fitted size
  const sizeOf = (i) => {
    const w = words[i]
    const s = fit.fill[i] ?? (isFitWord(w) ? 0.4 : (w.size ?? 1))
    return `calc(var(--t, 16px) * ${s.toFixed(5)})`
  }

  // in the opening the block's scramble + lock-in runs on the plan's times
  // (introPlan in layout.js): all locked, then a still moment before it fades
  const ir0 = introRef.current
  const introLock = playing && state.phase === 'block' ? { from: ir0.lockFrom - ir0.blockAt, to: ir0.lockTo - ir0.blockAt } : null
  // the opening's big block (and its fade-out): bright, with a tight edge
  // on each digit and a warm glow
  const hero = (cls) => playing && ((cls === 'in' && state.phase === 'block') || (cls === 'out' && state.phase === 'blockOut'))

  const renderWord = (i, cls, key) => {
    const w = words[i]
    const common = {
      'aria-hidden': 'true',
      style: { fontFamily: fontStack(w.font), fontWeight: fontWeight(w.font), fontSize: sizeOf(i) },
    }
    if (w.binary) {
      return (
        <span key={key} {...common} className={`orb-word ${cls} is-mono is-binary ${hero(cls) ? 'is-hero' : ''}`} lang="en" dir="ltr">
          <BinaryBlock word={w} animate={cls === 'in' && !calm} lock={cls === 'in' ? introLock : null} />
        </span>
      )
    }
    return (
      <span key={key} {...common} className={`orb-word ${cls} ${w.font === 'mono' ? 'is-mono' : ''}`} lang={w.lang} dir={w.dir || 'ltr'}>
        <span className="orb-ink" style={fit.shift[i] ? { translate: `${fit.shift[i][0]}em ${fit.shift[i][1]}em` } : undefined}>
          {w.text}
        </span>
      </span>
    )
  }

  const cur = words[state.i]
  const pearl = useMemo(() => pearlVars(o, calm), [o, calm])
  // in the opening the block fades in fast (intro.block's length), fades
  // out over intro.block.fadeOut (the fade-out runs 0.8 of the change, see
  // portal.css), and the arrow fades in over intro.arrow's length
  const ir = introRef.current
  const ph = playing ? state.phase : null
  const change = ph === 'block' && ir.blockIn != null ? ir.blockIn : ph === 'blockOut' && ir.blockOut ? ir.blockOut / 0.8 : ph === 'arrow' && ir.arrowIn ? ir.arrowIn : o.changeSeconds
  return (
    <button
      type="button"
      className={`orb-button ${calm ? 'is-calm' : ''} ${entering ? 'is-gone' : ''} ${className}`}
      style={{ '--change': `${change}s`, ...pearl }}
      disabled={!armed}
      onClick={onEnter}
      onPointerEnter={hover(true)}
      onPointerLeave={hover(false)}
      onPointerDown={hover(true)}
      onPointerUp={(e) => e.pointerType === 'touch' && onHover?.(false)}
      onFocus={hover(true)}
      onBlur={hover(false)}
      aria-label="Enter Binary Drool"
      title={cur.label || cur.text}
    >
      {!state.hidden && state.prev !== null && renderWord(state.prev, 'out', `out-${state.n}`)}
      {!state.hidden && !state.empty && renderWord(state.i, 'in', `in-${state.n}`)}
      {/* invisible copies, measured to size the orb */}
      <span className="orb-measure" ref={measureRef} aria-hidden="true">
        {words.map((w, i) => (
          <span
            key={i}
            className={`orb-word is-measure ${w.font === 'mono' || w.binary ? 'is-mono' : ''} ${w.binary ? 'is-binary' : ''}`}
            style={{ fontFamily: fontStack(w.font), fontWeight: fontWeight(w.font), fontSize: isFitWord(w) ? '1em' : `${w.size ?? 1}em` }}
            lang={w.lang ?? 'en'}
            dir={w.dir || 'ltr'}
          >
            {w.binary ? <BinaryBlock word={w} animate={false} /> : w.text}
          </span>
        ))}
      </span>
    </button>
  )
}

const BIT_EM = 0.64 // one bit's width: the mono digit plus its letter spacing

// The bits of a phrase, laid out as a neat block (bytesPerRow bytes per row).
// When animating: every bit starts scrambled and flipping, then they lock in
// one by one (random order) until the real sequence shows. All of it fits
// inside the word's time slot (or, in the opening, the lock times it gets); the normal word
// change then fades it out.
function BinaryBlock({ word, animate, lock = null }) {
  const bytes = useMemo(() => toBytes(word.binary), [word.binary])
  const perRow = Math.max(1, word.bytesPerRow ?? 3)
  const rows = []
  for (let r = 0; r < bytes.length; r += perRow) rows.push(bytes.slice(r, r + perRow))
  const root = useRef(null)

  useEffect(() => {
    if (!animate) return
    const bits = [...root.current.querySelectorAll('i')]
    const truth = bytes.join('')
    // lock order: random, but each bit gets its own moment
    const order = bits.map((_, k) => k).sort(() => Math.random() - 0.5)
    const lockAt = new Array(bits.length)
    order.forEach((k, n) => (lockAt[k] = n / bits.length))
    const slot = ((word.seconds ?? config.orb.wordSeconds) + config.orb.changeSeconds) * 1000
    const scrambleEnd = lock ? lock.from : slot * 0.18 // everything flips for a moment...
    const lockEnd = lock ? Math.max(scrambleEnd + 100, lock.to) : slot * 0.78 // ...then locks in, one by one, until here
    const start = performance.now()
    bits.forEach((el) => {
      el.textContent = Math.random() < 0.5 ? '0' : '1'
      el.className = ''
    })
    const id = setInterval(() => {
      if (document.hidden) return
      const t = performance.now() - start
      const p = Math.max(0, (t - scrambleEnd) / (lockEnd - scrambleEnd))
      let open = 0
      bits.forEach((el, k) => {
        if (el.className === 'is-locked') return
        if (p > lockAt[k]) {
          el.textContent = truth[k]
          el.className = 'is-locked'
        } else {
          open++
          if (Math.random() < 0.45) el.textContent = el.textContent === '0' ? '1' : '0'
        }
      })
      if (!open) clearInterval(id)
    }, 55)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animate, bytes, word.seconds, lock?.from, lock?.to])

  // each bit's spot across the block (em), so one shimmer drifts across
  // the whole block instead of each digit on its own (with a slight slant)
  const rowW = (nb) => nb * 8 * BIT_EM + (nb - 1) * 0.6
  const maxW = rowW(Math.min(perRow, bytes.length || 1))
  return (
    <span className="bin-block orb-ink" ref={root} style={{ '--pearl-tile': `${(maxW * 2).toFixed(2)}em` }}>
      {rows.map((row, r) => (
        <span className="bin-row" key={r}>
          {row.map((byte, b) => (
            <span className="bin-byte" key={b}>
              {[...byte].map((bit, k) => (
                <i key={k} className={animate ? '' : 'is-locked'} style={{ '--x': `${((maxW - rowW(row.length)) / 2 + b * (8 * BIT_EM + 0.6) + k * BIT_EM + r * 1.1).toFixed(2)}em` }}>
                  {bit}
                </i>
              ))}
            </span>
          ))}
        </span>
      ))}
    </span>
  )
}
