import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, ShaderMaterial } from 'three'
import config from '../game.config.js'
import { note } from '../engine/busy.js'
import { live } from '../engine/live.js'
import { deepTone, ring } from '../engine/sound.js'
import { LOOP_LOCKED } from '../beam/beam.js'
import { CODEX_IDS, HIT_B, HIT_C, HIT_HOME, machine, stepMachine, syncMachine } from '../levels/act1.js'
import { LOOP_OPENS, addCodex, lockLoop } from '../progress/progress.js'
import { updateProgress, veil } from '../progress/store.js'
import { act1Red } from './materials.js'
import { startSurge } from './Surges.jsx'
import { WATER } from './shaders.js'

// THE LASER, drawn: Act 1's machine (levels/act1.js, over the beam engine
// in src/beam/) says where the beam runs; this draws it as a few thin
// straight pieces (one per bounce, at most config.beam.maxBounces), ONE
// mesh, ONE shared material (one draw). Each piece is a flat strip that
// turns about its own line to face you: a bright thin core with a soft
// glow, never thinner than a couple of pixels (so you can follow it far),
// dimmer as it is widened, and it sees only part of the fog. Nothing is
// made per frame: the strips are rewritten only when the path changes.
// It fires once the Switchboard's second byte is matched (or from the dev
// panel). Every frame the machine lights the receivers it reaches (a soft
// ring), holds the loop and turns the machine red; held 9 s it locks: a
// deep tone, a gem, the codex, and a surge to the next sector.

const LASER_VERT = /* glsl */ `
attribute vec3 aB;        // the piece's other end (position is its start)
attribute vec2 aCorner;   // x: 0 at the start, 1 at the end; y: −1 / 1 across
uniform float uWidth;     // meters
uniform float uPixel;     // one pixel's size 1 m away (meters)
uniform float uMinPx;     // never thinner than this many pixels
varying float vOff;       // meters from the beam's line
varying vec3 vWorld;
void main() {
  vec3 p = mix(position, aB, aCorner.x);
  vec3 axis = aB - position;
  float len = length(axis);
  axis = len > 1e-5 ? axis / len : vec3(1.0, 0.0, 0.0);
  vec3 toCam = cameraPosition - p;
  float dist = max(length(toCam), 1e-3);
  vec3 side = cross(axis, toCam / dist);
  float sl = length(side);
  side = sl > 1e-4 ? side / sl : vec3(0.0, 1.0, 0.0);
  float hw = 0.5 * max(uWidth, dist * uPixel * uMinPx);
  vOff = aCorner.y * hw;
  vec3 wp = p + side * vOff;
  vWorld = wp;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}
`

const LASER_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uCoreColor;
uniform float uCore;      // the core's share of the width
uniform float uStrength;
uniform float uFogLeft;
uniform float uWidth;
uniform float uPixel;
uniform float uMinPx;
varying float vOff;
varying vec3 vWorld;
${WATER}
void main() {
  float dist = length(vWorld - cameraPosition);
  float w = max(uWidth, dist * uPixel * uMinPx);
  float x = vOff / (0.5 * w);
  float glow = exp(-x * x * 3.5) * (1.0 - smoothstep(0.85, 1.0, abs(x)));
  float core = exp(-x * x / max(uCore * uCore, 1e-4) * 2.0);
  float k = sqrt(uWidth / w); // a far beam is drawn wider than it is: dimmer, so it stays thin light
  float d = uFogDensity * uFogLeft * dist;
  gl_FragColor = vec4((uColor * glow + uCoreColor * core) * uStrength * k * exp(-d * d), 1.0);
}
`

export function laserMaterial(water) {
  const Bm = config.beam
  return new ShaderMaterial({
    uniforms: {
      ...water,
      uColor: { value: new Color(Bm.color) },
      uCoreColor: { value: new Color(Bm.coreColor) },
      uCore: { value: Bm.core },
      uStrength: { value: Bm.strength },
      uFogLeft: { value: Bm.fogLeft },
      uWidth: { value: Bm.width },
      uPixel: { value: 0.001 },
      uMinPx: { value: Bm.minPixels },
    },
    vertexShader: LASER_VERT,
    fragmentShader: LASER_FRAG,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })
}

// The strips' mesh: 4 corners and 2 triangles per piece, made once.
function laserGeometry(max) {
  const pos = new Float32Array(max * 4 * 3)
  const b = new Float32Array(max * 4 * 3)
  const corner = new Float32Array(max * 4 * 2)
  const index = new Uint16Array(max * 6)
  for (let i = 0; i < max; i++) {
    corner.set([0, -1, 0, 1, 1, -1, 1, 1], i * 8)
    const v = i * 4
    index.set([v, v + 2, v + 1, v + 1, v + 2, v + 3], i * 6)
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(pos, 3))
  geo.setAttribute('aB', new BufferAttribute(b, 3))
  geo.setAttribute('aCorner', new BufferAttribute(corner, 2))
  geo.setIndex(new BufferAttribute(index, 1))
  geo.setDrawRange(0, 0)
  return geo
}

// Writes the trace's pieces into the strips (only when the path changes).
export function writeLaser(geo, trace) {
  const pos = geo.attributes.position.array
  const b = geo.attributes.aB.array
  const y = trace.y
  for (let i = 0; i < trace.n; i++) {
    const s = trace.segs[i]
    for (let c = 0; c < 4; c++) {
      const j = (i * 4 + c) * 3
      pos[j] = s.ax
      pos[j + 1] = y
      pos[j + 2] = s.az
      b[j] = s.bx
      b[j + 1] = y
      b[j + 2] = s.bz
    }
  }
  geo.attributes.position.needsUpdate = true
  geo.attributes.aB.needsUpdate = true
  geo.setDrawRange(0, trace.n * 6)
}

export default function Laser({ progress, water }) {
  const Bm = config.beam
  const geo = useMemo(() => laserGeometry(Bm.maxBounces), [Bm])
  const mat = useMemo(() => laserMaterial(water), [water])
  useEffect(
    () => () => {
      geo.dispose()
      mat.dispose()
    },
    [geo, mat],
  )
  // the machine follows the saved progress (at load, and whenever it changes)
  useEffect(() => syncMachine(machine, progress), [progress])
  const ref = useRef()
  const seen = useRef(-1)

  useFrame((state, dt) => {
    const t0 = performance.now()
    const m = machine
    m.dt = dt
    const r = stepMachine(m)
    act1Red.value = m.red
    const L = live.laser
    const mesh = ref.current
    mesh.visible = m.on
    L.on = m.on
    L.held = m.loop.held
    L.locked = m.locked
    if (!m.on) return
    if (m.traced !== seen.current) {
      // the path changes only when the laser or the machines change
      seen.current = m.traced
      writeLaser(geo, m.trace)
      L.end = m.end
    }
    // the receivers it just reached ring softly
    if (m.rang & (HIT_B | HIT_C | HIT_HOME)) ring(Bm.ringVolume)
    if (r === LOOP_LOCKED) {
      // held 9 s: it locks solid red with a deep tone, pays a gem and opens the next sector
      deepTone(config.loop.toneVolume, config.loop.toneSeconds)
      veil(LOOP_OPENS)
      startSurge('home-next', LOOP_OPENS)
      updateProgress((p) => addCodex(lockLoop(p), CODEX_IDS.loop))
    }
    // a pixel's size 1 m away, so the beam never gets thinner than a couple of pixels
    const cam = state.camera
    mat.uniforms.uPixel.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / Math.max(1, state.size.height * state.viewport.dpr)
    note('world: laser', performance.now() - t0)
  })

  return <mesh ref={ref} geometry={geo} material={mat} visible={false} frustumCulled={false} renderOrder={48} />
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [{ name: 'laser', vertexShader: LASER_VERT, fragmentShader: LASER_FRAG }]
