// (Run 26) THE REAL WORLD IN NODE: World.jsx's whole Scene (every component the
// game mounts, the warm up included) bundled with rolldown and mounted by React
// Three Fiber's own createRoot on the shader check's stand-in WebGL 2 context
// (helpers/fakeGL.js). Frames are drawn with R3F's advance(), as FrameDriver
// draws them. The browser's loaders get stand-ins: no fetch (the textures fall
// back to assets.js's plain stand-ins), a 1 px desktop picture, a 2D canvas
// that draws nothing, fonts that are always there.
// mountWorld({ quality? }) → { THREE, renderer, gl, root, state(), frame(dt), frames(n, dt), rerender(props), settle(), mods }
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { fakeGL } from './fakeGL.js'

const ROOT = path.resolve(import.meta.dirname, '..', '..')
const FIBER_ESM = pathToFileURL(path.join(ROOT, 'node_modules/@react-three/fiber/dist/react-three-fiber.esm.js')).href

// a 2D canvas context that draws nothing (the digits' atlas, the note, the map's hills)
function fake2d(c) {
  const t = {
    canvas: c,
    measureText: (s) => ({ width: 10 * String(s).length, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }),
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)), width: w, height: h }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)), width: w, height: h }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    createPattern: () => ({}),
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
  }
  return new Proxy(t, {
    get: (o, k) => (k in o ? o[k] : () => undefined),
    set: (o, k, v) => ((o[k] = v), true),
  })
}
function fakeCanvas() {
  const c = { width: 300, height: 150, style: {}, addEventListener() {}, removeEventListener() {}, toDataURL: () => '' }
  c.getContext = (kind) => (kind === '2d' ? (c.ctx ??= fake2d(c)) : null)
  return c
}

// (Run 31) listeners kept, so a test can fire a real key, click or tap at the game's own handlers (W.fire)
const recorder = (o = {}) => {
  const on = {}
  o.on = on
  o.addEventListener = (k, f) => (on[k] ??= []).push(f)
  o.removeEventListener = (k, f) => (on[k] = (on[k] ?? []).filter((g) => g !== f))
  return o
}
const WINDOW_ON = recorder()
let installed = false
export function installBrowser() {
  if (installed) return
  installed = true
  const listeners = () => ({ addEventListener() {}, removeEventListener() {}, dispatchEvent() {} })
  const store = new Map()
  globalThis.window ??= globalThis
  Object.assign(globalThis, {
    devicePixelRatio: 1,
    innerWidth: 1280,
    innerHeight: 720,
    localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), clear: () => store.clear() },
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    fetch: async () => {
      throw new Error('no network in the tests')
    },
    createImageBitmap: async () => ({ width: 1, height: 1, close() {} }),
  })
  globalThis.addEventListener ??= WINDOW_ON.addEventListener
  globalThis.removeEventListener ??= WINDOW_ON.removeEventListener
  globalThis.document ??= {
    ...recorder(),
    hidden: false,
    visibilityState: 'visible',
    fonts: { load: async () => [], ready: Promise.resolve(), add() {}, check: () => true },
    createElement: (tag) => (tag === 'canvas' ? fakeCanvas() : { style: {}, ...listeners(), appendChild() {}, remove() {}, setAttribute() {} }),
    createElementNS: (ns, tag) => {
      const img = { style: {}, width: 1, height: 1, naturalWidth: 1, naturalHeight: 1, complete: true, ...listeners() }
      const on = {}
      img.addEventListener = (k, f) => ((on[k] ??= []).push(f))
      img.removeEventListener = () => {}
      Object.defineProperty(img, 'src', { set: () => setTimeout(() => (on.load ?? []).forEach((f) => f({ target: img }))), get: () => '' })
      return tag === 'canvas' ? fakeCanvas() : img
    },
    body: { ...listeners(), appendChild() {}, style: {} },
    documentElement: { style: {} },
    getElementById: () => null,
    querySelector: () => null,
  }
  globalThis.FontFace ??= class {
    load() {
      return Promise.resolve(this)
    }
  }
  globalThis.self ??= globalThis
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
}

let bundled = null
async function bundle() {
  if (bundled) return bundled
  const { rolldown } = await import('rolldown')
  // (Run 27) one folder a test process: two test files bundling at once never step on each other; gone when it ends
  const out = path.join(ROOT, '.cache', `world-mount-${process.pid}`)
  fs.rmSync(out, { recursive: true, force: true })
  process.on('exit', () => fs.rmSync(out, { recursive: true, force: true }))
  const entry = path.join(ROOT, 'src/world/World.jsx')
  const b = await rolldown({
    input: { world: entry, quality: path.join(ROOT, 'src/engine/quality.js'), progress: path.join(ROOT, 'src/progress/progress.js'), store: path.join(ROOT, 'src/progress/store.js'), sectors: path.join(ROOT, 'src/sectors/sectors.js'), live: path.join(ROOT, 'src/engine/live.js'), loop: path.join(ROOT, 'src/engine/loop.js'), warmup: path.join(ROOT, 'src/engine/warmup.js'), finale: path.join(ROOT, 'src/levels/finale.js'), nextStep: path.join(ROOT, 'src/dev/nextStep.js'), env: path.join(ROOT, 'src/engine/env.js'), devTools: path.join(ROOT, 'src/dev/DevTools.jsx'), devPlay: path.join(ROOT, 'src/dev/devPlay.js'), cheats: path.join(ROOT, 'src/dev/cheats.js'), touch: path.join(ROOT, 'src/engine/touch.js'), usables: path.join(ROOT, 'src/world/usables.js'), hintCard: path.join(ROOT, 'src/progress/hintCard.js') }, // (Run 27: the dev switch and the dev chunk, loaded on demand in a test; Run 29: the touch state; Run 31: the usables and the hint card)
    platform: 'node',
    logLevel: 'silent',
    transform: { jsx: 'react-jsx' },
    resolve: { mainFields: ['module', 'main'], conditionNames: ['import', 'module', 'default'] },
    external: (id) => !id.startsWith('.') && !path.isAbsolute(id) && !id.startsWith('\0') && !/^(@react-three\/|maath|n8ao)/.test(id),
    plugins: [
      {
        name: 'world-mount',
        resolveId(id) {
          if (id === '@react-three/fiber') return { id: FIBER_ESM, external: 'absolute' }
        },
        load(id) {
          if (/\.(png|jpe?g|glb|gltf|css|svg|txt|webp|hdr)$/.test(id)) return 'export default "stub"'
        },
        // the Scene itself (World.jsx mounts it inside its <Canvas>), for createRoot
        transform(code, id) {
          if (id === entry) return { code: `${code}\nexport { Scene }\n` }
        },
      },
    ],
  })
  await b.write({ dir: out, format: 'esm', entryFileNames: '[name].mjs', chunkFileNames: '[name]-[hash].mjs' })
  await b.close()
  const mods = {}
  for (const n of ['world', 'quality', 'progress', 'store', 'sectors', 'live', 'loop', 'warmup', 'finale', 'nextStep', 'env', 'devPlay', 'cheats', 'touch', 'usables', 'hintCard']) mods[n] = await import(pathToFileURL(path.join(out, `${n}.mjs`)).href)
  // (Run 27) the dev chunk: imported only when a test asks (as the switch's dynamic import does)
  mods.loadDevTools = () => import(pathToFileURL(path.join(out, 'devTools.mjs')).href)
  bundled = mods
  return mods
}

const tick = () => new Promise((r) => setTimeout(r, 0))

export async function mountWorld({ level = 'high', touch = false } = {}) {
  installBrowser()
  const THREE = await import('three')
  // the desktop picture: one pixel
  THREE.TextureLoader.prototype.load = function (url, onLoad) {
    const t = new THREE.DataTexture(new Uint8Array([90, 120, 125, 255]), 1, 1)
    t.needsUpdate = true
    setTimeout(() => onLoad?.(t))
    return t
  }
  const mods = await bundle()
  const React = await import('react')
  const fiber = await import(FIBER_ESM)
  const { gl } = fakeGL() // (no uniform list: nothing is uploaded, only programs built)
  const canvas = recorder({ width: 1280, height: 720, style: {}, getContext: () => gl, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }) })
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl })
  fiber.extend(THREE) // (as R3F's <Canvas> does)
  if (process.env.TRACE_BASIC) { const arr = renderer.info.programs; const push = arr.push.bind(arr); arr.push = (...a) => { if (a[0].cacheKey?.startsWith('basic')) console.log('BASIC BUILT', new Error().stack.split('\n').slice(2, 14).join('\n')); return push(...a) } }
  const root = fiber.createRoot(canvas)
  const { START } = await import('../../src/sectors/start.js')
  const config = (await import('../../src/game.config.js')).default
  await root.configure({
    gl: renderer,
    frameloop: 'never',
    size: { width: 1280, height: 720, top: 0, left: 0 },
    dpr: 1,
    linear: true,
    flat: true,
    events: undefined,
    camera: { position: [START.x, config.player.eyeHeight, START.z], fov: config.player.fov, near: 0.05, far: 400 },
  })
  const S = mods.store
  const P = mods.progress
  const base = mods.sectors.makeSectors()
  const w = { compiled: false, ready: false, landed: -1 }
  let props = { level, touch } // (Run 29: touch, a phone's levels: the lightest fog steps, thinner props)
  function Host(hp) {
    const [compiled, setCompiled] = React.useState(false)
    const progress = S.useProgress() // (as App.jsx: a re-render at every progress change)
    const sectors = React.useMemo(() => P.applyProgress(base, hp.progress ?? progress), [hp.progress, progress])
    const quality = React.useMemo(() => mods.quality.levelSettings(hp.level, hp.touch), [hp.level, hp.touch])
    w.compiled = compiled
    return React.createElement(
      React.Suspense,
      { fallback: null },
      React.createElement(mods.world.Scene, {
        quality,
        sectors,
        progress: hp.progress ?? progress,
        veiled: [],
        compiled,
        onCompiled: () => setCompiled(true),
        onReady: () => (w.ready = true),
        onLock: () => {},
      }),
    )
  }
  const render = async () => {
    await fiber.act(async () => root.render(React.createElement(Host, props)))
  }
  await render()
  let t = 0.5
  const state = () => fiber._roots.get(canvas).store.getState()
  const frame = async (dt = 1 / 60) => {
    t += dt
    const s = state()
    s.clock.elapsedTime = t - dt
    await fiber.act(async () => fiber.advance(t, true, s))
  }
  // until the world is ready (the scene's loads, the warm up, the 3 frames), as the black would wait
  for (let i = 0; i < 400 && !w.ready; i++) {
    await fiber.act(async () => {
      await tick()
    })
    if (w.compiled) await frame() // (FrameDriver draws only once compiled)
  }
  return {
    THREE,
    React,
    fiber,
    renderer,
    gl,
    root,
    mods,
    w,
    state,
    frame,
    async frames(n, dt = 1 / 60) {
      for (let i = 0; i < n; i++) await frame(dt)
    },
    async rerender(next) {
      props = { ...props, ...next }
      await render()
    },
    // a change from outside the frames (the progress, a step), inside React's act (as a browser event would be)
    act: async (fn) => {
      let out
      await fiber.act(async () => {
        out = fn()
      })
      return out
    },
    programs: () => renderer.info.programs.map((p) => p.name || 'unnamed'),
    // (Run 31) a real event at the game's own listeners: 'window' (keys), 'document' (the mouse button), 'canvas' (pointers)
    fire: async (where, type, e = {}) => {
      const on = where === 'canvas' ? canvas.on : where === 'document' ? globalThis.document.on : WINDOW_ON.on
      const ev = { type, preventDefault() {}, stopPropagation() {}, ...e }
      await fiber.act(async () => {
        for (const f of [...(on?.[type] ?? [])]) f(ev)
      })
      return ev
    },
    unmount: async () => {
      renderer.forceContextLoss = () => {} // (the stand-in context has no WEBGL_lose_context)
      await fiber.act(async () => root.unmount())
    },
  }
}
