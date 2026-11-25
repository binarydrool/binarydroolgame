// TEMPLATE FOR A NEW LAYER — copy this file, rename it (e.g. Bubbles.jsx),
// then add 'Bubbles' to the list in layers/index.js.
// (Files starting with _ are never loaded, so this one isn't in the site.)
//
// Give it settings in portal.config.js under the same name, small first letter:
//   bubbles: { on: true, depth: 0.8, color: '#ffffff', x: 50, y: 50, size: 10 },
//
// Below: a glowing square placed by picture percentages.
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { usePortal, useLayer } from '../layout.js'
import { layerMaterialProps } from '../glsl.js'

export default function Template() {
  const { layout, timeScale } = usePortal() // layout.pt(x%, y%) → 3D position
  const { order, settings } = useLayer() // settings = this layer's config section
  const ref = useRef()
  const [x, y] = layout.pt(settings.x ?? 50, settings.y ?? 50)
  const size = ((settings.size ?? 10) / 100) * layout.W

  useFrame((state) => {
    const t = state.clock.elapsedTime * timeScale // use t for anything that moves
    ref.current.rotation.z = t * 0.2
  })

  return (
    <mesh ref={ref} position={[x, y, 0]} renderOrder={order}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial color={settings.color ?? '#ffffff'} opacity={0.5} {...layerMaterialProps} />
    </mesh>
  )
}
