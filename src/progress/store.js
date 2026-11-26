import { useSyncExternalStore } from 'react'
import { freshProgress, loadProgress, saveProgress } from './progress.js'
import { note, track } from '../engine/busy.js'

// The live progress for this visit: loaded from the browser at start, saved
// after every change. React parts read it with useProgress(); the 3D world
// reads getProgress() and changes it with updateProgress(fn), where fn gets
// the current progress and returns the next one (progress.js).
const storage = (() => {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null
  } catch {
    return null // storage switched off: the game still runs, it just won't remember
  }
})()

let current = loadProgress(storage)
const subs = new Set()

export const getProgress = () => current

// quiet: saved, but React isn't told (a machine's own settings: the
// machine already shows them, and a redraw of the whole tree per lever
// click is waste)
export function updateProgress(fn, quiet = false) {
  const next = fn(current)
  if (!next || next === current) return
  current = next
  track('saving progress', () => saveProgress(storage, current)) // (only on a change, never every frame)
  if (quiet) return
  note('progress changed') // React redraws the maps and the scene next
  for (const f of subs) f()
}

export function resetProgress() {
  updateProgress(() => freshProgress())
}

const subscribe = (f) => {
  subs.add(f)
  return () => subs.delete(f)
}

export function useProgress() {
  return useSyncExternalStore(subscribe, getProgress, getProgress)
}

// THE VEIL: sectors just unlocked can be kept looking locked for a moment
// (on the maps, the sand and their holograms) while the surge of light runs
// to them; unveil(ids) then lets their holograms rise and their map wedges
// pulse. Besides sector ids it holds 'wake' (the Switchboard waits for the
// surge from B or C before it wakes for its second byte). Only for this
// visit: never saved. `veiled` is a list (a new list on every change, so
// React sees it).
const NONE = []
let veiled = NONE
const veilSubs = new Set()
const tellVeil = () => {
  for (const f of veilSubs) f()
}
export const getVeiled = () => veiled
export function veil(ids) {
  const next = [...new Set([...veiled, ...ids])]
  if (next.length === veiled.length) return
  veiled = next
  tellVeil()
}
// unveil(ids) lifts those; unveil() lifts every one.
export function unveil(ids) {
  if (veiled === NONE) return
  const next = ids ? veiled.filter((v) => !ids.includes(v)) : NONE
  if (next.length === veiled.length) return
  veiled = next.length ? next : NONE
  tellVeil()
}
const subscribeVeil = (f) => {
  veilSubs.add(f)
  return () => veilSubs.delete(f)
}
export function useVeiled() {
  return useSyncExternalStore(subscribeVeil, getVeiled, getVeiled)
}
