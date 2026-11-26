import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Color, InstancedBufferAttribute, InstancedBufferGeometry, PlaneGeometry } from 'three'
import config from '../game.config.js'
import { NOISE, WATER, rand, useMaterial } from './shaders.js'

// LIGHT RAYS from the surface, done cheaply: a handful of tall soft glowing
// cards (wider at the top, fading out before the sand) that turn to face
// you, sway a little and slowly brighten and fade. They stand in a square
// around you and wrap around it (fading out near its edge), so you meet
// them anywhere on the disc. One draw call.
// Settings: config.world.rays

const VERT = /* glsl */ `
attribute vec4 aRay;   // x, z, lean, seed
uniform float uWidth;
uniform float uTime;
uniform float uRange;
varying vec2 vUv;
varying float vSeed;
varying vec3 vWorld;
varying float vWrap;
void main() {
  vUv = uv;
  vSeed = aRay.w;
  float h = 46.0;
  float y = (position.y + 0.5) * h;
  vec2 hb = vec2(uRange * 0.5);
  vec2 rel = mod(aRay.xy - cameraPosition.xz + hb, vec2(uRange)) - hb;
  vWrap = 1.0 - smoothstep(uRange * 0.32, uRange * 0.48, max(abs(rel.x), abs(rel.y)));
  vec3 c = vec3(cameraPosition.x + rel.x, 0.0, cameraPosition.z + rel.y);
  vec2 toCam = normalize(cameraPosition.xz - c.xz + vec2(1e-4));
  vec3 right = vec3(toCam.y, 0.0, -toCam.x);
  float sway = sin(uTime * 0.07 + aRay.w * 9.0) * 1.5;
  float w = uWidth * mix(0.35, 1.0, position.y + 0.5);      // narrower at the bottom
  vec3 p = c + right * (position.x * w + (aRay.z + sway) * (position.y + 0.5)) + vec3(0.0, y, 0.0);
  vWorld = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`

const FRAG = /* glsl */ `
uniform float uTime;
uniform float uStrength;
uniform vec3 uColor;
varying vec2 vUv;
varying float vSeed;
varying vec3 vWorld;
varying float vWrap;
${NOISE}
${WATER}
void main() {
  float x = (vUv.x - 0.5) * 2.0;
  float across = exp(-x * x * 3.0);
  float streaks = 0.6 + 0.4 * vnoise(vec2(vUv.x * 7.0 + vSeed * 13.0, uTime * 0.12));
  float down = smoothstep(0.02, 0.45, vUv.y) * (1.0 - smoothstep(0.85, 1.0, vUv.y));
  float life = 0.35 + 0.65 * smoothstep(0.2, 0.9, vnoise(vec2(uTime * 0.05 + vSeed * 7.0, vSeed)));
  float dist = length(vWorld - cameraPosition);
  float a = across * streaks * down * life * uStrength * (1.0 - fogAmount(dist * 0.6)) * smoothstep(1.0, 5.0, dist) * vWrap;
  gl_FragColor = vec4(uColor * a, 1.0);
}
`

export default function Rays({ water }) {
  const s = config.world.rays
  const geometry = useMemo(() => {
    const r = rand(99)
    const data = []
    for (let i = 0; i < s.count; i++) {
      data.push((r() - 0.5) * s.range, (r() - 0.5) * s.range, (r() - 0.5) * 8, r() * 10)
    }
    const plane = new PlaneGeometry(1, 1, 1, 1)
    const geo = new InstancedBufferGeometry()
    geo.index = plane.index
    geo.setAttribute('position', plane.getAttribute('position'))
    geo.setAttribute('uv', plane.getAttribute('uv'))
    geo.setAttribute('aRay', new InstancedBufferAttribute(new Float32Array(data), 4))
    geo.instanceCount = s.count
    return geo
  }, [s])
  useEffect(() => () => geometry.dispose(), [geometry])
  const uniforms = useMemo(
    () => ({ ...water, uTime: { value: 0 }, uWidth: { value: s.width }, uRange: { value: s.range }, uStrength: { value: s.strength }, uColor: { value: new Color(s.color) } }),
    [water, s],
  )
  const material = useMaterial(
    { uniforms, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: AdditiveBlending },
    [uniforms],
  )
  useFrame((state) => {
    uniforms.uTime.value = state.clock.elapsedTime * s.speed
  })
  return <mesh geometry={geometry} material={material} renderOrder={35} frustumCulled={false} />
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [{ name: 'rays', vertexShader: VERT, fragmentShader: FRAG }]
