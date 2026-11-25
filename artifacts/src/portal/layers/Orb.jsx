// LAYER: the ENTER orb — a glowing sphere floating dead center in the gate,
// above the man's head. Its words and click target are an HTML button
// (OrbLabel, placed in Portal.jsx) that this layer moves into place every
// frame. Sizes: SMALL (orb.smallSize) for every word, a little bigger for
// the binary block (orb.binaryGrow); OrbLabel reports which, and the orb
// eases gently between them. Words shrink to fit inside it.
// The orb never moves with the mouse (depth 0, pinned in Portal.jsx), and
// neither do its HTML words: they're placed on it here every frame.
// The opening: the binary block (HTML) plays alone first, drawn big
// (intro.block.size orb widths), then fades out completely. The frame its
// time comes, this layer tells the words (intro.cue.onBlockOut), on the same
// clock that fires the line. While the gate opens, bits pull off the pillars
// and fly in to the orb's spot (GatherBits), and the orb forms from them: a
// soft ring of light closing in, with NOTHING inside it. Both ride ONE
// curve (gatherAt in layout.js, intro.gather), which ends as the gate
// finishes opening. After a quiet beat (intro.quiet) this layer tells the
// words again (intro.cue.onArrive): the up arrow fades in and the orb can be
// clicked. No separate timers, so they can't drift apart.
// Settings: config.orb
import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Vector3 } from 'three'
import { usePortal, useLayer, color, introTime, smooth, clamp01, gatherAt, orbRingAt, introPlan, introEnd, blockScale, INTRO_DONE } from '../layout.js'
import { NOISE, useShader } from '../glsl.js'
import GatherBits from './GatherBits.jsx'

const HALO = 2.6 // the drawn square is this many times the orb's diameter (room for the glow)

const FRAG = /* glsl */ `
uniform float uTime;
uniform float uHover;
uniform float uGlow;
uniform float uHoverGlow;
uniform vec3 uColor;
uniform vec3 uCore;
uniform float uFill;   // opening: how solid the orb is (0 = not there yet, 1 = fully formed)
uniform float uBloom;  // opening: extra brightness (the forming point of light)
varying vec2 vUv;
${NOISE}
void main() {
  vec2 p = (vUv - 0.5) * ${HALO.toFixed(2)};   // orb edge at radius 1
  float r = length(p);
  float body = smoothstep(1.0, 0.965, r);
  float t = uTime;
  float swirl = fbm(p * 2.2 + vec2(t * 0.13, -t * 0.09) + 1.5 * vec2(fbm(p * 1.7 - t * 0.05), fbm(p * 1.7 + 4.0 + t * 0.06)));
  float rim = pow(clamp(r, 0.0, 1.0), 4.0) * body;
  float rr = (r - 1.0) * 18.0;
  float ring = exp(-rr * rr);
  float core = exp(-r * r * 2.6);
  float halo = exp(-max(r - 1.0, 0.0) * 4.0) * (1.0 - body) * smoothstep(${(HALO / 2).toFixed(2)}, 1.02, r); // fades to nothing before the square's edge
  float g = mix(uGlow, uHoverGlow, uHover) * (1.0 + uBloom);

  // smoky amber glass inside, so the words read clearly
  vec3 glass = mix(vec3(0.11, 0.07, 0.02), uColor * 0.55, smoothstep(0.35, 0.85, swirl) * 0.7);
  glass = mix(glass, uCore * 0.9, clamp(uBloom * 0.45, 0.0, 0.85)); // the bloom floods it with light
  vec3 col = glass * body;
  col += uColor * (rim * 1.3 + ring * 1.1) * g;
  col += uCore * core * (0.28 + uBloom * 0.9) * g;
  col += uColor * halo * (0.55 + uBloom * 0.4) * g;
  col *= uFill;
  float a = clamp((body * 0.82 + halo * 0.6 * g + ring) * uFill, 0.0, 1.0);
  gl_FragColor = vec4(col / max(a, 0.001), a);
}
`

export default function Orb() {
  const { layout, lay, timeScale, quality, entering, orbEl, orbHover, orbFit, intro, config, camZoom } = usePortal()
  const { order, settings: s } = useLayer()
  const size = useThree((st) => st.size)
  const group = useRef()
  const hover = useRef(0)
  const world = useRef(new Vector3())
  const lastD = useRef(0)
  const lastT = useRef(0)
  const ease = useRef({ mid: 0, d: 0 }) // the diameter easing toward the current word's size

  const [x, y] = layout.pt(lay.orb.x, lay.orb.y)
  const mesh = useRef()

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uHover: { value: 0 },
      uGlow: { value: 1 },
      uHoverGlow: { value: 1.6 },
      uColor: { value: color(s.color) },
      uCore: { value: color(s.coreColor) },
      uFill: { value: 1 },
      uBloom: { value: 0 },
    }),
    [s.color, s.coreColor],
  )

  const material = useShader({ uniforms, fragmentShader: FRAG, defines: { OCTAVES: quality.detail >= 2 ? 3 : 2 } })

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime * timeScale
    const T = (s.textSize / 100) * layout.W // base text size in 3D units
    const small = ((s.smallSize ?? 5) / 100) * layout.W
    // after the opening: ease to the current word's size (SMALL, or a little
    // bigger for the binary block). Two smoothing steps = a soft start and a
    // soft landing, slower than the word change so it's gentle.
    const goal = orbFit.current.ready ? T * orbFit.current.d : small
    const e = ease.current
    if (!e.d) e.mid = e.d = goal
    const k = 1 - Math.exp(-dt / Math.max(0.05, s.changeSeconds / 3.5))
    e.mid += (goal - e.mid) * k
    e.d += (e.mid - e.d) * k

    // the opening: the block plays alone, then the orb forms, empty
    const ic = config.intro
    const it = introTime(intro, state.clock.elapsedTime)
    const plan = introPlan(ic)
    const playing = it < INTRO_DONE && it < introEnd(ic)
    // the block's words are drawn at a fixed size on screen (not riding the
    // camera's zoom) until the arrow comes; the orb itself sits in the scene
    const fb = orbFit.current.block
    const widthShare = fb?.d ? fb.w / fb.d : 0.88
    const zoom = Math.max(1, camZoom.current)
    const textK = playing && it < plan.arrowAt ? blockScale(ic, widthShare) / zoom : 1
    let fill = 1
    let bloom = 0
    if (playing && it < plan.landed) {
      // a soft ring of light forms as the bits land and closes in, on the
      // same curve; its extra glow fades as it settles
      const g = gatherAt(it, ic)
      fill = smooth(clamp01(g * 1.5))
      bloom = 0.9 * Math.pow(1 - g, 1.5) * fill
      e.mid = e.d = small * orbRingAt(it, ic)
    }
    // the block's time is up: it fades out (the line fires this same moment)
    const cue = intro.current
    if (!cue.skip && cue.start != null) {
      if (!cue.blockOut && it >= plan.blockOutAt) {
        cue.blockOut = true
        cue.onBlockOut?.()
      }
      // the last bit landed, then the quiet beat: the arrow comes, clickable now
      if (!cue.arrived && it >= plan.arrowAt) {
        cue.arrived = true
        cue.onArrive?.()
      }
    }
    const D = e.d // orb diameter in 3D units
    mesh.current.scale.setScalar(D * HALO)
    uniforms.uFill.value = fill
    uniforms.uBloom.value = bloom
    const bob = Math.sin((t / s.floatSeconds) * Math.PI * 2) * (s.floatAmount / 100) * layout.H
    group.current.position.set(x, y + bob, 0)
    const target = entering ? 1 : orbHover.current
    hover.current += (target - hover.current) * Math.min(1, dt * 7)
    group.current.scale.setScalar(1 + hover.current * 0.05)
    uniforms.uTime.value = t
    uniforms.uHover.value = hover.current
    uniforms.uGlow.value = s.glow
    uniforms.uHoverGlow.value = s.hoverGlow

    // move the HTML button over the orb (also while the camera dives in)
    const el = orbEl.current
    if (el) {
      const cam = state.camera
      const v = group.current.getWorldPosition(world.current)
      const dist = cam.position.z - v.z
      v.project(cam)
      const sx = (v.x * 0.5 + 0.5) * size.width
      const sy = (-v.y * 0.5 + 0.5) * size.height
      const pxPerUnit = size.height / (2 * dist * Math.tan((cam.fov * Math.PI) / 360))
      const d = D * group.current.scale.x * pxPerUnit
      // in the opening the block is drawn at blockScale (big, fixed on
      // screen) instead of riding the camera's zoom
      const textScale = textK
      const tpx = T * group.current.scale.x * pxPerUnit * textScale // base text size in pixels (the words don't scale with the orb)
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`
      if (Math.abs(d - lastD.current) > 0.5) {
        el.style.setProperty('--d', `${d.toFixed(1)}px`)
        lastD.current = d
      }
      if (Math.abs(tpx - lastT.current) > 0.05) {
        el.style.setProperty('--t', `${tpx.toFixed(2)}px`)
        lastT.current = tpx
      }
    }
  })

  return (
    <>
      <group ref={group} position={[x, y, 0]}>
        <mesh ref={mesh} renderOrder={order} material={material}>
          <planeGeometry args={[1, 1]} />
        </mesh>
      </group>
      <GatherBits center={group} order={order + 1} />
    </>
  )
}
