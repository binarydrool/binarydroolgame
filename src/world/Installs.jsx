import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Color, InstancedBufferAttribute, InstancedBufferGeometry, PlaneGeometry, ShaderMaterial } from 'three'
import config from '../game.config.js'
import { note } from '../engine/busy.js'
import { live } from '../engine/live.js'
import { finalShot } from '../levels/finale.js'
import { PART_FRAG, panelMaterial } from './switchboardMaterials.js'
import { LIGHT_UNIFORMS, addLights } from './lights.js'
import { ASSET_UNIFORMS } from './assets.js'
import { WATER } from './shaders.js'
import { KINDS, POOL_UNIFORMS, createInstalls, createPools, installBlockers, installLights, installPlan, stepInstalls, stepPools } from './installs.js'
import { installGeometry } from './installParts.js'

// (Run 20) THE LIGHT INSTALLATIONS in 3D (placed in plain JS: installs.js).
//  • ONE instanced draw a kind (12), the machine family's look (PART_FRAG:
//    their glass is PART.glow, in its installation's tint), only those
//    within installs.range (re-sent after a repack walk), thinned by the
//    quality's share; near the range's edge each one shrinks away. Their
//    slow moving parts (the lens, the cage, the buoys, the dancer) and
//    their flicker are the vertex shader's, on the world's clock.
//  • ONE draw of soft warm points for every installation, far or near
//    (additive, seeing the fog thinner): from far away they read as warm
//    points in the dark; in the final shot they step back (sprite.shotKeep).
//  • their pools on the sand (the sand's fixed pool slots: stepPools) and
//    their light on the machines (one light each in the lanterns' list:
//    the nearest win the fixed slots)
//  • their keep outs (you, the rabbit and the jesters walk round them)
// Two programs, both compiled under the black (installsWarmUp). Nothing
// is made per frame.

const TAU = Math.PI * 2
const loop = (r) => (TAU * Math.max(1, Math.round((300 * r) / TAU))) / 300 // (a rate in whole turns per 300 s: the clock's wrap never shows)
const M = config.installs.motion
const F = config.installs.flicker

const INSTALL_VERT = /* glsl */ `
attribute float aPart;
attribute vec4 aSpin;
attribute vec3 aAxis;
attribute float aElem;
attribute vec4 aP;      // x, y (the sand), z, turn
attribute vec4 aS;      // size, lean, seed, element (0..3; −1 the Gate's: none)
attribute vec4 aT;      // tint (0..5), glow, unused, unused
uniform float uRange;
uniform float uSink;
uniform float uWorldTime;
uniform float uShotK;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vLocal;
varying vec3 vLocalN;
varying vec3 vSpinC;
varying vec3 vAxis;
varying float vPart;
varying float vLever;
varying float vGlow;
vec3 turnAbout(vec3 v, vec3 k, float a) {
  float c = cos(a);
  float s = sin(a);
  return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c);
}
void main() {
  vPart = aPart;
  vLever = 100.0 + aT.x;
  vSpinC = vec3(0.0);
  vAxis = aAxis;
  vLocal = position * aS.x;
  vLocalN = normal;
  float d = distance(aP.xz, cameraPosition.xz);
  float k = 1.0 - smoothstep(uRange * 0.86, uRange, d);
  float t = uWorldTime;
  float sd = aS.z;
  // its own seeded rhythm: some breathe slowly, some flicker like a flame
  float breath = sin(t * ${loop(0.7).toFixed(5)} + sd * 40.0);
  float flick = 0.6 * sin(t * ${loop(7.1).toFixed(5)} + sd * 13.0) + 0.4 * sin(t * ${loop(12.3).toFixed(5)} + sd * 7.0);
  float f = fract(sd * 7.0) > 0.5 ? breath : flick;
  vGlow = aT.y * (1.0 + ${F.toFixed(3)} * f) * (1.0 - uShotK * ${(1 - config.installs.sprite.shotKeep).toFixed(3)});
  if (k <= 0.0 || (aElem > -0.5 && abs(aElem - aS.w) > 0.5)) {
    gl_Position = vec4(0.0, 0.0, -2.0, 1.0);
    vWorld = vec3(0.0);
    vNormal = vec3(0.0, 1.0, 0.0);
    return;
  }
  vec3 q = position;
  vec3 n = normal;
  if (aSpin.w > -0.5) {
    float ty = floor(aSpin.w + 0.5);
    if (ty > 1.5 && ty < 2.5) {
      q.y += sin(t * ${loop((TAU / config.installs.motion.bobSeconds)).toFixed(5)} + aSpin.x * 3.1 + aSpin.z * 2.3 + sd * 7.0) * ${M.bob.toFixed(3)}; // a buoy bobbing
    } else {
      float a = ty < 0.5 ? t * ${loop(M.turn).toFixed(5)} + sd * 6.2832 : ty < 1.5 ? sin(t * ${loop(TAU / M.swingSeconds).toFixed(5)} + sd * 9.0) * ${M.swing.toFixed(3)} : t * ${loop(M.dancer).toFixed(5)};
      q = turnAbout(q - aSpin.xyz, aAxis, a) + aSpin.xyz;
      n = turnAbout(n, aAxis, a);
    }
  }
  float s0 = aS.x * k;
  q *= s0;
  float cl = cos(aS.y);
  float sl = sin(aS.y);
  q = vec3(q.x, q.y * cl - q.z * sl, q.y * sl + q.z * cl); // its lean
  n = vec3(n.x, n.y * cl - n.z * sl, n.y * sl + n.z * cl);
  float c = cos(aP.w);
  float s = sin(aP.w);
  vec3 wp = vec3(c * q.x + s * q.z, q.y, -s * q.x + c * q.z) + aP.xyz - vec3(0.0, uSink * aS.x, 0.0);
  vNormal = normalize(vec3(c * n.x + s * n.z, n.y, -s * n.x + c * n.z));
  vWorld = wp;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}
`

// the soft warm points: a small glow facing you at each lamp, every installation
const GLOW_VERT = /* glsl */ `
attribute vec4 aP;      // the lamp: x, y, z, its size (m)
attribute vec4 aC;      // its color (r, g, b), its seed
uniform float uWorldTime;
uniform float uNear;
uniform float uStrength;
uniform float uShotK;
varying vec2 vUv;
varying vec3 vColor;
varying float vK;
varying float vDist;
void main() {
  vec3 c = aP.xyz;
  vec3 toCam = cameraPosition - c;
  float dist = length(toCam);
  vec3 f = toCam / max(dist, 1e-3);
  vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), f) + vec3(1e-4, 0.0, 0.0));
  vec3 u = cross(f, r);
  float size = aP.w * (1.0 + dist * 0.012); // a little bigger far off, so it reads as a point of light
  vec3 wp = c + (r * position.x + u * position.y) * size;
  vUv = position.xy * 2.0;
  vColor = aC.rgb;
  float fl = 1.0 + 0.12 * sin(uWorldTime * ${loop(0.9).toFixed(5)} + aC.w * 31.0);
  vK = uStrength * fl * smoothstep(uNear * 0.5, uNear, dist) * (1.0 - uShotK * ${(1 - config.installs.sprite.shotKeep).toFixed(3)});
  vDist = dist;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}
`
const GLOW_FRAG = /* glsl */ `
uniform float uFogLeft;
varying vec2 vUv;
varying vec3 vColor;
varying float vK;
varying float vDist;
${WATER}
void main() {
  float r2 = dot(vUv, vUv);
  if (r2 > 1.0) discard;
  float d = uFogDensity * uFogLeft * vDist;
  float a = (exp(-r2 * 5.0) + 0.35 * exp(-r2 * 1.6)) * vK * exp(-d * d);
  gl_FragColor = vec4(vColor * a, 1.0);
}
`

export function installMaterial(water) {
  const m = panelMaterial(water)
  const uniforms = { ...m.uniforms, ...LIGHT_UNIFORMS, ...ASSET_UNIFORMS, uRed: { value: 0 }, uRange: { value: config.installs.range }, uSink: { value: config.installs.sink }, uShotK: { value: 0 } }
  uniforms.uLit = { value: new Color(config.installs.ember).multiplyScalar(1.4) } // (the Fire ring's braziers' embers)
  m.dispose()
  return new ShaderMaterial({ uniforms, vertexShader: INSTALL_VERT, fragmentShader: PART_FRAG })
}
export function glowMaterial(water) {
  const S = config.installs.sprite
  return new ShaderMaterial({
    uniforms: { ...water, uWorldTime: LIGHT_UNIFORMS.uWorldTime, uNear: { value: S.near }, uStrength: { value: S.strength }, uShotK: { value: 0 }, uFogLeft: { value: config.installs.fogLeft } },
    vertexShader: GLOW_VERT,
    fragmentShader: GLOW_FRAG,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })
}
export const installsWarmUp = (water) => [installMaterial(water), glowMaterial(water)]

const hex = (h) => new Color(h)
function instanced(base, cap) {
  const g = new InstancedBufferGeometry()
  g.index = base.index
  for (const [k, a] of Object.entries(base.attributes)) g.setAttribute(k, a)
  for (const name of ['aP', 'aS', 'aT']) {
    const a = new InstancedBufferAttribute(new Float32Array(Math.max(1, cap) * 4), 4)
    a.setUsage(35048) // DynamicDrawUsage: re-sent after a walk
    g.setAttribute(name, a)
  }
  g.instanceCount = 0
  return g
}

export default function Installs({ quality, water }) {
  const st = useMemo(() => createInstalls(installPlan()), [])
  const pools = useMemo(() => createPools(installPlan()), [])
  const mat = useMemo(() => installMaterial(water), [water])
  const draws = useMemo(
    () =>
      st.packs.map((pk) => {
        const base = installGeometry(pk.name)
        const geo = instanced(base, pk.cap)
        pk.aP = geo.attributes.aP.array
        pk.aS = geo.attributes.aS.array
        pk.aT = geo.attributes.aT.array
        return { pk, geo, base, seen: -1, ref: { current: null } }
      }),
    [st],
  )
  // every installation's soft warm point (one draw, static)
  const glow = useMemo(() => {
    const list = installPlan().list
    const base = new PlaneGeometry(1, 1)
    const g = new InstancedBufferGeometry()
    g.index = base.index
    g.setAttribute('position', base.attributes.position)
    const aP = new Float32Array(list.length * 4)
    const aC = new Float32Array(list.length * 4)
    list.forEach((q, i) => {
      aP.set([q.light.x, q.light.y, q.light.z, config.installs.sprite.size * q.s], i * 4)
      const c = hex(config.installs.tints[q.tint])
      aC.set([c.r, c.g, c.b, q.seed], i * 4)
    })
    g.setAttribute('aP', new InstancedBufferAttribute(aP, 4))
    g.setAttribute('aC', new InstancedBufferAttribute(aC, 4))
    g.instanceCount = list.length
    return { geo: g, base, mat: glowMaterial(water) }
  }, [water])
  useEffect(
    () => () => {
      for (const d of draws) {
        d.geo.dispose()
        d.base.dispose()
      }
      mat.dispose()
      glow.geo.dispose()
      glow.base.dispose()
      glow.mat.dispose()
    },
    [draws, mat, glow],
  )
  // their light (one each, registered once: the nearest lights win the fixed slots) and their keep outs
  useEffect(() => addLights(installLights(installPlan())), [])
  useEffect(() => {
    const bs = installBlockers().map((b) => ({ ...b, h: 1.5 })) // (soft: 1 kept)
    live.blockers.push(...bs)
    return () => {
      for (const b of bs) {
        const i = live.blockers.indexOf(b)
        if (i >= 0) live.blockers.splice(i, 1)
      }
    }
  }, [])
  st.share = quality.installs ?? 1
  pools.count = quality.pools ?? config.installs.pools.slots
  useFrame((state) => {
    const t0 = performance.now()
    st.camX = state.camera.position.x
    st.camZ = state.camera.position.z
    if (stepInstalls(st)) {
      for (const d of draws) {
        if (d.seen === d.pk.version) continue
        d.seen = d.pk.version
        d.geo.instanceCount = d.pk.count
        const a = d.geo.attributes
        for (const at of [a.aP, a.aS, a.aT]) {
          at.clearUpdateRanges()
          at.addUpdateRange(0, Math.max(1, d.pk.count) * 4)
          at.needsUpdate = true
        }
        if (d.ref.current) d.ref.current.visible = d.pk.count > 0
      }
    }
    // the sand's pools: the nearest ones (fewer in the final shot)
    const k = finalShot.k
    pools.camX = st.camX
    pools.camZ = st.camZ
    pools.keep = 1 - k
    stepPools(pools, POOL_UNIFORMS)
    mat.uniforms.uShotK.value = k
    glow.mat.uniforms.uShotK.value = k
    note('world: light installations', performance.now() - t0)
  })
  return (
    <>
      {draws.map((d) => (
        <mesh key={d.pk.name} ref={d.ref} geometry={d.geo} material={mat} frustumCulled={false} visible={false} renderOrder={4} />
      ))}
      <mesh geometry={glow.geo} material={glow.mat} frustumCulled={false} renderOrder={47} />
    </>
  )
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [
  { name: 'light installations', vertexShader: INSTALL_VERT, fragmentShader: PART_FRAG },
  { name: 'light installations: their warm points', vertexShader: GLOW_VERT, fragmentShader: GLOW_FRAG },
]
void KINDS
