import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import config from '../game.config.js'
import { pace } from '../engine/loop.js'
import { chime } from '../engine/sound.js'
import { surgePath } from '../sectors/surge.js'
import { SPINE_IDS } from '../beam/spine.js'
import { LOOP_OPENS } from '../progress/progress.js'
import { unveil } from '../progress/store.js'
import { beamMaterial } from './materials.js'
import { surgeMaterial } from './switchboardMaterials.js'
import { buildSurge } from './switchboardParts.js'
import { groundAt } from './ground.js'

// THE SURGES OF ACT 1 (besides the Switchboard's own, which runs out of its
// cables: SwitchboardScene.jsx): when a puzzle is solved a surge of light
// runs straight along the sand from it to whatever it opens, and what it
// opens shows only when the surge lands (the store's veil holds it back).
//  A → B and A → C (the Pulley opens both mirrors)
//  B → the Switchboard, C → the Switchboard (the second of them wakes it)
//  the Switchboard → Honeycomb (the loop locked: the next sector)
// Every ribbon is built once at load (under the black) and only shown
// while it runs; nothing is made per frame.

export const SURGES = {
  'A-B': [SPINE_IDS.A, SPINE_IDS.B],
  'A-C': [SPINE_IDS.A, SPINE_IDS.C],
  'B-home': [SPINE_IDS.B, SPINE_IDS.switchboard],
  'C-home': [SPINE_IDS.C, SPINE_IDS.switchboard],
  'home-next': [SPINE_IDS.switchboard, LOOP_OPENS[0]],
}
const queue = []
// Starts a surge by name; when it lands, `unveilIds` are unveiled (and the
// chime rings). Called on a solve (an event, never per frame).
export function startSurge(name, unveilIds = []) {
  queue.push({ name, unveilIds })
}

export default function Surges({ sectors, water }) {
  const U = config.switchboard.surge
  const list = useMemo(
    () =>
      Object.entries(SURGES).map(([name, [from, to]]) => {
        const a = sectors.find((s) => s.id === from)
        const b = sectors.find((s) => s.id === to)
        const path = surgePath(a.center, b, U.step)
        return { name, path, geo: buildSurge(path), mat: surgeMaterial(water), head: beamMaterial(water, 1, U.color, 2.2, 2.2, U.fogLeft), t0: -1, landed: false, ids: [], mesh: null, headMesh: null, at: { x: 0, y: 0, z: 0 } }
      }),
    // (built once: the sectors' places never change)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [water, U],
  )
  useEffect(
    () => () => {
      for (const s of list) {
        s.geo.dispose()
        s.mat.dispose()
        s.head.dispose()
      }
    },
    [list],
  )
  useFrame((state) => {
    const now = state.clock.elapsedTime + pace.drift
    while (queue.length) {
      const q = queue.shift()
      const s = list.find((x) => x.name === q.name)
      if (!s) continue
      s.t0 = now + U.delay
      s.landed = false
      s.ids = q.unveilIds
    }
    for (let i = 0; i < list.length; i++) {
      const s = list[i]
      if (s.t0 < 0 || !s.mesh) continue
      const t = now - s.t0
      const len = s.path.length
      const dist = t * U.speed
      const fade = dist < len ? 1 : Math.max(0, 1 - (t - len / U.speed) / Math.max(0.1, U.fade))
      s.mesh.visible = t >= 0 && fade > 0
      s.headMesh.visible = t >= 0 && dist < len
      s.mat.uniforms.uHead.value = dist
      s.mat.uniforms.uFade.value = fade
      if (s.headMesh.visible) {
        const pts = s.path.points
        const a = pts[0]
        const b = pts[pts.length - 1]
        const u = len > 0 ? Math.max(0, Math.min(1, dist / len)) : 1
        const x = a.x + (b.x - a.x) * u
        const z = a.z + (b.z - a.z) * u
        s.headMesh.position.set(x, groundAt(x, z) + 0.45, z)
        s.head.uniforms.uIntensity.value = 1.3
      }
      if (!s.landed && dist >= len) {
        s.landed = true
        if (s.ids.length) unveil(s.ids)
        chime(config.switchboard.chime * 0.5)
      }
      if (s.landed && fade <= 0) {
        s.t0 = -1
        s.mesh.visible = false
      }
    }
  })
  return list.map((s) => (
    <group key={s.name}>
      <mesh ref={(m) => (s.mesh = m)} geometry={s.geo} material={s.mat} visible={false} frustumCulled={false} renderOrder={46} />
      <mesh ref={(m) => (s.headMesh = m)} material={s.head} visible={false} frustumCulled={false} renderOrder={47}>
        <planeGeometry args={[1, 1]} />
      </mesh>
    </group>
  ))
}
