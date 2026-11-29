// Run 27's tests, Part C: the crystals as frosted prism glass, the big map (Underboria, a click outside closes it,
// its side panel and the cheat sheet's window in the hint card's look), the music and the mute toggle.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import config from '../src/game.config.js'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')
const block = (css, sel) => {
  const i = css.indexOf(`${sel} {`)
  assert.ok(i >= 0, `${sel} is in styles.css`)
  return css.slice(i, css.indexOf('}', i))
}

// ── 1. THE CRYSTALS: FROSTED PRISM GLASS ────────────────────────────────
test('Run 27 C: the crystals are frosted prism glass: frosted (the water through them blurred and milky), a soft satin sheen, a dispersed rainbow by the view and the depth, soft bright edges, a soft inner glow, a quarter of their act\'s color', () => {
  const src = read('src/world/Crystals.jsx')
  const frag = src.slice(src.indexOf('const FRAG'), src.indexOf('// One obelisk'))
  // the new uniforms, declared in the shader and set from config in the material
  for (const u of ['uniform vec4 uFrost;', 'uniform vec3 uMilk;', 'uniform vec4 uPrism;', 'uniform vec2 uEdge;', 'uniform float uTint;']) assert.ok(frag.includes(u), u)
  assert.match(src, /uFrost: \{ value: \[C\.frost\.blur, C\.frost\.milk, C\.frost\.sheen, C\.frost\.sheenStrength\] \}/)
  assert.match(src, /uMilk: \{ value: C\.frost\.milkColor \}/)
  assert.match(src, /uPrism: \{ value: \[C\.prism\.strength, C\.prism\.view, C\.prism\.depth, C\.prism\.facets\] \}/)
  assert.match(src, /uEdge: \{ value: \[C\.edges\.strength, C\.edges\.width\] \}/)
  assert.match(src, /uTint: \{ value: C\.prism\.tint \}/)
  // the frost: the bent ray pulled toward the inward normal (blurred), then a milky haze
  assert.ok(frag.includes('refract(-V, N, 0.7)'), 'still glass: the water seen through it')
  assert.ok(frag.includes('waterColor(normalize(mix(T, -N, uFrost.x)))'), 'blurred')
  assert.ok(frag.includes('mix(seen, uMilk * dot(seen, vec3(0.3, 0.5, 0.2)), uFrost.y)'), 'milky')
  // a soft satin sheen, never the old sharp mirror's highlight (a power of 70)
  assert.ok(frag.includes('normalize(mix(R, N, uFrost.x * 0.5))') && frag.includes('uFrost.z) * uFrost.w'), 'the reflection seen rough, a soft sheen')
  assert.ok(!/, 70\.0\)/.test(frag), 'no sharp mirror highlight')
  // the prism: dispersion (each color its own phase), turning with the view angle and the depth through the glass
  assert.ok(frag.includes('float depth = 2.0 * vRad * max(-dot(T, N), 0.05);'), 'the depth through the facet (meters)')
  assert.ok(frag.includes('float hue = uPrism.y * (1.0 - facing) + uPrism.z * depth + uPrism.w * fh'), 'by the view angle, the depth, the facet')
  assert.ok(frag.includes('vec3 film = 0.5 + 0.5 * cos(6.2832 * (hue + vec3(0.0, 0.33, 0.67)));'), 'the finale cube\'s thin film idea')
  assert.ok(frag.includes('vec3 tint = mix(mix(vec3(0.72), film, uPrism.x), vColor, uTint);'), 'a faint tint of its act\'s color')
  // the soft bright edges (the shaft's six and the tip's ring) and the soft inner glow
  assert.ok(frag.includes('atan(vLocal.x, vLocal.z) * 0.9549297') && frag.includes('smoothstep(1.0 - uEdge.y, 1.0, side)'), 'six soft edges')
  assert.ok(frag.includes('tint * edge * uEdge.x * pulse'), 'they glow')
  assert.ok(frag.includes('tint * uGlow * pulse * (0.3 + 0.7 * facing)'), 'a soft glow deep inside, wider than before')
  // the fog worked out once (Run 26), uniforms only (no defines: nothing changes with the quality)
  assert.equal(frag.match(/fogB\(/g).length, 1)
  assert.ok(frag.includes('applyFogB(body, vWorld, B)') && frag.includes('exp(-fogTau(dist, B, uFogLeft))'))
  assert.ok(!/defines\s*:/.test(src) && !/#define|#ifdef|#if /.test(src), 'no defines')
  assert.match(src, /export const SHADERS = \[\{ name: 'crystals', vertexShader: VERT, fragmentShader: FRAG \}\]/, 'in the shader check (test/shaders.test.js) and named for the warm up (shaderNames.js)')
  assert.match(read('src/world/shaderNames.js'), /SHADERS as crystals \} from '\.\/Crystals\.jsx'/)
  // the numbers
  const C = config.crystals
  assert.ok(C.frost.blur > 0.3 && C.frost.blur < 0.9 && C.frost.milk > 0.2 && C.frost.milk < 0.8, 'frosted, never opaque')
  assert.ok(C.frost.sheen < 20 && C.frost.sheenStrength > 0 && C.frost.sheenStrength < 0.5, 'a soft satin sheen')
  assert.equal(C.frost.milkColor.length, 3)
  assert.ok(C.prism.strength > 0.5 && C.prism.strength <= 1 && C.prism.view > 0.5 && C.prism.depth > 0 && C.prism.facets > 0)
  assert.ok(Math.abs(C.prism.tint - 0.25) <= 0.05, 'about a quarter of its act\'s color')
  assert.ok(C.edges.strength > 0 && C.edges.width > 0 && C.edges.width < 0.5)
  assert.ok(C.glow > 0.62 && C.glow < 1, 'the glow as Run 25 set it')
})

test('Run 27 C: the crystals\' light on the world stays their act\'s color (each cluster\'s light in the lanterns\' list, the light slots unchanged)', async () => {
  const { actColor } = await import('../src/world/crystals.js')
  const garden = read('src/world/crystalGarden.js')
  assert.match(garden, /const hex = `#\$\{c\.color\.map/, 'a cluster\'s light: its act\'s color')
  assert.match(read('src/world/crystals.js'), /const color = actColor\(act\)/)
  assert.deepEqual(actColor(1).length, 3)
  assert.ok(!read('src/world/Crystals.jsx').includes('addLights'), 'the crystals register no new light')
})

// ── 2. THE BIG MAP ──────────────────────────────────────────────────────
test('Run 27 C: the big map reads "Underboria"; a click outside the disc\'s circle and the side panel closes it and locks the mouse; inside the circle it pans, zooms and picks as before', async () => {
  const M = read('src/map/Maps.jsx')
  const full = M.slice(M.indexOf('export function FullMap'))
  assert.ok(full.includes('<h2>Underboria</h2>') && !full.includes('The Disc</h2>'))
  // the overlay's click calls onLook only when pressed and released outside the circle and off the side panel
  assert.ok(full.includes("onClick={(e) => downOut.current && outside(e) && onLook()}"), 'the overlay\'s click: onLook')
  assert.ok(full.includes('onPointerDown={(e) => (downOut.current = outside(e))}'), 'pressed outside too (a pan ending outside never closes it)')
  assert.ok(full.includes("if (e.target?.closest?.('.full-map-side')) return false"), 'the side panel never closes it')
  assert.ok(full.includes('!inDisc(r, e.clientX, e.clientY)'), 'only outside the circle')
  assert.ok(!/full-map-inner" onClick=\{\(e\) => e\.stopPropagation\(\)\}/.test(full), 'the gap and the corners round the disc no longer swallow the click')
  assert.ok(full.includes('<div ref={disc} className="full-map-disc"'))
  // the circle: the one inscribed in the disc's box
  const { inDisc } = await import('../src/map/bigMap.js')
  const r = { left: 100, top: 50, width: 600, height: 600 }
  assert.ok(inDisc(r, 400, 350), 'the middle')
  assert.ok(inDisc(r, 400 + 299, 350) && inDisc(r, 400, 50.5), 'just inside the rim')
  assert.ok(!inDisc(r, 101, 51) && !inDisc(r, 699, 649), 'the square corners round the round disc')
  assert.ok(!inDisc(r, 400 + 212.2, 350 + 212.2), 'just outside the rim on the diagonal')
  assert.ok(!inDisc(r, 720, 350), 'the gap between the disc and the panel')
  // BigMap's own pointer handling unchanged: it never closes the map itself
  const B = read('src/map/BigMap.jsx')
  for (const ev of ["'pointerdown', down", "'pointermove', move", "'pointerup', up", "'pointercancel', cancel", "'wheel', wheel, { passive: false }"]) assert.ok(B.includes(ev), ev)
  assert.ok(!/onLook|onClose|stopPropagation/.test(B))
  // App.jsx: onLook is closeMapAndLook (the map closed, the mouse locked to look)
  const app = read('src/App.jsx')
  assert.match(app, /<FullMap .*onLook=\{closeMapAndLook\}/)
  assert.match(app, /const closeMapAndLook = useCallback\(\(\) => \{\s*setMapOpen\(false\)\s*live\.mapOpen = false\s*live\.lockMouse\?\.\(\)/)
})

test('Run 27 C: the map\'s side panel, the Codex\'s cheat sheet button and the cheat sheet\'s window in the hint card\'s look; the printed page stays ink on white', () => {
  const css = read('src/styles.css')
  const panel = block(css, '.brass-panel')
  assert.ok(/rgba\(8, 16, 20, 0\.78\)/.test(panel) && /backdrop-filter: blur/.test(panel), 'smoked glass')
  assert.ok(/border: 3px solid #b98a3e/.test(panel) && /radial-gradient\(circle at 10px 50%, #f0cf86/.test(panel), 'a riveted brass frame')
  assert.ok(/inset 0 0 18px rgba\(255, 176, 80/.test(panel), 'a thin warm inner glow')
  assert.ok(/color: #f3d79a/.test(panel), 'warm gold text')
  const h2 = block(css, '.brass-panel h2')
  assert.ok(/font-variant: small-caps/.test(h2) && /var\(--serif\)/.test(h2), 'brass small caps titles')
  const btn = block(css, 'button.brass-button,\n.codex-foot button.brass-button')
  assert.ok(/border: 1px solid #b98a3e/.test(btn) && /rgba\(8, 16, 20, 0\.84\)/.test(btn) && /var\(--serif\)/.test(btn), 'brass buttons on smoked glass')
  // (Run 34: inside @media (hover: hover), so a tap on a touch screen never leaves it stuck on)
  assert.ok(/0 0 12px rgba\(255, 190, 90/.test(block(css, '@media (hover: hover) {\n  button.brass-button:hover,\n  .codex-foot button.brass-button:hover')), 'a soft hover glow')
  // the markup
  const M = read('src/map/Maps.jsx')
  assert.ok(M.includes('<aside className="full-map-side brass-panel">') && M.includes('className={`hint-corner is-${c}`}'), 'the panel with its filigree corners')
  assert.ok(M.includes('className="full-map-close brass-button"') && M.includes('className="full-map-codex brass-button"'))
  assert.ok(read('src/codex/Codex.jsx').includes('className="codex-sheet-button brass-button"'), 'the Codex\'s "make a cheat sheet"')
  const S = read('src/codex/CheatSheet.jsx')
  assert.ok(S.includes('<div className="sheet-bar brass-panel">') && S.includes('hint-corner is-') && (S.match(/className="brass-button"/g) ?? []).length === 2, 'the sheet\'s title bar and buttons')
  const frame = block(css, '.sheet-scroll')
  assert.ok(/border: 3px solid #b98a3e/.test(frame), 'its frame')
  // the printed page: dark ink on white, no frame, the same size
  assert.ok(/background: #fffdf6;/.test(block(css, '.cheat-sheet')) && /color: #1d140c;/.test(block(css, '.cheat-sheet')))
  const print = css.slice(css.indexOf('@media print {'), css.indexOf('/* (Run 20) the sector gates\' fences'))
  assert.ok(/\.sheet-scroll \{[^}]*border: none !important;[^}]*box-shadow: none !important;/.test(print), 'no frame on paper')
  assert.ok(/\.sheet-bar \{\s*display: none !important;/.test(print), 'no title bar on paper')
  assert.ok(/\.game > \*:not\(\.sheet-overlay\) \{\s*display: none !important;/.test(print), 'nothing else printed (the mute button neither)')
  assert.ok(S.includes('width: `${S.page.width}mm`, height: `${S.page.height}mm`'), 'the page size unchanged')
})

// ── 3 and 4. THE MUSIC AND THE MUTE ────────────────────────────────────
// a stand-in Web Audio and audio element (Node has neither)
class Param {
  constructor(v) {
    this.value = v
    this.events = []
  }
  setValueAtTime(v, t) {
    this.events.push(['set', v, t])
    this.value = v
  }
  linearRampToValueAtTime(v, t) {
    this.events.push(['ramp', v, t])
    this.value = v
  }
  exponentialRampToValueAtTime(v, t) {
    this.events.push(['exp', v, t])
  }
  cancelScheduledValues(t) {
    this.events.push(['cancel', t])
  }
}
class Node {
  constructor(ctx, kind) {
    this.kind = kind
    this.outs = []
    this.gain = new Param(1)
    this.frequency = new Param(440)
    this.Q = new Param(1)
    ctx.made.push(this)
  }
  connect(n) {
    this.outs.push(n)
    return n
  }
  disconnect() {
    this.outs = []
  }
  start() {}
  stop() {}
}
class FakeContext {
  constructor() {
    this.state = 'running'
    this.currentTime = 12
    this.sampleRate = 8000
    this.made = []
    this.destination = { kind: 'destination' }
    FakeContext.last = this
  }
  createGain() {
    return new Node(this, 'gain')
  }
  createOscillator() {
    return new Node(this, 'osc')
  }
  createBufferSource() {
    return new Node(this, 'buffer')
  }
  createBiquadFilter() {
    return new Node(this, 'filter')
  }
  createBuffer(ch, len) {
    const d = new Float32Array(len)
    return { getChannelData: () => d }
  }
  createMediaElementSource(el) {
    const n = new Node(this, 'media')
    n.element = el
    return n
  }
  resume() {
    this.state = 'running'
  }
}
const audios = []
class FakeAudio {
  constructor() {
    this.preload = 'auto'
    this.loop = false
    this._src = ''
    this.paused = true
    this.plays = 0
    this.on = {}
    audios.push(this)
  }
  set src(v) {
    this.preloadAtSrc = this.preload
    this._src = v
  }
  get src() {
    return this._src
  }
  addEventListener(type, fn) {
    ;(this.on[type] ||= []).push(fn)
  }
  fire(type) {
    const fns = this.on[type] || []
    this.on[type] = []
    for (const f of fns) f()
  }
  play() {
    this.plays++
    this.paused = false
    return Promise.resolve()
  }
  pause() {
    this.paused = true
  }
}
const store = new Map()
const fakeStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) }
const docOn = {}
const fakeDocument = {
  hidden: false,
  addEventListener: (t, f) => (docOn[t] ||= []).push(f),
  fire: (t) => (docOn[t] || []).forEach((f) => f()),
}
globalThis.window = { AudioContext: FakeContext }
globalThis.Audio = FakeAudio
globalThis.localStorage = fakeStorage
globalThis.document = fakeDocument
// every node that reaches the speakers
const intoDestination = (ctx) => ctx.made.filter((n) => n.outs.includes(ctx.destination))

test('Run 27 C: the music starts only once you are in the world (no element before it, preload none; Run 28: at landing if the browser allows, else the first gesture; Run 29: in pieces, the list looping), fades in over 4 s to its soft volume through its own gain into the master gain; paused while the tab is hidden, playing again after', async () => {
  const { live } = await import('../src/engine/live.js')
  const snd = await import('../src/engine/sound.js?music')
  const { PIECES } = await import('../src/engine/musicList.js')
  const M = config.sound.music
  assert.ok(Math.abs(M.volume - 0.3) < 0.1 && M.fadeSeconds === 4)
  // (Run 29: in pieces, public/audio/; run29.test.js plays them)
  assert.equal(snd.musicUrl(PIECES[0].src), `./${PIECES[0].src}`, 'from the page, like public/assets/')
  assert.equal(audios.length, 0, 'no audio element when the page loads')
  live.started = false
  snd.startMusic() // a click under the black
  assert.equal(audios.length, 0, 'none for a click before you land (the loading and the warm up never fetch it)')
  live.started = true
  snd.startMusic() // the first click in the world
  assert.equal(audios.length, 1, 'made at the first click')
  const el = audios[0]
  assert.equal(el.preloadAtSrc, 'none', 'preload none before it plays')
  assert.equal(el.loop, false, '(Run 29) the pieces loop as a list, not the element')
  assert.equal(el.src, `./${PIECES[0].src}`)
  assert.equal(el.plays, 1)
  const ctx = FakeContext.last
  const media = ctx.made.find((n) => n.kind === 'media')
  assert.equal(media.element, el, 'through the AudioContext (createMediaElementSource)')
  const own = media.outs[0] // (Run 29) the element's own gain (the cross fade)...
  const gain = own.outs[0] // ...then the music's (the fade in)...
  const master = gain.outs[0] // ...then the master
  assert.equal(snd.music.gain, gain)
  assert.deepEqual(intoDestination(ctx), [master], 'the master gain alone reaches the speakers')
  assert.equal(gain.gain.value, 0, 'silent until it plays')
  // the fade in, a Web Audio ramp, once it really plays
  el.fire('playing')
  const t = ctx.currentTime
  assert.deepEqual(gain.gain.events.slice(-2), [
    ['set', 0, t],
    ['ramp', M.volume, t + M.fadeSeconds],
  ])
  snd.startMusic()
  assert.equal(audios.length, 1, 'once: another click only wakes it')
  // the tab hidden, then back
  fakeDocument.hidden = true
  fakeDocument.fire('visibilitychange')
  assert.equal(el.paused, true, 'paused while hidden')
  fakeDocument.hidden = false
  fakeDocument.fire('visibilitychange')
  assert.equal(el.paused, false, 'playing again')
  // no timers for the fade
  const src = read('src/engine/sound.js')
  assert.ok(!/setTimeout|setInterval/.test(src))
  // App.jsx starts it on a gesture (Run 28: every kind, on the whole page from the start, and a try at landing: run28's tests)
  const app = read('src/App.jsx')
  assert.ok(app.includes('listenForMusic(window)'))
})

test('Run 27 C: the mute toggle mutes all sound (the master gain 0: the music paused, every effect into the master gain, never the speakers directly), remembered in its own key', async () => {
  const { live } = await import('../src/engine/live.js')
  live.started = true
  const snd = await import('../src/engine/sound.js?music')
  const ctx = FakeContext.last
  const el = audios[0]
  const master = snd.music.gain.outs[0]
  // every effect through the master gain
  snd.chime(0.2)
  snd.success(0.3)
  snd.click(0.2)
  snd.clack(0.4, 0, 2)
  snd.buzz(0.08, 0.6)
  snd.ring(0.15)
  snd.deepTone(0.4, 4.5)
  snd.deepChord(0.45, 7)
  assert.deepEqual(intoDestination(ctx), [master], 'every effect goes into the master gain')
  assert.ok(ctx.made.filter((n) => n.outs.includes(master)).length >= 9, 'the music and every effect sound feed it (Run 28: the spider\'s whir gone)')
  assert.equal((read('src/engine/sound.js').match(/c\.destination/g) || []).length, 1, 'only the master gain connects to the speakers')
  // mute: silence, the music paused (no download), saved
  const heard = []
  const off = snd.onMute((v) => heard.push(v))
  snd.setMuted(true)
  assert.equal(snd.isMuted(), true)
  assert.equal(master.gain.value, 0)
  assert.equal(el.paused, true)
  assert.equal(store.get(config.sound.mute.key), '1')
  // hidden and back while muted: it stays paused
  fakeDocument.hidden = true
  fakeDocument.fire('visibilitychange')
  fakeDocument.hidden = false
  fakeDocument.fire('visibilitychange')
  assert.equal(el.paused, true, 'muted: still paused')
  snd.setMuted(false)
  assert.equal(master.gain.value, 1)
  assert.equal(el.paused, false, 'the music again')
  assert.equal(store.get(config.sound.mute.key), '0')
  assert.deepEqual(heard, [true, false])
  off()
  // remembered: a new visit starts muted; nothing downloads until you unmute
  store.set(config.sound.mute.key, '1')
  const before = audios.length
  const again = await import('../src/engine/sound.js?visit2')
  assert.equal(again.isMuted(), true, 'read from its key')
  again.startMusic()
  assert.equal(audios.length, before, 'muted: no music element made')
  again.chime(0.2)
  const ctx2 = FakeContext.last
  const master2 = intoDestination(ctx2)[0]
  assert.equal(master2.gain.value, 0, 'effects silent too')
  again.setMuted(false) // (the mute button's click: a user gesture)
  assert.equal(audios.length, before + 1, 'unmuted: the music starts')
  assert.equal(master2.gain.value, 1)
  // a storage that throws never breaks the sound
  globalThis.localStorage = {
    getItem() {
      throw new Error('denied')
    },
    setItem() {
      throw new Error('denied')
    },
  }
  const third = await import('../src/engine/sound.js?visit3')
  assert.equal(third.isMuted(), false)
  assert.doesNotThrow(() => third.setMuted(true))
  globalThis.localStorage = fakeStorage
  assert.equal(config.sound.mute.key, 'binarydroolgame.muted')
  assert.notEqual(config.sound.mute.key, config.save.key, 'its own key')
})

test('Run 27 C: the mute button: round brass, a glass face, an engraved speaker (a slash when muted), bottom left clear of the corner map, above every overlay, never locking the mouse; mounted in App.jsx', () => {
  const B = read('src/codex/MuteButton.jsx')
  assert.ok(B.includes('onPointerDown={(e) => e.stopPropagation()}'), 'its press never reaches the world (no mouse lock)')
  assert.ok(B.includes('e.currentTarget.blur()'), 'lets go of the focus (Space never presses it again)')
  assert.ok(B.includes('setMuted(!muted)') && B.includes('onMute(setM)'))
  assert.ok(B.includes('<svg viewBox="0 0 16 16"') && B.includes('className="mute-slash"'), 'an inline speaker, a slash when muted')
  assert.ok(!/setTimeout|setInterval|localStorage\./.test(B), 'its state through sound.js (which saves it in try/catch)')
  const S = config.sound.mute
  assert.ok(S.size >= 24 && S.size <= 32 && S.left >= 12 && S.left <= 24 && S.bottom >= 12 && S.bottom <= 24)
  assert.ok(S.bottom + S.size < 62, 'under the dev panel (bottom 62 px)')
  assert.ok(S.left + S.size < config.performance.minWidth - config.map.legendMargin - config.map.legendSize, 'never over the corner map (bottom right), at the narrowest window')
  const css = read('src/styles.css')
  const b = block(css, '.mute-button')
  assert.match(b, /position: fixed;/)
  assert.match(b, /border-radius: 50%;/)
  assert.match(b, /border: 2px solid #b98a3e;/)
  const z = Number(b.match(/z-index: (\d+);/)[1])
  for (const sel of ['.full-map', '.sheet-overlay', '.hint-card']) {
    const zs = [...css.matchAll(new RegExp(`\\${sel} \\{[^}]*z-index: (\\d+);`, 'g'))].map((m) => Number(m[1]))
    assert.ok(zs.length && zs.every((v) => v < z), `above ${sel}`)
  }
  assert.ok(/0 0 12px rgba\(255, 190, 90, 0\.5\)/.test(block(css, '.mute-button:hover')), 'a hover glow')
  const app = read('src/App.jsx')
  assert.ok(app.includes("import MuteButton from './codex/MuteButton.jsx'"))
  assert.ok(app.includes('{inWorld && <MuteButton hidden={shot} />}'), 'shown in the world, the close views, the map and the Codex; hidden only in the final shot')
})
