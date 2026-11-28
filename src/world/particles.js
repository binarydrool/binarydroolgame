import config from '../game.config.js'

// THE PARTICLE POOL'S EMITTERS (Run 9), in plain JavaScript (no three.js),
// so the Node heap test runs the frame update. One pooled particle system
// (world/Particles.jsx: one instanced draw, one shader, a fixed pool) shows
// the sparks where the laser hits, steam puffs from valves, rising bubbles,
// low drifting fog wisps and the motes over crystal clusters. Its particles
// never move on the CPU: each one loops on its own seeded timing round one
// of a fixed number of EMITTER SLOTS (uniforms). The frame only fills the
// slots: slot 0 with the laser's sparks (when it hits something), the rest
// with the nearest emitters that are on, a few times a second. Emitters are
// registered once (a machine's valves when it is built, every sector pad's
// ambient life at load), never made per frame.
// Slot layout (three vec4 uniform arrays):
//  uEmitA: x, y, z, kind + size / 10 (kind: KIND below; size: 0 .. 9.99 × the kind's size)
//  uEmitB: a direction x, y, z (where it puffs or sparks, or a drift), spread or radius (meters)
//  uEmitC: r, g, b, strength (0 = asleep)

export const KIND = { none: 0, spark: 1, steam: 2, bubble: 3, wisp: 4, mote: 5, drift: 6 } // (Run 18: drift: a speck carried along the emitter's direction: the water's current motes, the earth's silt)
export const SLOTS = config.particles.slots

export const PARTICLE_UNIFORMS = {
  uEmitA: { value: new Float32Array(SLOTS * 4) },
  uEmitB: { value: new Float32Array(SLOTS * 4) },
  uEmitC: { value: new Float32Array(SLOTS * 4) },
}

const hex = (h) => {
  const n = parseInt(h.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

// An emitter (every number field starts as a fraction: a double in place).
export function makeEmitter({ kind = KIND.bubble, x = 0, y = 0, z = 0, dx = 0, dy = 1, dz = 0, spread = 0.5, color = '#ffffff', strength = 1, size = 1, on = true, group = '' }) {
  const c = Array.isArray(color) ? color : hex(color)
  const e = { kind, x: 0.5, y: 0.5, z: 0.5, dx: 0.5, dy: 0.5, dz: 0.5, spread: 0.5, r: 0.5, g: 0.5, b: 0.5, k: 0.5, size: 0.5, on, group, d2: 0.5 }
  e.x = x
  e.y = y
  e.z = z
  e.dx = dx
  e.dy = dy
  e.dz = dz
  e.spread = spread
  e.r = c[0]
  e.g = c[1]
  e.b = c[2]
  e.k = strength
  e.size = Math.min(9.99, Math.max(0.01, size))
  return e
}

// The live state: the registered emitters, the laser's sparks (Laser.jsx
// sets them), and where you are.
export const particleFx = {
  list: [],
  taken: new Uint8Array(4096),
  camX: 0.5,
  camZ: 0.5,
  now: 0.5,
  next: -1, // when the slots are next refilled (seconds)
  slotOf: new Int32Array(SLOTS).fill(-1), // (Run 29) which emitter (its place in the list) each slot holds, till the next refill (-1: none)
  spark: { on: false, x: 0.5, y: 0.5, z: 0.5, nx: 0.5, ny: 0.5, nz: 0.5 },
  spark2: { on: false, x: 0.5, y: 0.5, z: 0.5, nx: 0.5, ny: 0.5, nz: 0.5 }, // Run 10: where the branch hits (slot 1)
}
particleFx.next = -1

export function addEmitters(list, P = particleFx) {
  for (const e of list) P.list.push(e)
  P.next = -1 // refill soon
  return () => {
    for (const e of list) {
      const i = P.list.indexOf(e)
      if (i >= 0) P.list.splice(i, 1)
    }
    P.next = -1
  }
}

// Turns a group of emitters on or off (a machine shown or hidden).
export function setGroup(P, group, on) {
  const list = P.list
  for (let i = 0; i < list.length; i++) if (list[i].group === group && list[i].on !== on) {
    list[i].on = on
    P.next = -1
  }
}

const SPARK = hex(config.particles.spark.color)

// A spark slot (0: where the Act 1 laser hits, 1: the branch) from its spark.
function writeSpark(s, j, A, B, C) {
  A[j] = s.x
  A[j + 1] = s.y
  A[j + 2] = s.z
  A[j + 3] = KIND.spark + 0.1
  B[j] = s.nx
  B[j + 1] = s.ny
  B[j + 2] = s.nz
  B[j + 3] = 0.85
  C[j] = SPARK[0]
  C[j + 1] = SPARK[1]
  C[j + 2] = SPARK[2]
  C[j + 3] = s.on ? 1 : 0
}
export const SPARK_SLOTS = 2

// One frame: set P.now, P.camX, P.camZ, then stepEmitters(P, u). Slots 0
// and 1 follow the two lasers' sparks every frame; the other slots are
// refilled with the nearest emitters that are on (within particles.range)
// ten times a second, and (Run 29) follow their emitter's place every frame.
export function stepEmitters(P, u = PARTICLE_UNIFORMS) {
  const A = u.uEmitA.value
  const B = u.uEmitB.value
  const C = u.uEmitC.value
  writeSpark(P.spark, 0, A, B, C)
  writeSpark(P.spark2, 4, A, B, C)
  if (P.now < P.next && P.next - P.now < 1) {
    // (Run 29) between refills, an emitter that moves (the rabbit's chase bubble) is followed every frame: its slot takes
    // its place now (the list is unchanged since the refill: a change sets P.next to −1, which refills first)
    const list = P.list
    for (let slot = SPARK_SLOTS; slot < SLOTS; slot++) {
      const i = P.slotOf[slot]
      if (i < 0 || i >= list.length) continue
      const e = list[i]
      const j = slot * 4
      A[j] = e.x
      A[j + 1] = e.y
      A[j + 2] = e.z
    }
    return // (the second test: the clock was wrapped back)
  }
  P.next = P.now + 0.1
  const list = P.list
  const n = Math.min(list.length, P.taken.length)
  const range = config.particles.range
  const r2 = range * range
  for (let i = 0; i < n; i++) {
    const e = list[i]
    const dx = e.x - P.camX
    const dz = e.z - P.camZ
    e.d2 = dx * dx + dz * dz
    P.taken[i] = 0
  }
  for (let slot = SPARK_SLOTS; slot < SLOTS; slot++) {
    let best = -1
    let bd = r2
    for (let i = 0; i < n; i++) {
      const e = list[i]
      if (!e.on || P.taken[i] === 1 || e.d2 >= bd) continue
      bd = e.d2
      best = i
    }
    const j = slot * 4
    P.slotOf[slot] = best
    if (best < 0) {
      A[j + 3] = 0
      C[j + 3] = 0
      continue
    }
    P.taken[best] = 1
    const e = list[best]
    A[j] = e.x
    A[j + 1] = e.y
    A[j + 2] = e.z
    A[j + 3] = e.kind + e.size / 10
    B[j] = e.dx
    B[j + 1] = e.dy
    B[j + 2] = e.dz
    B[j + 3] = e.spread
    C[j] = e.r
    C[j + 1] = e.g
    C[j + 2] = e.b
    C[j + 3] = e.k
  }
}
