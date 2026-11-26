import config from '../game.config.js'
import { DISC, GATE_ID, sectorIdOf } from '../sectors/geometry.js'
import { STATES } from '../sectors/sectors.js'

// PROGRESS: the unlock graph, each sector's state, gems, finished layers and
// codex entries, and saving them in the browser. Plain JavaScript (no React,
// no three.js), so the Node tests check it. Progress objects are never
// changed in place: every change returns a new one (React sees it change).
//
// THE UNLOCK GRAPH (Run 7, the beam spine): sectors open along the beam's
// path, not ring by ring. Solving a sector makes every sector it opens new
// (one or more). A new game starts with only the Switchboard (level 1) new.
//  Switchboard (Ring 1 slice 1) → A, the Pulley (Ring 4 slice 5, just south
//  of the Gate) → B (Ring 3 slice 8, upper left) and C (Ring 3 slice 2,
//  upper right). What opens after the loop is left open for now.
// Each sector's floor still shows its own bit once solved (the floor reads
// LOVE whatever order they're solved in).
//
// States: locked → new (unlocked, not visited: pulses gold) → open (you
// have been in it) → solved. Each sector also remembers whether you walked
// into its hologram (solid) and which layers are done (learn, prove, master).

export const LEVEL_COUNT = DISC.rings * DISC.slices
export const LAYERS = ['learn', 'prove', 'master']
const A = sectorIdOf(4, 5)
const B = sectorIdOf(3, 8)
const C = sectorIdOf(3, 2)
export const START_ID = sectorIdOf(1, 1) // the Switchboard
export const SPINE = { switchboard: START_ID, A, B, C }

// Every sector id (1..32, then the Gate).
export const ALL_IDS = [...Array.from({ length: LEVEL_COUNT }, (_, i) => i + 1), GATE_ID]

// What solving each sector opens (sector ids). Sectors not listed open nothing yet.
export const UNLOCK_GRAPH = {
  [START_ID]: [A],
  [A]: [B, C],
  [B]: [],
  [C]: [],
}

export function opensOf(id) {
  return UNLOCK_GRAPH[id] ?? []
}

export function freshProgress() {
  const sectors = {}
  for (const id of ALL_IDS) sectors[id] = { state: 'locked', solid: false, layers: {} }
  sectors[START_ID].state = 'new'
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

// Marks the sector solved and makes every sector it opens new.
export function solveSector(p, id) {
  if (!has(p, id)) return p
  let out = withSector(p, id, { state: 'solved', solid: true, layers: { prove: true } })
  for (const next of opensOf(id)) if (out.sectors[next].state === 'locked') out = withSector(out, next, { state: 'new' })
  return out
}

// A layer is done. Prove solves the sector (a one play puzzle, like the
// Switchboard, finishes 'prove' straight away).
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
  for (const id of ALL_IDS) if (out.sectors[id].state === 'locked') out = withSector(out, id, { state: 'open' })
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
  for (const id of ALL_IDS) {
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
  if (!ALL_IDS.some((id) => out.sectors[id].state !== 'locked')) return null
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
