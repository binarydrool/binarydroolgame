import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, PlaneGeometry, ShaderMaterial, Vector3 } from 'three'
import config from '../game.config.js'
import { note } from '../engine/busy.js'
import { live } from '../engine/live.js'
import { chime, deepTone, ring } from '../engine/sound.js'
import { LOOP_LOCKED } from '../beam/beam.js'
import { CODEX_IDS, HIT_B, HIT_C, HIT_HOME, machine, stepMachine, syncMachine } from '../levels/act1.js'
import { BRANCH_LANDED, branchMachine, branchOn, sectorOfStop, stepBranch, syncBranch } from '../levels/act2.js'
import { landed, landing, stepLanding } from '../levels/landing.js'
import { LOOP_OPENS, addCodex, lockLoop } from '../progress/progress.js'
import { unveil, updateProgress, veil } from '../progress/store.js'
import { act1Red, beamMaterial, shared } from './materials.js'
import { writeBeam } from './lights.js'
import { STRIPS, writeLaser } from './laserStrips.js'
import { particleFx } from './particles.js'
import { WATER } from './shaders.js'

// THE LASER, drawn: Act 1's machine (levels/act1.js, over the beam engine
// in src/beam/) says where the beam runs; this draws it as a few straight
// pieces (one per bounce, at most config.beam.maxBounces), ONE mesh, ONE
// shared material (one draw). Each piece is a flat strip that turns about
// its own line to face you: a bright core about 4 cm wide with a soft red
// glow round it, never thinner than a few pixels (the core 3, the glow 16),
// so you can follow it from anywhere on the disc; it sees only a little of
// the fog. Nothing is made per frame: the strips (and the beam's light
// uniforms, lights.js: red light on the sand under it and on the machines
// it passes, a red spot where it hits) are rewritten only when the path
// changes. Where it hits something: a small hot glow and sparks (the
// particle pool's slot 0, particles.js).
// It fires once the Switchboard's second byte is matched (or from the dev
// panel). Every frame the machine lights the receivers it reaches (a soft
// ring), holds the loop and turns the machine red; held 9 s it locks: a
// deep tone, a gem and the codex; the prism rises beside the Switchboard.
// Run 10: THE BRANCH (levels/act2.js, beam/branch.js) is drawn by the same
// mesh and material (the second half of its strips), growing live from
// the prism and from each solved sector's mirror to the next receiver;
// where it lands, that sector's hologram rises (the veil lifts). Its own
// hot glow and sparks (the particle pool's slot 1) mark where it ends.

const LASER_VERT = /* glsl */ `
attribute vec3 aB;        // the piece's other end (position is its start)
attribute vec2 aCorner;   // x: 0 at the start, 1 at the end; y: −1 / 1 across
uniform float uWidth;     // the glow's width (meters)
uniform float uPixel;     // one pixel's size 1 m away (meters)
uniform float uMinPx;     // the glow is never thinner than this many pixels
uniform vec4 uShaft;      // (Run 26) its shaft in the fog banks: strength (0: none), its halo's reach either side (m), the fog it sees (share), gone by (m)
varying float vOff;       // meters from the beam's line
varying vec3 vWorld;
varying vec3 vAxis;       // (Run 25) the point on the beam's line here
varying vec3 vDir;        // ...and its direction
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
  if (uShaft.x > 0.0) hw = max(hw, uShaft.y); // (Run 25) wide enough for its soft shaft in the fog (Run 26: its halo's reach either side)
  vOff = aCorner.y * hw;
  vec3 wp = p + side * vOff;
  vWorld = wp;
  vAxis = p;
  vDir = axis;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}
`

const LASER_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uCoreColor;
uniform float uCoreW;     // the core's width (meters)
uniform float uCoreMinPx; // ...never thinner than this many pixels
uniform float uStrength;
uniform float uGlowK;
uniform float uFogLeft;
uniform float uWidth;
uniform float uPixel;
uniform float uMinPx;
uniform float uTime;
uniform vec4 uShaft;
uniform vec4 uShaft2;     // (Run 26) the inner glow's softness (m), the halo's (m), the inner glow's share, how much more looking along it
uniform vec4 uShaft3;     // (Run 26) at most this many times more along it, fades in from, fully in by (m), fades out from (m)
varying float vOff;
varying vec3 vWorld;
varying vec3 vAxis;
varying vec3 vDir;
${WATER}
void main() {
  float dist = length(vWorld - cameraPosition);
  float px = dist * uPixel;                          // meters per pixel here
  float hw = 0.5 * max(uWidth, px * uMinPx);
  float g = vOff / hw;
  float glow = exp(-g * g * 3.2) * (1.0 - smoothstep(0.8, 1.0, abs(g)));
  float ch = 0.5 * max(uCoreW, px * uCoreMinPx);
  float c = vOff / ch;
  float core = exp(-c * c * 1.8);
  float kGlow = mix(1.0, sqrt(uWidth / (2.0 * hw)), 0.55); // a far glow is drawn wider than it is: a little dimmer
  float kCore = mix(1.0, sqrt(uCoreW / (2.0 * ch)), 0.35);
  float shimmer = 0.94 + 0.06 * sin(dist * 1.7 - uTime * 23.0);
  float d = uFogDensity * uFogLeft * dist;
  vec3 col = (uColor * glow * uGlowK * kGlow * shimmer + mix(uColor, uCoreColor, 0.75) * core * kCore) * uStrength;
  col *= exp(-d * d);
  // (Run 25) THE SHAFT: its light scattered by the fog banks, only where a bank lies along it. (Run 26) As real
  // scattered light: the light a sight line gathers passing r meters from the beam (vOff: the strip faces you, so
  // this is how near your line of sight comes to it), through the bank's density AT THE BEAM (fogBankAt at the
  // beam's own point, at its own height: 1.92 m for the held loop, 2.9 m for the branch). Round falloffs across
  // (a soft inner glow and a wider halo out to uShaft.y), more looking along the beam (the path through its light
  // is longer: 1 / sin of the angle, capped), no flicker, fading in near you and out far off, seen through the
  // fog between you and it a little thinner (uShaft.z) so it reads from 5 to 120 m. In clear water: nothing.
  if (uShaft.x > 0.0 && dist < uShaft.w) {
    float bank = fogBankAt(vAxis);
    if (bank > 0.002) {
      float r2 = vOff * vOff;
      float s1 = uShaft2.x * uShaft2.x;
      float s2 = uShaft2.y * uShaft2.y;
      float across = mix(exp(-r2 / s2), exp(-r2 / s1), uShaft2.z) * (1.0 - smoothstep(0.8 * uShaft.y, uShaft.y, abs(vOff)));
      float sinA = length(cross(normalize(vWorld - cameraPosition), vDir));
      float along = 1.0 + uShaft2.w * (min(1.0 / max(sinA, 1e-3), uShaft3.x) - 1.0);
      float fade = smoothstep(uShaft3.y, uShaft3.z, dist) * (1.0 - smoothstep(uShaft3.w, uShaft.w, dist));
      col += uColor * uShaft.x * bank * across * along * fade * exp(-fogTau(dist, bank * 0.5, uShaft.z));
    }
  }
  gl_FragColor = vec4(col, 1.0);
}
`

// (Run 29) ONE LOOK FOR EVERY BEAM: the held loop, the branch, the finale beam and the spider's beam all draw their shaft in
// the fog banks from config.beam.shaft, each at its own share of its strength (k) and its width (wk): writes the shaft's
// uniforms in place (at load; the spider's strength also each frame, uShaft[0] = its share × its light: no garbage).
export function beamLook(u, k = 1, wk = 1) {
  const S = config.beam.shaft
  u.uShaft.value[0] = S.strength * k
  u.uShaft.value[1] = S.halo * wk
  u.uShaft2.value[0] = S.core * wk
  u.uShaft2.value[1] = S.soft * wk
}

export function laserMaterial(water) {
  const Bm = config.beam
  return new ShaderMaterial({
    uniforms: {
      ...water,
      uColor: { value: new Color(Bm.color) },
      uCoreColor: { value: new Color(Bm.coreColor) },
      uCoreW: { value: Bm.coreWidth },
      uCoreMinPx: { value: Bm.coreMinPixels },
      uStrength: { value: Bm.strength },
      uGlowK: { value: Bm.glowStrength },
      uFogLeft: { value: Bm.fogLeft },
      uWidth: { value: Bm.width },
      uPixel: { value: 0.001 },
      uMinPx: { value: Bm.minPixels },
      uTime: shared.uTime,
      // (Run 25) its shaft in the fog banks (Run 26: as scattered light)
      uShaft: { value: new Float32Array([Bm.shaft.strength, Bm.shaft.halo, Bm.shaft.fogLeft, Bm.shaft.gone[1]]) },
      uShaft2: { value: new Float32Array([Bm.shaft.core, Bm.shaft.soft, Bm.shaft.coreShare, Bm.shaft.along]) },
      uShaft3: { value: new Float32Array([Bm.shaft.alongMax, Bm.shaft.near[0], Bm.shaft.near[1], Bm.shaft.gone[0]]) },
    },
    vertexShader: LASER_VERT,
    fragmentShader: LASER_FRAG,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })
}

// The strips' mesh: 4 corners and 2 triangles per piece, made once.
export function laserGeometry(max) {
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
  return geo
}

export default function Laser({ progress, water }) {
  const Bm = config.beam
  const geo = useMemo(() => {
    const g = laserGeometry(STRIPS)
    const empty = { n: 0, y: 0, segs: [] }
    writeLaser(g, empty, 0, false)
    writeLaser(g, empty, 1, false)
    return g
  }, [])
  const mat = useMemo(() => laserMaterial(water), [water])
  const glowGeo = useMemo(() => new PlaneGeometry(1, 1), [])
  const glowMat = useMemo(() => beamMaterial(water, 1, Bm.hitGlowColor, Bm.hitGlowSize, Bm.hitGlowSize, Bm.fogLeft), [water, Bm])
  const glow2Mat = useMemo(() => beamMaterial(water, 1, Bm.hitGlowColor, Bm.hitGlowSize, Bm.hitGlowSize, Bm.fogLeft), [water, Bm])
  useEffect(
    () => () => {
      geo.dispose()
      mat.dispose()
      glowGeo.dispose()
      glowMat.dispose()
      glow2Mat.dispose()
    },
    [geo, mat, glowGeo, glowMat, glow2Mat],
  )
  // the machine and the branch follow the saved progress (at load all at once, later live)
  const first = useRef(true)
  useEffect(() => {
    syncMachine(machine, progress)
    syncBranch(branchMachine, progress, first.current)
    first.current = false
  }, [progress])
  const ref = useRef()
  const glowRef = useRef()
  const glow2Ref = useRef()
  const seen = useRef(-1)
  const wasOn = useRef(false)
  const br = useRef({ traced: -1, shown: -1, on: false, lx: 0.5, lz: 0.5 })

  useFrame((state, dt) => {
    const t0 = performance.now()
    const m = machine
    m.dt = dt
    const r = stepMachine(m)
    act1Red.value = m.red
    const L = live.laser
    const mesh = ref.current
    L.on = m.on
    L.held = m.loop.held
    L.locked = m.locked
    L.reaimed = m.reaimed
    const sp = particleFx.spark
    // the branch (Run 10): it grows, lands, and lights its own end
    stepTheBranch(branchMachine, dt, geo, br.current, glow2Ref.current, glow2Mat, state.clock.elapsedTime)
    mesh.visible = m.on || br.current.on
    if (!m.on) {
      if (wasOn.current) {
        wasOn.current = false
        seen.current = -1
        writeBeam(m.trace, false) // its light goes out with it
        writeLaser(geo, m.trace, 0, false)
      }
      glowRef.current.visible = false
      sp.on = false
      note('world: laser', performance.now() - t0)
      return
    }
    wasOn.current = true
    if (m.traced !== seen.current) {
      // the path changes only when the laser or the machines change
      seen.current = m.traced
      writeLaser(geo, m.trace, 0)
      writeBeam(m.trace, true)
      L.end = m.end
      // where it hits: the hot glow and the sparks (none if it leaves the disc)
      const tr = m.trace
      const last = tr.segs[tr.n - 1]
      const hit = tr.endKind !== 'edge' && tr.n > 0
      sp.on = hit
      if (hit) {
        const dx = last.bx - last.ax
        const dz = last.bz - last.az
        const l = Math.sqrt(dx * dx + dz * dz) || 1
        // a little short of the surface, back toward the beam
        sp.x = last.bx - (dx / l) * 0.03
        sp.y = tr.y
        sp.z = last.bz - (dz / l) * 0.03
        sp.nx = -dx / l
        sp.ny = 0.25
        sp.nz = -dz / l
        glowRef.current.position.set(sp.x, sp.y, sp.z)
      }
    }
    glowRef.current.visible = sp.on
    if (sp.on) glowMat.uniforms.uIntensity.value = Bm.hitGlow * (0.85 + 0.15 * Math.sin(state.clock.elapsedTime * 31) * Math.sin(state.clock.elapsedTime * 17.3))
    // the receivers it just reached ring softly
    if (m.rang & (HIT_B | HIT_C | HIT_HOME)) ring(Bm.ringVolume)
    if (r === LOOP_LOCKED) {
      // held 9 s: it locks solid red with a deep tone and pays a gem; the
      // prism rises and the branch fires toward the next sector (Honeycomb),
      // whose hologram rises where the branch lands (Run 10: no surge)
      deepTone(config.loop.toneVolume, config.loop.toneSeconds)
      veil(LOOP_OPENS)
      updateProgress((p) => addCodex(lockLoop(p), CODEX_IDS.loop))
    }
    note('world: laser', performance.now() - t0)
  })
  // (Run 16) the landing cue: has the new receiver been looked at yet? (and the sand's glow under the last leg)
  const fwd = useMemo(() => new Vector3(), [])
  useFrame((state, dt) => {
    const cam = state.camera
    const L = landing
    cam.getWorldDirection(fwd)
    L.dt = dt
    L.camX = cam.position.x
    L.camY = cam.position.y
    L.camZ = cam.position.z
    L.fx = fwd.x
    L.fy = fwd.y
    L.fz = fwd.z
    stepLanding(L)
  })
  // a pixel's size 1 m away, so the beams never get thinner than a few pixels
  useFrame((state) => {
    const cam = state.camera
    mat.uniforms.uPixel.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / Math.max(1, state.size.height * state.viewport.dpr)
  })

  return (
    <>
      <mesh ref={ref} geometry={geo} material={mat} visible={false} frustumCulled={false} renderOrder={48} />
      <mesh ref={glowRef} geometry={glowGeo} material={glowMat} visible={false} frustumCulled={false} renderOrder={49} />
      <mesh ref={glow2Ref} geometry={glowGeo} material={glow2Mat} visible={false} frustumCulled={false} renderOrder={49} />
    </>
  )
}

// THE BRANCH'S FRAME (no garbage): its machine steps (the prism rising,
// solved mirrors turning, the beam growing); its strips and light are
// rewritten only while it grows or when its path changes; where it ends a
// hot glow (at the growing tip too) and, once landed, sparks; landing on a
// receiver lifts that sector's veil (its hologram rises) with a soft chime.
// Its light (Run 11) takes only the legs near you: chosen again once you
// have walked branch.lightMove meters.
function stepTheBranch(bm, dt, geo, seen, glow, glowMat, t) {
  bm.dt = dt
  bm.camX = live.x
  bm.camZ = live.z
  const ev = stepBranch(bm)
  const on = branchOn(bm)
  const sp = particleFx.spark2
  if (!on) {
    if (seen.on) {
      seen.on = false
      seen.traced = -1
      seen.shown = -1
      writeLaser(geo, bm.trace, 1, false)
      writeBeam(bm.trace, false, undefined, 1)
    }
    glow.visible = false
    sp.on = false
    return
  }
  seen.on = true
  if (bm.traced !== seen.traced || bm.shown !== seen.shown) {
    seen.traced = bm.traced
    seen.shown = bm.shown
    writeLaser(geo, bm.trace, 1, true, bm)
    writeBeam(bm.trace, true, undefined, 1, bm, bm)
    seen.lx = bm.camX
    seen.lz = bm.camZ
    // the tip: where the drawn branch ends now
    const tr = bm.trace
    let left = bm.shown
    let x = tr.segs[0].ax
    let z = tr.segs[0].az
    let nx = 0
    let nz = 0
    for (let i = 0; i < tr.n && left > 0; i++) {
      const s = tr.segs[i]
      const dx = s.bx - s.ax
      const dz = s.bz - s.az
      const len = Math.sqrt(dx * dx + dz * dz) || 1
      const k = Math.min(1, left / len)
      x = s.ax + dx * k
      z = s.az + dz * k
      nx = -dx / len
      nz = -dz / len
      left -= len
    }
    const landed = bm.shown >= bm.total - 1e-6 && tr.endKind !== 'edge'
    sp.on = landed
    sp.x = x + nx * 0.03
    sp.y = tr.y
    sp.z = z + nz * 0.03
    sp.nx = nx
    sp.ny = 0.25
    sp.nz = nz
    glow.position.set(sp.x, sp.y, sp.z)
  } else {
    const mx = bm.camX - seen.lx
    const mz = bm.camZ - seen.lz
    const far = config.branch.lightMove
    if (mx * mx + mz * mz > far * far) {
      writeBeam(bm.trace, true, undefined, 1, bm, bm)
      seen.lx = bm.camX
      seen.lz = bm.camZ
    }
  }
  glow.visible = true
  glowMat.uniforms.uIntensity.value = config.beam.hitGlow * (0.85 + 0.15 * Math.sin(t * 29) * Math.sin(t * 15.7))
  if (ev === BRANCH_LANDED) {
    // (Run 16) the landing cue: the receiver's rim pulses gold until you look at it, a gold glow runs along the sand under the last leg
    const last = bm.trace.segs[bm.trace.n - 1]
    landed(landing, bm.endStop, last.ax, last.az, last.bx, last.bz, bm.trace.y)
    unveilStop(bm.endStop)
    chime(config.branch.landChime)
    ring(config.beam.ringVolume)
  }
}
// The branch landed on stop i's receiver: that sector's hologram rises (an event, never per frame).
function unveilStop(i) {
  unveil([sectorOfStop(i)])
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [{ name: 'laser', vertexShader: LASER_VERT, fragmentShader: LASER_FRAG }]
