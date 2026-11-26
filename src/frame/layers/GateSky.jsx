// LAYER: live, churning golden clouds inside the gate rectangle.
// It stirs the painted clouds from the picture (so the art stays yours) and
// mixes in fresh shader clouds on top. Settings: config.gateSky
// Three cloud layers, each moving its own way: big slow billows (turn one
// way and rise), middle clouds (turn the other way, drift sideways) and fine
// fast wisps on top. Speeds: bigSpeed, midSpeed, wispSpeed.
// Cost: Q_OCT*2 + R_OCT*2 + N_OCT noise lookups per pixel, the same budget
// as Run 2: 14 / 9 / 8 for high / medium / low quality.
// ONE gate: this plane is pinned to the painted gate (it never slides with
// the mouse, so the live and painted clouds never split apart) and runs from
// the sand up past the top of the picture (gateSky.top), so there's no top
// edge anywhere. Only the fresh clouds inside drift with the mouse
// (gateSky.depth, done in the shader). The painted bar across the gate's top
// is removed from the picture by npm run cutout (gateSky.paintOutTopBar).
// The opening (config.intro): the gold thread (its own thin strip, lit at
// the block and shooting up past the top of the screen and down to the
// sand), then the gate opening from the middle outward with the clouds
// pouring in and unfolding.
// Also draws the inner edge of the gate frame (config.gateEdges) inside the
// same shader, so it costs no extra draw call. It is never a continuous
// line: broken segments of light run down it and fade, brightness varies
// along its length, there are gaps and soft flickers, and brighter drips
// slide down and dissolve. Light leaking off the portal's edge, not a frame.
// It only shows once the opening has reached the frame (edgesOpen).
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending } from 'three'
import { usePortal, useLayer, color, gatePulse, introTime, beat, smooth, introLine, edgesOpen, verticalShift, liveGate, gateLightEdges, INTRO_DONE } from '../layout.js'
import { NOISE, useShader, VERT as LAYER_VERT } from '../glsl.js'

const FRAG = /* glsl */ `
uniform sampler2D uImage;
uniform vec4 uUvRect;
uniform vec4 uFrame;     // the painted frame inside this plane (x, y, w, h in this plane's 0..1)
uniform vec2 uPar;       // mouse parallax of the fresh clouds (gate heights)
uniform float uTime;
uniform vec3 uSpeeds;    // big, middle, wisps
uniform float uSwirl;
uniform float uStir;
uniform float uOpacity;
uniform float uGlow;
uniform float uAspect;
uniform float uEdge;
uniform float uOpen;     // 0 = shut, 1 = open (the opening)
uniform float uHalfW;    // how far it has opened from the middle (share of the gate's width)
uniform float uEdgeGlow; // glow on the edges of the opening while it opens
uniform vec3 uRim;       // inner frame edge: brightness (with breathing), half thickness, (unused)
uniform vec2 uRimIn;     // inner edge's inset from the gate box, left and right (shares of the gate's width): it sits on the gate's light (layout → gateLight)
uniform vec4 uRimK;      // inner edge: density (how much is lit), flicker, drips (how many), drip brightness
uniform float uRimT;     // inner edge clock (time x drip speed)
uniform vec3 uBright;
uniform vec3 uGold;
uniform vec3 uDeep;
varying vec2 vUv;
${NOISE}
vec2 toImage(vec2 local) { return uUvRect.xy + local * uUvRect.zw; }
mat2 rot(float a) { float c = cos(a); float s = sin(a); return mat2(c, -s, s, c); }
void main() {
  // fuv: position in the painted frame (0..1; above 1 = above the frame's top,
  // up to the top of the picture and past it)
  vec2 fuv = (vUv - uFrame.xy) / uFrame.zw;
  vec2 p = (fuv - 0.5) * vec2(uAspect, 1.0) - uPar;
  float t = uTime;
  // the opening: clouds pour in from the middle, unfolding as they come
  float unfold = 1.0 - uOpen;
  p = rot(unfold * 1.6 * uSwirl) * p * (1.0 + unfold * 1.2);
  // slow overall swirl, stronger in the middle
  p = rot(uSwirl * 0.35 * sin(t * 0.054) * (1.0 - smoothstep(0.0, 0.6, length(p)))) * p;

  float tb = t * uSpeeds.x;
  float tm = t * uSpeeds.y;
  float tw = t * uSpeeds.z;
  // 1. big slow billows: turn one way and rise
  vec2 pa = rot(tb * 0.03) * p;
  vec2 q = vec2(fbmN(pa * 1.8 + vec2(0.0, -tb * 0.07), Q_OCT), fbmN(pa * 1.8 + vec2(5.2, 1.3 - tb * 0.06), Q_OCT));
  // 2. middle clouds: turn the other way and drift sideways, carried by the billows
  vec2 pm = rot(-tm * 0.05) * p;
  vec2 r = vec2(fbmN(pm * 2.3 + 2.6 * q + vec2(1.7 + tm * 0.16, 9.2), R_OCT), fbmN(pm * 2.3 + 2.6 * q + vec2(8.3 - tm * 0.13, 2.8 + tm * 0.05), R_OCT));
  // 3. fine fast wisps on top
  vec2 pw = rot(tw * 0.08) * p;
  float n = fbmN(pw * 3.4 + 3.0 * r + vec2(-tw * 0.28, tw * 0.1), N_OCT);

  // the painted clouds get pushed around by the moving layers
  vec2 stir = (r - 0.5) * 0.11 * uStir;
  vec2 suv = clamp(fuv + stir * vec2(1.0 / uAspect, 1.0), vec2(0.0), vec2(1.0, 9.0));
  vec3 painted = texture2D(uImage, toImage(suv)).rgb;
  vec3 fresh = mix(uDeep, uGold, smoothstep(0.28, 0.66, n));
  fresh = mix(fresh, uBright, smoothstep(0.58, 0.88, n));
  float body = smoothstep(0.3, 0.75, r.x);   // the middle layer's bulk: lighter and darker masses
  vec3 col = painted * (0.6 + 0.5 * fresh) * (0.82 + 0.32 * body) + fresh * 0.14 * smoothstep(0.45, 0.9, n);
  col *= uGlow * (1.0 + 0.5 * unfold);

  // Wide, soft fade into the picture on both sides and at the sand, so no
  // box edge shows. No fade at the top: it runs out past the top of the
  // picture (only the last sliver, off screen, fades).
  float ex = max(uEdge, 0.001);    // fade width, as a share of the gate's width
  float ey = ex * uAspect * uFrame.w;   // the same width measured up and down (this plane's 0..1)
  float m = smoothstep(0.0, ex, vUv.x) * smoothstep(0.0, ex, 1.0 - vUv.x) * smoothstep(0.0, ey, vUv.y) * smoothstep(0.0, 0.02, 1.0 - vUv.y);
  m = m * m * (3.0 - 2.0 * m);
  float ax = abs(vUv.x - 0.5);
  float a = m * uOpacity * (1.0 - smoothstep(uHalfW - 0.05, uHalfW + 0.02, ax));

  // the glowing edges of the opening while it opens
  float lineA = 0.0;
  if (uEdgeGlow > 0.0) {
    float ends = smoothstep(0.0, 0.015, vUv.y) * (1.0 - smoothstep(0.98, 1.0, vUv.y));
    float hum = 0.72 + 0.28 * vnoise(vec2(vUv.y * 26.0 - t * 9.0, 3.0));
    float de = (ax - uHalfW) * uAspect;
    lineA += (exp(-de * de * 9000.0) + exp(-de * de * 900.0) * 0.35) * hum * uEdgeGlow * ends;
  }
  // the inner edge of the frame (both sides): broken, living light, all the
  // way up and out of the top of the picture.
  float rimIn = vUv.x < 0.5 ? uRimIn.x : uRimIn.y;
  float ed0 = (0.5 - ax - rimIn) / max(uRim.y, 0.0001);
  if (uRim.x > 0.0 && ed0 > -8.0 && ed0 < 16.0) {   // only pixels near the edge pay for it
    float side = step(0.5, vUv.x);
    float y = fuv.y;
    // a gentle sideways waver, so it's never ruler straight
    float wob = (vnoise(vec2(y * 9.0 + side * 13.0, uRimT * 0.15)) - 0.5) * uRim.y * 2.5;
    float ed = 0.5 - ax - rimIn + wob;           // distance inside the edge line (gate widths)
    float rd = ed / max(uRim.y, 0.0001);
    {
      float prof = exp(-rd * rd) + 0.22 * exp(-max(ed, 0.0) / (uRim.y * 7.0)) * step(0.0, ed);
      float dens = uRimK.x;
      // segments running down: two layers of cells scrolling down at their
      // own pace. Each cell may hold a segment (dens), brightest at its
      // leading (lower) end and fading up its tail. Some flicker softly.
      float L = 0.0;
      for (int k = 0; k < 2; k++) {
        float fk = float(k);
        float N = 6.0 + fk * 7.0;                   // cells per gate height
        float yc = y * N + uRimT * N * (0.1 + fk * 0.07) + side * 31.0 + fk * 17.0;
        float id = floor(yc);
        float u = fract(yc);                        // 0 = the cell's lower end
        float h = hash12(vec2(id, side * 7.0 + fk * 3.0));
        float h2 = hash12(vec2(id * 1.7 + 5.0, side + fk * 9.0));
        float present = smoothstep(0.0, 0.1, dens * (1.0 - fk * 0.2) - h);
        float len = 0.3 + 0.6 * h2;
        float seg = smoothstep(0.0, 0.07, u) * (1.0 - smoothstep(len * 0.45, len, u)) * mix(1.0, 0.35, clamp(u / len, 0.0, 1.0));
        float fl = 1.0 - uRimK.y * step(0.55, fract(h * 13.0)) * (0.5 + 0.5 * sin(uTime * (4.0 + 8.0 * h2) + h * 60.0));
        L += seg * present * fl * (1.0 - fk * 0.4) * (0.6 + 0.4 * h2);
      }
      // uneven brightness along its length
      L *= 0.35 + 0.85 * vnoise(vec2(y * 4.0 + uRimT * 0.4, side * 5.0 + uTime * 0.1));
      // glowing drips sliding down and dissolving
      float yd = y * 4.0 + uRimT * 1.3 + side * 11.0;
      float idd = floor(yd);
      float ud = fract(yd);
      float hd = hash12(vec2(idd, side + 21.0));
      float life = sin(3.14159 * fract(uTime * 0.22 * (0.6 + hd) + hd * 5.0));
      float bd = (ud - 0.05) / 0.035;
      float drip = (exp(-bd * bd) + 0.3 * (1.0 - smoothstep(0.02, 0.3, ud)) * step(0.0, ud - 0.05)) * step(hd, 0.3 * uRimK.z) * life * life;
      float rimV = smoothstep(0.0, 0.025, y) * (1.0 - smoothstep(0.97, 1.0, vUv.y));
      float open = 1.0 - smoothstep(uHalfW - 0.05, uHalfW + 0.02, ax);
      lineA += (prof * L + exp(-rd * rd * 0.45) * drip * uRimK.w) * rimV * open * uRim.x;
    }
  }
  vec3 lc = mix(uGold, uBright, 0.75) * 2.0;
  float A = clamp(a + lineA, 0.0, 1.0);
  gl_FragColor = vec4((col * a + lc * lineA) / max(A, 0.001), A);
}
`

export default function GateSky() {
  const { layout, lay, textures, timeScale, quality, intro, config, parallax } = usePortal()
  const { order, settings: s } = useLayer()
  const frame = layout.rect(lay.gate) // the painted frame
  const live = liveGate(lay, config) // the same, running up past the top of the picture
  const gate = layout.rect(live)

  const uniforms = useMemo(
    () => ({
      uImage: { value: textures.image },
      uUvRect: { value: [0, 0, 1, 1] },
      uFrame: { value: [0, 0, 1, 1] },
      uPar: { value: [0, 0] },
      uTime: { value: 0 },
      uSpeeds: { value: [1, 1, 1] },
      uSwirl: { value: 1 },
      uStir: { value: 1 },
      uOpacity: { value: 1 },
      uGlow: { value: 1 },
      uAspect: { value: 1 },
      uEdge: { value: 0.04 },
      uOpen: { value: 1 },
      uHalfW: { value: 1 },
      uEdgeGlow: { value: 0 },
      uRim: { value: [0, 0.002, 0] },
      uRimIn: { value: [0.007, 0.007] },
      uRimK: { value: [0.5, 0.4, 1, 1.4] },
      uRimT: { value: 0 },
      uBright: { value: color(s.colorBright) },
      uGold: { value: color(s.colorGold) },
      uDeep: { value: color(s.colorDeep) },
    }),
    [textures, s.colorBright, s.colorGold, s.colorDeep],
  )

  const oct = [[1, 2, 2], [1, 2, 3], [2, 3, 4]][quality.detail] ?? [2, 3, 4]
  const material = useShader({ uniforms, fragmentShader: FRAG, defines: { Q_OCT: oct[0], R_OCT: oct[1], N_OCT: oct[2] } })

  useFrame((state) => {
    const t = state.clock.elapsedTime * timeScale
    uniforms.uTime.value = t * s.speed
    uniforms.uSpeeds.value = [s.bigSpeed ?? 1, s.midSpeed ?? 1, s.wispSpeed ?? 1]
    uniforms.uSwirl.value = s.swirl
    uniforms.uStir.value = s.stir ?? 1
    uniforms.uOpacity.value = s.opacity
    uniforms.uGlow.value = s.glow * gatePulse(t, s.pulseSeconds, s.pulseAmount)
    uniforms.uAspect.value = frame.w / frame.h
    uniforms.uEdge.value = s.edgeSoftness / 100
    uniforms.uUvRect.value = layout.uvRect(lay.gate)
    uniforms.uFrame.value = [0, 0, 1, frame.h / gate.h]
    // the fresh clouds are far away: they drift with the mouse inside the
    // gate (sideways, and a little up and down); the gate itself stays put
    const depth = s.depth ?? 0.35
    const pk = config.parallax.on ? (config.parallax.amount / 100) * layout.W * depth : 0
    uniforms.uPar.value = [(parallax.current.x * pk) / frame.h, verticalShift(config, parallax, layout, depth) / frame.h]
    // the opening
    const ic = config.intro
    const it = introTime(intro, state.clock.elapsedTime)
    const open = smooth(beat(it, ic.open))
    uniforms.uOpen.value = open
    uniforms.uHalfW.value = -0.06 + 0.68 * open
    uniforms.uEdgeGlow.value = open > 0 && open < 1 ? Math.sin(open * Math.PI) * 1.1 : 0
    // inner frame edge: breathes with the gate (a little stronger than the
    // clouds); it appears only once the opening has reached the frame
    const e = config.gateEdges
    if (e && e.on !== false && (e.innerEdge ?? 0) > 0) {
      const pw = layout.W / gate.w // picture widths → gate widths
      const breath = Math.pow(gatePulse(t, s.pulseSeconds, s.pulseAmount), 2)
      uniforms.uRim.value = [e.innerEdge * breath * edgesOpen(it, ic), ((e.innerEdgeWidth ?? 0.12) / 200) * pw, 0]
      // it sits on the line where the gate's light ends (layout → gateLight), plus the inset
      const inset = e.innerEdgeInset ?? 0.2
      const L = gateLightEdges(lay)
      uniforms.uRimIn.value = [((Math.max(0, L.left - lay.gate.left) + inset) / 100) * pw, ((Math.max(0, lay.gate.right - L.right) + inset) / 100) * pw]
      uniforms.uRimK.value = [Math.min(0.95, e.innerEdgeDensity ?? 0.5), e.innerEdgeFlicker ?? 0.4, e.innerEdgeDrips ?? 1, e.innerEdgeDripBrightness ?? 1.4]
      uniforms.uRimT.value = t * (e.innerEdgeDripSpeed ?? 1)
    } else uniforms.uRim.value = [0, 0.002, 0]
  })

  return (
    <>
      <mesh position={[gate.x, gate.y, 0]} renderOrder={order} material={material}>
        <planeGeometry args={[gate.w, gate.h]} />
      </mesh>
      <IntroLine gate={frame} order={order + 1} colors={uniforms} />
    </>
  )
}

// The gold thread of the opening: a thin strip from the sand straight up
// past the top of the screen. It ignites at the orb's spot and
// shoots both ways at once, up and down, flickering and humming. It's drawn
// only until the gate has opened (then it hides: no cost afterwards).
const LINE_FRAG = /* glsl */ `
uniform float uTime;
uniform float uGrow;     // how far it has reached (0..1: both ends arrive together)
uniform float uGlow;     // brightness (flicker included)
uniform vec3 uSize;      // strip width, height, and where the block is (up from the sand), in gate heights
uniform vec3 uColor;
varying vec2 vUv;
${NOISE}
void main() {
  float dx = (vUv.x - 0.5) * uSize.x;            // across, in gate heights
  float y = vUv.y * uSize.y;                     // up from the sand, in gate heights
  float o = uSize.z;                             // the block: where it starts
  float upY = o + uGrow * (uSize.y - o);         // the upper tip
  float dnY = o - uGrow * o;                     // the lower tip
  float reach = (1.0 - smoothstep(upY - 0.04, upY, y)) * smoothstep(dnY, dnY + 0.04, y);
  float foot = smoothstep(0.0, 0.015, y);
  float hum = 0.72 + 0.28 * vnoise(vec2(y * 26.0 - uTime * 9.0, 3.0));
  float live = 1.0 - step(0.999, uGrow);
  float tu = (y - upY) / 0.02;
  float td = (y - dnY) / 0.02;
  float tip = (exp(-tu * tu) + exp(-td * td)) * live;
  float glow = exp(-dx * dx * 1200.0);
  float a = (exp(-dx * dx * 40000.0) + glow * 0.45 + tip * glow * 1.5) * reach * hum * foot * uGlow;
  gl_FragColor = vec4(uColor * a, 1.0);
}
`

function IntroLine({ gate, order, colors }) {
  const { layout, lay, intro, config, timeScale } = usePortal()
  const ref = useRef()
  // from the sand (the gate's foot) to well above the top of the picture
  const [, yTop] = layout.pt(50, -30)
  const yFoot = gate.y - gate.h / 2
  const h = yTop - yFoot
  const w = gate.h * 0.16
  const x = layout.pt((lay.gate.left + lay.gate.right) / 2, 50)[0]
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uGrow: { value: 0 },
      uGlow: { value: 0 },
      uSize: { value: [0.16, 1, 0.5] },
      uColor: { value: colors.uGold.value.clone().lerp(colors.uBright.value, 0.75).multiplyScalar(2) },
    }),
    [colors],
  )
  const material = useShader({ uniforms, fragmentShader: LINE_FRAG, blending: AdditiveBlending })
  useFrame((state) => {
    const it = introTime(intro, state.clock.elapsedTime)
    const line = introLine(it, config.intro)
    const on = it < INTRO_DONE && line.glow > 0.001
    ref.current.visible = on
    if (!on) return
    uniforms.uTime.value = state.clock.elapsedTime * timeScale
    uniforms.uGrow.value = line.grow
    uniforms.uGlow.value = line.glow
    uniforms.uSize.value = [w / gate.h, h / gate.h, (layout.pt(50, lay.orb.y)[1] - yFoot) / gate.h]
  })
  return (
    <mesh ref={ref} position={[x, yFoot + h / 2, 0]} renderOrder={order} material={material} visible={false}>
      <planeGeometry args={[w, h]} />
    </mesh>
  )
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [
  ...[[1, 2, 2], [1, 2, 3], [2, 3, 4]].map((o) => ({ name: `frame gate sky ${o}`, vertexShader: LAYER_VERT, fragmentShader: FRAG, defines: { Q_OCT: o[0], R_OCT: o[1], N_OCT: o[2] } })),
  { name: 'frame gate lines', vertexShader: LAYER_VERT, fragmentShader: LINE_FRAG },
]
