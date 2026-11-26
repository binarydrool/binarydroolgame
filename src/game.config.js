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
  // ── THE OPENING: black, the live painting fades in, then the glide ────
  // The page starts black while every shader is built under it. Once the
  // painting and the 3D world are both ready, the live painting fades in;
  // a moment later the camera glides forward and up into the man's eyes
  // (first person) as the painting melts into the 3D world. The 3D man
  // stands where the painted man stands and dissolves as the camera reaches him.
  opening: {
    fadeInSeconds: 0.9, // the live painting fades in from black over this long
    autoStartDelay: 0.6, // seconds after the fade in, the glide starts on its own (a click or any key starts it sooner)
    glideSeconds: 2.8, // how long the glide into his eyes takes
    glideCurve: 2.2, // how it eases: 1 = steady, 2 = gentle start and landing, 3 = slower start and longer landing
    endPitch: 4, // where you look when the glide ends (degrees; + = a little up toward the Gate)
    manFadeFrom: 0.55, // the 3D man starts to dissolve at this share of the glide...
    manFadeTo: 0.85, // ...and is gone by here (the camera is in his eyes at 1)
    endFov: 68, // the camera's field of view in the world (degrees, up and down)
    // The melt: the painting opens from the man outward (a very soft round
    // hole) and fades, showing the live world behind it. Shares of the glide (0 to 1).
    melt: {
      center: { x: 49.6, y: 74 }, // where the hole starts (percent of the picture): on the man
      start: 0.05, // when the hole starts opening
      end: 0.9, // when it has opened past every corner
      feather: 0.45, // how soft its edge is (share of the screen's diagonal; bigger = a softer, gentler change)
      fadeFrom: 0.15, // the whole painting also fades out from here...
      fadeTo: 0.95, // ...to here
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
  },

  // ── THE PLAYER ───────────────────────────────────────────────────────
  player: {
    eyeHeight: 1.7, // meters
    startDistance: 10, // how far from the gate's center you start (meters); the glide ends here
    walkSpeed: 3.2, // meters per second
    jogSpeed: 4.8, // with Shift held: a light jog (a faster Run is a power up, from Run 5)
    acceleration: 10, // how quickly you get up to speed and stop (bigger = snappier)
    mouseSensitivity: 0.0022, // radians of turn per pixel of mouse movement
    maxPitch: 80, // how far up or down you can look (degrees)
    startPitch: 4, // where you look when you land or jump (degrees; + = a little up)
    gateClearance: 0.7, // how close you can get to the gate column's surface (meters)
  },

  // ── YOUR MAN (only in the opening) ──────────────────────────────────
  // Quaternius's CC0 "Animated Human" (public/models/man.glb, made by
  // tools/build-man.mjs), dressed like the painting. Colors are his clothes.
  // The game is first person: he stands where the painted man stands and
  // dissolves as the glide reaches his eyes; after landing he is not drawn
  // and his bones are not moved (kept so he can come back later).
  man: {
    model: 'models/man.glb', // the file in public/
    hoodie: '#2a2b2e', // dark hoodie
    hood: '#26272a', // its hood, up: soft dark fabric framing his face, draping onto his shoulders and upper back
    hoodInside: '#0c0c0d', // inside the hood (seen around his face): dark
    hoodRim: 0.4, // how much of the Gate's rim light the hood's outer edge gets (0 to 1; never the inside or the face opening)
    pants: '#3b3a33', // dark cargo pants
    boots: '#211d18', // dark boots (the feet and the bottom of the shins)
    skin: '#8c6c58', // face and hands
    light: 1.1, // how much of the water's light from above he catches (0 = black)
    gateLight: 1.6, // the Gate's gold light on him...
    gateReach: 22, // ...fading over this many meters from the column...
    gateFar: 0.12, // ...to this much, anywhere on the disc
    rim: 1.3, // the Gate's light wrapping his edges (the painting's rim light)
    rimColor: '#ffd98a',
    badgeColor: '#e6eef0', // the thin glowing pentagon in a circle on his back
    badgeGlow: 1.5, // how bright it glows
    badgeHeight: 1.33, // its middle, this high above his soles (meters)
    badgeRadius: 0.075, // the circle's radius (meters)
    badgeLine: 0.006, // its lines' width (meters)
    walkStride: 1.79, // the Walk clip's speed at 1x (meters per second; measured by tools/build-man.mjs, so feet don't slide)
    runStride: 6.15, // the Run clip's speed at 1x
    blendSpeed: 8, // how quickly idle, walk and run blend into each other
  },

  // ── THE WORLD: the whole disc ────────────────────────────────────────
  world: {
    // The disc, shaped like the UN emblem map: the Gate area in the middle,
    // then 4 rings of 8 slices. Ring 4 is next to the Gate, Ring 1 is the
    // outer edge. Slice 1 sits straight ahead of where you land (north) and
    // the slices go clockwise as seen from the dome.
    disc: {
      gateRadius: 40, // the Gate area (sector 33) reaches this far from the center (meters)
      ringWidth: 45, // how wide each ring is (meters); 40 + 4 × 45 = the edge at 220 m
      rings: 4, // rings around the Gate (each one is a byte: L, O, V, E)
      slices: 8, // slices in each ring (each one is a bit)
    },
    wallInset: 1, // the invisible wall stands this far inside the disc's edge (meters)
    wallSoftness: 2, // the last meters before the wall slow you down gently

    // The sector borders and how each sector looks by its state
    // (locked, new, open, solved). Colors are added light on the sand.
    sectors: {
      seamWidth: 0.07, // the glowing seam line in the sand (meters wide)
      seamHalo: 0.9, // the soft glow around a seam (meters)
      seamColor: '#9fd8e6', // a locked or plain seam: faint sea-glass, like the UN map's lines
      seamStrength: 0.22, // how bright a plain seam is (0 = hidden)
      seamReach: 34, // seams fade out by this distance from you (meters); the fog finishes the job
      lockedDark: 0.22, // locked sectors are this much darker (0 = same as the Gate area, 1 = black)
      lockedCaustics: 0.55, // ...and their moving light is this strong (1 = normal): dark and quiet
      oneColor: GOLD, // a solved 1 bit glows gold
      zeroColor: '#6f9fd0', // a solved 0 bit glows a cool dim blue
      openColor: '#e8d9b0', // open (unlocked, not solved yet): a pale steady glow
      seamSolved: 0.9, // how bright a solved sector's seams are
      floorSolved: 0.07, // the soft glow over a solved sector's floor
      floorNew: 0.09, // the floor glow of a new sector at the top of its pulse
      seamNew: 1.1, // the seams of a new sector at the top of its pulse
      floorOpen: 0.035, // the floor glow of an open sector
      seamOpen: 0.5, // the seams of an open sector
      newPulseSeconds: 2.4, // one pulse of a new sector takes this long
      edgeDark: 0.35, // the sand past the disc's edge is this much darker
    },

    fog: {
      color: SEA_FOG, // what distance fades into
      density: 0.036, // thicker = things fade sooner (0.03 = clear water, 0.07 = murky). Run 3: 20% thinner than 0.045
      gateGlow: 0.55, // how much the gate's gold tints the fog around it
    },

    // A faint glow over the horizon in the Gate's direction, seen from
    // anywhere on the disc (so you can always find the center). Part of the
    // water color itself, so fogged things along that line glow the same.
    horizonGlow: {
      color: '#f2b84b', // warm gold, like the Gate
      strength: 0.09, // how bright at its middle (0 = off; it's added light)
      width: 7, // how wide it looks (meters at the Gate, so it narrows as you walk away)
      height: 0.35, // how high it reaches above the horizon (0 to 1: share of straight up)
      fadeFrom: 30, // it starts showing this far from the Gate's center (meters)...
      fadeTo: 60, // ...and is fully there from here (nearer, you see the real Gate)
    },

    // The water above and around: a soft gradient behind everything.
    water: {
      top: '#0d5462', // looking straight up (light from the surface)
      horizon: SEA_FOG, // straight ahead
      bottom: SEA_DEEP, // looking down past the sand
    },

    sand: {
      size: 200, // the sand is a square this big (meters) that travels with you, so the fog always hides its end
      color: '#8a7f63', // dry sand color
      darkColor: '#2c2b25', // the dark sand in the troughs
      rippleHeight: 0.07, // how tall the ripples are (meters)
      rippleSize: 1.6, // meters between ripples
      dunes: 0.35, // the slow rolling mounds (meters tall)
      dunesFrom: 13, // the sand is flat out to this far from the Gate's center (meters; where you land it matches the painting)...
      dunesTo: 26, // ...and the mounds are full height from here
      padRadius: 8.5, // every puzzle site (a sector's middle) sits on a flat sand pad this wide (meters, from its middle)...
      padEase: 7, // ...and the mounds ease back to full height over this many meters around it
      padRipples: 0.45, // the pad's sand is softer: this share of the ripples (0 = smooth, 1 = like everywhere)
      caustics: 0.75, // the moving light patterns on the sand (0 = none, 1 = strong)
      causticsSharpness: 6, // how thin the caustic lines are up close (8 = very thin; lower = softer, calmer)
      causticsSoftFar: 2.5, // ...and far away, where thin lines would flicker (they soften toward this)
      causticsReach: 30, // caustics fade out by this distance (meters)
      grain: 0.12, // a soft fine grain in the sand (0 = none); it fades out before it could flicker
      sparkle: 0.45, // soft gold glints near the Gate (0 = none)
      sparkleSize: 0.035, // a glint's radius (meters)
      sparkleCount: 0.07, // share of little sand cells that hold a glint (0 to 1: few)
      sparkleReach: 7, // glints fade out by this distance from you (meters)
      rippleReach: 40, // ripples fade out by this distance (meters), and sooner when a pixel is too coarse for them
      causticsSpeed: 1, // how fast they wobble (at 1 their pattern loops every 300 s, so the long-run time wrap never shows)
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
      // Which part of the painting's gate is used on the column (percent of
      // the picture): only the cloud body, never the gate's bright edges,
      // the water surface and light streaks at its top, or the sand at its foot.
      paintCrop: { left: 39, right: 59.6, top: 11, bottom: 79 },
      paintBlur: 1.6, // the painted clouds are softened this much (mip levels: 0 = sharp; 1.5 = smooth, no JPEG blocks)
      paintFadeUp: [0.55, 0.92], // the painted clouds fade into live clouds between these shares of their height
      paintFadeSide: [0.62, 0.95], // ...and toward the column's sides (share of the way from the front to the side)
      pulseSeconds: 6, // the gate breathes brighter and dimmer every N seconds (shared with the orb and the sand glow)
      pulseAmount: 0.18, // how much it breathes
      rim: 1.4, // the bright edge light where the column turns away from you
      drips: 1, // glowing drips sliding down its edges (0 = none)
      dripLanes: 40, // how many drip lanes go around the column
      dripSpeed: 0.45, // how fast they slide down
      topFade: 45, // the column fades into the water this far up (meters)
    },

    orb: {
      height: 8.2, // how high the orb floats inside the column (meters; about where it sat in the painting)
      size: 1.6, // its diameter (meters)
      color: GOLD, // glow color
      coreColor: '#fffaf0', // the white-hot middle
      glow: 1.3, // brightness
      throughCloud: 0.7, // how much of it shows through the column's clouds (0 = hidden, 1 = fully)
      throughSoftness: 0.45, // how softly that window fades out (smaller = wider, softer)
      ring: 0.6, // the bright ring at the orb's edge (Run 2 was 1.1)
      ringSharpness: 8, // how thin that ring is (Run 2 was 18: a hard line)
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
      count: 22, // how many shafts (in the square around you, see range)
      strength: 0.16, // brightness (0 to 1)
      color: '#7fd6e0', // sea-glass blue (same as the portal)
      width: 3.5, // meters across at the top
      speed: 1, // how fast they sway and fade
      range: 70, // they stand in a square this big around you (meters) and wrap around it, so you meet them anywhere on the disc
    },

    // A faint hint of the dome high above the world. It is centered on the
    // Gate and closes over the whole disc.
    dome: {
      radius: 250, // meters (a bit past the disc's edge)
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
  // Frames come from requestAnimationFrame, on the display's own beat. On a
  // 60 Hz screen every refresh is drawn; on 120 Hz (ProMotion) every other
  // one, so frames stay evenly spaced. The auto quality ladder: 60 fps at
  // high → medium → low, and only then low at 30 fps.
  performance: {
    targetFps: 60, // frames per second while things run well (never more)
    fallbackFps: 30, // the last step of the ladder: low quality at this rate (still evenly paced)
    maxOverTarget: 0.05, // a screen may be drawn up to this share above the target (0.05: a 61 Hz screen still draws every refresh). Faster screens draw every 2nd or 3rd refresh, so 75 Hz → 37.5 fps, 144 Hz → 48 fps. Raise to 0.3 to let 75 Hz draw every refresh
    // The screen's refresh rate is measured from the frames (loop.js) and
    // snapped to one of these real rates (Hz). It changes only on strong,
    // steady evidence, and never to a rate faster than the frames really arrive.
    screenRates: [48, 50, 60, 72, 75, 90, 100, 120, 144, 165],
    refreshWindow: 30, // frames per measuring window
    refreshSnap: 0.035, // a window's typical (median) frame gap must be within this share of a real rate's...
    refreshAgree: 0.7, // ...and at least this share of its frames must sit on that beat (within 10%)
    refreshConfirm: 2, // windows in a row that must agree before a faster (or the first) rate is believed
    refreshConfirmSlow: 5, // ...or a slower one, which must also be as steady as a real screen:
    refreshTight: 0.01, // its gaps within this share of the beat (a struggling GPU is never this even)
    // The draw resolution comes first on the ladder: device pixels per CSS
    // pixel (never above the screen's own; 2 on a retina Mac). Each step down
    // draws fewer pixels before any effect is cut.
    renderScales: [1.5, 1.25, 1, 0.85],
    // Where the ladder starts, by the GPU the browser reports (gpu.js): the
    // render scale to start at. Weak = Intel and other built-in graphics;
    // unknown = a name we can't read (Safari says "Apple GPU" for all).
    gpuStart: { strong: 1.5, unknown: 1.25, weak: 1 }, // (Brave hides the name: unknown)
    effectsResolution: 0.5, // the glow (bloom) is worked out at this fraction of the drawn size
    quality: 'auto', // 'auto' = the ladder steps by itself. Or force 'high', 'medium', 'low'
    // Stepping down: only MANY missed beats over time (Run 5). A stall or a
    // long task alone never steps down.
    dropBelowFps: 52, // a second is slow when its TYPICAL frame (the median: no single long task moves it) is slower than this (at a 60 target; scaled for 30)...
    missedBeatShare: 0.15, // ...or when more than this share of its frames missed their beat (took 2+ refreshes)...
    minMissedFrames: 6, // ...and at least this many of them (one long task is one missed frame)...
    stallsSlow: 2, // ...or when it has this many stalls (a machine that can't keep up, not one compile)
    dropAfterSeconds: 3, // this many slow seconds in a row → one step down
    hitchMs: 250, // a single frame longer than this (a stall) is left out of the judging...
    stallQuietSeconds: 1, // ...and the second it falls in, and this long after, never count as slow
    landSettleSeconds: 6, // nothing is judged before landing; after the glide, wait this long (seconds) before judging starts
    graceSeconds: 3, // after a quality change (or the map closing), wait this long before judging again
    resumeGraceSeconds: 3, // ...and after the tab comes back (the first frames are never typical)
    stepUpAfterSeconds: 90, // a step back up is tried only after this long fully smooth
    stepUpTrial: 12, // a step up that drops again within this many seconds is undone...
    stepUpBackoff: 4, // ...and the next try at that step waits this many times longer
    stepUpTries: 2, // after this many failed tries at a step, it is not tried again this visit
    rebaseAfterSeconds: 900, // the animation clock is wrapped back (by whole 300 s loops) when the tab comes back or the map opens past this...
    rebaseForceSeconds: 14400, // ...and at the latest after this long (4 hours), so shader times stay small and precise
    fpsMeterKey: 'f', // press to show or hide the frame rate meter (?perf in the address shows the full one)
    minWidth: 900, // below this window size a "make the window bigger" note shows (and nothing draws)
    minHeight: 600,
    cullFog: 0.997, // things this deep in the fog (0 to 1) are not drawn at all: the Gate's column, binary and orb when you're far out
    detailRange: 30, // sectors within this many meters of you get full detail (M3 hangs holograms on this)
    cheapRange: 70, // ...within this, cheap detail; beyond it, none
  },

  // What each quality level does.
  //  (the draw resolution is its own ladder step: performance.renderScales)
  //  bloom: glow on/off. bloomLevels: glow softness.
  //  detail: shader detail (2 = full, 1 = lighter, 0 = lightest).
  //  binary, bits, particles, columns, edges: share of those counts.
  //  sand: how finely the sand is cut into triangles (its ripples).
  qualityLevels: {
    high: { bloom: true, bloomLevels: 5, detail: 2, binary: 1, bits: 1, sand: 200, particles: 1, columns: 1, edges: 1 },
    medium: { bloom: true, bloomLevels: 4, detail: 1, binary: 0.65, bits: 0.55, sand: 140, particles: 0.5, columns: 0.65, edges: 0.6 },
    low: { bloom: false, bloomLevels: 3, detail: 0, binary: 0.4, bits: 0.3, sand: 90, particles: 0.2, columns: 0.4, edges: 0.35 },
  },

  // ── FINDING YOUR WAY: the lantern lighthouse ─────────────────────────
  // The lantern (the orb on top of the Switchboard) stands in Ring 1 slice 1 (sector 1), straight ahead across
  // the Gate from where you land. Its light is a tall soft beam that blinks
  // on the Gate's heartbeat and shows through most of the fog.
  lighthouse: {
    height: 34, // how tall the beam of light is (meters)
    width: 2.6, // how wide it is at the bottom (meters)
    color: '#ffd27a', // its own warm color (the slots' colors are config.switchboard.oneColor, zeroColor and startColor)
    strength: 0.62, // how bright the beam is when lit (0 to 1; not too bright)
    darkGlow: 0.08, // how much of it stays on in the dark pause and gaps (so you still know where it is)
    fogLeft: 0.12, // the beam sees the fog this much thinner (share of its density: 0 = ignores fog, 1 = normal), so it shows from the Gate (about half of it at 195 m)
  },

  // ── HOLOGRAMS: what a new or open sector shows before you walk in ─────
  hologram: {
    color: '#9fe6ff', // the glow
    newColor: '#ffd27a', // a new sector's hologram glows gold
    strength: 0.9, // brightness (0 to 1)
    flicker: 0.35, // how much it flickers (0 = steady)
    scanlines: 18, // bright bands per meter of height that slide up it
    riseSeconds: 4, // how long it takes to rise out of the sand when it appears
    solidSeconds: 1.2, // how long it takes to turn solid when you walk into it
    enterRadius: 6, // walk this close to its middle (meters) and it turns solid
    fogLeft: 0.15, // it sees the fog this much thinner (share of its density), so a new one shows from far away (about half of it at 150 m)
    scale: 1, // size of the placeholder shapes
    solidColor: '#6d6a5e', // a solid placeholder: plain stone
    spinSeconds: 14, // a turning mirror cube's hologram (Sectors B and C) turns once in this long
  },

  // ── USING THINGS: the center dot and what you look at ─────────────────
  interact: {
    reach: 3.2, // how far you can use things (meters, from your eyes)
    key: 'e', // the use key (a click also works while looking around)
    hoverGlow: 0.35, // how much a thing you can use glows when you look at it (0 to 1)
    hoverColor: '#ffc861', // ...in this warm color
    hz: 20, // how often what you look at is checked (times a second)
  },

  // ── LEVEL 1: THE SWITCHBOARD ─────────────────────────────────────────
  // A tall dark stone and brass relay panel on the sector's sand pad, with
  // the lantern (a glass orb of living light) on top and 8 brass levers.
  // The orb shows one byte: YELLOW = 1, BLUE = 0, one slot each, evenly, and
  // ONE GREEN blink marks the start, then it repeats. Copy it onto the levers
  // (up = 1). One play: matching it solves the sector.
  // Rules: src/levels/switchboard.js. Where things stand: src/levels/layout.js.
  switchboard: {
    // ── the light's timing (plain numbers; the tests read these too)
    beatSeconds: 0.75, // one heartbeat of the Gate (8 beats = one breath of the Gate's 6 s pulse)
    slotBeats: 1.5, // each slot (and the green start blink) lasts this many beats
    pulseShare: 0.78, // each slot is lit for this share of it, then a short dark gap (so two of a color read as two)
    edgeSeconds: 0.06, // how fast the light turns on and off between slots (seconds; short, so a slot is one steady light)
    // ── the light's colors
    oneColor: '#ffd23c', // a 1 slot: warm clear yellow
    zeroColor: '#3f7bff', // a 0 slot: clear deep blue (bluer than the fog's teal)
    startColor: '#2bff74', // the start blink, and the lock once solved: clear green
    zeroBoost: 1.45, // blue looks dimmer than yellow at the same strength: this much stronger, so both read alike
    startBoost: 1.1, // ...and green this much
    // ── the orb (the lantern on top of the panel): a ball of living light
    orb: {
      radius: 0.36, // meters
      height: 3.15, // its middle, above the sand (meters; its bottom clears the cornice)
      out: 0.18, // it sits this far in front of the panel's middle (meters), on its brass crown
      glow: 3.2, // how bright its light is inside the glass in a lit slot (over 1 blooms: it glows)
      core: 0.55, // how white-hot its middle burns (0 = all the slot's color, 1 = white in the middle)
      dark: 0.05, // what's left in the gaps (so the glass never goes black)
      glass: '#cfe8ee', // the glass's pale rim
      flicker: 0.1, // its light wobbles like a flame by this share (0 = steady; the color never changes inside a slot)
      flickerSpeed: 1, // how fast the wobble goes (1 = a candle's pace)
      flame: 0.35, // how much the light inside moves like a flame (0 = a still glow)
    },
    glowReach: 7, // how far the orb's light reaches on the sand, the panel and you (meters)
    lampLight: 3.2, // how strong that light is in a lit slot
    darkLight: 0.1, // ...and what's left in the gaps, so the panel never goes black
    haloSize: 2.2, // the soft round glow around the orb (meters)
    haloGlow: 1.25, // how bright that glow is in a lit slot
    // ── the panel (meters; it faces the Gate, its front toward you as you come)
    panel: {
      width: 3.8, // the stone body
      height: 2.62, // its top above the sand
      depth: 0.8,
      plinth: 0.26, // the plinth's height (it is a little wider and deeper than the body)
      plinthOut: 0.18, // how far the plinth reaches past the body on each side
      pillar: 0.3, // the two side pillars' width (they rise above the body)
      pillarHeight: 3.05,
      frame: 0.07, // the brass frame round the front face (its width)
      stone: '#2c2a27', // the dark stone
      brass: '#b48a4c', // the brass
      slot: '#0d0c0b', // inside the carved lever slots
      shine: 0.55, // how much the brass catches the water's light (0 = matte)
      blockRadius: 0.64, // you stay outside four circles this wide along it
    },
    // ── the 8 levers (heavy brass toggles in carved slots, left to right = first bit to last)
    levers: {
      height: 1.32, // their pivots, above the sand (meters)
      spacing: 0.4, // between levers (meters)
      length: 0.36, // the handle (meters)
      knob: 0.062, // the knob's radius (meters)
      angle: 34, // up or down by this much from straight out (degrees)
      slotWide: 0.13, // the carved slot (meters)
      slotTall: 0.66,
      flipSeconds: 0.2, // how long a flip takes (it starts slow, as if heavy, then snaps over)
      bounce: 0.09, // the little rebound when it lands (share of the throw)
      bounceSeconds: 0.25, // ...and how long that rebound rings
      outline: '#e6eef0', // the thin pale outline on the lever under the mouse
      outlineStrength: 0.55,
      clackVolume: 0.5, // the heavy clack when one lands (0 = silent)
    },
    // ── the one lamp at the top of the panel: dark until solved, then steady green
    lamp: {
      height: 2.36, // above the sand (meters)
      radius: 0.075,
      glow: 1.8, // how bright it shines once lit (its color is startColor, the green)
    },
    // ── the laser emitter: a small round light in the middle of the panel,
    // under the lamp (dark for now; it fires in a later run, or from the dev panel)
    emitter: {
      height: 1.92, // above the sand (meters): the laser leaves the panel at this height
      radius: 0.06,
      glow: 2.2, // how bright it shines while the laser fires (its color is beam.color)
    },
    // ── the cables from the panel's base into the sand toward the Gate
    cables: {
      count: 3,
      radius: 0.075, // meters
      length: 7.5, // how far they run before they sink into the sand (meters)
      spread: 0.55, // between cables at the panel (meters)
      color: '#1f1c19', // dark rubber
      bands: '#8a6a3a', // brass bands round them
      pulse: 0.22, // the Gate's heartbeat, a faint light running along them toward the panel (0 = off)
      pulseColor: '#ffd27a',
    },
    // ── the close view: E or a click on the panel glides the camera in
    view: {
      distance: 2.1, // the camera stands this far in front of the panel's face (meters)...
      height: 1.95, // ...this high above the sand...
      lookHeight: 2.15, // ...looking at this height on the face (the orb at the top, the levers below)
      seconds: 0.7, // how long the glide in (and out) takes
      clickDelay: 0.35, // clicks this soon after gliding in are ignored (seconds; the click that brought you here)
    },
    // ── the solve moment
    chime: 0.32, // the rising chime's loudness (0 = silent, 1 = loud)
    stepBackAfterSolve: 1.1, // after the match, the close view glides back out after this long (seconds) so you see the surge (0 = stay)
    // the surge: after the solve, light shoots out of the cables, runs along
    // the sand straight along the beam's line (through the Gate) to Sector A,
    // and its hologram rises where it lands
    surge: {
      delay: 0.7, // seconds after the match
      speed: 34, // meters per second
      width: 0.7, // how wide it is on the sand (meters)
      tail: 18, // how long its glowing tail is (meters)
      color: '#b8ffd0', // pale green-white
      strength: 1.6,
      fade: 1.5, // how long the trail takes to fade after it lands (seconds)
      fogLeft: 0.16, // it sees the fog this much thinner, so you can follow it far
      step: 0.5, // its path is worked out every this many meters
    },
  },

  // ── THE BEAM: the laser and the mirror cubes (src/beam/) ──────────────
  // The Switchboard's laser leaves the emitter level (it keeps its height),
  // runs straight until it hits something or leaves the disc, bounces off a
  // mirror cube's mirror, is stopped by blockers and passes through the Gate.
  beam: {
    color: '#ff3b30', // the laser's glow
    coreColor: '#fff0e8', // its bright thin core
    width: 0.09, // how wide its soft glow is (meters)...
    minPixels: 2.2, // ...but never thinner than this on screen (pixels), so it shows far away
    core: 0.28, // the core's share of that width (0 to 1)
    strength: 1.6, // brightness
    fogLeft: 0.2, // it sees the fog this much thinner (share of its density), so you can follow it far
    holdSeconds: 9, // the loop: the beam held back into the Switchboard this long reports "locked"
    maxBounces: 8, // the most straight pieces one beam is drawn as (each mirror adds one)
    // the mirror cubes: a stone cube with one mirror window on its front, on a pulley
    cube: {
      size: 0.5, // the cube (meters)
      mirror: 0.15, // the mirror window's height on its front face (meters; = one pulley step, so exactly one step puts it in the beam)
      step: 0.15, // one pulley step raises the cube this much (meters; heights 0 to 15)
      base: 0.05, // the cube's bottom at step 0, above the sand (meters)
      turnSteps: 16, // one turn of the dial is this many steps (22.5 degrees each)
    },
    // Sector A, the Pulley: the cube hangs in a frame of two posts and a beam on top
    pulley: {
      spread: 0.9, // each post stands this far to the side of the cube (meters)
      post: 0.09, // the posts' radius (meters)
      height: 3.4, // the frame's top (meters above the sand)
    },
    stand: 0.16, // Sectors B and C: the cube sits on a stone stand this wide (radius, meters)
    receiverSize: 0.7, // Sector A's receiver stone (meters across), behind its cube: the dev laser ends there...
    receiverBack: 1.4, // ...this far behind the cube (meters, away from the Gate)
    receiverHeight: 2.6, // ...and this tall (meters)
  },

  // ── ?dev: testing helpers (only with ?dev in the address) ─────────────
  dev: {
    dropOffset: 9, // a map jump lands you this far from a sector's middle, toward the Gate (its hologram or puzzle stands in the middle), facing the Gate
  },

  // ── SAVING ──────────────────────────────────────────────────────────
  save: {
    key: 'binarydroolgame.save', // the browser storage key (localStorage)
    version: 2, // bump when the save's shape changes: an old save then starts a fresh game (2 = Run 7's beam spine unlock graph)
  },

  // ── THE MAPS ─────────────────────────────────────────────────────────
  // The legend map (bottom right, always on) and the full map (M).
  map: {
    legendSize: 172, // the corner map's diameter (CSS pixels)
    legendMargin: 22, // its distance from the window's corner (pixels)
    legendHz: 15, // how often your dot and arrow move on it (times a second)
    fullSize: 0.82, // the full map's diameter (share of the window's height)
    fullMaxSize: 760, // ...but never more than this (pixels)
    key: 'm', // opens and closes the full map (Esc closes it too)
    gems: 7, // gems needed to lift the pulley (shown as 0 / 7 for now)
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
