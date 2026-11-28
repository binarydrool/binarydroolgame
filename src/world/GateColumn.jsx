import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, CylinderGeometry, Vector2 } from 'three'
import config from '../game.config.js'
import { CLOUDS, NOISE, WATER, WORLD_VERT, gatePulse, nearGate, useMaterial } from './shaders.js'
import { BAND_UNIFORMS, bandsShowing } from './GateBands.jsx'
import { columnOctaves } from './gateLod.js'

// THE GATE: the portal's glowing doorway, now a tall round column you can
// walk all the way around. Its clouds are the portal's recipe (gateSky in
// the portal): the painted clouds from the picture, stirred by three live
// noise layers (big slow billows, middle clouds, fine fast wisps). The
// column's edges, where it turns away from you, glow brighter with broken
// light drips running down, like the portal's inner edge. Where the orb sits
// inside, the clouds thin so its glow shows through. It fades into the water
// far above. Run 9: a little more see-through (a column of light and
// water), with random drips of light running down its whole surface on top
// of the edge drips. Settings: config.world.gate (and config.world.orb)
// (Run 18) THE RINGS' BANDS are drawn here, as light inside the column's
// own clouds (no shell round it: GateBands.jsx only fades them in): a lit
// band is a soft warm glow with soft top and bottom edges, a dark one a
// faint thin outline; the processor's flashed bytes the same, low down.
// THE SPEED PASS: the clouds' octaves follow how much of the screen the
// column fills (gateLod.js: fewer the nearer you stand, fractional so
// nothing pops) and the quality (uniforms only: no recompile), and a pixel
// deep in the fog skips the clouds altogether.

// The part of the painted gate used on the column (0..1, y up): only the
// cloud body (config.world.gate.paintCrop), never the gate's bright edges,
// the water surface and light streaks above it, or the sand at its foot.
const C = config.world.gate.paintCrop
const PAINT = { x0: C.left / 100, x1: C.right / 100, y0: 1 - C.bottom / 100, y1: 1 - C.top / 100 }

const FRAG = /* glsl */ `
uniform sampler2D uImage;
uniform vec4 uPaint;      // the painted clouds in the picture: x0, x1, y0, y1
uniform float uPaintH;    // meters of column the painted clouds cover (up from the sand)
uniform float uPainted;
uniform float uPaintBlur;
uniform vec2 uFadeUp;
uniform vec2 uFadeSide;
uniform float uTime;
uniform float uSwirl;
uniform float uGlow;
uniform float uRimK;
uniform float uDrips;
uniform float uLanes;
uniform float uDripSpeed;
uniform vec2 uTopFade;    // (Run 16) it fades into the water between these heights (meters)
uniform float uRadius;
uniform vec3 uBright;
uniform vec3 uGold;
uniform vec3 uDeep;
uniform vec4 uOrb;        // the orb: center xyz, radius
uniform float uThrough;
uniform float uThroughSoft;
uniform vec3 uOct;        // cloud layers (octaves) for the three noise layers (by quality)
uniform vec2 uOpacity;    // how solid: its thin pockets, its thick clouds (Run 9: a little see-through)
uniform vec4 uRain;       // random light drips: lanes round it, share lit at once, fewest and most runs per 300 s
uniform vec4 uRain2;      // ...where they start (m up), their tail (m), how bright, how thin (share of a lane)
uniform float uClock;     // seconds (wraps by whole 300 s loops)
// (Run 18) the rings' bands and the processor's flashed byte (GateBands.jsx BAND_UNIFORMS)
uniform float uBits[32];
uniform vec2 uRings[4];
uniform float uRise[4];
uniform vec3 uBandColor;
uniform vec4 uBandK;      // a lit band's brightness, a dark band's outline, the fog they see, their soft edges
uniform vec4 uBandLine;   // the outline's width, how much the clouds show in a lit band, how solid it makes the column
uniform vec4 uFlash;      // (Run 19) the flashed byte: its top pulse's middle (m), between pulses (m), how bright
uniform float uFlashBits[8];
uniform vec4 uFlashK;     // (Run 19) a pulse's soft height (m, its falloff), a dark bit's share, where the train fades in and out (m)
// (Run 19) THE RAY OF LIGHT: far away the column reads as one tall ray (its own light: a dark bit), a lit bit a brighter, warmer stretch of it
uniform vec3 uRayColor;
uniform vec4 uRay;        // its light, how solid it makes the column, the seam between bits near and far (how much dimmer)
uniform vec4 uRay2;       // it shows from this far (m), fully from this far, the seam fades from near to far between these (m)
uniform vec4 uRay3;       // how much brighter its core than its sides (a power of the facing), how much the seam dims the clouds near
varying vec2 vUv;
varying vec3 vWorld;
varying vec3 vNormal;
${NOISE}
${WATER}
${CLOUDS}
// value noise that repeats every 'per' cells along y (so it wraps around the column seamlessly)
float vnoiseWrap(vec2 p, float per) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float y0 = mod(i.y, per);
  float y1 = mod(i.y + 1.0, per);
  return mix(mix(hash12(vec2(i.x, y0)), hash12(vec2(i.x + 1.0, y0)), u.x),
             mix(hash12(vec2(i.x, y1)), hash12(vec2(i.x + 1.0, y1)), u.x), u.y);
}

// The portal's cloud layers at point p (meters around, meters up, scaled).
// Returns the fresh cloud color; n = the wisps, body = the middle clouds' bulk.
vec3 clouds(vec2 p, float t, out float n, out float body, out vec2 r) {
  n = cloudLayers(p, t, uSwirl, uOct, body, r);
  vec3 fresh = mix(uDeep, uGold, smoothstep(0.28, 0.66, n));
  return mix(fresh, uBright, smoothstep(0.58, 0.88, n));
}

// (Run 19) A ring's bit b (0 its top .. 7), 0 past its ends.
float bitAt(int i, int b) {
  return (b < 0 || b > 7) ? 0.0 : uBits[i * 8 + b];
}
// (Run 19) THE BANDS AS A RAY OF LIGHT. x: how lit here (0 dark .. 1 lit,
// each bit fading into the next over uBandK.w of a band's height), y: the
// very faint thin seam between bits (and at a byte's ends: you count 8),
// never thinner than a pixel and a bit. (Each times its ring's rise.)
vec2 bands(float y) {
  vec2 k = vec2(0.0);
  float fy = fwidth(y);
  float s = uBandK.w * 0.5;
  for (int i = 0; i < 4; i++) {
    vec2 g = uRings[i];
    if (uRise[i] <= 0.0 || y < g.x - 1.0 || y > g.y + 1.0) continue;
    float h = (g.y - g.x) / 8.0;
    float u = (g.y - y) / h; // 0 at the top: the byte's first bit
    float b = floor(u);
    float f = u - b;
    int bi = int(b);
    float v = bitAt(i, bi);
    if (f > 1.0 - s) v = mix(v, bitAt(i, bi + 1), smoothstep(1.0 - s, 1.0 + s, f));
    else if (f < s) v = mix(bitAt(i, bi - 1), v, smoothstep(-s, s, f));
    float w = max(uBandLine.x, fy * 1.2 / h);
    float seam = (u > -w && u < 8.0 + w) ? 1.0 - smoothstep(0.0, w, min(f, 1.0 - f)) : 0.0;
    k.x += v * uRise[i];
    k.y = max(k.y, seam * uRise[i]);
  }
  return k;
}
// (Run 19) THE FLASHED BYTE: 8 soft pulses of light in a short train,
// rising up the column (the top one the high bit), each a glow with a soft
// vertical falloff (never a hard edged ring); a dark bit a faint pulse, so
// you count 8. The train brightens in and fades out at both ends.
float flashes(float y) {
  if (uFlash.z <= 0.0) return 0.0;
  float sg = uFlashK.x;
  if (y > uFlash.x + 3.0 * sg || y < uFlash.x - 7.0 * uFlash.y - 3.0 * sg) return 0.0;
  float k = 0.0;
  for (int j = 0; j < 8; j++) {
    float d = (y - (uFlash.x - float(j) * uFlash.y)) / sg;
    k += exp(-d * d) * mix(uFlashK.y, 1.0, uFlashBits[j]);
  }
  float ends = smoothstep(uFlashK.z, uFlashK.z + 1.2, y) * (1.0 - smoothstep(uFlashK.w - 2.5, uFlashK.w, y));
  return k * ends * uFlash.z;
}

void main() {
  float y = vWorld.y;
  float t = uTime;
  float circ = 6.2832 * uRadius;
  float camD = length(vWorld - cameraPosition);
  float deep = fogAmount(camD); // (Run 18) deep in the fog the clouds are never seen: skip them
  // clouds are laid out in "gate widths" (2 x radius), like the painted gate
  float W = 2.0 * uRadius;
  vec2 p = vec2(vUv.x * circ, y) / W;
  float n = 0.5;
  float body = 0.5;
  vec2 r = vec2(0.5);
  vec3 fresh = mix(uDeep, uGold, 0.5);
  if (deep < 0.995) fresh = clouds(p, t, n, body, r);
  // the seam at the back: blend into the copy one turn around, so it never shows
  float seam = smoothstep(0.86, 1.0, vUv.x);
  if (seam > 0.0 && deep < 0.995) {
    float n2, b2; vec2 r2;
    vec3 f2 = clouds(vec2((vUv.x - 1.0) * circ, y) / W, t, n2, b2, r2);
    fresh = mix(fresh, f2, seam); n = mix(n, n2, seam); body = mix(body, b2, seam); r = mix(r, r2, seam);
  }

  // the painted clouds, on the front (and, mirrored, the back), so the
  // front looks just like the painting. They fade into the live clouds
  // toward the sides and on the way up, long before any edge of the
  // crop, so there is no stretched, mirrored or clamped strip anywhere.
  vec2 dir = normalize(vWorld.xz);
  float across = 0.5 + 0.5 * dir.x;
  float up = max(y, 0.0) / uPaintH;
  float keep = (1.0 - smoothstep(uFadeUp.x, uFadeUp.y, up)) * (1.0 - smoothstep(uFadeSide.x, uFadeSide.y, abs(dir.x))) * step(deep, 0.995);
  vec3 painted = fresh;
  if (keep > 0.0) {
    vec2 stir = (r - 0.5) * 0.06;
    vec2 puv = vec2(mix(uPaint.x, uPaint.y, clamp(across + stir.x, 0.02, 0.98)), mix(uPaint.z, uPaint.w, clamp(up + stir.y, 0.0, 0.98)));
    painted = texture2D(uImage, puv, uPaintBlur).rgb;   // softened: no JPEG blocks, no sharp bits
  }
  float pk = uPainted * keep;
  vec3 col = mix(fresh * 0.85, painted * (0.6 + 0.5 * fresh), pk) * (0.82 + 0.32 * body) + fresh * 0.14 * smoothstep(0.45, 0.9, n);
  col *= uGlow * uPulse;

  // the edges, where the column turns away from you: brighter, with soft
  // light drips sliding down (the portal's inner edge, wrapped around).
  // Each drip is a thin soft streak in its own lane: no hard corners.
  vec3 V = normalize(cameraPosition - vWorld);
  float facing = abs(dot(normalize(vNormal), V));
  float edge = pow(1.0 - facing, 3.0);
  float lane = vUv.x * uLanes;
  float li = floor(lane);
  float h = hash12(vec2(li, 3.7));
  float across2 = (fract(lane) - 0.5) * 4.0;
  float yd = y * 0.35 + uTime * uDripSpeed * (0.8 + 0.4 * h) + h * 17.0;
  float u = fract(yd);
  float drip = smoothstep(0.0, 0.05, u) * exp(-u * 7.0) * exp(-across2 * across2) * smoothstep(0.45, 0.75, h) * uDrips * 1.6;
  // (Run 18) the broken edge light's noise only where there is edge light (most of the column faces you)
  float broken = edge * uRimK > 0.004 ? 0.45 + 0.75 * vnoiseWrap(vec2(y * 1.3 - uTime * 0.6, vUv.x * 30.0), 30.0) : 1.0;
  vec3 lc = mix(uGold, uBright, 0.75) * 2.0;
  col += lc * edge * uRimK * (broken + drip) * uPulse;
  // a bright glowing foot where it meets the sand
  col += lc * exp(-y * 1.2) * 0.6 * uPulse;

  // RANDOM DRIPS OF LIGHT running down its whole surface (Run 9): many thin
  // lanes; each lane's speed and start come from a seeded hash (a whole
  // number of runs per 300 s, so it repeats exactly on the clock's loop),
  // and each run is lit or dark by another hash: they look random, cost a
  // few hashes, and nothing is stored.
  float rl = vUv.x * uRain.x;
  float ri = floor(rl);
  float rh1 = hash12(vec2(ri, 11.3));
  float rh2 = hash12(vec2(ri, 27.1));
  float runs = floor(mix(uRain.z, uRain.w, rh1));
  float rrun = uClock * runs / 300.0 + rh2;
  float rp = fract(rrun);
  float rlit = step(hash12(vec2(ri, floor(rrun) + 3.7)), uRain.y);
  float headY = uRain2.x * (1.0 - rp);
  float above = y - headY;
  float trail = above >= 0.0 ? exp(-above / uRain2.y) : exp(-above * above * 40.0);
  float racross = (fract(rl) - 0.5) / max(uRain2.w, 0.01);
  float rdrip = trail * exp(-racross * racross * 4.0) * rlit * smoothstep(0.0, 0.08, rp) * (1.0 - smoothstep(0.85, 1.0, rp));
  col += mix(uGold, uBright, 0.85) * rdrip * uRain2.z * (0.85 + 0.15 * uPulse);

  // how solid it is: the dark pockets are thinner, and where the orb sits
  // inside, the clouds thin softly so its glow shows through
  float a = mix(uOpacity.x, uOpacity.y, smoothstep(0.25, 0.75, n));
  a = max(a, min(1.0, rdrip * 0.8));
  vec3 ray = normalize(vWorld - cameraPosition);
  vec3 toOrb = uOrb.xyz - cameraPosition;
  float along = dot(toOrb, ray);
  float miss = length(toOrb - ray * along) / uOrb.w;
  float win = exp(-miss * miss * uThroughSoft) * step(0.0, along);
  a *= 1.0 - uThrough * win * 0.7;
  col += mix(uGold, uBright, 0.5) * win * uThrough * 0.45 * uPulse;

  // (Run 19) the rings' bands as ONE RAY OF LIGHT: far away the column is a
  // tall ray (its own light; a dark bit is just that), a lit bit a brighter,
  // warmer stretch of it, each bit fading into the next, a very faint thin
  // seam between them (it fades with distance, never a dark ring). Near you
  // the clouds are the column's own light and a lit bit glows in them. The
  // processor's flashes: soft pulses rising. All see little of the fog.
  vec2 bk = bands(y);
  float fl = flashes(y);
  float on = clamp(uRise[0] + uRise[1] + uRise[2] + uRise[3], 0.0, 1.0);
  float show = smoothstep(uRay2.x, uRay2.y, camD) * on;
  vec3 bandL = vec3(0.0);
  if (show + bk.x + bk.y + fl > 0.0) {
    float core = pow(max(facing, 0.0), uRay3.x);
    float inCloud = mix(1.0, 0.55 + 0.9 * smoothstep(0.25, 0.8, n), uBandLine.y);
    float seamK = mix(uRay.z, uRay.w, smoothstep(uRay2.z, uRay2.w, camD)) * bk.y;
    float bd = uFogDensity * uBandK.z * camD;
    bandL = (uRayColor * uRay.x * show + uBandColor * (bk.x * uBandK.x * inCloud)) * core * (1.0 - seamK) * exp(-bd * bd);
    bandL += uBandColor * fl * uBandK.x * (0.35 + 0.65 * core) * exp(-bd * bd);
    col *= 1.0 - uRay3.y * bk.y * (1.0 - show); // near: the seam a faint line in the clouds too
    a = mix(a, 1.0, min(1.0, show * uRay.y + min(1.0, bk.x) * uBandLine.z + fl * 0.5));
  }

  // it fades into the water far above
  a *= 1.0 - smoothstep(uTopFade.x, uTopFade.y, y);
  col = applyFog(col, vWorld) + bandL;
  gl_FragColor = vec4(col, a);
}
`

export default function GateColumn({ quality, water, image }) {
  const g = config.world.gate
  const o = config.world.orb
  const ref = useRef()
  // (Run 29) its sides fixed at the starting quality: a quality step never rebuilds or re-uploads it mid-game
  const sides = useRef(quality.detail >= 2 ? 96 : 64).current
  const geometry = useMemo(() => {
    // thetaStart = PI: the texture's seam sits at the back, its middle faces the start
    const geo = new CylinderGeometry(g.radius, g.radius, g.height, sides, 24, true, Math.PI, Math.PI * 2)
    geo.translate(0, g.height / 2, 0)
    return geo
  }, [g.radius, g.height, sides])
  useEffect(() => () => geometry.dispose(), [geometry])

  // the painted clouds cover this many meters up: their shape in the
  // picture (as wide as the column), a little shorter (0.8) because the
  // column's front is nearer to you than its edges, which set its width
  const paintH = useMemo(() => {
    const wPix = PAINT.x1 - PAINT.x0
    const hPix = PAINT.y1 - PAINT.y0
    return 2 * g.radius * (hPix / wPix) * 0.8
  }, [g.radius])

  const uniforms = useMemo(
    () => ({
      ...water,
      ...BAND_UNIFORMS,
      uImage: { value: image },
      uPaint: { value: [PAINT.x0, PAINT.x1, PAINT.y0, PAINT.y1] },
      uPaintH: { value: paintH },
      uPainted: { value: g.painted },
      uPaintBlur: { value: g.paintBlur },
      uFadeUp: { value: g.paintFadeUp },
      uFadeSide: { value: g.paintFadeSide },
      uLanes: { value: Math.max(1, Math.round(g.dripLanes)) },
      uDripSpeed: { value: g.dripSpeed },
      uThroughSoft: { value: o.throughSoftness },
      uOct: { value: [2, 2, 3] },
      uTime: { value: 0 },
      uSwirl: { value: g.swirl },
      uGlow: { value: g.glow },
      uRimK: { value: g.rim },
      uDrips: { value: g.drips },
      uTopFade: { value: new Vector2(g.topFade[0], g.topFade[1]) },
      uRadius: { value: g.radius },
      uBright: { value: new Color(g.colorBright) },
      uGold: { value: new Color(g.colorGold) },
      uDeep: { value: new Color(g.colorDeep) },
      uOrb: { value: [0, o.height, 0, o.size * 0.5] },
      uOpacity: { value: g.opacity },
      uRain: { value: [g.rain.lanes, g.rain.share, g.rain.runsMin, g.rain.runsMax] },
      uRain2: { value: [g.rain.top, g.rain.tail, g.rain.strength, g.rain.width] },
      uClock: { value: 0 },
      uThrough: { value: o.throughCloud },
    }),
    [water, image, paintH, g, o],
  )
  // the quality only changes uniforms (never the shader), so a ladder step never recompiles;
  // (Run 18) the frame thins the octaves further the more of the screen the column fills
  const lod = useMemo(() => ({ base: new Float32Array(3), out: new Float32Array(3), d: 0.5 }), [])
  const O = g.octaves
  lod.base.set(quality.detail >= 2 ? O.high : quality.detail >= 1 ? O.medium : O.low) // (Run 21: config.world.gate.octaves)
  uniforms.uOct.value = lod.out
  const material = useMaterial(
    {
      uniforms,
      vertexShader: WORLD_VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: true, // things behind the column (binary, bits) stay hidden behind it
    },
    [uniforms],
  )

  useFrame((state) => {
    const t = state.clock.elapsedTime
    uniforms.uTime.value = t * g.speed
    uniforms.uClock.value = t
    water.uPulse.value = gatePulse(t)
    lod.d = Math.hypot(state.camera.position.x, state.camera.position.z) - g.radius
    columnOctaves(lod)
    // far out on the disc the fog hides it completely: skip it (Run 18: unless its bands show: they read across the disc)
    ref.current.visible = nearGate(state.camera, g.radius) || bandsShowing()
  })

  // drawn after the orb (which sits inside it), so the orb glows through
  return <mesh ref={ref} geometry={geometry} material={material} renderOrder={20} />
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [{ name: 'gate column', vertexShader: WORLD_VERT, fragmentShader: FRAG }]
