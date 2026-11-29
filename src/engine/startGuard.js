import config from '../game.config.js'

// (Run 34) THE START NEVER HANGS. Every wait under the black has a time limit (config.start.guard) and goes on without
// what did not come (plain stand-ins, the fallback font, shaders finished at their first draw), and the start guard in
// index.html (engine/loader.js guardMain) shows a calm note with a Reload button if the world still has not landed.
// This file is the game's side of it, in plain JavaScript (Node drives it): timed, fetchBody, and the guard's calls
// (startStep, landStart, failStart, holdStart), which do nothing where there is no guard (the Node tests).

const G = () => config.start.guard
const guard = () => globalThis.window?.__underboria ?? null

// p's value, or `fallback` once `ms` pass or p fails (a warning in the console, never a rejection: the start goes on)
export function timed(p, ms, fallback, label = 'a load', clock = globalThis) {
  return new Promise((resolve) => {
    let done = false
    const id = clock.setTimeout(() => {
      if (done) return
      done = true
      console.warn(`[start] ${label}: no answer in ${Math.round(ms / 1000)} s, going on without it`)
      resolve(fallback)
    }, ms)
    Promise.resolve(p).then(
      (v) => {
        if (done) return
        done = true
        clock.clearTimeout(id)
        resolve(v)
      },
      (e) => {
        if (done) return
        done = true
        clock.clearTimeout(id)
        console.warn(`[start] ${label}: failed (${e?.message ?? e}), going on without it`)
        resolve(fallback)
      },
    )
  })
}

// a file's whole body ('blob' or 'buffer') within `ms` from asking to its last byte, else a rejection (the fetch
// aborted where the browser can: a stalled download never holds the start)
export function fetchBody(url, ms, kind = 'buffer', f = globalThis.fetch, clock = globalThis) {
  const ac = typeof AbortController !== 'undefined' ? new AbortController() : null
  return new Promise((resolve, reject) => {
    let done = false
    const id = clock.setTimeout(() => {
      if (done) return
      done = true
      try {
        ac?.abort()
      } catch {
        // (already over)
      }
      reject(new Error(`no answer in ${Math.round(ms / 1000)} s: ${url}`))
    }, ms)
    const end = (fn, v) => {
      if (done) return
      done = true
      clock.clearTimeout(id)
      fn(v)
    }
    Promise.resolve()
      .then(() => f(url, ac ? { signal: ac.signal } : undefined))
      .then((res) => {
        if (!res.ok) throw new Error(`${res.status} ${url}`)
        return kind === 'blob' ? res.blob() : res.arrayBuffer()
      })
      .then(
        (b) => end(resolve, b),
        (e) => end(reject, e),
      )
  })
}

// a load step under the black: the guard's note names the ones still going; returns p
export function startStep(label, p) {
  const g = guard()
  if (!g) return p
  g.step(label, true)
  const off = () => g.step(label, false)
  Promise.resolve(p).then(off, off)
  return p
}
// the world is in (App.jsx onWorldReady): the guard stops, and its note goes if it showed
export function landStart() {
  guard()?.land()
}
// a failure the start cannot get past: kind 'error' (before landing), 'gpu' (the 3D graphics taken away before
// landing) or 'crash' (React's whole tree gone, at any time)
export function failStart(kind, err) {
  try {
    guard()?.fail(kind, err ? (err.message ?? String(err)) : '')
  } catch {
    // (never a second failure from the note itself)
  }
}
// while the window is too small to play (App.jsx), the start's seconds do not count
export function holdStart(v) {
  guard()?.hold(v)
}
// the time limits, in ms
export const limitMs = (k) => G()[k] * 1000
