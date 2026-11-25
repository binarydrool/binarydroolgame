import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { stats } from './quality.js'

// Counts the browser taking a canvas's 3D context away (for ?perf). The
// listener goes when the canvas unmounts, before R3F releases the context on
// purpose, so the painted frame going away after the glide never counts.
export default function ContextWatch({ onLost }) {
  const gl = useThree((s) => s.gl)
  useEffect(() => {
    const canvas = gl.domElement
    const lost = (e) => {
      e.preventDefault()
      stats.contextLosses++
      onLost?.()
    }
    canvas.addEventListener('webglcontextlost', lost)
    return () => canvas.removeEventListener('webglcontextlost', lost)
  }, [gl, onLost])
  return null
}
