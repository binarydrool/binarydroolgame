import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BackSide, Color, SphereGeometry } from 'three'
import config from '../game.config.js'
import { NOISE, WATER, useMaterial } from './shaders.js'

// THE WATER all around, and a faint hint of the DOME high above: a big
// sphere that travels with you, painted with the same water gradient the fog
// uses (so far things melt into it), a soft glow from the surface straight
// up, and very faint dome lines high overhead. The dome itself stays put:
// a half sphere centered on the Gate that closes over the whole disc (each
// pixel finds where its line of sight meets it), so its lines shift as you
// walk across the disc. Settings: config.world.water and config.world.dome

const VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * viewMatrix * wp;
  gl_Position.z = gl_Position.w * 0.99999;   // always the furthest thing
}
`

const FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uDome;
uniform float uDomeK;
uniform float uLines;
uniform float uDomeR;
varying vec3 vDir;
${NOISE}
${WATER}
void main() {
  vec3 d = normalize(vDir);
  vec3 col = waterColor(d);
  // the surface far above: a soft brighter patch with a slow shimmer
  float up = clamp(d.y, 0.0, 1.0);
  float shimmer = vnoise(d.xz / max(d.y, 0.15) * 3.0 + uTime * 0.05) * 0.5 + 0.5;
  col += vec3(0.05, 0.16, 0.18) * pow(up, 3.0) * (0.6 + 0.4 * shimmer);
  // the dome: meridians and a few rings, very faint, only high up. Where
  // does this line of sight meet the dome (radius uDomeR around the Gate)?
  float b = dot(cameraPosition, d);
  float c = dot(cameraPosition, cameraPosition) - uDomeR * uDomeR;
  float s = -b + sqrt(max(b * b - c, 0.0));
  vec3 q = (cameraPosition + d * s) / uDomeR;
  float qy = clamp(q.y, -1.0, 1.0);
  float az = atan(q.x, q.z) / 6.2832 * uLines;
  float el = asin(qy) / 1.5708 * 6.0;
  float mer = exp(-pow((0.5 - abs(fract(az) - 0.5)) * 18.0 * (1.0 - qy * 0.8), 2.0));
  float ring = exp(-pow((0.5 - abs(fract(el) - 0.5)) * 16.0, 2.0));
  float high = smoothstep(0.35, 0.8, qy) * smoothstep(0.1, 0.4, d.y);
  col += uDome * (mer + ring * 0.7) * high * uDomeK;
  gl_FragColor = vec4(col, 1.0);
}
`

export default function Backdrop({ water }) {
  const dome = config.world.dome
  const ref = useRef()
  // the water sphere itself rides with you (it is "infinitely" far); only the dome's lines are anchored
  const geometry = useMemo(() => new SphereGeometry(100, 48, 24), [])
  useEffect(() => () => geometry.dispose(), [geometry])
  const uniforms = useMemo(
    () => ({ ...water, uTime: { value: 0 }, uDome: { value: new Color(dome.color) }, uDomeK: { value: dome.strength }, uLines: { value: dome.lines }, uDomeR: { value: dome.radius } }),
    [water, dome],
  )
  const material = useMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, side: BackSide, depthWrite: false }, [uniforms])
  useFrame((state) => {
    uniforms.uTime.value = state.clock.elapsedTime
    ref.current.position.copy(state.camera.position)
  })
  return <mesh ref={ref} geometry={geometry} material={material} renderOrder={-10} frustumCulled={false} />
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [{ name: 'backdrop', vertexShader: VERT, fragmentShader: FRAG }]
