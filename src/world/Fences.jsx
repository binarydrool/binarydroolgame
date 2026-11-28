import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Bone, BoxGeometry, Color, Mesh, Skeleton, SkinnedMesh, Sphere, Vector3 } from 'three'
import config from '../game.config.js'
import { pace } from '../engine/loop.js'
import { note } from '../engine/busy.js'
import { live } from '../engine/live.js'
import { chime, click } from '../engine/sound.js'
import { finalShot, shotOn } from '../levels/finale.js'
import { FENCED, fenceAt, fenceBlockers, fenceOpen, fenceUp, riseCheck } from '../levels/gates/fences.js'
import { createWallLook, nearLiveRing, stepWallLook, wallPlan, writeWalls } from '../levels/gates/walls.js'
import { newPieces } from '../levels/pieces.js'
import { groundContact, pieceMaterial, skinnedMaterial } from './switchboardMaterials.js'
import { buildStuds, buildWalls, wallMaterial } from './wallParts.js'
import { buildDwarf, dwarfScale } from './dwarfParts.js'
import { DWARF_BONES, collectLook, createDwarf, dwarfPose, followDwarf, homeDwarf, joinParade, stepDwarf } from './dwarves.js'
import { hangoutOf } from './hangouts.js'
import { addUsable } from './usables.js'
import { registerCheat } from '../dev/cheats.js'
import { collectDwarf, crewCount } from '../progress/progress.js'
import { getProgress, updateProgress } from '../progress/store.js'
import { JB, POSE } from './critters.js'

// (Run 20) THE SECTOR GATES AND THEIR LITTLE JESTERS, in 3D. (Run 22)
// The walls of light: ONE additive draw for every wall's light and ONE
// pieces draw for every wall's studs (world/wallParts.js; the plan in
// levels/gates/walls.js); each wall's look (walls.js createWallLook) rises
// with its sector and drains once its gate is solved, written into the
// light's uniforms and the studs' pieces each frame. Its keep out goes into
// live.blockers (you walking and flying, the rabbit, the big jester, the
// spider): a shut wall's whole wedge; an open one, nothing. Near a live
// wall a faint crackle (a tiny tick now and then).
// (Run 23) Each little jester hangs out on his own spot (world/hangouts.js),
// collectable any time; solving a gate only drains its wall.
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
        const look = createWallLook(fenceOpen(progress, key), fenceUp(progress, key))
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
        const dwarf = createDwarf(hangoutOf(key), style) // (Run 23: at his own hangout, not his gate)
        // (Run 22) collected in the save: already in the parade (his place: his order among the collected)
        if (progress.crew?.[key]) joinParade(dwarf, FENCED.filter((q) => progress.crew[q]).indexOf(key), live.x, live.z, live.yaw)
        // (Run 22) his aim box (never drawn): the use check's target
        const aim = new Mesh(AIM_GEO)
        aim.visible = false
        return { key, fc, look, near: { x: 0.5, z: 0.5, pad: config.fences.crackle.reach + 1, d: 0.5 }, dwarf: { mesh, bones, k, mat: dmat, d: dwarf, pose: new Float32Array(POSE.length), aim } }
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [water],
  )
  // (Run 22) THE PARADE: a little jester (Run 23: at his hangout, any time) is usable (the center dot on him within interact.reach, E or a click): he hops up, waves and follows you
  useEffect(() => {
    const offs = items.flatMap((it) => {
      const use = () => {
        const slot = crewCount(getProgress())
        updateProgress((p) => collectDwarf(p, it.key))
        collectLook(it.dwarf.d, slot)
        chime(config.circuit.chime * 0.6)
      }
      return [
        addUsable({
          object: it.dwarf.aim,
          reach: config.interact.reach,
          enabled: () => it.dwarf.mesh.visible && it.dwarf.d.state === 0 && !live.reading && !getProgress().crew?.[it.key],
          use,
          hover: () => {},
        }),
        // (Run 23) the walkthrough clicks him as you would
        registerCheat(`dwarf ${it.key}`, { use: () => !getProgress().crew?.[it.key] && use(), plan: () => [{ pick: 0 }], solved: () => !!getProgress().crew?.[it.key] }),
      ]
    })
    return () => offs.forEach((f) => f())
  }, [items])
  // (Run 22) THE WALLS: one draw of light, one of studs (every wall)
  const walls = useMemo(() => {
    const plan = wallPlan()
    const studMat = pieceMaterial(water)
    groundContact(studMat, -100, false) // (flush in the sand: no machine contact band)
    const piece = newPieces()
    studMat.uniforms.uPiece.value = piece
    const light = wallMaterial(water)
    return { plan, geo: buildWalls(plan), studs: buildStuds(plan), light, studMat, piece, u: light.uniforms.uWall.value, looks: items.map((it) => it.look) }
  }, [items, water])
  useEffect(
    () => () => {
      walls.geo.dispose()
      walls.studs.dispose()
      walls.light.dispose()
      walls.studMat.dispose()
    },
    [walls],
  )
  useEffect(
    () => () => {
      for (const it of items) {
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
      // (Run 22) collected another way (the "next step" button): he joins the parade (Run 23: hopping up if you are by him); a reset: he goes home to his hangout
      const d = it.dwarf.d
      const slot = FENCED.filter((q) => progress.crew?.[q]).indexOf(it.key)
      if (progress.crew?.[it.key] && d.state < 4) {
        if (Math.hypot(d.x - live.x, d.z - live.z) < config.dwarves.range) collectLook(d, slot)
        else joinParade(d, slot, live.x, live.z, live.yaw)
      } else if (!progress.crew?.[it.key] && d.state >= 4) homeDwarf(d)
    })
  }, [items, progress])
  const light = useRef()
  const studs = useRef()
  const fx = useRef({ nextTick: 0 })
  const look = useMemo(() => ({ dir: new Vector3() }), [])
  useFrame((state, dt) => {
    const t0 = performance.now()
    const now = state.clock.elapsedTime + pace.drift
    const shot = shotOn(finalShot)
    const F = config.fences
    let nearest = Infinity
    // your sight line (for the parade: never under the center dot)
    const cam = state.camera
    cam.getWorldDirection(look.dir)
    const lh = Math.hypot(look.dir.x, look.dir.z) || 1
    const lookX = cam.position.x + (look.dir.x / lh) * config.dwarves.sight
    const lookZ = cam.position.z + (look.dir.z / lh) * config.dwarves.sight
    for (let i = 0; i < items.length; i++) {
      const it = items[i]
      const fc = it.fc
      it.look.now = now
      stepWallLook(it.look)
      it.near.x = live.x
      it.near.z = live.z
      nearLiveRing(fc, it.look.open === 1 || it.look.up === 0, it.near)
      if (it.near.d < nearest) nearest = it.near.d
      // his little jester (only near; Run 22: in the parade, always with you)
      const D = it.dwarf
      const dd = D.d
      if (dd.state >= 4) {
        dd.px = live.x
        dd.pz = live.z
        dd.pyaw = live.yaw
        dd.eyeX = cam.position.x
        dd.eyeZ = cam.position.z
        dd.lookX = lookX
        dd.lookZ = lookZ
        dd.alt = live.ride.on && live.ride.moving === 1 ? 2 : live.alt // (Run 23: riding the spider, as flying: out of sight, popping in behind you when it stops)
        dd.now = now
        dd.dt = dt
        followDwarf(dd, live.blockers)
        D.mesh.visible = !shot && !live.reading && dd.hidden === 0
        poseDwarf(D)
        continue
      }
      const ddx = live.x - it.dwarf.d.x
      const ddz = live.z - it.dwarf.d.z
      const near = ddx * ddx + ddz * ddz < config.dwarves.range * config.dwarves.range // (Run 23: at his hangout from the start, his gate or not)
      D.mesh.visible = near && !shot
      if (!near) continue
      dd.px = live.x
      dd.pz = live.z
      dd.now = now
      dd.dt = dt
      stepDwarf(dd)
      poseDwarf(D)
    }
    // (Run 22) the walls' light and studs: each wall's rise and drain into the uniforms, each stud slot's slide
    const on = writeWalls(walls.looks, walls.u, walls.piece, walls.plan.slots)
    if (light.current) light.current.visible = (on & 1) === 1
    if (studs.current) studs.current.visible = (on & 2) === 2
    // near a live wall, a faint crackle now and then
    const C = F.crackle
    if (nearest < C.reach && now >= fx.current.nextTick && !shot) {
      click(C.volume * (1 - nearest / C.reach))
      fx.current.nextTick = now + C.every[0] + (C.every[1] - C.every[0]) * (0.5 + 0.5 * Math.sin(now * 12.9898))
    }
    note('world: sector gates', performance.now() - t0)
  })
  return (
    <>
      <mesh ref={light} geometry={walls.geo} material={walls.light} frustumCulled={false} renderOrder={45} visible={false} />
      <mesh ref={studs} geometry={walls.studs} material={walls.studMat} frustumCulled={false} visible={false} />
      {items.map((it) => (
        <primitive key={`dwarf ${it.key}`} object={it.dwarf.mesh} />
      ))}
      {items.map((it) => (
        <primitive key={`dwarf aim ${it.key}`} object={it.dwarf.aim} />
      ))}
    </>
  )
}
void Color

// (Run 22) his aim box: about his size, on the sand under him (moved with him each frame; never drawn)
const AIM_GEO = new BoxGeometry(0.5, 0.95, 0.5).translate(0, 0.47, 0)
// his pose into his bones (and his aim box to him)
function poseDwarf(D) {
  const dd = D.d
  dwarfPose(dd, D.pose)
  D.mesh.position.set(dd.x, dd.y, dd.z)
  D.mesh.rotation.set(0, dd.yaw, 0)
  D.aim.position.set(dd.x, dd.y, dd.z)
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
