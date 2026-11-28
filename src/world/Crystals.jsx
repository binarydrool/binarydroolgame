import { useEffect, useMemo } from 'react'
import { ConeGeometry, CylinderGeometry, InstancedBufferAttribute, InstancedBufferGeometry, ShaderMaterial } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import config from '../game.config.js'
import { shared } from './materials.js'
import { LIGHTS, LIGHT_UNIFORMS } from './lights.js'
import { WATER, fogClear } from './shaders.js'

// (Run 25) The garden (crystalGarden.js) adds 2 or 3 clusters a sector, and every cluster lights the
// machines and sand near it through the fixed light slots, breathing slowly (World.jsx adds their lights).
// THE CRYSTALS (Run 9): thin obelisk crystals (tall, narrow, six faceted,
// glowing softly inside) in same colored clusters round every sector's pad
// in its act's color, and the Gate's pale gold and white ones (placed in
// plain JS: crystals.js, tested on the sand). ONE instanced mesh, one draw:
// each instance its own place, turn, lean, size, color and pulse. A slow
// inner pulse (whole loops per 300 s). Past where even its glow is lost in
// the fog (performance.cullFog, its fogLeft) an instance collapses in the vertex shader, so far ones cost next to
// nothing. The quality ladder draws a share of them (instance count only).

const VERT = /* glsl */ `
attribute vec4 aPos;    // its foot: x, y, z, and its turn (radians)
attribute vec4 aShape;  // height, radius (meters), lean about x and z (radians)
attribute vec4 aColor;  // its color, its pulse's phase
uniform float uCull;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vColor;
varying float vPhase;
varying float vH;
mat3 rotY(float a) { float c = cos(a); float s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
mat3 rotX(float a) { float c = cos(a); float s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
mat3 rotZ(float a) { float c = cos(a); float s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }
void main() {
  vColor = aColor.rgb;
  vPhase = aColor.w;
  vH = position.y;
  vWorld = vec3(0.0);
  vNormal = vec3(0.0, 1.0, 0.0);
  if (distance(aPos.xz, cameraPosition.xz) > uCull) {
    gl_Position = vec4(0.0, 0.0, -2.0, 1.0); // deep in the fog: not drawn
    return;
  }
  vec3 sc = vec3(aShape.y, aShape.x, aShape.y);
  mat3 R = rotY(aPos.w) * rotX(aShape.z) * rotZ(aShape.w);
  vec3 p = R * (position * sc);
  vNormal = normalize(R * (normal / sc));
  vec3 w = aPos.xyz + p;
  vWorld = w;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}
`

const FRAG = /* glsl */ `
uniform float uTime;
uniform float uGlow;
uniform float uPulseRuns; // pulses per 300 s (whole: the clock's wrap never shows)
uniform float uPulseAmp;  // (Run 25) its breath: at most this share either way
uniform float uFogLeft;
uniform vec4 uGlassK;     // (Run 18) how much water shows through, the edge light, the facets' play, the reflection
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vColor;
varying float vPhase;
varying float vH;
${WATER}
${LIGHTS}
void main() {
  vec3 N = normalize(vNormal);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld);
  float facing = abs(dot(N, V));
  float pulse = 1.0 - uPulseAmp + uPulseAmp * sin(uTime * 6.2832 * uPulseRuns / 300.0 + vPhase);
  // (Run 18) GLASS: the water seen through it (bent by the facet), the
  // water and a highlight reflected off it (more at grazing angles), each
  // facet a little different, a soft glow deep inside and light along its edges
  vec3 R = reflect(-V, N);
  vec3 T = refract(-V, N, 0.7);
  vec3 spec = vec3(0.0);
  vec3 lit = lanternLight(vWorld, N, V, 0.12, spec);
  float fres = 0.05 + 0.95 * pow(1.0 - facing, 4.0);
  float facet = 1.0 + uGlassK.z * (fract(sin(dot(floor(N * 3.0 + 0.5), vec3(12.9898, 78.233, 37.719))) * 43758.5453) - 0.5);
  vec3 behind = waterColor(T) * uGlassK.x * mix(vec3(1.0), vColor, 0.55) * facet;
  vec3 refl = waterColor(R) * uGlassK.w + vec3(1.0) * pow(max(dot(R, normalize(vec3(0.3, 1.0, 0.2))), 0.0), 70.0) * 0.45 + spec * 1.2;
  vec3 body = mix(behind, refl, fres) + vColor * lit * 0.12;
  vec3 glow = vColor * uGlow * pulse * pow(facing, 1.6) * (0.2 + 0.7 * vH) * facet
            + vColor * pow(1.0 - facing, 3.0) * uGlassK.y * pulse;
  float dist = length(vWorld - cameraPosition);
  // (Run 25) its glow sees the same fog banks (fogTau), thinner (uFogLeft)
  float B = fogB(vWorld); // (Run 26: once, for both)
  gl_FragColor = vec4(applyFogB(body, vWorld, B) + glow * exp(-fogTau(dist, B, uFogLeft)), 1.0);
}
`

// One obelisk: a six sided shaft and a pointed tip, 1 tall and 1 wide at
// the foot (scaled per instance), flat faceted.
export function obelisk() {
  const shaft = new CylinderGeometry(0.82, 1, 0.82, 6, 1, true).translate(0, 0.41, 0)
  const tip = new ConeGeometry(0.82, 0.18, 6, 1, true).translate(0, 0.91, 0)
  const g = mergeGeometries([shaft.toNonIndexed(), tip.toNonIndexed()])
  shaft.dispose()
  tip.dispose()
  g.computeVertexNormals() // (non-indexed: flat facets)
  return g
}

export function crystalMaterial(water) {
  const C = config.crystals
  return new ShaderMaterial({
    uniforms: {
      ...water,
      ...LIGHT_UNIFORMS,
      uTime: shared.uTime,
      uGlow: { value: C.glow },
      uPulseRuns: { value: Math.max(1, Math.round(300 / C.pulseSeconds)) },
      uPulseAmp: { value: C.pulse },
      uFogLeft: { value: C.fogLeft },
      uGlassK: { value: [C.glass.see, C.glass.edge, C.glass.facets, C.glass.reflect] },
      uCull: { value: fogClear() / Math.max(0.2, C.fogLeft) }, // past this even their glow is lost in the fog
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
  })
}

export default function Crystals({ quality, water, plan }) {
  const geo = useMemo(() => {
    const base = obelisk()
    const g = new InstancedBufferGeometry()
    g.setAttribute('position', base.attributes.position)
    g.setAttribute('normal', base.attributes.normal)
    const n = plan.crystals.length
    const pos = new Float32Array(n * 4)
    const shape = new Float32Array(n * 4)
    const color = new Float32Array(n * 4)
    plan.crystals.forEach((c, i) => {
      pos.set([c.x, c.y, c.z, c.yaw], i * 4)
      shape.set([c.h, c.r, c.tiltX, c.tiltZ], i * 4)
      color.set([...c.color, c.phase], i * 4)
    })
    g.setAttribute('aPos', new InstancedBufferAttribute(pos, 4))
    g.setAttribute('aShape', new InstancedBufferAttribute(shape, 4))
    g.setAttribute('aColor', new InstancedBufferAttribute(color, 4))
    g.instanceCount = n
    return g
  }, [plan])
  const mat = useMemo(() => crystalMaterial(water), [water])
  useEffect(
    () => () => {
      geo.dispose()
      mat.dispose()
    },
    [geo, mat],
  )
  // the quality ladder draws a share of them (the plan is shuffled, so every cluster thins evenly)
  geo.instanceCount = Math.max(1, Math.round(plan.crystals.length * quality.crystals))
  return <mesh geometry={geo} material={mat} frustumCulled={false} renderOrder={5} />
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [{ name: 'crystals', vertexShader: VERT, fragmentShader: FRAG }]
