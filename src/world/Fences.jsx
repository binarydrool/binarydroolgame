import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Bone, Color, Skeleton, SkinnedMesh, Sphere, Vector3 } from 'three'
import config from '../game.config.js'
import { pace } from '../engine/loop.js'
import { note } from '../engine/busy.js'
import { live } from '../engine/live.js'
import { click } from '../engine/sound.js'
import { finalShot, shotOn } from '../levels/finale.js'
import { FENCED, fenceAt, fenceBlockers, fenceOpen, fenceUp, riseCheck } from '../levels/gates/fences.js'
import { createFenceLook, nearLiveRing, stepFenceLook } from '../levels/gates/fenceLook.js'
import { newPieces } from '../levels/pieces.js'
import { groundContact, pieceMaterial, skinnedMaterial } from './switchboardMaterials.js'
import { buildFence } from './fenceParts.js'
import { buildDwarf, dwarfScale } from './dwarfParts.js'
import { DWARF_BONES, createDwarf, dwarfPose, seatDwarf, stepDwarf } from './dwarves.js'
import { JB, POSE } from './critters.js'

// (Run 20) THE SECTOR GATES' FENCES AND THEIR LITTLE JESTERS, in 3D. Each
// fence is ONE draw (the pieces material, its strands in its act's lamp
// color), drawn within fences.range; its look (levels/gates/fenceLook.js)
// fades its strands post by post and swings its doors once its gate is
// solved. Its keep out goes into live.blockers (you walking and flying,
// the rabbit, the big jester): a shut fence's whole ring, an open one's
// posts. Near a live fence its strands crackle (a tiny tick now and then).
// Each little jester is ONE SkinnedMesh (the big jester's skinned
// material: the same shader, his own motley in its uniforms), drawn only
// within dwarves.range, moved by his plain-JS walker (world/dwarves.js).
// The gate machines themselves are FinaleScene.jsx kits (fenceKits.js).
// Nothing is made per frame.
export default function Fences({ progress, water }) {
  const items = useMemo(
    () =>
      FENCED.map((key) => {
        const fc = fenceAt(key)
        const mat = pieceMaterial(water, fc.lamp, config.fences.glow)
        groundContact(mat, -100, false) // (Run 21: a fence's posts stand on their own feet: no machine contact band)
        mat.uniforms.uFine.value[1] = config.fences.fine // (Run 21) its posts' fine parts only near each post
        mat.uniforms.uStrand.value.set(config.fences.strandGrow) // ...its strands swell a little far off
        const piece = newPieces()
        mat.uniforms.uPiece.value = piece
        const look = createFenceLook(piece, fc.groups, fenceOpen(progress, key), fenceUp(progress, key))
        // his little jester: his own bones (the big jester's family, his proportions), bound once at rest
        const style = config.dwarves.styles[key]
        const dmat = skinnedMaterial(water)
        dmat.uniforms.uVelvetA.value.set(style.a).multiplyScalar(0.55)
        dmat.uniforms.uVelvetB.value.set(style.b).multiplyScalar(0.55)
        if (style.prop === 'lantern') dmat.uniforms.uLamp.value.set(fc.lamp).multiplyScalar(1.6)
        const k = dwarfScale()
        const bones = DWARF_BONES.map(() => new Bone())
        DWARF_BONES.forEach(([, parent, x, y, z], i) => {
          const p = parent >= 0 ? DWARF_BONES[parent] : null
          bones[i].position.set((x - (p ? p[2] : 0)) * k, (y - (p ? p[3] : 0)) * k, (z - (p ? p[4] : 0)) * k)
          if (p) bones[parent].add(bones[i])
        })
        const mesh = new SkinnedMesh(buildDwarf(style), dmat)
        mesh.add(bones[0])
        mesh.updateMatrixWorld(true)
        mesh.bind(new Skeleton(bones))
        mesh.boundingSphere = new Sphere(new Vector3(0, 0.45 * k, 0), 0.8 * k)
        mesh.visible = false
        const dwarf = createDwarf(fc, style)
        if (fenceOpen(progress, key)) seatDwarf(dwarf)
        return { key, fc, geo: buildFence(fc), mat, look, near: { x: 0.5, z: 0.5, pad: config.fences.crackle.reach + 1, d: 0.5 }, dwarf: { mesh, bones, k, mat: dmat, d: dwarf, pose: new Float32Array(POSE.length) } }
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [water],
  )
  useEffect(
    () => () => {
      for (const it of items) {
        it.geo.dispose()
        it.mat.dispose()
        it.dwarf.mesh.geometry.dispose()
        it.dwarf.mesh.skeleton.dispose()
        it.dwarf.mat.dispose()
      }
    },
    [items],
  )
  // the keep outs (a shut fence's wedge, an open one's posts; a fence not risen yet, none), as the progress has them
  const openKey = FENCED.map((k) => (fenceUp(progress, k) ? 1 : 0) + (fenceOpen(progress, k) ? 2 : 0)).join('')
  useEffect(() => {
    // (Run 21) a fence just rose round you: you are set outside its arch, facing it
    const r = riseCheck(progress, live.x, live.z)
    if (r) live.teleport = { x: r.x, z: r.z, yaw: r.yaw }
    const bs = fenceBlockers(progress).map((b) => ({ ...b, h: config.fences.top }))
    live.blockers.push(...bs)
    return () => {
      for (const b of bs) {
        const i = live.blockers.indexOf(b)
        if (i >= 0) live.blockers.splice(i, 1)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openKey])
  useEffect(() => {
    items.forEach((it) => {
      it.look.open = fenceOpen(progress, it.key) ? 1 : 0
      it.look.up = fenceUp(progress, it.key) ? 1 : 0
    })
  }, [items, progress])
  const roots = useRef([])
  const fx = useRef({ nextTick: 0 })
  useFrame((state, dt) => {
    const t0 = performance.now()
    const now = state.clock.elapsedTime + pace.drift
    const shot = shotOn(finalShot)
    const F = config.fences
    let nearest = Infinity
    for (let i = 0; i < items.length; i++) {
      const it = items[i]
      const fc = it.fc
      const dx = live.x - fc.center.x
      const dz = live.z - fc.center.z
      const d2 = dx * dx + dz * dz
      const root = roots.current[i]
      it.look.now = now
      stepFenceLook(it.look)
      // (Run 21) how far you are from its wedge (its nearest edge; inline: no call, no boxed number)
      const b = fc.closed
      const rr = Math.sqrt(live.x * live.x + live.z * live.z)
      const out = Math.max(0, b.lo - (live.x * b.c0 + live.z * b.s0), b.lo + (live.x * b.c1 + live.z * b.s1), b.rIn - rr, rr - b.rOut)
      const shown = it.look.up === 1 && out < (it.look.open === 1 && it.look.now - it.look.since > 8 ? F.openRange : F.range) // (an open fence, once its strands have faded: nearer only)
      void d2
      if (root) {
        root.visible = shown
        root.position.y = it.look.y // (Run 21) rising out of the sand once its sector opens
      }
      it.near.x = live.x
      it.near.z = live.z
      nearLiveRing(fc, it.look.open === 1 || it.look.up === 0, it.near)
      if (it.near.d < nearest) nearest = it.near.d
      // his little jester (only near)
      const D = it.dwarf
      const dd = D.d
      const ddx = live.x - it.dwarf.d.x
      const ddz = live.z - it.dwarf.d.z
      const near = it.look.up === 1 && ddx * ddx + ddz * ddz < config.dwarves.range * config.dwarves.range
      D.mesh.visible = near && !shot
      if (!near) continue
      dd.px = live.x
      dd.pz = live.z
      dd.now = now
      dd.dt = dt
      dd.open = it.look.open
      stepDwarf(dd)
      dwarfPose(dd, D.pose)
      D.mesh.position.set(dd.x, dd.y, dd.z)
      D.mesh.rotation.set(0, dd.yaw, 0)
      const P = D.pose
      const B = D.bones
      for (let b = 0; b < B.length; b++) B[b].rotation.set(P[b * 3], P[b * 3 + 1], P[b * 3 + 2])
      B[0].position.y = P[POSE.rootY] * D.k
      for (let b = 0; b < 3; b++) {
        const q = POSE.balls + b * 3
        B[JB.ball0 + b].position.set(P[q] * D.k, P[q + 1] * D.k, P[q + 2] * D.k)
        B[JB.ball0 + b].scale.setScalar(P[POSE.ballsOn] > 0 ? P[POSE.ballsOn] : 1e-4)
      }
    }
    // near a live fence, a faint crackle now and then
    const C = F.crackle
    if (nearest < C.reach && now >= fx.current.nextTick && !shot) {
      click(C.volume * (1 - nearest / C.reach))
      fx.current.nextTick = now + C.every[0] + (C.every[1] - C.every[0]) * (0.5 + 0.5 * Math.sin(now * 12.9898))
    }
    note('world: sector gates', performance.now() - t0)
  })
  return (
    <>
      {items.map((it, i) => (
        <group key={it.key} ref={(g) => (roots.current[i] = g)} position={[it.fc.center.x, 0, it.fc.center.z]} visible={false}>
          <mesh geometry={it.geo} material={it.mat} />
        </group>
      ))}
      {items.map((it) => (
        <primitive key={`dwarf ${it.key}`} object={it.dwarf.mesh} />
      ))}
    </>
  )
}
void Color
