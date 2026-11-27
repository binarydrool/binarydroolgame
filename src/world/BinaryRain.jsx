import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Color, InstancedBufferAttribute, InstancedBufferGeometry, PlaneGeometry, Sphere, Vector3 } from 'three'
import config from '../game.config.js'
import { makeDigitAtlas, clusterShare } from './digits.js'
import { NOISE, WATER, nearGate, rand, useMaterial } from './shaders.js'

// THE BINARY near the Gate: columns of falling 0s and 1s standing in a ring
// around the column, crowded toward it, like the portal's pillars. Each
// column is a card that turns to face you (around its upright axis), and all
// of them are ONE draw call. The digit drawing (bright heads with a short
// gold trail, flickering bits) is the portal's pillar shader.
// Settings: config.world.binary

const VERT = /* glsl */ `
attribute vec3 aBase;   // x, z on the sand, and the column's height
attribute vec4 aCol;    // speed, seed, brightness, digit height
uniform float uCellRatio;
varying vec2 vUv;
varying vec4 vCol;
varying float vRows;
varying float vAspect;
varying vec3 vWorld;
void main() {
  vUv = uv;
  vCol = aCol;
  float cellH = aCol.w;
  float w = cellH * uCellRatio;
  vRows = aBase.z / cellH;
  vAspect = w / cellH;
  vec3 c = vec3(aBase.x, 0.0, aBase.y);
  vec2 toCam = normalize(cameraPosition.xz - c.xz + vec2(1e-4));
  vec3 right = vec3(toCam.y, 0.0, -toCam.x);
  vec3 p = c + right * position.x * w + vec3(0.0, (position.y + 0.5) * aBase.z, 0.0);
  vWorld = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`

const FRAG = /* glsl */ `
uniform sampler2D uAtlas;
uniform float uTime;
uniform float uDensity;
uniform float uFlicker;
uniform float uGlow;
uniform float uTrail;
uniform float uHeads;
uniform vec3 uColor;
uniform vec3 uHead;
varying vec2 vUv;
varying vec4 vCol;
varying float vRows;
varying float vAspect;
varying vec3 vWorld;
${NOISE}
${WATER}
void main() {
  float speed = vCol.x;
  float seed = vCol.y;
  float down = 1.0 - vUv.y;
  float yy = down * vRows - uTime * speed * 2.2;
  float row = floor(yy);
  vec2 cell = vec2(vUv.x, fract(yy));
  float present = step(hash12(vec2(seed * 1.37, row)), uDensity);
  float flick = floor(uTime * (0.3 + 2.5 * hash12(vec2(row, seed))) * uFlicker);
  float bit = step(0.5, hash12(vec2(seed + flick * 7.13, row * 1.71)));
  vec2 g = vec2((cell.x - 0.5) * vAspect / 0.92 + 0.5, (cell.y - 0.5) / 0.92 + 0.5);
  float inside = smoothstep(-0.03, 0.05, g.y) * (1.0 - smoothstep(0.95, 1.03, g.y)) * smoothstep(-0.03, 0.05, g.x) * (1.0 - smoothstep(0.95, 1.03, g.x));
  float glyph = texture2D(uAtlas, vec2((clamp(g.x, 0.0, 1.0) + bit) * 0.5, 1.0 - clamp(g.y, 0.0, 1.0))).r * inside;

  // bright heads running down, each with a short smooth gold trail
  float head = fract(uTime * speed * 0.07 + seed * 7.0);
  float nH = max(1.0, uHeads);
  float behind = fract((head - down) * nH) / nH;
  float db = behind * vRows;
  float da = (1.0 / nH - behind) * vRows;
  float soft = 1.0 - smoothstep(0.0, 0.7, da);
  float trail = max(pow(1.0 - clamp(db / uTrail, 0.0, 1.0), 1.8), soft);
  float isHead = max(1.0 - smoothstep(0.2, 1.1, db), soft);
  float b = 0.95 * trail * vCol.z;
  vec3 c = mix(uColor, uHead, isHead) * (b + isHead * 1.2 * vCol.z);

  // fade out at the top (they come down out of the water above) and softly at the sand
  float fade = smoothstep(0.0, 0.03, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
  c *= glyph * present * fade * uGlow;
  // additive: fog dims it toward nothing rather than toward the water color
  float dist = length(vWorld - cameraPosition);
  c *= 1.0 - fogAmount(dist);
  // never a big blurry digit right in your face
  c *= smoothstep(0.6, 2.0, dist);
  gl_FragColor = vec4(c, 1.0);
}
`

export default function BinaryRain({ quality, water }) {
  const b = config.world.binary
  const R = config.world.gate.radius
  const ref = useRef()
  const atlas = useMemo(() => makeDigitAtlas(), [])
  useEffect(() => () => atlas.dispose(), [atlas])

  const geometry = useMemo(() => {
    const n = Math.max(4, Math.round(b.columns))
    const r = rand(4242)
    const base = []
    const col = []
    const c = Math.min(0.9, Math.max(0, b.cluster))
    for (let i = 0; i < n; i++) {
      // spread evenly around, with a little jitter, and crowded toward the gate
      const ang = ((i + r() * 0.8) / n) * Math.PI * 2
      const d = clusterShare(r(), c)
      const rad = R + b.innerGap + d * b.spread
      const nearGate = 1 - d
      base.push(Math.sin(ang) * rad, Math.cos(ang) * rad, b.height * (0.55 + 0.45 * r()))
      col.push(b.speed * (0.6 + r()), r() * 100, (0.45 + 0.55 * r()) * (0.55 + 0.45 * nearGate), b.digitSize * (0.7 + 0.6 * r()))
    }
    // (Run 18) shuffled (seeded), so the quality's share (an instance count, no rebuild) still spreads all round
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1))
      for (const [arr, w] of [[base, 3], [col, 4]])
        for (let k = 0; k < w; k++) {
          const t = arr[i * w + k]
          arr[i * w + k] = arr[j * w + k]
          arr[j * w + k] = t
        }
    }
    const plane = new PlaneGeometry(1, 1)
    const geo = new InstancedBufferGeometry()
    geo.index = plane.index
    geo.setAttribute('position', plane.getAttribute('position'))
    geo.setAttribute('uv', plane.getAttribute('uv'))
    geo.setAttribute('aBase', new InstancedBufferAttribute(new Float32Array(base), 3))
    geo.setAttribute('aCol', new InstancedBufferAttribute(new Float32Array(col), 4))
    geo.instanceCount = n
    geo.userData.total = n
    // (Run 18) a real bounding sphere round the whole rain, so it is frustum culled (looking away from the Gate)
    const reach = R + b.innerGap + b.spread + 1
    geo.boundingSphere = new Sphere(new Vector3(0, b.height / 2, 0), Math.hypot(reach, b.height / 2 + 1))
    return geo
  }, [b, R])
  geometry.instanceCount = Math.max(4, Math.round(geometry.userData.total * quality.binary))
  useEffect(() => () => geometry.dispose(), [geometry])

  const uniforms = useMemo(
    () => ({
      ...water,
      uAtlas: { value: atlas },
      uTime: { value: 0 },
      uCellRatio: { value: 0.78 },
      uDensity: { value: b.density },
      uFlicker: { value: b.flicker },
      uGlow: { value: b.glow },
      uTrail: { value: b.trailLength },
      uHeads: { value: b.heads },
      uColor: { value: new Color(b.color) },
      uHead: { value: new Color(b.headColor) },
    }),
    [water, atlas, b],
  )
  const material = useMaterial(
    { uniforms, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: AdditiveBlending },
    [uniforms],
  )
  useFrame((state) => {
    uniforms.uTime.value = state.clock.elapsedTime
    ref.current.visible = nearGate(state.camera, R + b.innerGap + b.spread)
  })
  return <mesh ref={ref} geometry={geometry} material={material} renderOrder={30} />
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [{ name: 'binary rain', vertexShader: VERT, fragmentShader: FRAG }]
