import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BoxGeometry, Color, ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import config from '../game.config.js'
import { REAL, SHAPES, SPINNING, shapeHeight } from '../levels/shapes.js'
import { holoMaterial, solidMaterial } from './materials.js'
import { groundAt } from './ground.js'
import { middleOfSector, turnOfSector } from '../beam/branch.js'
import { gateShut } from '../progress/progress.js'
import { waking } from '../levels/gates/wake.js'

// HOLOGRAMS: a new or open sector shows a glowing, flickering shape of its
// scene rising from the sand at its middle (levels/shapes.js), seen through
// most of the fog. Walk into it and it turns solid (progress: solid). A
// level whose puzzle isn't built yet then stays a plain, quiet stone shape.
// Act 1's lessons have real machines (SwitchboardScene, PulleyScene,
// TurntableScene): their holograms fade as the machine turns solid out of
// them (no stone shape is left behind). A
// sector held back by the veil (the surge is still running to it) shows
// nothing yet; once unveiled its hologram rises out of the sand. The mirror
// cubes' holograms (Sectors B and C) turn slowly. (Run 24) A gated
// sector's lesson waiting for its gate machine is veiled: faint and cold
// grey (it looks locked; walking in does nothing) until its gate is solved
// and its surge (Fences.jsx) lands; then it wakes to its full glow.
// Mounted only for sectors near you (the nearby hook in World.jsx), plus
// every new one (there are only ever one or two), so far ones cost nothing.
// One draw call each (the shape's parts are merged).

const DEG = Math.PI / 180
const cache = new Map()

function geometryFor(level) {
  if (cache.has(level)) return cache.get(level)
  const out = shapeGeometry(SHAPES[level])
  cache.set(level, out)
  return out
}
// A shape list (levels/shapes.js) as one merged geometry, and its height (Run 15: the processor's hologram uses it too).
export function shapeGeometry(list) {
  const s = config.hologram.scale
  const parts = list.map(([type, x, y, z, a, b, c, d]) => {
    let g
    if (type === 'box') g = new BoxGeometry(a, b, c).rotateY((d || 0) * DEG)
    else if (type === 'cyl') g = new CylinderGeometry(a, a, b, 16)
    else if (type === 'hex') g = new CylinderGeometry(a, a, b, 6)
    else if (type === 'cone') g = new ConeGeometry(a, b, 14).rotateX(c ? Math.PI : 0)
    else if (type === 'ball') g = new SphereGeometry(a, 14, 10)
    else g = new TorusGeometry(a, b, 8, 28).rotateX(c ? Math.PI / 2 : 0)
    return g.translate(x, y, z)
  })
  const geo = mergeGeometries(parts)
  for (const p of parts) p.dispose()
  geo.scale(s, s, s)
  return { geo, height: shapeHeight(list) * s }
}

export default function Holograms({ sectors, progress, near, veiled = [], water }) {
  // sectors that were already unlocked when the game loaded appear risen;
  // ones that unlock now rise out of the sand
  const atStart = useRef(null)
  if (!atStart.current) atStart.current = new Set(sectors.filter((s) => progress.sectors[s.id]?.state !== 'locked').map((s) => s.id))
  const show = sectors.filter((s) => {
    const st = progress.sectors[s.id]
    if (s.ring === 0 || !SHAPES[s.level] || !st || st.state === 'locked' || veiled.includes(s.id)) return false
    return st.state === 'new' || near.has(s.id)
  })
  return show.map((s) => (
    <Hologram key={s.id} sector={s} solid={progress.sectors[s.id].solid} isNew={progress.sectors[s.id].state === 'new'} gated={gateShut(progress, s.id)} rise={!atStart.current.has(s.id)} real={REAL.has(s.level)} water={water} />
  ))
}

function Hologram({ sector, solid, isNew, gated, rise, real, water }) {
  const H = config.hologram
  const { geo, height } = geometryFor(sector.level)
  const holo = useMemo(() => holoMaterial(water, isNew ? H.newColor : H.color), [water, isNew, H])
  // (Run 24) a gated lesson waiting for its gate: veiled (faint, cold grey) until its gate's surge lands, then it wakes
  const tint = useMemo(() => ({ base: new Color(isNew ? H.newColor : H.color), veil: new Color(H.veiledColor) }), [isNew, H])
  const veil = useRef(gated ? 1 : 0)
  const stone = useMemo(() => solidMaterial(water, H.solidColor), [water, H])
  useEffect(
    () => () => {
      holo.dispose()
      stone.dispose()
    },
    [holo, stone],
  )
  const holoRef = useRef()
  const stoneRef = useRef()
  const spinRef = useRef()
  const spin = SPINNING.has(sector.id) ? (Math.PI * 2) / Math.max(1, H.spinSeconds) : 0
  const k = useRef({ rise: rise ? 0 : 1, solid: solid ? 1 : 0 })
  holo.uniforms.uHeight.value = height

  useFrame((_, dt) => {
    const v = k.current
    v.rise = Math.min(1, v.rise + dt / Math.max(0.1, H.riseSeconds))
    v.solid = solid ? Math.min(1, v.solid + dt / Math.max(0.1, H.solidSeconds)) : Math.max(0, v.solid - dt)
    holo.uniforms.uRise.value = v.rise * v.rise * (3 - 2 * v.rise)
    holo.uniforms.uFade.value = 1 - v.solid
    const vt = gated || waking(sector.id) ? 1 : 0
    const vk = dt / Math.max(0.05, config.fences.surge.wake)
    veil.current = vt > veil.current ? Math.min(vt, veil.current + vk) : Math.max(vt, veil.current - vk)
    holo.uniforms.uColor.value.copy(tint.base).lerp(tint.veil, veil.current)
    holo.uniforms.uStrength.value = H.strength * (1 - (1 - H.veiled) * veil.current)
    stone.uniforms.uDissolve.value = v.solid * 1.05
    holoRef.current.visible = v.solid < 1
    stoneRef.current.visible = v.solid > 0 && !real // a real scene turns solid itself
    if (spin) spinRef.current.rotation.y += spin * Math.min(0.1, dt)
  })

  // the shape faces the Gate (Run 10's machines: the way you come in), standing on the sand (its sector's flat pad)
  // (Run 11: at its machine's own middle: Take Away stands off its sector's middle)
  const turn = turnOfSector(sector.id) ?? Math.atan2(-sector.center.x, -sector.center.z)
  const mid = middleOfSector(sector.id) ?? sector.center
  return (
    <group position={[mid.x, groundAt(mid.x, mid.z), mid.z]} rotation={[0, turn, 0]}>
      <group ref={spinRef}>
        <mesh ref={stoneRef} geometry={geo} material={stone} visible={solid} />
        <mesh ref={holoRef} geometry={geo} material={holo} renderOrder={45} visible={!solid} />
      </group>
    </group>
  )
}
