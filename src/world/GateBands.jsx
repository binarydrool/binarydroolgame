import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Color, CylinderGeometry, ShaderMaterial } from 'three'
import config from '../game.config.js'
import { BAND_BYTE } from '../levels/ringLock.js'
import { BRANCH_IDS } from '../beam/branch.js'
import { shared } from './materials.js'
import { WATER } from './shaders.js'

// RING 1'S BYTE ON THE GATE (Run 10, Ring Lock L, lesson 8): when Ring
// Lock L's sector opens, the Gate column shows 01001100 as 8 tall bands of
// light, top to bottom (lit = 1, dark = 0: a dark band is only a faint
// outline, so you can count 8). They see very little of the fog, so they
// read from Ring 1, across the disc. They fade in when the sector opens and
// stay lit. One draw (a thin open cylinder just outside the column, added
// light); nobody names the letter: the player reads it.

const VERT = /* glsl */ `
varying vec3 vWorld;
varying float vY;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vY = wp.y;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`
const FRAG = /* glsl */ `
uniform float uBits[8];
uniform float uFrom;
uniform float uTo;
uniform float uGap;
uniform vec3 uColor;
uniform float uStrength;
uniform float uDark;
uniform float uFogLeft;
uniform float uRise;
uniform float uTime;
varying vec3 vWorld;
varying float vY;
${WATER}
void main() {
  float h = (uTo - uFrom) / 8.0;
  float u = (uTo - vY) / h; // 0 at the top: the byte's first bit
  float b = floor(u);
  if (b < 0.0 || b > 7.0) discard;
  float f = fract(u);
  float body = smoothstep(0.0, 0.05, f) * (1.0 - smoothstep(1.0 - uGap - 0.05, 1.0 - uGap, f));
  float edge = smoothstep(0.0, 0.02, f) * (1.0 - smoothstep(1.0 - uGap - 0.02, 1.0 - uGap, f)) - body * 0.6;
  float bit = uBits[int(b)];
  float shimmer = 0.92 + 0.08 * sin(vY * 1.3 - uTime * 2.1 + atan(vWorld.z, vWorld.x) * 3.0);
  float k = (bit > 0.5 ? body * shimmer : uDark * (body * 0.5 + max(edge, 0.0) * 2.0)) * uRise;
  float d = uFogDensity * uFogLeft * length(vWorld - cameraPosition);
  gl_FragColor = vec4(uColor * uStrength * k * exp(-d * d), 1.0);
}
`

export function gateBandsMaterial(water) {
  const G = config.gateBands
  return new ShaderMaterial({
    uniforms: {
      ...water,
      uBits: { value: new Float32Array([...BAND_BYTE].map(Number)) },
      uFrom: { value: G.from },
      uTo: { value: G.to },
      uGap: { value: G.gap },
      uColor: { value: new Color(G.color) },
      uStrength: { value: G.strength },
      uDark: { value: G.dark },
      uFogLeft: { value: G.fogLeft },
      uRise: { value: 0 },
      uTime: shared.uTime,
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })
}

export default function GateBands({ progress, veiled, water }) {
  const G = config.gateBands
  const id = BRANCH_IDS.R
  const open = progress.sectors[id].state !== 'locked' && !veiled.includes(id)
  const geo = useMemo(() => new CylinderGeometry(G.radius, G.radius, G.to - G.from, 48, 1, true).translate(0, (G.from + G.to) / 2, 0), [G])
  const mat = useMemo(() => gateBandsMaterial(water), [water])
  useEffect(
    () => () => {
      geo.dispose()
      mat.dispose()
    },
    [geo, mat],
  )
  const ref = useRef()
  // open at load: lit at once; opening now: they fade in
  const rise = useRef(open ? 1 : 0)
  useFrame((_, dt) => {
    rise.current = open ? Math.min(1, rise.current + dt / Math.max(0.1, G.riseSeconds)) : 0
    ref.current.visible = rise.current > 0
    mat.uniforms.uRise.value = rise.current
  })
  return <mesh ref={ref} geometry={geo} material={mat} visible={false} frustumCulled={false} renderOrder={44} />
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [{ name: 'gate bands', vertexShader: VERT, fragmentShader: FRAG }]
