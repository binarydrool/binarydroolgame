// ═══════════════════════════════════════════════════════════════════════
//  GAME SETTINGS — every look and feel number lives in this file.
//
//  How to read this file:
//   • Text after  //  is a note for humans. The computer ignores it.
//   • Change the number or word after a colon, save, run  npm run local.
//   • Distances in the 3D world are in METERS. The player's eyes are 1.7 m up.
//   • Positions in the painting are PERCENTAGES OF THE PICTURE, measured from
//     its top-left corner: x 0 = left edge, x 100 = right edge, y 0 = top.
//   • Speeds: 1 = normal, 2 = twice as fast, 0.5 = half speed, 0 = frozen.
//   • Colors are hex codes like '#ffcc66'. Keep the quote marks.
//   • true = on, false = off.
//  The design itself: GAME_DESIGN.md. The portal's own guide (for the
//  painted frame's knobs below): artifacts/PORTAL_GUIDE.md.
// ═══════════════════════════════════════════════════════════════════════

// The underwater palette, shared by the world (same as the portal's colors).
const SEA_DEEP = '#02141d' // the darkest water, far away
const SEA_FOG = '#06303d' // the fog color: what distance fades into
const GOLD = '#ffd27a' // the gate's warm gold

const config = {
  // ── THE OPENING: the painted frame, then the glide into his eyes ──────
  opening: {
    hint: 'click him', // the soft words near the man
    hintAt: { x: 57.5, y: 70 }, // where the hint sits (percent of the picture)
    hintDelay: 1.2, // seconds after the painting shows before the hint fades in
    glideSeconds: 2.5, // how long the glide into his eyes takes
    glideCurve: 2.2, // how it eases: 1 = steady, 2 = gentle start and landing, 3 = slower start and longer landing
    endPitch: 10, // where you look at the end of the glide (degrees; + = a little up toward the gate)
    endFov: 68, // the camera's field of view once you are him (degrees, up and down)
    // The melt: the painting opens from the man outward (a soft round hole)
    // and fades, showing the live world behind it. Shares of the glide (0 to 1).
    melt: {
      center: { x: 49.6, y: 74 }, // where the hole starts (percent of the picture): on the man
      start: 0, // when the hole starts opening
      end: 0.8, // when it has opened past every corner
      feather: 0.22, // how soft its edge is (share of the screen's diagonal)
      fadeFrom: 0.35, // the whole painting also fades out from here...
      fadeTo: 0.9, // ...to here
    },
    // Where things are in the painting, so the 3D world lines up with it
    // when the glide starts (measured on the 1254 px painting).
    paint: {
      gateLeft: 36.9, // where the gate's light ends, left (percent of width)
      gateRight: 61.7, // ...and right
      gateFoot: 83, // where the gate meets the sand (percent of height)
      soles: 86.9, // where his soles meet the sand
      eyes: { x: 49.6, y: 62.6 }, // the middle of his head (his eyes, seen from behind)
    },
    // The man's click area follows his real shape (the cutout picture).
    clickAlpha: 0.3, // how solid a pixel of him must be to count (0 to 1)
    clickPadding: 0.4, // extra grab room around his edges (percent of the picture width)
    hoverGlow: 0.7, // how much brighter his rim light gets when the mouse is over him
  },

  // ── THE PLAYER ───────────────────────────────────────────────────────
  player: {
    eyeHeight: 1.7, // meters
    startDistance: 10, // how far from the gate's center you start (meters); the glide ends here
    walkSpeed: 3.2, // meters per second
    runSpeed: 6.5, // with Shift held
    acceleration: 10, // how quickly you get up to speed and stop (bigger = snappier)
    mouseSensitivity: 0.0022, // radians of turn per pixel of mouse movement
    maxPitch: 80, // how far up or down you can look (degrees)
    gateClearance: 0.7, // how close you can get to the gate column's surface (meters)
  },

  // ── THE WORLD (Milestone 1: the area around the Gate) ─────────────────
  world: {
    radius: 38, // the invisible wall: how far from the gate you can walk (meters, about one ring out)
    wallSoftness: 2, // the last meters before the wall slow you down gently

    fog: {
      color: SEA_FOG, // what distance fades into
      density: 0.045, // thicker = things fade sooner (0.03 = clear water, 0.07 = murky)
      gateGlow: 0.55, // how much the gate's gold tints the fog around it
    },

    // The water above and around: a soft gradient behind everything.
    water: {
      top: '#0d5462', // looking straight up (light from the surface)
      horizon: SEA_FOG, // straight ahead
      bottom: SEA_DEEP, // looking down past the sand
    },

    sand: {
      size: 260, // how far the sand reaches (meters across; well past the wall, so fog hides its end)
      color: '#8a7f63', // dry sand color
      darkColor: '#2c2b25', // the dark sand in the troughs
      rippleHeight: 0.07, // how tall the ripples are (meters)
      rippleSize: 1.6, // meters between ripples
      dunes: 0.35, // the slow rolling mounds (meters tall)
      caustics: 0.75, // the moving light patterns on the sand (0 = none, 1 = strong)
      causticsSpeed: 1, // how fast they wobble
      causticsSize: 3.2, // meters across one light cell
      causticsColor: '#ffe2a0', // warm sunlight
      gateLight: 1.3, // the gate's gold light pooled on the sand around it
      gateLightReach: 9, // how far that pool reaches (meters)
    },

    gate: {
      radius: 3, // the column's radius (meters); you walk around it
      height: 90, // how tall it is (it disappears into the water far above)
      colorBright: '#fff1c4', // cloud highlights (same as the portal)
      colorGold: '#f2b84b', // main cloud gold
      colorDeep: '#3d4a5c', // the darker cloud pockets
      glow: 1.15, // overall brightness
      speed: 1, // how fast the clouds churn
      swirl: 1, // how much the clouds twist
      painted: 0.75, // how much of the painted clouds from the picture show through (0 = all live clouds)
      pulseSeconds: 6, // the gate breathes brighter and dimmer every N seconds (shared with the orb and the sand glow)
      pulseAmount: 0.18, // how much it breathes
      rim: 1.4, // the bright edge light where the column turns away from you
      drips: 1, // glowing drips sliding down its edges (0 = none)
      topFade: 45, // the column fades into the water this far up (meters)
    },

    orb: {
      height: 8.2, // how high the orb floats inside the column (meters; about where it sat in the painting)
      size: 1.6, // its diameter (meters)
      color: GOLD, // glow color
      coreColor: '#fffaf0', // the white-hot middle
      glow: 1.3, // brightness
      throughCloud: 0.7, // how much of it shows through the column's clouds (0 = hidden, 1 = fully)
      floatAmount: 0.25, // how far it bobs (meters)
      floatSeconds: 5, // one bob takes this long
    },

    // The binary falling near the gate, like the portal's pillars.
    binary: {
      columns: 70, // columns around the gate (fewer on lower quality)
      innerGap: 0.35, // the closest column to the gate's surface (meters)
      spread: 5, // how far out from the surface they reach (meters)
      cluster: 0.55, // crowd toward the gate: 0 = evenly spread, 0.9 = tightly packed at the gate
      digitSize: 0.34, // digit height (meters); each column varies around it
      height: 26, // how tall a column is (meters, its top fades out)
      speed: 1, // how fast the digits fall
      color: '#ffc861', // digit color (same as the portal)
      headColor: '#fff6d8', // the bright leading digits
      glow: 1.25, // brightness
      density: 0.75, // how full the columns are (0 to 1)
      flicker: 0.35, // how often digits flip
      trailLength: 3, // digits behind each bright head before the trail is gone
      heads: 3, // bright heads running down each column at once
    },

    // Floating bits drifting in the water: gold motes, faint specks and little 0s and 1s.
    bits: {
      motes: 500, // gold and pale specks around you (fewer on lower quality)
      digits: 160, // small floating 0s and 1s
      range: 22, // they fill a box this big around you (meters), so there are always some near
      speed: 1, // drift speed
      size: 1, // size multiplier
      goldColor: GOLD,
      speckColor: '#9fd8e6',
      digitColor: '#ffd98a',
      brightness: 1,
    },

    // Light shafts from the surface, done cheaply with soft glowing planes.
    rays: {
      count: 14, // how many shafts
      strength: 0.16, // brightness (0 to 1)
      color: '#7fd6e0', // sea-glass blue (same as the portal)
      width: 3.5, // meters across at the top
      speed: 1, // how fast they sway and fade
    },

    // A faint hint of the dome high above the world.
    dome: {
      radius: 160, // meters
      color: '#5fb8c8', // the faint lines
      strength: 0.08, // how visible (0 = hidden)
      lines: 16, // meridians around the dome
    },

    // The final pass: glow on bright things, darker corners, a little grain.
    finish: {
      bloom: 0.75, // glow bleeding from bright things (0 = none, 2 = dreamy)
      bloomThreshold: 0.62, // only things brighter than this glow (0 to 1)
      bloomSoftness: 0.3,
      vignette: 0.55, // darker corners (0 = none, 1 = heavy)
      grain: 0.035, // film grain (0 = none)
    },
  },

  // ── PERFORMANCE ─────────────────────────────────────────────────────
  performance: {
    maxFps: 30, // frames per second, at most (60 = smoother, hotter)
    maxPixelRatio: 1.5, // sharpness cap on retina screens (1 = fastest, 2 = sharpest)
    effectsResolution: 0.5, // the glow (bloom) is worked out at this fraction of the screen size
    quality: 'auto', // 'auto' = start high and step down by itself if frames drop. Or force 'high', 'medium', 'low'
    autoDropBelowFps: 24, // auto steps down a level when the frame rate stays under this...
    autoDropAfterSeconds: 2, // ...for this long (it never steps back up in the same visit)
    fpsMeterKey: 'f', // press to show or hide the frame rate meter (?perf in the address shows the full one)
    minWidth: 900, // below this window size a "make the window bigger" note shows (and nothing draws)
    minHeight: 600,
  },

  // What each quality level does.
  //  pixelRatio: sharpness. bloom: glow on/off. bloomLevels: glow softness.
  //  detail: shader detail (2 = full, 1 = lighter, 0 = lightest).
  //  binary, bits, particles, columns, edges: share of those counts.
  //  sand: how finely the sand is cut into triangles (its ripples).
  qualityLevels: {
    high: { pixelRatio: 1.5, bloom: true, bloomLevels: 5, detail: 2, binary: 1, bits: 1, sand: 200, particles: 1, columns: 1, edges: 1 },
    medium: { pixelRatio: 1.25, bloom: true, bloomLevels: 4, detail: 1, binary: 0.65, bits: 0.55, sand: 140, particles: 0.5, columns: 0.65, edges: 0.6 },
    low: { pixelRatio: 1, bloom: false, bloomLevels: 3, detail: 0, binary: 0.4, bits: 0.3, sand: 90, particles: 0.2, columns: 0.4, edges: 0.35 },
  },

  // ── THE PAINTED FRAME (the portal's finished look) ────────────────────
  // These are the portal's own knobs, copied from artifacts/src/portal/
  // portal.config.js (the opening and the orb's words are left out: the
  // game's frame starts finished). Full notes: artifacts/PORTAL_GUIDE.md.
  frame: {
    imageAspect: 1, // the painting is square (1254 × 1254)
    layout: {
      focus: { x: 50, y: 60 }, // the spot that stays in view when the screen crops the picture
      gate: { left: 36.2, top: 17.8, right: 62.9, bottom: 83 }, // the glowing doorway
      gateLight: { left: 36.9, right: 61.7 }, // where the gate's light really ends
      orb: { x: 49.6, y: 49 }, // the orb's center
      binaryLeft: { left: 26.5, top: -6, right: 36.4, bottom: 84 }, // the strips of falling 0s and 1s
      binaryRight: { left: 62.6, top: -6, right: 72.6, bottom: 84 },
      figure: { left: 44, top: 60, right: 55, bottom: 87.5 }, // a box around the man
      seafloorTop: 80, // where the sand starts
    },
    scene: {
      on: true,
      raysDepth: 0.35, // the light rays slide with the mouse by this much
      rays: true,
      raysStrength: 0.35,
      raysSpeed: 1,
      raysColor: '#7fd6e0',
      caustics: true,
      causticsStrength: 0.45,
      causticsSpeed: 1,
      causticsColor: '#ffe2a0',
    },
    gateSky: {
      on: true,
      depth: 0.35, // the fresh clouds drift with the mouse by this much
      top: -4, // the live gate runs up past the top of the picture
      speed: 1,
      bigSpeed: 1,
      midSpeed: 1,
      wispSpeed: 1,
      swirl: 1,
      stir: 1, // how far the painted clouds get pushed around
      opacity: 0.85,
      colorBright: '#fff1c4',
      colorGold: '#f2b84b',
      colorDeep: '#3d4a5c',
      glow: 1,
      pulseSeconds: 6,
      pulseAmount: 0.18,
      edgeSoftness: 16,
    },
    gateEdges: {
      on: true,
      depth: 0.1,
      color: '#ffc861',
      hotColor: '#fff6d8',
      binaryCount: 16,
      binaryBand: 1.8,
      binaryInside: 0.5,
      digitMin: 0.45,
      digitMax: 1.1,
      binarySpeed: 1.3,
      binaryBrightness: 1.1,
      binaryDensity: 0.8,
      binaryHeads: 4,
      drips: 12,
      dripSpeed: 1,
      dripLength: 8,
      sparks: 10,
      sparkSpeed: 1,
      glow: 1,
      waterGlow: 0.6,
      innerEdge: 0.9,
      innerEdgeWidth: 0.12,
      innerEdgeInset: 0.2,
      innerEdgeDensity: 0.5,
      innerEdgeDripSpeed: 1,
      innerEdgeDrips: 1,
      innerEdgeDripBrightness: 1.4,
      innerEdgeFlicker: 0.4,
    },
    binaryColumns: {
      on: true,
      speed: 1,
      speedVariety: 1,
      density: 0.75,
      color: '#ffc861',
      headColor: '#fff6d8',
      glow: 1.3,
      flicker: 0.35,
      opacity: 0.9,
      bottomFade: 10,
      trailLength: 3,
      restBrightness: 0,
      heads: 3,
      cluster: 0.45,
      pops: { on: true, count: 70, sizeMin: 0.7, sizeMax: 1.8, brightnessMin: 0.25, brightnessMax: 1.3, lifetime: 1.8, rise: 1.2, falloff: 5 },
      rows: {
        back: { count: 24, digitSize: 0.8, brightness: 0.42, blur: 1.2, depth: 0.1, speed: 0.65, reach: 7, lift: 5 },
        middle: { count: 13, digitSize: 1.3, brightness: 0.8, blur: 0.4, depth: 0.25, speed: 0.85, reach: 3, lift: 2.5 },
        front: { count: 5, digitSize: 2.5, brightness: 1.5, blur: 0, depth: 0.45, speed: 1.1, reach: 0, lift: 0 },
      },
    },
    orb: {
      on: true,
      smallSize: 5, // the orb's width (percent of the picture width)
      color: GOLD,
      coreColor: '#fffaf0',
      glow: 1,
      floatAmount: 0.6,
      floatSeconds: 5,
    },
    figure: {
      on: true,
      rimColor: '#ffd98a', // the gate light on his edges
      rimStrength: 1.1,
      rimWidth: 2.5,
      pulse: true,
      shadow: 0.5,
    },
    sparkles: {
      on: true,
      depth: 0.65,
      goldCount: 220,
      speckCount: 420,
      farCount: 60,
      speed: 1,
      size: 1,
      goldColor: GOLD,
      speckColor: '#9fd8e6',
      brightness: 1,
    },
    finish: {
      on: true,
      bloom: 0.7,
      bloomThreshold: 0.7,
      bloomSoftness: 0.3,
      haze: 0.22,
      hazeColor: '#0b3a48',
      vignette: 0.55,
      grain: 0.035,
    },
    parallax: {
      on: true,
      amount: 1.6, // how far layers slide with the mouse (percent of the picture). The painting and the man never move
      vertical: 0.35,
      smoothing: 0.06,
    },
  },
}

export default config
