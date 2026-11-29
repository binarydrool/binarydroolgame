// (Run 22) THE LOADING ANIMATION, in plain JavaScript (no DOM needed to
// build it: the Node tests read it). An HTML and CSS overlay, never WebGL,
// so it costs the world's build nothing. vite.config.js puts its markup and
// its style straight into index.html, so it shows from the page's first
// byte: while the game's code downloads and parses and while the world
// builds and warms up under the black. No words.
//  • a small brass ring of 8 bit lamps counting up in binary (pure CSS:
//    the lowest lamp blinks every 2 ticks, the next every 4, ... each on for
//    the second half of its period, all started together, so the ring reads
//    0, 1, 2, 3 ... with the highest bit at the top and the bits clockwise,
//    as the rings' bytes go)
//  • a soft pale gold Gate pulse breathing in its middle
//  • a few 0s and 1s drifting slowly round it, in the digits' own font
// It fades out with the black (hideLoader: App.jsx, once the world is in)
// and is then taken out of the page.

const DIGITS = '1001101'
// a little fixed scatter for the drifting digits (the same every visit)
const frac = (k) => {
  const v = Math.sin(k * 12.9898 + 4.1414) * 43758.5453
  return v - Math.floor(v)
}

// The overlay's markup: { L: config.start.loader }
export function loaderMarkup(L) {
  const lamps = []
  for (let s = 0; s < 8; s++) {
    const bit = 7 - s // (slot 0 at the top holds the highest bit; clockwise down to the lowest)
    lamps.push(`<i class="loader-lamp" style="--slot:${s};--period:${(L.tick * 2 ** (bit + 1)).toFixed(3)}s"></i>`)
  }
  const digits = []
  for (let k = 0; k < L.digits; k++) {
    const r = L.digitOrbit[0] + (L.digitOrbit[1] - L.digitOrbit[0]) * frac(k)
    const sec = L.digitSeconds[0] + (L.digitSeconds[1] - L.digitSeconds[0]) * frac(k + 7)
    const at = -sec * frac(k + 13) // (each starts somewhere along its turn)
    const fade = (5 + 4 * frac(k + 21)).toFixed(2)
    digits.push(`<span class="loader-orbit" style="--r:${r.toFixed(1)}px;--turn:${sec.toFixed(2)}s;--at:${at.toFixed(2)}s;--fade:${fade}s"><b>${DIGITS[k % DIGITS.length]}</b></span>`)
  }
  return `<div id="loader" class="loader" aria-hidden="true"><div class="loader-ring">${lamps.join('')}<div class="loader-pulse"></div>${digits.join('')}</div></div>`
}

// Its style (every number from config.start.loader; the black under it is the page's own)
export function loaderCss(L) {
  return `
.loader{position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:#000;pointer-events:none;transition:opacity 1s ease-in-out,visibility 0s linear 1s}
.loader.is-gone{opacity:0;visibility:hidden}
.loader-ring{position:relative;width:${L.size}px;height:${L.size}px;border-radius:50%;box-sizing:border-box;border:3px solid ${L.brass};box-shadow:inset 0 0 0 1px ${L.brassLight}55,0 0 0 1px #00000080,0 0 22px ${L.lampOn}18}
.loader-lamp{position:absolute;left:50%;top:50%;width:${L.lamp}px;height:${L.lamp}px;margin:${-L.lamp / 2}px 0 0 ${-L.lamp / 2}px;border-radius:50%;background:radial-gradient(circle at 38% 35%,#ffffff22,${L.lampOff} 60%);box-shadow:0 0 0 2px ${L.brass},0 0 0 3px #00000099;transform:rotate(calc(var(--slot) * 45deg)) translateY(${-(L.size / 2 - L.lamp)}px)}
.loader-lamp::after{content:"";position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 40% 38%,#fffaf0,${L.lampOn} 55%,${L.lampOn}00 100%);box-shadow:0 0 10px 2px ${L.lampOn}88;opacity:0;animation:loader-bit var(--period) step-end infinite}
@keyframes loader-bit{0%{opacity:0}50%{opacity:1}100%{opacity:1}}
.loader-pulse{position:absolute;left:50%;top:50%;width:${L.pulseSize}px;height:${L.pulseSize}px;margin:${-L.pulseSize / 2}px 0 0 ${-L.pulseSize / 2}px;border-radius:50%;background:radial-gradient(circle,${L.pulse}cc 0,${L.lampOn}55 35%,${L.lampOn}00 70%);animation:loader-breath ${L.breathSeconds}s ease-in-out infinite}
@keyframes loader-breath{0%,100%{transform:scale(.72);opacity:.45}50%{transform:scale(1.08);opacity:1}}
.loader-orbit{position:absolute;left:50%;top:50%;width:0;height:0;animation:loader-turn var(--turn) linear var(--at) infinite}
.loader-orbit b{position:absolute;left:0;top:${-L.digitPx / 2}px;transform:translate(-50%,calc(-1 * var(--r)));font:600 ${L.digitPx}px 'Noto Sans Mono',ui-monospace,Menlo,monospace;color:${L.digitColor};opacity:.2;animation:loader-fade var(--fade) ease-in-out infinite alternate}
@keyframes loader-turn{to{transform:rotate(360deg)}}
@keyframes loader-fade{0%{opacity:.08}100%{opacity:1}}
@media (prefers-reduced-motion:reduce){.loader-orbit,.loader-pulse{animation-duration:0s}}
`
}

// (Run 34) THE START GUARD, in index.html itself (an inline classic script, before the game's code): so even a game
// script that never arrives, fails to parse or throws before React starts can never leave the ring up forever. It
// counts the seconds the page is shown (a hidden tab or a too small window never counts: hold), and past
// config.start.guard.seconds it shows the note: smoked glass and brass, a calm line, what it was still waiting on, and
// a Reload button. An uncaught error before landing shows it errorGrace seconds later; a hard failure (the game's own
// script or style not loading, the 3D graphics taken away, React's tree gone) at once. If the world lands after all,
// the note goes. The game talks to it through window.__underboria (startGuard.js): step, land, fail, hold.
// This function is written out as the script's source (Function.prototype.toString), so it stays plain old
// JavaScript, needs nothing from the bundle, and Node can drive it with stand-ins (win, doc and their timers).
export function guardMain(win, doc, G) {
  var st = { shown: '', landed: false, held: false, seen: 0, steps: [], began: false, error: '', errorAt: -1, el: null }
  var TEXT = {
    slow: ['The world is taking too long', 'Something it needs has not arrived. Reloading usually fixes it.'],
    error: ['The world could not load', 'Something went wrong while it was being built. Reloading usually fixes it.'],
    gpu: ['The 3D graphics stopped', 'The browser took the 3D graphics away while the world was being built. Reload to try again.'],
    crash: ['Something went wrong', 'Reload to carry on from your last save.'],
  }
  function detail() {
    if (st.error) return 'the error: ' + st.error
    return 'still waiting on: ' + (st.steps.length ? st.steps.join(', ') : st.began ? "the world's first frames" : "the game's code")
  }
  function show(kind) {
    if (st.shown) return
    st.shown = kind
    var t = TEXT[kind] || TEXT.slow
    var el = doc.createElement('div')
    el.id = 'load-fail'
    el.className = 'load-fail'
    el.setAttribute('role', 'alert')
    var panel = doc.createElement('div')
    panel.className = 'load-fail-panel'
    var h = doc.createElement('h2')
    h.textContent = t[0]
    var p = doc.createElement('p')
    p.textContent = t[1]
    var small = doc.createElement('p')
    small.className = 'load-fail-detail'
    small.textContent = detail()
    var b = doc.createElement('button')
    b.type = 'button'
    b.className = 'load-fail-reload'
    b.textContent = 'Reload'
    b.addEventListener('click', function () {
      win.location.reload()
    })
    panel.appendChild(h)
    panel.appendChild(p)
    panel.appendChild(small)
    panel.appendChild(b)
    el.appendChild(panel)
    doc.body.appendChild(el)
    st.el = el
    try {
      if (win.console) win.console.warn('[start] ' + t[0] + ' (' + detail() + ')')
    } catch (e) {
      // (no console)
    }
  }
  function hide() {
    if (st.el && st.el.parentNode) st.el.parentNode.removeChild(st.el)
    st.el = null
    st.shown = ''
  }
  function tick() {
    if (st.landed) return
    if (!doc.hidden && !st.held) st.seen += 1
    if (!st.shown) {
      if (st.seen >= G.seconds) show('slow')
      else if (st.errorAt >= 0 && st.seen - st.errorAt >= G.errorGrace) show('error')
    }
    win.setTimeout(tick, 1000)
  }
  function soft(msg) {
    if (st.landed || /ResizeObserver/.test(msg)) return
    if (!st.error) st.error = String(msg).slice(0, 160)
    if (st.errorAt < 0) st.errorAt = st.seen
  }
  win.addEventListener(
    'error',
    function (e) {
      var t = e && e.target
      // a resource that failed (the capture phase sees them): the game's own script or style is a hard failure
      if (t && t !== win && t.tagName) {
        if (!st.landed && (t.tagName === 'SCRIPT' || t.tagName === 'LINK')) {
          st.error = 'could not load ' + (t.src || t.href || t.tagName.toLowerCase())
          show('error')
        }
        return
      }
      soft((e && e.message) || 'an error')
    },
    true,
  )
  win.addEventListener('unhandledrejection', function (e) {
    var r = e && e.reason
    soft((r && r.message) || String(r))
  })
  win.__underboria = {
    // a load step began (on) or ended (off): the note names what it is still waiting on
    step: function (label, on) {
      var i = st.steps.indexOf(label)
      st.began = true
      if (on && i < 0) st.steps.push(label)
      if (!on && i >= 0) st.steps.splice(i, 1)
    },
    land: function () {
      st.landed = true
      if (st.shown !== 'crash') hide()
    },
    fail: function (kind, msg) {
      if (msg) st.error = String(msg).slice(0, 160)
      if (st.landed && kind !== 'crash') return
      if (st.shown && st.shown !== kind) hide()
      show(kind)
    },
    hold: function (v) {
      st.held = !!v
    },
    state: st,
  }
  win.setTimeout(tick, 1000)
  return st
}

// The note's style (in index.html's head with the ring's: it shows even if the game's stylesheet never arrived)
export function guardCss(L) {
  return `
.load-fail{position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.72);font-family:'Noto Sans',system-ui,-apple-system,'Segoe UI',sans-serif;color:#f3e6c8;touch-action:manipulation}
.load-fail-panel{max-width:400px;padding:22px 26px 20px;border-radius:14px;text-align:center;background:linear-gradient(180deg,rgba(18,30,34,.94),rgba(6,12,16,.96));border:2px solid ${L.brass};box-shadow:0 0 0 1px ${L.brassLight}66,0 0 0 3px #4a2d17,0 10px 40px rgba(0,0,0,.6),inset 0 0 18px ${L.lampOn}14}
.load-fail-panel h2{margin:0 0 10px;font:400 22px 'Noto Serif Display',Georgia,serif;color:${L.brassLight}}
.load-fail-panel p{margin:0 0 10px;font-size:15px;line-height:1.45}
.load-fail-detail{opacity:.6;font-size:12px!important;font-family:'Noto Sans Mono',ui-monospace,Menlo,monospace;word-break:break-word}
.load-fail-reload{margin-top:6px;min-width:120px;min-height:44px;padding:0 22px;border-radius:22px;border:2px solid ${L.brass};background:radial-gradient(circle at 50% 30%,#3a2c18,#1a130a);color:${L.brassLight};font:600 16px 'Noto Sans',system-ui,sans-serif;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.load-fail-reload:active{color:#fff0c4;box-shadow:0 0 12px ${L.lampOn}80}
`
}

// What vite.config.js puts into index.html: the style into its head, the markup after the root (outside React's tree),
// (Run 34) and the start guard's script first in the head, right after the charset (listening before the game's own
// script and style are even asked for). G: config.start.guard.
export const guardScript = (G) => `<script>(${guardMain.toString()})(window, document, ${JSON.stringify({ seconds: G.seconds, errorGrace: G.errorGrace })})</script>`
export function injectLoader(html, L, G = null) {
  const out = html.replace('</head>', `<style id="loader-style">${loaderCss(L)}${G ? guardCss(L) : ''}</style>\n  </head>`).replace('<div id="root"></div>', `<div id="root"></div>\n    ${loaderMarkup(L)}`)
  return G ? out.replace(/(<meta charset="[^"]*"\s*\/?>)/i, `$1\n    ${guardScript(G)}`) : out
}

// Fades it out with the black (over `seconds`), then takes it out of the
// page. doc: the document (or a stand-in with getElementById). True if it was there.
export function hideLoader(doc, seconds) {
  const el = doc?.getElementById?.('loader')
  if (!el || el.dataset?.gone === '1') return false
  if (el.dataset) el.dataset.gone = '1'
  el.style.transitionDuration = `${seconds}s, 0s`
  el.style.transitionDelay = `0s, ${seconds}s`
  el.classList.add('is-gone')
  const done = () => el.remove()
  el.addEventListener('transitionend', done, { once: true })
  return true
}
