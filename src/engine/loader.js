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

// What vite.config.js puts into index.html: the style into its head, the markup after the root (outside React's tree).
export function injectLoader(html, L) {
  return html.replace('</head>', `<style id="loader-style">${loaderCss(L)}</style>\n  </head>`).replace('<div id="root"></div>', `<div id="root"></div>\n    ${loaderMarkup(L)}`)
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
