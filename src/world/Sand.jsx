import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, PlaneGeometry, Vector4 } from 'three'
import config from '../game.config.js'
import { DISC } from '../sectors/geometry.js'
import { NOISE, WATER, useMaterial } from './shaders.js'

// THE SEA FLOOR: a sheet of sand that travels with you (snapped to its own
// grid, so the mounds never swim), with slow rolling mounds (moved in the
// vertex shader) and fine ripples (shaded per pixel), soft moving caustic
// light, and the gate's gold light pooled around its foot.
// The disc is drawn into it: faint glowing seams along the ring circles and
// the 8 slice lines (like the UN map's lines), and each sector's look by its
// state (sectorLooks below): locked = darker and quieter, solved 1 = gold,
// solved 0 = cool blue, new = a gold pulse. Settings: config.world.sand and
// config.world.sectors. The sector math matches src/sectors/geometry.js.

// The caustic pattern loops when its time grows by 48π; this rate makes
// that exactly 300 s (the clock's wrap step, loop.js), so the wrap never shows.
const CAUSTIC_RATE = (48 * Math.PI) / 300
const N_SECTORS = DISC.rings * DISC.slices + 1
const num = (v) => Number(v).toFixed(4)

const VERT = /* glsl */ `
uniform float uDunes;
varying vec3 vWorld;
${NOISE}
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  // the slow rolling mounds, flattened right at the gate's foot so the column stands cleanly
  float r = length(wp.xz);
  float dunes = (fbmN(wp.xz * 0.045, 3) - 0.5) * 2.0 * uDunes;
  wp.y += dunes * smoothstep(${config.world.gate.radius.toFixed(2)}, ${(config.world.gate.radius + 2.5).toFixed(2)}, r);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

const FRAG = /* glsl */ `
#define GATE_R ${num(DISC.gateR)}
#define RING_W ${num(DISC.ringW)}
#define RINGS ${num(DISC.rings)}
#define SLICES ${num(DISC.slices)}
#define EDGE ${num(DISC.edge)}
#define SLICE_A ${num(DISC.sliceAngle)}
uniform float uTime;
uniform float uClock;
uniform vec4 uSeam[${N_SECTORS}];   // per sector: seam color (rgb), pulses (w)
uniform vec4 uFloor[${N_SECTORS}];  // per sector: floor glow (rgb), locked quiet (w)
uniform vec3 uPlainSeam;
uniform float uSeamWidth;
uniform float uSeamHalo;
uniform float uSeamReach;
uniform float uLockedDark;
uniform float uLockedCaustics;
uniform float uEdgeDark;
uniform float uPulseW;
uniform float uRipple;
uniform float uRippleSize;
uniform vec3 uSand;
uniform vec3 uDark;
uniform float uCaustics;
uniform float uCausticSize;
uniform vec3 uCausticColor;
uniform vec3 uGateColor;
uniform float uGateLight;
uniform float uGateReach;
uniform float uGateR;
varying vec3 vWorld;
${NOISE}
${WATER}
#define TAU 6.28318530718
// the portal's caustic (the classic tileable water caustic)
float caustic(vec2 uv, float time) {
  vec2 p = mod(uv * TAU, TAU) - 250.0;
  vec2 i = p;
  float c = 1.0;
  float inten = 0.005;
  for (int n = 0; n < ITER; n++) {
    float t = time * (1.0 - (3.5 / float(n + 1)));
    i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + t) / inten), p.y / (cos(i.y + t) / inten)));
  }
  c /= float(ITER);
  c = 1.17 - pow(c, 1.4);
  return pow(abs(c), 8.0);
}
// the fine ripples: long wavy ridges whose direction drifts across the floor
// (worked out per pixel, so they stay crisp near you and never shimmer far away)
float ripple(vec2 p) {
  float warp = fbmN(p * 0.12 + 3.0, 2) * 6.0;
  float r = sin(dot(p, vec2(0.83, 0.56)) * (6.2832 / uRippleSize) + warp);
  r = 1.0 - abs(r);                       // sharper crests, rounder troughs
  return (r - 0.5) * uRipple * (0.6 + 0.4 * vnoise(p * 0.2));
}
void main() {
  // the mounds' slope, from how the surface changes across the screen
  vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  if (n.y < 0.0) n = -n;
  float dist = length(vWorld - cameraPosition);
  vec2 p = vWorld.xz;
  // tilt it by the ripples (fading them out with distance)
  float rk = (1.0 - smoothstep(14.0, 40.0, dist)) * smoothstep(${config.world.gate.radius.toFixed(2)}, ${(config.world.gate.radius + 2.5).toFixed(2)}, length(p));
  if (rk > 0.0) {
    float e = 0.04;
    float h0 = ripple(p);
    vec2 grad = vec2(ripple(p + vec2(e, 0.0)) - h0, ripple(p + vec2(0.0, e)) - h0) / e;
    n = normalize(n + vec3(-grad.x, 0.0, -grad.y) * rk * 1.6);
  }

  // which sector this is (the same math as sectors/geometry.js): bearing
  // clockwise from north (−z), rings counted from the edge in
  float rr = length(p);
  float bearing = atan(p.x, -p.y);
  if (bearing < 0.0) bearing += TAU;
  int idx = -1;
  if (rr < GATE_R) idx = ${N_SECTORS - 1};
  else if (rr < EDGE) {
    float ring = RINGS - min(RINGS - 1.0, floor((rr - GATE_R) / RING_W));
    float slice = mod(floor(mod(bearing + SLICE_A * 0.5, TAU) / SLICE_A), SLICES);
    idx = int((ring - 1.0) * SLICES + slice);
  }
  vec4 seamC = idx >= 0 ? uSeam[idx] : vec4(uPlainSeam, 0.0);
  vec4 floorC = idx >= 0 ? uFloor[idx] : vec4(0.0, 0.0, 0.0, 1.0);
  float quiet = floorC.w;
  float pulse = mix(1.0, 0.3 + 0.7 * (0.5 + 0.5 * sin(uClock * uPulseW)), seamC.w);

  // sand: brighter on the ridges, a fine grain, darker patches
  float grain = hash12(floor(p * 60.0)) * 0.18 + vnoise(p * 7.0) * 0.12;
  float patches = smoothstep(0.25, 0.8, fbmN(p * 0.09 + 11.0, 2));
  vec3 base = mix(uDark, uSand, clamp(0.25 + 0.5 * patches + grain, 0.0, 1.0));
  // light from the surface above: ridges facing up are lit, slopes are shaded
  float sky = clamp(dot(n, normalize(vec3(0.25, 1.0, 0.35))), 0.0, 1.0);
  vec3 col = base * (0.10 + 0.30 * sky * sky);
  // locked sectors (and the sand past the edge) are darker
  float dark = idx >= 0 ? uLockedDark * quiet : uEdgeDark;
  col *= 1.0 - dark;

  // the moving caustic light (quieter in locked sectors)
  float t = uTime * ${num(CAUSTIC_RATE)} + 23.0;
  vec2 cuv = p / uCausticSize;
#if CAUSTIC_LAYERS > 1
  float c = caustic(cuv * 0.55, t) * 0.65 + caustic(cuv * 0.9 + 3.1, t * 0.8) * 0.45;
#else
  float c = caustic(cuv * 0.55, t);
#endif
  float near = 1.0 - smoothstep(8.0, 30.0, dist);          // far away it would only shimmer
  float calm = mix(1.0, uLockedCaustics, idx >= 0 ? quiet : 1.0);
  col += uCausticColor * clamp(c, 0.0, 1.5) * uCaustics * calm * (0.15 + 0.85 * sky) * 0.35 * near;

  // the sector's soft floor glow (solved, new, open)
  col += floorC.rgb * pulse * (0.75 + 0.25 * sky) * (0.8 + 0.4 * patches);

  // the seams: ring circles and slice lines, a fine line and a soft halo,
  // fading out with distance from you (only worked out when near)
  float px = max(length(fwidth(p)), 1e-4); // meters per pixel here (outside the branch: derivatives need every pixel)
  if (dist < uSeamReach) {
    float dS = 1e4;
    if (rr > GATE_R - RING_W * 0.5 && rr < EDGE + RING_W * 0.5) {
      float k = clamp(floor((rr - GATE_R) / RING_W + 0.5), 0.0, RINGS);
      dS = abs(rr - (GATE_R + k * RING_W));
    }
    if (rr > GATE_R && rr < EDGE) {
      float a = mod(bearing + SLICE_A * 0.5, SLICE_A);
      dS = min(dS, rr * sin(min(a, SLICE_A - a)));
    }
    float hw = max(uSeamWidth * 0.5, px * 0.7);
    float core = (1.0 - smoothstep(hw - px * 0.5, hw + px * 0.5, dS)) * min(1.0, uSeamWidth * 0.5 / hw);
    float halo = exp(-dS / uSeamHalo) * 0.3;
    float seamK = (core + halo) * (1.0 - smoothstep(uSeamReach * 0.55, uSeamReach, dist));
    col += seamC.rgb * pulse * seamK;
  }

  // the gate's light pooled on the sand: brightest at its foot, catching the
  // ripple faces turned toward it
  float r = rr;
  vec3 toGate = normalize(vec3(-p.x, 2.5, -p.y));
  float face = clamp(dot(n, toGate), 0.0, 1.0);
  float pool = exp(-(r - uGateR) / max(0.5, uGateReach)) * uGateLight * uPulse;
  float sparkle = smoothstep(0.82, 1.0, hash12(floor(p * 25.0) + floor(uTime * 2.0))) * exp(-(r - uGateR) * 0.4);
  col += uGateColor * pool * (0.25 + 0.9 * face) * base * 2.2;
  col += uGateColor * sparkle * 0.5 * uPulse;
  col += uGateColor * exp(-(r - uGateR) * 1.6) * 0.5 * uPulse;   // the bright seam where the column meets the sand

  gl_FragColor = vec4(applyFog(col, vWorld), 1.0);
}
`

// Each sector's look, as the shader's two per-sector colors.
export function sectorLooks(sectors) {
  const L = config.world.sectors
  const col = (hex, k) => new Color(hex).multiplyScalar(k)
  const plain = col(L.seamColor, L.seamStrength)
  const seam = []
  const floor = []
  for (const s of [...sectors].sort((a, b) => a.id - b.id)) {
    let sc = plain
    let fc = new Color(0, 0, 0)
    let pulses = 0
    let quiet = 0
    if (s.ring === 0) {
      // the Gate area: plain seams, no extra glow (it has its own gold light)
    } else if (s.state === 'locked') quiet = 1
    else if (s.state === 'solved') {
      const c = s.bit ? L.oneColor : L.zeroColor
      sc = col(c, L.seamSolved)
      fc = col(c, L.floorSolved)
    } else if (s.state === 'new') {
      sc = col(L.oneColor, L.seamNew)
      fc = col(L.oneColor, L.floorNew)
      pulses = 1
    } else if (s.state === 'open') {
      sc = col(L.openColor, L.seamOpen)
      fc = col(L.openColor, L.floorOpen)
    }
    seam.push(new Vector4(sc.r, sc.g, sc.b, pulses))
    floor.push(new Vector4(fc.r, fc.g, fc.b, quiet))
  }
  return { seam, floor, plain }
}

export default function Sand({ quality, water, sectors }) {
  const s = config.world.sand
  const g = config.world.gate
  const L = config.world.sectors
  const ref = useRef()
  const cell = s.size / quality.sand
  const geometry = useMemo(() => {
    const geo = new PlaneGeometry(s.size, s.size, quality.sand, quality.sand)
    geo.rotateX(-Math.PI / 2)
    return geo
  }, [s.size, quality.sand])
  useEffect(() => () => geometry.dispose(), [geometry])

  const uniforms = useMemo(
    () => ({
      ...water,
      uTime: { value: 0 },
      uClock: { value: 0 },
      uRipple: { value: s.rippleHeight },
      uRippleSize: { value: s.rippleSize },
      uDunes: { value: s.dunes },
      uSand: { value: new Color(s.color) },
      uDark: { value: new Color(s.darkColor) },
      uCaustics: { value: s.caustics },
      uCausticSize: { value: s.causticsSize },
      uCausticColor: { value: new Color(s.causticsColor) },
      uGateColor: { value: new Color(g.colorGold) },
      uGateLight: { value: s.gateLight },
      uGateReach: { value: s.gateLightReach },
      uGateR: { value: g.radius },
      uSeam: { value: [] },
      uFloor: { value: [] },
      uPlainSeam: { value: new Color() },
      uSeamWidth: { value: L.seamWidth },
      uSeamHalo: { value: L.seamHalo },
      uSeamReach: { value: L.seamReach },
      uLockedDark: { value: L.lockedDark },
      uLockedCaustics: { value: L.lockedCaustics },
      uEdgeDark: { value: L.edgeDark },
      uPulseW: { value: (Math.PI * 2) / Math.max(0.1, L.newPulseSeconds) },
    }),
    [water, s, g, L],
  )
  // the sector looks (they change when sectors change state)
  useMemo(() => {
    const looks = sectorLooks(sectors)
    uniforms.uSeam.value = looks.seam
    uniforms.uFloor.value = looks.floor
    uniforms.uPlainSeam.value.copy(looks.plain)
  }, [uniforms, sectors])

  const material = useMaterial(
    { uniforms, vertexShader: VERT, fragmentShader: FRAG, defines: { ITER: quality.detail >= 2 ? 4 : 3, CAUSTIC_LAYERS: quality.detail >= 1 ? 2 : 1 } },
    [uniforms, quality.detail],
  )
  useFrame((state) => {
    const t = state.clock.elapsedTime
    uniforms.uTime.value = t * s.causticsSpeed
    uniforms.uClock.value = t
    // follow the camera, one grid cell at a time
    const c = state.camera.position
    ref.current.position.set(Math.round(c.x / cell) * cell, 0, Math.round(c.z / cell) * cell)
  })
  return <mesh ref={ref} geometry={geometry} material={material} renderOrder={0} frustumCulled={false} />
}
