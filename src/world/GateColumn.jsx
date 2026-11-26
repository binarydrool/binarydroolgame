import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, CylinderGeometry } from 'three'
import config from '../game.config.js'
import { NOISE, WATER, WORLD_VERT, gatePulse, nearGate, useMaterial } from './shaders.js'

// THE GATE: the portal's glowing doorway, now a tall round column you can
// walk all the way around. Its clouds are the portal's recipe (gateSky in
// the portal): the painted clouds from the picture, stirred by three live
// noise layers (big slow billows, middle clouds, fine fast wisps). The
// column's edges, where it turns away from you, glow brighter with broken
// light drips running down, like the portal's inner edge. Where the orb sits
// inside, the clouds thin so its glow shows through. It fades into the water
// far above. Settings: config.world.gate (and config.world.orb)

// The painted gate in the picture (0..1, y up): its light, from the sand up to the top.
const P = config.opening.paint
const PAINT = { x0: P.gateLeft / 100, x1: P.gateRight / 100, y0: 1 - P.gateFoot / 100, y1: 0.985 }

const FRAG = /* glsl */ `
uniform sampler2D uImage;
uniform vec4 uPaint;      // the painted gate in the picture: x0, x1, y0, y1
uniform float uPaintH;    // meters of column one copy of the painted gate covers (up and down)
uniform float uPainted;
uniform float uTime;
uniform float uSwirl;
uniform float uGlow;
uniform float uRimK;
uniform float uDrips;
uniform float uTopFade;
uniform float uRadius;
uniform vec3 uBright;
uniform vec3 uGold;
uniform vec3 uDeep;
uniform vec4 uOrb;        // the orb: center xyz, radius
uniform float uThrough;
varying vec2 vUv;
varying vec3 vWorld;
varying vec3 vNormal;
${NOISE}
${WATER}
mat2 rot(float a) { float c = cos(a); float s = sin(a); return mat2(c, -s, s, c); }
float mirror(float x) { return 1.0 - abs(1.0 - mod(x, 2.0)); }

// The portal's cloud layers at point p (meters around, meters up, scaled).
// Returns the fresh cloud color; n = the wisps, body = the middle clouds' bulk.
vec3 clouds(vec2 p, float t, out float n, out float body, out vec2 r) {
  p = rot(uSwirl * 0.35 * sin(t * 0.054 + p.y * 0.3)) * p;
  vec2 pa = rot(t * 0.03) * p;
  vec2 q = vec2(fbmN(pa * 1.8 + vec2(0.0, -t * 0.07), Q_OCT), fbmN(pa * 1.8 + vec2(5.2, 1.3 - t * 0.06), Q_OCT));
  vec2 pm = rot(-t * 0.05) * p;
  r = vec2(fbmN(pm * 2.3 + 2.6 * q + vec2(1.7 + t * 0.16, 9.2), R_OCT), fbmN(pm * 2.3 + 2.6 * q + vec2(8.3 - t * 0.13, 2.8 + t * 0.05), R_OCT));
  vec2 pw = rot(t * 0.08) * p;
  n = fbmN(pw * 3.4 + 3.0 * r + vec2(-t * 0.28, t * 0.1), N_OCT);
  body = smoothstep(0.3, 0.75, r.x);
  vec3 fresh = mix(uDeep, uGold, smoothstep(0.28, 0.66, n));
  return mix(fresh, uBright, smoothstep(0.58, 0.88, n));
}

void main() {
  float y = vWorld.y;
  float t = uTime;
  float circ = 6.2832 * uRadius;
  // clouds are laid out in "gate widths" (2 x radius), like the painted gate
  float W = 2.0 * uRadius;
  vec2 p = vec2(vUv.x * circ, y) / W;
  float n, body; vec2 r;
  vec3 fresh = clouds(p, t, n, body, r);
  // the seam at the back: blend into the copy one turn around, so it never shows
  float seam = smoothstep(0.86, 1.0, vUv.x);
  if (seam > 0.0) {
    float n2, b2; vec2 r2;
    vec3 f2 = clouds(vec2((vUv.x - 1.0) * circ, y) / W, t, n2, b2, r2);
    fresh = mix(fresh, f2, seam); n = mix(n, n2, seam); body = mix(body, b2, seam); r = mix(r, r2, seam);
  }

  // the painted clouds, wrapped so the front looks just like the painting:
  // across = where this point is left-to-right as seen from the front (mirrored behind)
  vec2 dir = normalize(vWorld.xz);
  float across = 0.5 + 0.5 * dir.x;
  float up = mirror(max(y, 0.0) / uPaintH);
  vec2 stir = (r - 0.5) * 0.11;
  vec2 puv = vec2(mix(uPaint.x, uPaint.y, clamp(across + stir.x * 0.5, 0.0, 1.0)), mix(uPaint.z, uPaint.w, clamp(up + stir.y, 0.0, 1.0)));
  vec3 painted = texture2D(uImage, puv).rgb;
  vec3 col = mix(fresh * 0.85, painted * (0.6 + 0.5 * fresh), uPainted) * (0.82 + 0.32 * body) + fresh * 0.14 * smoothstep(0.45, 0.9, n);
  col *= uGlow * uPulse;

  // the edges, where the column turns away from you: brighter, with broken
  // light drips sliding down (the portal's inner edge, wrapped around)
  vec3 V = normalize(cameraPosition - vWorld);
  float facing = abs(dot(normalize(vNormal), V));
  float edge = pow(1.0 - facing, 3.0);
  float yd = y * 0.35 + uTime * 0.45;
  float cell = floor(yd);
  float u = fract(yd);
  float h = hash12(vec2(cell, floor(vUv.x * 40.0)));
  float drip = (1.0 - smoothstep(0.0, 0.35, u)) * step(0.55, h) * uDrips;
  float broken = 0.45 + 0.75 * vnoise(vec2(y * 1.3 - uTime * 0.6, vUv.x * 30.0));
  vec3 lc = mix(uGold, uBright, 0.75) * 2.0;
  col += lc * edge * uRimK * (broken + drip) * uPulse;
  // a bright glowing foot where it meets the sand
  col += lc * exp(-y * 1.2) * 0.6 * uPulse;

  // how solid it is: the dark pockets are thinner, and where the orb sits
  // inside, the clouds thin so its glow shows through
  float a = mix(0.86, 1.0, smoothstep(0.25, 0.75, n));
  vec3 ray = normalize(vWorld - cameraPosition);
  vec3 toOrb = uOrb.xyz - cameraPosition;
  float along = dot(toOrb, ray);
  float miss = length(toOrb - ray * along) / uOrb.w;
  float win = exp(-miss * miss * 0.9) * step(0.0, along);
  a *= 1.0 - uThrough * win * 0.75;
  col += mix(uGold, uBright, 0.5) * win * uThrough * 0.6 * uPulse;

  // it fades into the water far above
  a *= 1.0 - smoothstep(uTopFade * 0.35, uTopFade, y);
  col = applyFog(col, vWorld);
  gl_FragColor = vec4(col, a);
}
`

export default function GateColumn({ quality, water, image }) {
  const g = config.world.gate
  const o = config.world.orb
  const ref = useRef()
  const geometry = useMemo(() => {
    // thetaStart = PI: the texture's seam sits at the back, its middle faces the start
    const geo = new CylinderGeometry(g.radius, g.radius, g.height, quality.detail >= 2 ? 96 : 64, 24, true, Math.PI, Math.PI * 2)
    geo.translate(0, g.height / 2, 0)
    return geo
  }, [g.radius, g.height, quality.detail])
  useEffect(() => () => geometry.dispose(), [geometry])

  // one copy of the painted gate covers this many meters up: its shape in
  // the picture, a little shorter (0.8) because the column's front is nearer
  // to you than its edges, which set its painted width
  const paintH = useMemo(() => {
    const wPix = PAINT.x1 - PAINT.x0
    const hPix = PAINT.y1 - PAINT.y0
    return 2 * g.radius * (hPix / wPix) * 0.8
  }, [g.radius])

  const uniforms = useMemo(
    () => ({
      ...water,
      uImage: { value: image },
      uPaint: { value: [PAINT.x0, PAINT.x1, PAINT.y0, PAINT.y1] },
      uPaintH: { value: paintH },
      uPainted: { value: g.painted },
      uTime: { value: 0 },
      uSwirl: { value: g.swirl },
      uGlow: { value: g.glow },
      uRimK: { value: g.rim },
      uDrips: { value: g.drips },
      uTopFade: { value: g.topFade },
      uRadius: { value: g.radius },
      uBright: { value: new Color(g.colorBright) },
      uGold: { value: new Color(g.colorGold) },
      uDeep: { value: new Color(g.colorDeep) },
      uOrb: { value: [0, o.height, 0, o.size * 0.5] },
      uThrough: { value: o.throughCloud },
    }),
    [water, image, paintH, g, o],
  )
  const oct = quality.detail >= 2 ? [3, 3, 4] : quality.detail >= 1 ? [2, 2, 3] : [2, 1, 2]
  const material = useMaterial(
    {
      uniforms,
      vertexShader: WORLD_VERT,
      fragmentShader: FRAG,
      defines: { Q_OCT: oct[0], R_OCT: oct[1], N_OCT: oct[2] },
      transparent: true,
      depthWrite: true, // things behind the column (binary, bits) stay hidden behind it
    },
    [uniforms, quality.detail],
  )

  useFrame((state) => {
    const t = state.clock.elapsedTime
    uniforms.uTime.value = t * g.speed
    water.uPulse.value = gatePulse(t)
    // far out on the disc the fog hides it completely: skip it
    ref.current.visible = nearGate(state.camera, g.radius)
  })

  // drawn after the orb (which sits inside it), so the orb glows through
  return <mesh ref={ref} geometry={geometry} material={material} renderOrder={20} />
}
