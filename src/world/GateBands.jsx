import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Color, CylinderGeometry, ShaderMaterial, Vector2 } from 'three'
import config from '../game.config.js'
import { byteOf } from '../sectors/sectors.js'
import { sectorIdOf } from '../sectors/geometry.js'
import { shared } from './materials.js'
import { WATER } from './shaders.js'

// THE RINGS' BYTES ON THE GATE (Run 10: Ring Lock L; Run 11: all four
// planned). When a Ring Lock's sector opens, its ring's byte shows on the
// Gate column as 8 tall bands of light, top to bottom (lit = 1, dark = 0:
// a dark band is only a faint outline, so you can count 8). THE BANDS
// PLAN (config.gateBands.rings): each ring has its own height range up the
// column, in the order they open, L at the bottom (13 to 43 m, as Run 10
// had it), then O, V and E above it, each shorter than the one below (you
// read it from nearer the Gate), so all four fit at once for the finale.
// They see very little of the fog, so they read from far across the disc.
// They fade in when their sector opens and stay lit. ONE draw for all four
// (a thin open cylinder just outside the column, added light); nobody
// names the letters: the player reads them.

// Each ring's letter (LOVE) and the sector of its Ring Lock.
export const BAND_RINGS = [
  { letter: 'L', sector: sectorIdOf(1, 5) },
  { letter: 'O', sector: sectorIdOf(2, 4) },
  { letter: 'V', sector: sectorIdOf(3, 1) },
  { letter: 'E', sector: sectorIdOf(4, 8) },
]
// (Run 15) A byte the processor flashes runs up the column as 8 more
// bands of light, from its foot (processor.flashFrom) to flashTo: the
// processor's scene writes where it is and its bits (FLASH_UNIFORMS: x the
// lowest band's bottom, y a band's height, z how bright; its 8 bits, the
// top band the high bit). The same one draw.
export const FLASH_UNIFORMS = { uFlash: { value: new Float32Array(4) }, uFlashBits: { value: new Float32Array(8) } }
// All 32 bands' bits (ring r's 8 in [8r, 8r + 8), top to bottom).
export const BAND_BITS = BAND_RINGS.flatMap((r) => [...byteOf(r.letter)].map(Number))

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
uniform float uBits[32];
uniform vec2 uRings[4];
uniform float uRise[4];
uniform float uGap;
uniform vec3 uColor;
uniform float uStrength;
uniform float uDark;
uniform float uFogLeft;
uniform float uTime;
uniform vec4 uFlash;       // (Run 15) the processor's flashed byte: its lowest band's bottom (m), a band's height, how bright
uniform float uFlashBits[8];
varying vec3 vWorld;
varying float vY;
${WATER}
// one band's light: f (0..1 up its height from its top), lit or dark
float band(float f, float bit) {
  float body = smoothstep(0.0, 0.05, f) * (1.0 - smoothstep(1.0 - uGap - 0.05, 1.0 - uGap, f));
  float edge = smoothstep(0.0, 0.02, f) * (1.0 - smoothstep(1.0 - uGap - 0.02, 1.0 - uGap, f)) - body * 0.6;
  return bit > 0.5 ? body : uDark * (body * 0.5 + max(edge, 0.0) * 2.0);
}
void main() {
  float shimmer = 0.92 + 0.08 * sin(vY * 1.3 - uTime * 2.1 + atan(vWorld.z, vWorld.x) * 3.0);
  float k = 0.0;
  // which ring's range this height is in
  int r = -1;
  vec2 g = vec2(0.0);
  for (int i = 0; i < 4; i++) {
    if (vY >= uRings[i].x && vY <= uRings[i].y) { r = i; g = uRings[i]; }
  }
  if (r >= 0 && uRise[r] > 0.0) {
    float h = (g.y - g.x) / 8.0;
    float u = (g.y - vY) / h; // 0 at the top: the byte's first bit
    float b = clamp(floor(u), 0.0, 7.0);
    float bit = uBits[r * 8 + int(b)];
    k = band(u - b, bit) * (bit > 0.5 ? shimmer : 1.0) * uRise[r];
  }
  // the processor's flashed byte running up from the column's foot
  if (uFlash.z > 0.0) {
    float u = (uFlash.x + 8.0 * uFlash.y - vY) / uFlash.y;
    if (u >= 0.0 && u < 8.0) {
      float b = floor(u);
      k += band(u - b, uFlashBits[int(b)]) * uFlash.z * 1.3;
    }
  }
  if (k <= 0.0) discard;
  float d = uFogDensity * uFogLeft * length(vWorld - cameraPosition);
  gl_FragColor = vec4(uColor * uStrength * k * exp(-d * d), 1.0);
}
`

export function gateBandsMaterial(water) {
  const G = config.gateBands
  return new ShaderMaterial({
    uniforms: {
      ...water,
      uBits: { value: new Float32Array(BAND_BITS) },
      uRings: { value: G.rings.map(([a, b]) => new Vector2(a, b)) },
      uRise: { value: new Float32Array(4) },
      uGap: { value: G.gap },
      uColor: { value: new Color(G.color) },
      uStrength: { value: G.strength },
      uDark: { value: G.dark },
      uFogLeft: { value: G.fogLeft },
      uTime: shared.uTime,
      ...FLASH_UNIFORMS,
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })
}

// Is ring r's byte showing? (its Ring Lock's sector is open: unlocked and unveiled)
export const bandsOpen = (progress, veiled, r) => progress.sectors[BAND_RINGS[r].sector].state !== 'locked' && !veiled.includes(BAND_RINGS[r].sector)

export default function GateBands({ progress, veiled, water }) {
  const G = config.gateBands
  const lo = Math.min(config.processor.flashFrom - 0.2, ...G.rings.map((r) => r[0])) // (Run 15: from the column's foot: the processor's flashes)
  const hi = Math.max(...G.rings.map((r) => r[1]))
  const geo = useMemo(() => new CylinderGeometry(G.radius, G.radius, hi - lo, 48, 1, true).translate(0, (lo + hi) / 2, 0), [G, lo, hi])
  const mat = useMemo(() => gateBandsMaterial(water), [water])
  useEffect(
    () => () => {
      geo.dispose()
      mat.dispose()
    },
    [geo, mat],
  )
  const ref = useRef()
  const open = useRef(new Uint8Array(4))
  for (let r = 0; r < 4; r++) open.current[r] = bandsOpen(progress, veiled, r) ? 1 : 0
  // open at load: lit at once; opening now: they fade in
  const rise = mat.uniforms.uRise.value
  const first = useRef(true)
  if (first.current) {
    first.current = false
    for (let r = 0; r < 4; r++) rise[r] = open.current[r]
  }
  useFrame((_, dt) => {
    const step = dt / Math.max(0.1, G.riseSeconds)
    let any = false
    for (let r = 0; r < 4; r++) {
      rise[r] = open.current[r] ? Math.min(1, rise[r] + step) : 0
      if (rise[r] > 0) any = true
    }
    ref.current.visible = any || FLASH_UNIFORMS.uFlash.value[2] > 0
  })
  return <mesh ref={ref} geometry={geo} material={mat} visible={false} frustumCulled={false} renderOrder={44} />
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [{ name: 'gate bands', vertexShader: VERT, fragmentShader: FRAG }]
