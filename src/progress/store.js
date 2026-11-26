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

export function updateProgress(fn) {
  const next = fn(current)
  if (!next || next === current) return
  current = next
  track('saving progress', () => saveProgress(storage, current)) // (only on a change, never every frame)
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
// to them (SwitchboardScene.jsx); unveil() then lets their holograms rise and
// their map wedges pulse. Only for this visit: never saved. `veiled` is a
// list of ids (a new list on every change, so React sees it).
const NONE = []
let veiled = NONE
const veilSubs = new Set()
const tellVeil = () => {
  for (const f of veilSubs) f()
}
export const getVeiled = () => veiled
export function veil(ids) {
  veiled = ids.length ? [...ids] : NONE
  tellVeil()
}
export function unveil() {
  if (veiled === NONE) return
  veiled = NONE
  tellVeil()
}
const subscribeVeil = (f) => {
  veilSubs.add(f)
  return () => veilSubs.delete(f)
}
export function useVeiled() {
  return useSyncExternalStore(subscribeVeil, getVeiled, getVeiled)
}
