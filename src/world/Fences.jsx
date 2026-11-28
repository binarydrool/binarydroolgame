import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color } from 'three'
import config from '../game.config.js'
import { pace } from '../engine/loop.js'
import { note } from '../engine/busy.js'
import { chime } from '../engine/sound.js'
import { surgePath } from '../sectors/surge.js'
import { middleOfSector } from '../beam/branch.js'
import { FENCED, fenceAt, fenceOpen } from '../levels/gates/fences.js'
import { stepWake, wakeGate } from '../levels/gates/wake.js'
import { beamMaterial } from './materials.js'
import { surgeMaterial } from './switchboardMaterials.js'
import { buildSurge } from './switchboardParts.js'
import { groundInto } from './ground.js'

// (Run 20) THE SECTOR GATES in 3D (the gate machines themselves are
// FinaleScene.jsx kits: fenceKits.js). (Run 24) No walls: a gated sector's
// lesson waits for its gate machine (progress.js gateShut: its hologram
// veiled, Holograms.jsx). Solved, a soft surge of light in the act's lamp
// color runs along the sand from the gate machine to the lesson's hologram
// (fences.surge.seconds), like Act 1's surges (Surges.jsx: the same ribbon
// and program); as it lands a soft chime, and the hologram wakes (wake.js:
// until then walking in does nothing). Each of the 7 ribbons is built once
// at load (under the black) and only shown while it runs; a gate already
// open when the game loads sends none. Nothing is made per frame.
export default function Fences({ progress, water }) {
  const S = config.fences.surge
  const list = useMemo(
    () =>
      FENCED.map((key) => {
        const fc = fenceAt(key)
        const mid = middleOfSector(fc.id) ?? fc.center // (its lesson's hologram: every gated sector is a branch stop)
        const path = surgePath(fc.machine.center, { center: mid }, config.switchboard.surge.step)
        const color = new Color('#ffffff').lerp(new Color(fc.lamp), S.color)
        const mat = surgeMaterial(water)
        mat.uniforms.uColor.value.copy(color)
        mat.uniforms.uTail.value = S.tail
        const head = beamMaterial(water, 1, color, 2.2, 2.2, config.switchboard.surge.fogLeft)
        return { key, path, speed: path.length / Math.max(0.1, S.seconds), geo: buildSurge(path), mat, head, t0: -1, landed: false, mesh: null, headMesh: null, at: { x: 0.5, z: 0.5, y: 0.5 } }
      }),
    [water, S],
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
  // a gate just solved (its open flag turned on since the last progress): its surge starts
  const was = useRef(null)
  const queue = useRef([])
  useEffect(() => {
    const open = FENCED.map((k) => fenceOpen(progress, k))
    if (was.current)
      open.forEach((o, i) => {
        if (o && !was.current[i]) {
          wakeGate(FENCED[i])
          queue.current.push(i)
        }
      })
    was.current = open
  }, [progress])
  useFrame((state, dt) => {
    const t0 = performance.now()
    const now = state.clock.elapsedTime + pace.drift
    stepWake(dt)
    const q = queue.current
    while (q.length) {
      const s = list[q.shift()]
      s.t0 = now + S.delay
      s.landed = false
    }
    for (let i = 0; i < list.length; i++) {
      const s = list[i]
      if (s.t0 < 0 || !s.mesh) continue
      const t = now - s.t0
      const len = s.path.length
      const dist = t * s.speed
      const fade = dist < len ? 1 : Math.max(0, 1 - (t - len / s.speed) / Math.max(0.1, S.fade))
      s.mesh.visible = t >= 0 && fade > 0
      s.headMesh.visible = t >= 0 && dist < len
      s.mat.uniforms.uHead.value = dist
      s.mat.uniforms.uFade.value = fade
      if (s.headMesh.visible) {
        const pts = s.path.points
        const a = pts[0]
        const b = pts[pts.length - 1]
        const u = len > 0 ? Math.max(0, Math.min(1, dist / len)) : 1
        const h = s.at
        h.x = a.x + (b.x - a.x) * u
        h.z = a.z + (b.z - a.z) * u
        groundInto(h)
        s.headMesh.position.set(h.x, h.y + 0.45, h.z)
        s.head.uniforms.uIntensity.value = 1.1
      }
      if (!s.landed && dist >= len) {
        s.landed = true
        chime(S.chime)
      }
      if (s.landed && fade <= 0) {
        s.t0 = -1
        s.mesh.visible = false
      }
    }
    note('world: gate surges', performance.now() - t0)
  })
  return list.map((s) => (
    <group key={s.key}>
      <mesh ref={(m) => (s.mesh = m)} geometry={s.geo} material={s.mat} visible={false} frustumCulled={false} renderOrder={46} />
      <mesh ref={(m) => (s.headMesh = m)} material={s.head} visible={false} frustumCulled={false} renderOrder={47}>
        <planeGeometry args={[1, 1]} />
      </mesh>
    </group>
  ))
}
