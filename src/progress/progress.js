import config from '../game.config.js'
import { DISC, GATE_ID } from '../sectors/geometry.js'
import { STATES } from '../sectors/sectors.js'

// PROGRESS: the unlock chain, each sector's state, gems, finished layers and
// codex entries, and saving them in the browser. Plain JavaScript (no React,
// no three.js), so the Node tests check it. Progress objects are never
// changed in place: every change returns a new one (React sees it change).
//
// The unlock chain is one fixed, designed order: levels 1 to 32 in number
// order (level n sits in ring ceil(n / 8), slice ((n − 1) mod 8) + 1), then
// the Gate. A new game starts with only level 1 (the Switchboard) new. Solving
// a sector's Prove layer marks it solved and makes the next one new.
//
// States: locked → new (unlocked, not visited: pulses gold) → open (you
// have been in it) → solved. Each sector also remembers whether you walked
// into its hologram (solid) and which layers are done (learn, prove, master).

export const LEVEL_COUNT = DISC.rings * DISC.slices
export const LAYERS = ['learn', 'prove', 'master']

// Where level n is: its ring and slice (and so its sector id).
export function placeOfLevel(n) {
  return { ring: Math.ceil(n / DISC.slices), slice: ((n - 1) % DISC.slices) + 1 }
}
export function sectorOfLevel(n) {
  const { ring, slice } = placeOfLevel(n)
  return (ring - 1) * DISC.slices + slice
}

// The designed order, as sector ids: level 1 ... level 32, then the Gate.
export const UNLOCK_CHAIN = [...Array.from({ length: LEVEL_COUNT }, (_, i) => sectorOfLevel(i + 1)), GATE_ID]

export function nextInChain(id) {
  const i = UNLOCK_CHAIN.indexOf(id)
  return i >= 0 && i < UNLOCK_CHAIN.length - 1 ? UNLOCK_CHAIN[i + 1] : null
}

export function freshProgress() {
  const sectors = {}
  for (const id of UNLOCK_CHAIN) sectors[id] = { state: 'locked', solid: false, layers: {} }
  sectors[UNLOCK_CHAIN[0]].state = 'new'
  return { v: config.save.version, sectors, gems: 0, codex: [] }
}

const copy = (p) => ({ ...p, sectors: { ...p.sectors }, codex: [...p.codex] })
const withSector = (p, id, change) => {
  const out = copy(p)
  out.sectors[id] = { ...p.sectors[id], ...change, layers: { ...p.sectors[id].layers, ...(change.layers ?? {}) } }
  return out
}
const has = (p, id) => !!p.sectors[id]

// You stepped into a sector: a new one becomes open.
export function visit(p, id) {
  if (!has(p, id) || p.sectors[id].state !== 'new') return p
  return withSector(p, id, { state: 'open' })
}

// You walked into its hologram: it turns solid (and you have visited it).
export function makeSolid(p, id) {
  if (!has(p, id) || p.sectors[id].solid || p.sectors[id].state === 'locked') return p
  return withSector(visit(p, id), id, { solid: true })
}

// Marks the sector solved and makes the next one in the chain new.
export function solveSector(p, id) {
  if (!has(p, id)) return p
  let out = withSector(p, id, { state: 'solved', solid: true, layers: { prove: true } })
  const next = nextInChain(id)
  if (next && out.sectors[next].state === 'locked') out = withSector(out, next, { state: 'new' })
  return out
}

// A layer is done. Prove solves the sector.
export function finishLayer(p, id, layer) {
  if (!has(p, id) || !LAYERS.includes(layer)) return p
  if (layer === 'prove') return solveSector(p, id)
  return withSector(p, id, { layers: { [layer]: true } })
}

export function addGems(p, n = 1) {
  return { ...copy(p), gems: Math.max(0, p.gems + n) }
}

export function addCodex(p, entry) {
  if (p.codex.includes(entry)) return p
  const out = copy(p)
  out.codex.push(entry)
  return out
}

// ?dev: every locked sector opens (nothing is marked solved).
export function unlockAll(p) {
  let out = p
  for (const id of UNLOCK_CHAIN) if (out.sectors[id].state === 'locked') out = withSector(out, id, { state: 'open' })
  return out
}

// The sector list (sectors.js) with the states from the progress. The Gate
// area always reads 'open' on the floor and the maps (you stand in it).
export function applyProgress(list, p) {
  return list.map((s) => ({ ...s, state: s.ring === 0 ? 'open' : (p.sectors[s.id]?.state ?? 'locked') }))
}

// ── SAVING: one versioned key in localStorage ───────────────────────────
// Read and written inside try/catch. A broken, old or odd save falls back
// to a fresh game (never a crash).

export function serialize(p) {
  return JSON.stringify(p)
}

export function parseSave(text) {
  let d
  try {
    d = JSON.parse(text)
  } catch {
    return null
  }
  if (!d || typeof d !== 'object' || d.v !== config.save.version) return null
  if (!d.sectors || typeof d.sectors !== 'object') return null
  if (!Number.isInteger(d.gems) || d.gems < 0 || d.gems > 999) return null
  if (!Array.isArray(d.codex) || !d.codex.every((c) => typeof c === 'string')) return null
  const out = freshProgress()
  for (const id of UNLOCK_CHAIN) {
    const s = d.sectors[id]
    if (!s || typeof s !== 'object' || !STATES.includes(s.state) || typeof s.solid !== 'boolean') return null
    if (!s.layers || typeof s.layers !== 'object') return null
    const layers = {}
    for (const k of LAYERS) if (s.layers[k] === true) layers[k] = true
    out.sectors[id] = { state: s.state, solid: s.solid, layers }
  }
  out.gems = d.gems
  out.codex = [...new Set(d.codex)]
  // something must be playable: at least one sector new, open or solved
  if (!UNLOCK_CHAIN.some((id) => out.sectors[id].state !== 'locked')) return null
  return out
}

export function loadProgress(storage) {
  try {
    const text = storage?.getItem(config.save.key)
    if (!text) return freshProgress()
    return parseSave(text) ?? freshProgress()
  } catch {
    return freshProgress()
  }
}

export function saveProgress(storage, p) {
  try {
    storage?.setItem(config.save.key, serialize(p))
    return true
  } catch {
    return false
  }
}
