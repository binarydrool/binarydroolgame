// ═══════════════════════════════════════════════════════════════════════
//  GAME SETTINGS — every look and feel number lives in this file.
//
//  How to read this file:
//   • Text after  //  is a note for humans. The computer ignores it.
//   • Change the number or word after a colon, save, run  npm run local.
//   • Distances in the 3D world are in METERS. The player's eyes are 1.7 m up.
//   • Speeds: 1 = normal, 2 = twice as fast, 0.5 = half speed, 0 = frozen.
//   • Colors are hex codes like '#ffcc66'. Keep the quote marks.
//   • true = on, false = off.
//  The design itself: GAME_DESIGN.md.
// ═══════════════════════════════════════════════════════════════════════

// The underwater palette, shared by the world (same as the portal's colors).
const SEA_DEEP = '#02141d' // the darkest water, far away
const SEA_FOG = '#06303d' // the fog color: what distance fades into
const GOLD = '#ffd27a' // the gate's warm gold

const config = {
  // ── THE START: black, then straight into first person ───────────────
  // The page starts black while every shader is built and warmed up under
  // it. Then the black fades away and you are already standing at the
  // landing spot in first person (eyes player.eyeHeight up), facing north
  // at the Gate. "click to look around" shows until the first click (a
  // click or a key during the fade is fine).
  start: {
    fadeSeconds: 1, // how long the black takes to fade away (seconds)
    // (Run 22) THE LOADING ANIMATION (src/engine/loader.js): an HTML and CSS overlay over the black, in the page from its
    // first byte (vite.config.js puts it in index.html), so it shows while the game's code downloads and the world builds.
    // No WebGL, no words. It fades out with the black.
    loader: {
      size: 132, // the brass ring's diameter (CSS pixels)
      lamp: 13, // a bit lamp's diameter (CSS pixels)
      tick: 0.32, // the count goes up by one this often (seconds): the lowest lamp blinks every 2 ticks, the next every 4 ...
      brass: '#b8893e', // the ring's brass
      brassLight: '#f0cf86', // ...its bright edge
      lampOn: '#ffd27a', // a lit bit lamp (the Gate's warm gold)
      lampOff: '#2a2418', // a dark one (dim smoked glass)
      pulse: '#fff1c4', // the soft pale gold Gate pulse breathing in the middle
      pulseSize: 46, // ...its size (CSS pixels)
      breathSeconds: 3.2, // ...one breath (seconds)
      digits: 7, // a few 0s and 1s drifting slowly round it...
      digitOrbit: [96, 132], // ...this far from the middle (CSS pixels, at random between)
      digitSeconds: [26, 40], // ...one slow turn round it (seconds)
      digitPx: 15, // ...their size (CSS pixels, in the digits' own font, Noto Sans Mono)
      digitColor: 'rgba(255, 241, 207, 0.42)', // ...their color at their brightest
    },
    // (Run 34) THE START NEVER HANGS (src/engine/startGuard.js): every wait under the black has a time limit, and a start
    // that still has not reached the world shows a calm brass note with a Reload button (never an endless ring). If the
    // world lands after the note showed, the note goes by itself.
    guard: {
      seconds: 60, // not in the world this long after the game's code starts (seconds, only while the page is shown and big enough): the note
      errorGrace: 6, // an uncaught error before landing: the note this long after it, if the world still has not landed (seconds)
      fetchSeconds: 30, // each texture and the HDR, from asking to its last byte (seconds); past it: the plain stand-ins (the game still runs)
      pictureSeconds: 30, // the Gate column's desktop picture (seconds); past it: a plain one pixel stand-in...
      pictureStandIn: [90, 120, 125, 255], // ...of this color (RGBA, 0 to 255: the sea's grey green)
      fontSeconds: 8, // the digits' font (seconds); past it: they are drawn in the fallback mono font
      compileSeconds: 40, // every shader's build under the black (seconds); past it the start goes on (any still building finish at their first draw)
    },
  },

  // ── THE PLAYER ───────────────────────────────────────────────────────
  player: {
    eyeHeight: 1.7, // meters
    startDistance: 10, // THE GATE SPOT: 10 m south of the gate's center, facing north at it (Runs 8 to 21 began here; Run 22: the Gate's look from here, its view north kept clear, the jar's facing, a flight to the Gate's area land here)
    // (Run 22) WHERE YOU START (src/sectors/start.js): on open sand near the disc's far south wall, facing north toward the Gate
    // (a fresh game and "reset progress" set you here). At least 20 m from every pad, beam leg and surge path (tested)
    start: {
      bearing: 190, // its bearing from the Gate's middle (degrees clockwise from north: 180 is due south, a little west of it here, off Ring 1 slice 5's pad)
      distance: 207, // ...and its distance (meters; the wall is at 219)
      viewLength: 70, // its own view toward the Gate stays clear of props this far (meters)...
      viewHalfWidth: 6, // ...this far either side (meters)
      clear: 6, // ...and nothing stands within this far of it (meters)
    },
    fov: 68, // the camera's field of view (degrees, up and down)
    walkSpeed: 3.2, // meters per second
    jogSpeed: 4.8, // with Shift held: a light jog (until the Run power up)
    runSpeed: 9, // (Run 16) with the Run power up (the Run Stone), Shift runs this fast (meters per second)
    // (Run 16) THE FLY POWER UP (the Wing Stone): Space jumps; held, you rise and hover, gliding; let go and you settle back to the sand
    fly: {
      jump: 4.2, // a jump leaves the sand this fast (meters per second, up)
      lift: 3.2, // held, you rise this fast (meters per second)...
      ceiling: 14, // ...up to this high over the sand (your feet, meters); never through the dome (shot.domeClear)
      sink: 1.6, // let go: you settle back down this fast (meters per second)
      gravity: 9, // ...a jump without holding falls back this hard (meters per second, each second)
      ease: 4, // how quickly the climb and the sink reach their speeds (bigger = snappier)
      glideSpeed: 7.5, // walking in the air glides this fast (meters per second; Shift: runSpeed)
    },
    // (Run 16) THE MAP FLIGHT: with Fly, a click on an unlocked sector on the M map flies you there in a smooth arc
    flight: {
      speed: 38, // meters a second along the ground (the arc takes at least minSeconds)
      minSeconds: 2.5,
      peakShare: 0.22, // the arc's top is this share of the flight's length...
      peak: [12, 42], // ...but at least and at most this high (meters, your feet over the sand)
      landClear: 1.2, // it lands you this far from any machine (meters)
      wallPad: 0.2, // (Run 25) a flight never comes within this far of a shut wall's keep out (meters; at any height)...
      wallBack: 3, // ...and with a wall in its way either way round, it lands this far short of the first one (meters along the ground)
    },
    acceleration: 10, // how quickly you get up to speed and stop (bigger = snappier)
    mouseSensitivity: 0.0022, // radians of turn per pixel of mouse movement
    maxPitch: 80, // how far up or down you can look (degrees)
    // (Run 28) BACKING OUT OF A CLOSE VIEW (engine/backOut.js): straight back out along the view's line, ending this far in
    // front of what it looks at (meters), at eye height, facing it; on free sand this far off every machine, the column and
    // every shut wall (meters), else on out along the same line this much at a time (meters), up to this far (meters)
    backOut: { distance: 2.6, clear: 0.45, step: 0.25, far: 9 },
    startPitch: 4, // where you look when you start or jump (degrees; + = a little up toward the Gate)
    gateClearance: 0.7, // how close you can get to the gate column's surface (meters)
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
      // (Run 25) SLOW DRIFTING FOG BANKS across the whole disc (world/shaders.js fogBankAt, world/fog.js): a 3D noise
      // density field, part of the world's fog (everything sees it), thick low by the sand, thinning above `top`,
      // thinner near the Gate's area so the way stays readable; the lasers' red shafts show only where it lies along them
      banks: {
        strength: 1, // how much the banks count (0: the old even fog)
        size: 46, // a bank's size (meters: the noise's lattice)
        gaps: 0.15, // between the banks the water is this much clearer (share of the even fog; small: what the fog culls stays hidden)
        depth: 0.022, // a thick bank's own fog (per meter of it on the way: 30 m of bank veils about half)
        low: 1.5, // the banks are full below this height (meters over the sea floor)...
        top: 6, // ...and gone above this one (meters)
        gateRadius: 55, // within this far of the Gate's middle (meters) they thin...
        gateLeft: 0.25, // ...to this share at its middle
        drift: [0.32, -0.18], // they drift this fast (meters a second, x and z)...
        change: 0.004, // ...and slowly change shape (lattice units a second)
        wrap: 289, // (the noise repeats every this many lattice cells: the drift wraps there, never a jump)
        // (the noise samples along each sight line: qualityLevels.*.fogSteps, a uniform: no recompile)
      },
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
      dunesFrom: 13, // the sand is flat out to this far from the Gate's center (meters; flat where you land)...
      dunesTo: 26, // ...and the mounds are full height from here
      padRadius: 8.5, // every puzzle site (a sector's middle) sits on a flat sand pad this wide (meters, from its middle)...
      padEase: 7, // ...and the mounds ease back to full height over this many meters around it
      padRipples: 0.45, // the pad's sand is softer: this share of the ripples (0 = smooth, 1 = like everywhere)
      // (Run 18) THE HILLS: dunes and rolling hills on the open sand between the pads (world/ground.js hillsAt, the same in the sand's shader)
      hills: {
        height: 4, // the tallest hills (meters)
        scale: 0.0095, // the rolling hills' noise (1 / meters: about 105 m across)
        shape: [0.34, 0.8], // ...this part of its range rises from flat to the top (rounded)
        duneScale: 0.15, // the dunes' long ridges (radians a meter across them: about 42 m apart)...
        duneDir: [0.6, 0.8], // ...running across this direction (x, z)...
        duneWarp: 6, // ...bent this much (radians)...
        duneWarpScale: 0.02, // ...by noise this size (1 / meters)
        duneShare: 0.32, // the dunes' share of a hill (the rest: rolling hills)
        gateEase: 16, // in the Gate's area (40 m) only its gentle mounds: the hills rise over this many meters past it
        padFrom: 2, // every pad stays flat: the hills rise only past padRadius + this (meters)...
        padEase: 14, // ...over this many meters
      },
      // (Run 18) the hills stay low under the beams: the most the sand rises within `near` meters of a leg (meters), easing back to `free` (no cap) over `ease`; `soft`: how softly the cap rounds the hilltops
      caps: { loop: 0.3, branch: 1.2, finale: 2.5, near: 6, ease: 10, free: 4.6, soft: 0.8 },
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
      height: 124, // how tall it is (it disappears into the water far above; Run 16: 124, was 90, so the top bands sit on it)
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
      topFade: [108, 122], // the column fades into the water between these heights (meters; Run 16: from 108, was from 15.75 to 45, so its look holds past the top of Ring 4's bands at 106 m and the O, V and E bands sit on it)
      opacity: [0.62, 0.9], // how solid it is: its thin pockets, its thick clouds (0..1; Run 8 was 0.86 to 1). A column of light and water
      // random drips of light running down its whole surface (many thin lanes, seeded: they look random but cost nothing and repeat on the clock's 300 s loop)
      // (Run 18) the clouds' level of detail: standing nearer than `near` meters to the column's surface (it fills the screen), each cloud layer drops `cut` octaves (easing back to the quality's own by `far`), never below `min`
      lod: { near: 6, far: 30, cut: [1.5, 1.5, 2], min: [1, 1, 1.5] },
      octaves: { high: [2, 2, 3], medium: [2, 2, 3], low: [2, 1, 2] }, // (Run 21) the clouds' three layers' octaves by quality (high was 3, 3, 4: now medium's cost, 11 noise calls a pixel instead of 16; the dropped octaves are the finest, the look barely moves)
      rain: { lanes: 150, share: 0.3, runsMin: 18, runsMax: 60, top: 30, tail: 1.8, strength: 1.5, width: 0.16 }, // lanes round it; share lit at once; fewest and most runs per 300 s; where they start (m up); their tail (m); brightness; how thin (share of a lane)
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
    lowScale: 0.7, // (Run 19) one more step before 30 fps: low quality drawn at this scale, still at the target rate (device pixels per CSS pixel)
    // Where the ladder starts, by the GPU the browser reports (gpu.js): the
    // render scale to start at. Weak = Intel and other built-in graphics;
    // unknown = a name we can't read (Safari says "Apple GPU" for all).
    gpuStart: { strong: 1.5, unknown: 1, weak: 1 }, // (Brave hides the name: unknown; Run 21: an unknown GPU starts at 1x high, was 1.25x)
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
    stepUpAwaySeconds: 20, // (Run 18) ...but a step down taken at the Gate (gateLod.gateZone) is tried back after only this long smooth once you are elsewhere (still on trial)
    stepUpTrial: 12, // a step up that drops again within this many seconds is undone...
    stepUpBackoff: 4, // ...and the next try at that step waits this many times longer
    stepUpTries: 2, // after this many failed tries at a step, it is not tried again this visit
    rebaseAfterSeconds: 900, // the animation clock is wrapped back (by whole 300 s loops) when the tab comes back or the map opens past this...
    rebaseForceSeconds: 14400, // ...and at the latest after this long (4 hours), so shader times stay small and precise
    fpsMeterKey: 'f', // (Run 27) with the dev switch on, press to hide or show the frame meter (its full view); a player's F does nothing
    minWidth: 900, // below this window size a "make the window bigger" note shows (and nothing draws)
    minHeight: 600,
    cullFog: 0.997, // things this deep in the fog (0 to 1) are not drawn at all: the Gate's column, binary and orb when you're far out
    detailRange: 30, // sectors within this many meters of you get full detail (M3 hangs holograms on this)
    cheapRange: 70, // ...within this, cheap detail; beyond it, none
  },

  // ── (Run 29) PHONES AND TABLETS (engine/touch.js the gestures, codex/TouchControls.jsx the ring and the icons) ──
  // Only on a touch screen (a coarse pointer with touch points); a desktop's controls and look are unchanged.
  touch: {
    // the move ring: a small floating brass ring with a glass knob where the left thumb lands
    ring: {
      size: 96, // its diameter (CSS pixels); the knob travels this far over 2 from its middle
      knob: 40, // the glass knob's diameter (CSS pixels)
      side: 0.5, // it appears for a thumb landing on this share of the screen from the left
      margin: 14, // ...kept at least this far in from the screen's edges (CSS pixels)
      dead: 0.12, // the knob this little off its middle does nothing (share of the ring's radius)
      jog: 0.82, // past this share of the way to the edge: a jog (with Run, a run); under it, walking, slower the nearer the middle
      fadeSeconds: 0.25, // it fades in and away this fast (seconds, CSS)
    },
    lookSensitivity: 0.0058, // a look drag turns you this far a pixel (radians)...
    lookSmooth: 24, // ...eased in this fast (bigger = snappier; smoothed over a few frames, never lost)
    tapMs: 250, // a tap: lifted within this long (ms)...
    slop: 12, // ...moving less than this (CSS pixels)
    longMs: 450, // a long press (held this long, still: ms) turns a wheel back (the right click)
    twoWindow: 200, // a two finger tap: the second finger within this long of the first (ms); it opens the map
    tolerance: 22, // a tap counts the nearest part within this far of it (CSS pixels)...
    toleranceStep: 4, // ...trying rings this far apart, their tries this far apart along each (CSS pixels: a part this small is never missed)
    swipe: { px: 60, ms: 600, straight: 1.5 }, // a Codex page turn: a swipe at least this far (CSS pixels), within this long (ms), this many times more across than up
    icon: { size: 32, gap: 10, margin: 12, hit: 44 }, // (Run 34: hit, each icon's invisible finger target round its face, CSS pixels: at least 44) the brass icons (the map, the Codex, mute; back; rise): their size, the gap between them and their margin from the safe area's edge (CSS pixels)
    fitAspect: 1.5, // a close view narrower than this (width over height: a phone held upright) pulls back so the machine still fits
    // the start on a touch device: this draw size (device pixels per CSS pixel: never the phone's full pixel ratio), this
    // quality level, and in every level the lightest fog steps and this share of the props at most (uniforms and instance
    // counts only: nothing new compiles); the same ladder steps down from there
    start: { scale: 1, level: 'medium', fogSteps: 1, props: 0.45 },
  },

  // What each quality level does.
  //  (the draw resolution is its own ladder step: performance.renderScales)
  //  bloom: glow on/off. bloomLevels: glow softness.
  //  detail: shader detail (2 = full, 1 = lighter, 0 = lightest).
  //  binary, bits, particles, columns, edges: share of those counts.
  //  sand: how finely the sand is cut into triangles (its ripples).
  //  Run 9: particles, crystals, grass, scatter: share of those instance
  //  counts; texBias: texture detail (a mip bias: 0 = full, 1 = half, 2 = a quarter).
  //  Run 18: props: share of the four elements' props (instance counts).
  //  Run 21 (the sand's cost, uniforms only): footSlots, spotSlots: how many
  //  of the contact shadows' nearest footprints and crystal spots the sand
  //  works out per pixel (of contact.slots 16 and contact.spots 8);
  //  sandDetail: 1 = the sand's ripples, the earth's pebbles and the fire's
  //  ember cracks are worked out, 0 = they drop out (a uniform branch).
  //  binary (Run 21): the Gate's binary rain, cut (was 1, 0.5, 0.3).
  //  fogSteps (Run 25): the fog banks' samples along each sight line (a
  //  uniform). Run 26: 2 at high (was 3; within 0.4% of the true fog on 95%
  //  of sight lines, against 0.13%: no visible change, a third cheaper).
  qualityLevels: {
    high: { bloom: true, bloomLevels: 5, detail: 2, binary: 0.65, bits: 1, sand: 200, particles: 1, columns: 1, edges: 1, crystals: 1, grass: 1, scatter: 1, texBias: 0, props: 1, footSlots: 16, spotSlots: 8, sandDetail: 1, fogSteps: 2 },
    medium: { bloom: true, bloomLevels: 4, detail: 1, binary: 0.4, bits: 0.55, sand: 140, particles: 0.5, columns: 0.65, edges: 0.6, crystals: 0.75, grass: 0.6, scatter: 0.6, texBias: 0.6, props: 0.6, footSlots: 8, spotSlots: 4, sandDetail: 0, fogSteps: 2 },
    low: { bloom: false, bloomLevels: 3, detail: 0, binary: 0.25, bits: 0.3, sand: 90, particles: 0.25, columns: 0.4, edges: 0.35, crystals: 0.5, grass: 0.3, scatter: 0.35, texBias: 1.4, props: 0.35, footSlots: 4, spotSlots: 2, sandDetail: 0, fogSteps: 1 },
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
    reach: 4.5, // how far you can use things (meters, from your eyes; Run 20: was 3.2)
    key: 'e', // the use key (a click also works while looking around)
    // (Run 20) THE HOVER RING round the center dot while it is on something usable (an HTML overlay, no 3D cost):
    // its size tells how far: farSize at the reach, growing smoothly as you come closer, capped at nearK × that at
    // nearDistance and nearer; it breathes (a soft glow) and a slow shimmer runs round its rim
    ring: {
      farSize: 11, // its width at the far end of the reach (CSS pixels)
      nearK: 3, // ...this many times wider at nearDistance (and never wider)
      nearDistance: 1, // meters from your eyes
      ease: 1.6, // how it grows between them (1 = evenly by distance; more = faster near you)
      step: 0.5, // its width is set in steps this fine (CSS pixels: a few fixed sizes, no new strings while it plays)
      breathSeconds: 2.4, // one slow breath of its glow
      shimmerSeconds: 3.6, // the shimmer runs once round its rim in this long
      grow: 0.14, // its size eases to each new width this fast (seconds)
    },
    hoverGlow: 0.35, // how much a thing you can use glows when you look at it (0 to 1)
    hoverColor: '#ffc861', // ...in this warm color
    hz: 20, // how often what you look at is checked (times a second)
    // (Run 31) A MACHINE WHOSE TURN HAS NOT COME (a gate machine before the beam reaches its sector, a hologram not yet
    // walked into, the Switchboard waiting for its second byte): the dot and the ring still show on it; E, a click or a
    // tap shows the hint card titled "not yet" (progress/hints.js notYetFor: what comes first and which way)
    notYet: {
      seconds: 8, // the card stays this long (seconds)...
      move: 0.6, // ...or until you move this far (meters), or press E, click or tap again
      tick: 0.12, // a soft dull tick this loud (0 to 1)
      here: 8, // the next step's machine within this far of you (meters): "right here" instead of a compass way
    },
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
    secondSlotBeats: 1, // the second byte (once B and C wake it again) is faster: this many beats a slot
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
    lanterns: [[-2.65, 1.05], [2.65, 1.05]], // two ornate lanterns on the sand either side of the panel (local x, z)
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
      wakeStagger: 0.07, // when it wakes for the second byte, the up levers drop one after another this far apart (seconds)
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
    // Run 9: a thick glowing red beam you can follow across the whole disc
    color: '#ff2a1c', // the laser's red glow
    coreColor: '#fff1e6', // its bright core (nearly white-hot)
    coreWidth: 0.04, // the bright core (meters wide)...
    coreMinPixels: 3, // ...never thinner than this on screen (pixels)
    width: 0.42, // the soft red glow round it (meters wide)...
    minPixels: 16, // ...never thinner than this on screen (pixels), so it shows far away
    strength: 2.2, // the core's brightness (over 1 blooms)
    glowStrength: 0.6, // the glow's brightness
    fogLeft: 0.05, // it sees the fog this much thinner (share of its density): visible from anywhere along it
    // (Run 25) ITS SHAFT IN THE FOG: where a fog bank lies along the beam (world.fog.banks), its red light scatters into a
    // soft shaft (the bank's density along it; soft edges; fading with distance); in clear water only its core and glow
    // (Run 26) real scattered light: the light a sight line gathers passing r meters from the beam through the bank there
    // (a soft core and a wider halo, both round falloffs), more looking along the beam (a longer path through its light)
    // (Run 29) ONE LOOK FOR EVERY BEAM: the held loop, the branch, the finale beam and the spider's beam all take this shaft
    // (Laser.jsx beamLook: the same shader and uniforms), each at its own share (spider.beam.shaft, .shaftWidth); stronger and
    // fuller than Run 26's (strength 1.1, halo 0.6, inner 0.13, outer 0.3), still soft and round, never a solid tube
    shaft: {
      strength: 1.75, // how bright in a thick bank, at the beam (additive, × the bank's density at the beam's own height)
      halo: 1.05, // how far its light reaches either side of the beam (meters: the strips are this wide either side)
      core: 0.2, // the bright inner glow's softness (meters: its light falls to a third this far off the beam)...
      soft: 0.5, // ...and the halo's (meters)
      coreShare: 0.45, // the inner glow's share of it (the halo the rest: fuller)
      along: 0.7, // how much stronger looking along the beam (0: the same from every side; the path through it is longer)
      alongMax: 2.4, // ...at most this many times (looking straight down it)
      fogLeft: 0.2, // it sees the fog between you and it this much thinner (share), so it reads up to 120 m away
      near: [1.5, 5], // it fades in between these distances (meters: never a wash of light over your eyes under the beam)
      gone: [115, 150], // ...and out between these (meters)
    },
    // its red light on what is near it (the sand under it, the machines, the posts it passes)
    lightReach: 1.3, // how far its red light reaches from the beam (meters)
    lightStrength: 1.6, // how strong that light is on the machines
    lightCap: 0.38, // (Run 18) ...but never stronger than this on any surface (a tint and a hot spot, never a red plastic coat)
    metalShare: 0.35, // (Run 18) ...metal takes this share of it as light (brass stays brass)...
    metalSpot: 0.5, // (Run 18) ...and this much as a warm hot spot in its own color
    sandGlow: 0.55, // ...and on the sand under it (the beam is about 2 m up, so it is soft)
    sandReach: 2.2, // the soft red glow on the sand reaches this far either side (meters)
    // where it hits something: a red spot, a small hot glow and sparks
    spotReach: 0.32, // the red spot on what it hits (meters)
    spotStrength: 4, // ...how bright
    hitGlowSize: 0.9, // the hot glow on the hit point (meters across)
    hitGlow: 1.5, // ...how bright
    hitGlowColor: '#ffb27a', // ...its color (hot orange-white)
    holdSeconds: 9, // the loop: the beam held back into the Switchboard this long reports "locked"
    maxBounces: 8, // the most straight pieces one beam is drawn as (each mirror adds one)
    // the mirror cubes: polished mirror metal; only the middle band of the
    // front face (the window) bounces the beam. A's cube hangs on the
    // Pulley's chain (notches 0 to 15); B's and C's sit on turntables at the
    // laser's height. With these numbers the laser (switchboard.emitter.height,
    // 1.92 m) sits in the middle of notch 6's window: not the Pulley's 11.
    cube: {
      size: 0.5, // the cube (meters)
      mirror: 0.18, // the mirror window's height on its front face (meters; = one notch, so exactly one notch puts it in the beam)
      step: 0.18, // one notch raises the cube this much (meters; notches 0 to 15)
      base: 0.59, // the cube's bottom at notch 0, above the sand (meters)
      turnSteps: 16, // one turn of a dial is this many steps (22.5 degrees each)
    },
    receiverSize: 0.7, // Sector A's backstop (brass and iron, part of the Pulley; meters across), behind its cube: the beam ends there while the cube is out of it...
    receiverBack: 1.4, // ...this far behind the cube (meters, away from the Gate)
    receiverHeight: 2.6, // ...and this tall (meters)
    receiverGlow: 2.4, // how bright a receiver (B's and C's rings, the Switchboard's center light) shines while the beam is in it
    ringVolume: 0.16, // the soft ring when the beam first reaches a receiver (0 = silent)
  },

  // ── ACT 1: THE PULLEY (A), THE TWO MIRRORS (B, C) AND THE LOOP ────────
  // Each machine stands on its sector's sand pad, faces the Gate (local +z
  // points at it; x runs left to right as you face it) and is made of the
  // Switchboard's dark stone and brass. Meters unless said. Rules:
  // src/levels/pulley.js, dial.js, act1.js; where pieces stand: layout.js.
  pulley: {
    plinth: { width: 1.3, height: 0.3, depth: 0.9 }, // the stone block the frame stands on
    postX: 0.38, // the two brass posts stand this far either side of the cube
    post: 0.05, // their radius
    height: 4.5, // the frame's top beam above the sand
    wheel: 0.2, // the pulley wheel's radius under the top beam
    chain: 0.022, // the chain's width (its links' wire is a third of it)
    chainLink: 0.055, // one chain link's length (meters; real links, alternating)
    tick: 0.08, // the notch marks on the left post stick out this far...
    tickLong: 0.17, // ...and every 5th (0, 5, 10, 15) this far
    barHeight: 2.2, // the brass weight bar, from the right post out to the right, this high
    barTo: 2.05, // ...ending this far right of the middle
    hooks: [0.75, 1.1, 1.45, 1.8], // where its 4 hooks hang (x): weights 8, 4, 2, 1, left to right
    hookDrop: 0.14, // a hung weight's ring hangs this far under the bar
    disc: 0.055, // each weight is a stack of brass discs (8, 4, 2 or 1) this thick...
    discRadius: 0.1, // ...and this wide (radius)
    shelf: 0.85, // a lifted weight rests on a stone shelf this high
    shelfDepth: 0.4,
    moveSeconds: 0.45, // a weight moving between its hook and the shelf
    riseSpeed: 4, // the cube rides to its notch at this many notches a second
    clackVolume: 0.4, // the knock of a weight landing on its hook or the shelf (0 = silent)
    stepBack: 1.9, // after the solve, the close view glides back out after this long (seconds) so you see the surges
    // the goal (11) on an ornate brass plaque at eye level, on a bracket off
    // the left post's front, facing you (Run 9: the low carved stone is gone)
    plaque: { x: -0.92, z: 0.16, y: 1.6, width: 0.52, height: 0.36, depth: 0.035, glow: 1.25 }, // x, z: its middle (local), y: its middle above the sand; glow: how bright the engraved 11 glows
    digit: { height: 0.2, stroke: 0.034, gap: 0.06 }, // the plaque's engraved digits (the goal, in decimal)
    lanterns: [[-2.15, 0.95], [2.6, 0.9]], // two ornate lanterns on the sand (local x, z): their warm light falls on the machine
    workLamp: { y: 4.12, z: 0.3, strength: 1.5, reach: 4.2 }, // a brass work lamp in front of the top beam, shining down (height above the sand, how far in front, strength, reach in meters)
    view: { x: 0.25, distance: 3.7, height: 1.95, lookHeight: 1.75, seconds: 0.7 }, // the close view: E or a click on the frame
  },
  turntable: {
    drum: 0.5, // the stone drum's radius (Sectors B and C)...
    drumHeight: 0.9, // ...and height
    spindle: 0.06, // the brass spindle up to the cube (radius)
    tick: 0.1, // the 16 turn marks round the drum's top (one per step) are this long...
    tickZero: 0.2, // ...and step 0's this long
    band: 0.035, // the receiver: a glass band round the drum, this tall, just under its top
    turnSeconds: 0.5, // the cube takes about this long to turn to a new setting
    stepBack: 1.7, // after the solve, the close view glides back out after this long (seconds)
    arrow: { from: 0.95, length: 2.1, width: 0.34, head: 0.9, headLength: 0.62, glow: 1.6, rim: 0.05 }, // the carved arrow in the sand: it starts this far out from the middle; glow: how bright it glows (Run 9: brighter); rim: its brass inlay edge (meters)
    lanterns: [[1.35, 0.75], [0.95, -1.35]], // two lanterns on the sand (local x, z), low: the beam passes high over them
    view: { x: -0.45, distance: 3.3, height: 2.55, lookHeight: 1.0, seconds: 0.7 }, // the close view
  },
  // the 4 lever turn dials (A, B and C): a small stone pedestal with 4 brass
  // levers, up = 1, left = the highest bit (8); the number is the turn
  dial: {
    x: -1.3, // where its pedestal stands (local x and z at its machine)
    z: 0.6,
    width: 0.78,
    height: 1.0,
    depth: 0.42,
    lever: 0.78, // the levers' pivots above the sand
    spacing: 0.16,
    length: 0.2,
    knob: 0.036,
    slotWide: 0.07,
    slotTall: 0.36,
    clackVolume: 0.28, // a dial lever landing (lighter than the Switchboard's)
  },
  // the loop: while the beam feeds back into the Switchboard the whole
  // machine slowly turns red; held beam.holdSeconds it locks solid red
  loop: {
    red: '#ff2a1a', // the red it turns
    redShare: 0.8, // how far stone and brass turn to red (0 to 1)
    redFade: 1.5, // breaking the beam fades the red back over this long (seconds)
    toneVolume: 0.45, // the deep tone when it locks
    toneSeconds: 4.5, // ...and how long it rings
    lockedClick: 0.12, // once it holds, the machines no longer move: a click only makes a dull tick this loud
  },
  // the mirror cubes' polished metal (a cheap fake reflection, no real one)
  mirror: {
    water: 1.35, // how bright the water it reflects is (1 = as the water itself)
    gateGlow: 1.6, // how bright the Gate's column shows in it
    // Run 9: the LENS SIDE. Only the front is a mirror (the lens), in a thick brass bezel; the other five faces are dark iron
    bezel: 0.06, // the bezel round the lens (meters wide; the lens inside it is the mirror, the window band fits inside)
    rimColor: '#ffc46a', // the glowing rim just inside the bezel...
    rimGlow: 0.9, // ...how bright (it turns red and brighter while the beam is in the lens)
  },
  carve: '#ffcf7a', // carved numbers and arrows glow faintly in this warm color...
  carveGlow: 0.55, // ...this bright

  // ── ACT 2'S BEAM: THE BRANCH (Run 10, src/beam/branch.js) ───────────
  // When the Act 1 loop locks, a brass and glass prism rises beside the
  // Switchboard (east of it, standing in the loop's last leg) and splits a
  // second beam off the held loop: the branch. It runs high, over every
  // machine, into each new sector's top mirror. An unsolved sector's mirror
  // is turned away (its back, the receiver, catches the branch); solved, it
  // turns and the branch reaches on, live, to the next sector's receiver.
  branch: {
    height: 2.9, // the branch's height above the sand (meters; every pad is flat at 0): over the machines, into their top mirrors
    prismAlong: 7.5, // the prism stands in the loop's last leg (C back home), this far from where it meets the Switchboard (meters; Run 16: 7.5, was 5: it crowded the panel; it stays on the pad)
    prismFaceAlong: 5, // (Run 16) Honeycomb still faces where the prism stood until Run 15 (this far along), so the branch past its mirror is unchanged
    prismSeconds: 3.5, // once the loop locks, the prism takes this long to rise out of the sand before the branch fires
    growSpeed: 40, // the branch reaches out at this many meters a second (a 150 m leg takes about 4 s)
    turnSeconds: 1.4, // a solved sector's mirror takes this long to turn (or the Liar's shutters to slide down) before the branch moves on
    mirrorDepth: 0.1, // each sector's top mirror is a plate this thick (meters; 0.5 wide and tall like a cube): the branch meets it at grazing angles
    closedTurn: 8, // an unsolved sector's mirror is turned this many of its 16 steps away from sending the branch on (8 = its back to it)
    receiverGlow: 2.6, // how bright a receiver's glass glows red while the branch ends in it
    landChime: 0.2, // the soft chime when the branch lands on the next sector's receiver (its hologram rises there)
    maxLegs: 36, // the most straight pieces the branch is drawn as (Run 12: 19, prism to The Cipher; Run 13: 25, prism to Instructions' receiver; Run 14: 31, prism to the Gate's receiver, with both relays; fixed: the laser mesh's strips, built once at the start)
    lightRange: 85, // only the branch's legs this near you (meters) light the sand and machines (the fixed 8 light slots: a leg further off is fogged out anyway)
    lightMove: 6, // ...and that choice is made again once you have walked this far (meters)
  },
  prism: {
    side: 0.46, // the glass prism's triangle (meters a side)
    height: 3.3, // how tall the whole prism stands (meters): the loop passes through its glass at 1.92 m, the branch leaves it at the branch's height
    glass: '#ffd9b0', // the glass's warm tint
    glow: 1.7, // how bright its glass glows while it splits the beam
    blockRadius: 0.6, // you walk round it (meters)
  },
  // The Ring Locks (lessons 8, 16, 24, 32): when one's sector opens, its
  // ring's byte shows on the Gate column as 8 tall bands of light, top to
  // bottom (lit = 1). THE BANDS PLAN (Run 11): each ring has its own height
  // range, stacked up the column in the order they open (L, O, V, E), each
  // shorter than the one below, since you read it from nearer the Gate
  // (L from Ring 1, 197 m out; E from Ring 4, 62 m out): one draw for all four.
  gateBands: {
    rings: [[13, 43], [46, 70], [73, 91], [94, 106]], // each ring's bands, from foot to top (meters up the column): L (Ring 1, kept from Run 10), O, V, E
    gap: 0.24, // (before Run 18: the hard dark gap between bands; Run 18's bands have soft edges instead: soft)
    radius: 3.14, // the bands' reach round the Gate's axis (meters: the column's surface, 3, and a little): what keeps clear of them (Run 18: drawn inside the column's own shader, no shell)
    color: '#ffd994', // a lit bit's light (Run 19: warmer than the ray's own, a warm gold; was #ffe9b0)
    strength: 2.1, // how bright a lit bit glows, on top of the ray (over 1 blooms)
    dark: 0.32, // (before Run 19: a dark band's thin outline's brightness; Run 19: a dark bit is the ray's own light, the seams count 8)
    fogLeft: 0.05, // they see the fog this much thinner (share of its density): readable from Ring 1, across the disc
    soft: 0.25, // (Run 19) each bit fades into the next over this share of a band's height (Run 18: a lit band's soft edges, 0.2)
    line: 0.035, // (Run 19) the very faint thin seam between bits: this share of a band's height (never thinner than 1.2 pixels; Run 18: a dark band's outline)
    cloud: 0.45, // (Run 18) how much of the column's own clouds shows in a lit band's glow (0 = flat light, 1 = only in the bright clouds)
    solid: 0.35, // (Run 18) a lit band makes the column this much more solid (0..1), so it reads against the water behind
    // (Run 19) THE RAY OF LIGHT: far away the column reads as one tall ray of light; a dark bit is this light, a lit bit a brighter, warmer stretch (color, strength above)
    ray: { color: '#fff1d2', strength: 0.5, solid: 0.6, showFrom: 22, showTo: 80, core: 0.55 }, // its light (pale white gold), how bright (a lit bit adds `strength` on top: about 5× brighter), how solid it makes the column (0..1), it shows from this far (meters: near you the clouds are the column's own light)... to fully this far, how much brighter its core than its sides (a power of the facing: 0 = flat)
    seam: { near: 0.2, far: 0.13, fadeFrom: 30, fadeTo: 200, cloud: 0.1 }, // the very faint seam between bits: this much dimmer near you, this much far away (it fades between these distances, meters, but stays countable from each Ring Lock), how much it dims the clouds near you
    riseSeconds: 3, // they fade in over this long when the sector opens
  },

  // ── ACT 2 AND 3'S MACHINES (Run 10; rules in src/levels/, where things
  // stand in src/levels/act2Layout.js, shapes in src/world/act2Parts.js) ──
  // Each faces the way you come in (the branch arrives over your head from
  // behind you), local x left to right as you face it, z toward you.
  // Meters unless said. Every one: two lanterns, steam, gears and gauges.
  act2: {
    mirrorZ: -0.35, // each machine's top mirror stands this far behind its middle (local z)
    stepBack: 1.8, // after a solve, the close view glides back out after this long (seconds) so you see the branch move on
    leverAngle: 34, // the machines' brass levers swing up or down by this much (degrees)
    lit: '#ffb850', // the amber light of a lit lamp, cell or stone (Act 2's hive)
    litGlow: 2.2, // ...how bright
    lit3: '#7dffc0', // Act 3's counting house lamps (emerald)
    lit3Glow: 2.0,
    pieceSeconds: 0.3, // a stone flipping, a bead sliding, a key going down (seconds)
  },
  honeycomb: {
    cell: 0.34, // a hex cell's radius (meters, middle to corner)
    wallY: 0.4, // the lowest cell row's bottom above the sand (the top row's top then sits under the crystal)
    wallZ: -0.25, // the comb's face (local z)
    digit: { height: 0.2, stroke: 0.03, gap: 0.04 }, // each cell's carved digit (0 to F)
    lamp: 0.024, // a bit lamp's radius under each digit
    lampGap: 0.07, // between its 4 lamps
    hornets: 5, // brass clockwork hornets crawling over the comb
    hornetSize: 0.09, // a hornet's body length (meters)
    hornetSpeed: 1, // how fast they crawl (1 = a slow crawl)
    console: { z: 1.05, width: 1.9, height: 1.0, depth: 0.5 }, // the stone console with the 8 levers (local z of its middle)
    leverGap: 0.16, // between levers in a group of 4...
    groupGap: 0.42, // ...and between the two groups
    leverY: 0.74, // the levers' pivots above the sand (on the console's face)
    plaque: { x: -1.45, z: 1.05, y: 1.6, width: 0.5, height: 0.34 }, // the plaque carved 4C (its middle: local x, z; y above the sand)
    lanterns: [[-2.1, 1.6], [2.2, 1.5]], // two lanterns on the sand (local x, z)
    view: { x: 0, distance: 3.6, height: 1.85, lookHeight: 1.45, seconds: 0.7 }, // the close view
  },
  liar: {
    stone: 0.44, // a shutter stone (meters a side)
    pitch: 0.5, // between stones
    topY: 3.1, // the grid's top above the sand (the branch at 2.9 m strikes its top row)
    z: 0.2, // the grid's face (local z)
    slide: 1.25, // solved, the whole grid slides this far down into its stone sill (the branch then passes over; it takes branch.turnSeconds)
    backSeconds: 1.1, // a wrong flip clacks back after this long
    examples: [[-2.3, 1.4], [2.35, 1.2], [-1.7, -1.6]], // the three small example grids on plinths (local x, z)
    exampleStone: 0.09, // their stones (meters a side)
    mirrorZ: -1.0, // the fixed mirror behind the grid (local z)
    lanterns: [[-1.75, 2.1], [1.8, 2.2]],
    view: { x: 0, distance: 4.2, height: 2.05, lookHeight: 1.85, seconds: 0.7 },
  },
  firstWords: {
    desk: { z: 0.55, width: 2.2, height: 0.86, depth: 0.8 }, // the oak desk the typewriter stands on
    tapeY: [2.05, 1.62], // the two tapes' middles above the sand: the telegraph's DROOL, the typewriter's under it
    tapeWidth: 0.3, // a tape's width (meters; its 8 holes run across it)
    byteGap: 0.13, // between bytes along a tape
    hole: 0.012, // a hole's radius
    keyGap: 0.125, // between keys (Run 13: was 0.105, so each key's 12 cm hit box fits)
    keyRow: 0.12, // between the key rows, front to back (Run 13: was 0.1)
    keyPick: [0.12, 0.1, 0.12], // a key's invisible hit box (meters: wide, tall, deep; Run 13: was 0.097 × 0.06 × 0.09)
    keyRadius: 0.038,
    carriageY: 1.16, // the carriage (its 5 letters show here)
    telegraph: [-1.25, -0.2], // the telegraph mast (local x, z): its relay mirror at the branch's height
    runStone: [3.6, 2.6], // room kept free at the pad's edge for the Run Stone (Run 16; local x, z: front right, clear of the branch)
    maxLetters: 5, // the typewriter takes this many letters
    lanterns: [[-2.0, 1.4], [2.0, 1.5]],
    view: { x: 0.1, distance: 2.4, height: 1.8, lookHeight: 1.6, seconds: 0.7 },
  },
  ringLock: {
    radius: 1.05, // the great brass ring's radius (meters)
    y: 1.55, // its middle above the sand
    wheel: 0.78, // the letter wheel's radius
    turnSeconds: 0.35, // the wheel turns to its next letter in about this long
    tone: 0.45, // the deep tone when it opens
    lanterns: [[-2.0, 1.3], [2.0, 1.25]],
    view: { x: 0, distance: 3.6, height: 1.75, lookHeight: 1.55, seconds: 0.7 },
  },
  abacus: {
    width: 1.5, // the frame's inside width (8 rods)
    rowY: [2.2, 1.6, 1.0], // each row's middle above the sand (row 1, row 2, row 3: the one you set)
    rod: 0.44, // a rod's height (a bead rides up or down it)
    bead: 0.06, // a bead's radius
    beat: 0.75, // the small adder counts up by one each beat (seconds: the Gate's heartbeat)
    ripple: 0.12, // ...a carry ripples across its rods this far apart (seconds)
    adder: [1.75, 0.35], // the small working adder (local x, z)
    lanterns: [[-1.95, 1.4], [2.35, 1.6]],
    view: { x: 0.2, distance: 3.3, height: 1.8, lookHeight: 1.55, seconds: 0.7 },
  },
  rails: {
    lampY: 1.25, // the register's 8 lamps above the sand
    pitch: 0.2, // between lamps (and the comb's mirrors)
    combY: 2.15, // the comb of mirrors riding the rail above them
    shiftSeconds: 0.45, // the comb slides one place in this long
    levers: [-1.45, 0.7], // the three big levers' stand (local x, z)
    plaque: { x: 1.4, z: 0.8, y: 1.6, width: 0.46, height: 0.32 }, // the plaque carved 11 (eye level)
    lanterns: [[-2.2, 1.5], [2.25, 1.35]],
    view: { x: -0.2, distance: 3.4, height: 1.8, lookHeight: 1.5, seconds: 0.7 },
  },
  // ── RING 2 (Run 11): lessons 11 to 16, Act 3's clockwork counting house ──
  // (rules in src/levels/, places in act2Layout.js, shapes in world/act3Parts.js)
  multiplier: {
    pitch: 0.19, // between the engine's 8 columns (bits)
    regY: 2.3, // the fixed carved register (00001011) on top: its row above the sand
    rowY: [1.95, 1.7, 1.45, 1.2], // the 4 rows that hold it shifted 0, 1, 2 and 3 places left
    sumY: 0.78, // the running sum register's lamps
    carryY: 0.93, // the carry lamps over the sum (a carry ripples across them)
    drop: 0.14, // a row dropped into the sum slides this far forward, toward you (meters)
    leverX: 1.15, // each row's big lever (local x, on the frame's right)
    ripple: 0.09, // a carry ripples across one column in this long (seconds)
    plaque: { x: -1.5, z: 0.95, y: 1.6, width: 0.62, height: 0.3 }, // the ornate plaque carved ×0101 (eye level)
    lanterns: [[-2.2, 1.5], [2.2, 1.45]],
    view: { x: 0.2, distance: 3.2, height: 1.8, lookHeight: 1.55, seconds: 0.7 },
  },
  darkRing: {
    y: 1.5, // the dark iron ring's middle above the sand
    radius: 1.02, // its outer edge (meters)
    marks: 0.8, // its 16 carved marks sit this far from the hub
    mark: 0.17, // a mark's shutter (meters a side)
    hub: 0.2, // the brass hub's radius (the pointer turns on it)
    beat: 0.75, // the pointer steps round one mark a beat (seconds: the Gate's heartbeat)
    stepSeconds: 0.22, // ...each step takes this long
    flipSeconds: 0.5, // the ring's shutters flip round in this long when the invert lever is pulled...
    flipStagger: 0.025, // ...one after another, this far apart (seconds)
    console: { z: 1.05, width: 2.3, height: 0.95, depth: 0.5 }, // the stone console with the 8 levers and the invert and +1 levers
    leverGap: 0.15, // between the 8 levers
    leverY: 0.7, // their pivots above the sand
    bigX: 0.92, // the invert lever (left) and the +1 lever (right) stand this far out from the middle (local x)
    plaque: { x: 1.65, z: 0.4, y: 1.6, width: 0.42, height: 0.3 }, // the plaque carved −6
    lanterns: [[-2.15, 1.55], [2.3, 1.6]],
    view: { x: 0, distance: 3.4, height: 1.8, lookHeight: 1.45, seconds: 0.7 },
  },
  takeAway: {
    shift: -4.5, // the machine stands this far east of its sector's middle (meters; minus = west): off the held loop's first leg (x = 0), which runs right through the sector
    width: 1.5, // the frame's inside width (8 rods), like the Abacus
    rowY: [2.15, 1.55, 0.95], // row 1 (fixed 01011001), row 2 (yours), the sum row (the engine's)
    rod: 0.42, // a rod's height
    bead: 0.058, // a bead's radius
    ripple: 0.09, // the sum's carry ripples across one rod in this long (seconds)
    ballDrop: 0.55, // the carry ball falls this far into its tray (meters)
    levers: [-1.55, 0.75], // the invert and +1 levers' stand (local x, z)
    plaque: { x: 1.6, z: 0.6, y: 1.62, width: 0.84, height: 0.4, text: 0.09 }, // the plaque carved 01011001 over − 00011101 (eye level, at the frame's right); text: its digits' height (Run 16: 9 cm, was 7.5; the plaque wider)
    lanterns: [[-2.3, 1.45], [2.25, 1.5]],
    view: { x: 0, distance: 3.3, height: 1.8, lookHeight: 1.5, seconds: 0.7 },
  },
  overflow: {
    start: 250, // the counter's start (11111010)
    wheelY: 2.15, // the odometer's 8 bit wheels' axle above the sand
    wheel: 0.13, // a wheel's radius
    wheelWidth: 0.15, // ...and width
    pitch: 0.19, // between wheels
    countRate: 9, // the wheels count this many a second as they roll to the new total
    hookY: 1.45, // the 5 hooks under the odometer
    shelfY: 0.5, // the weights rest on a shelf this high until hung
    hookGap: 0.34, // between hooks
    ballDrop: 0.6, // the 9th bit's ball falls this far into its tray (meters)
    plaque: { x: -1.55, z: 0.85, y: 1.6, width: 0.34, height: 0.3 }, // the plaque carved 3
    lanterns: [[-2.25, 1.4], [2.2, 1.55]],
    view: { x: 0, distance: 3.3, height: 1.85, lookHeight: 1.6, seconds: 0.7 },
  },
  vault: {
    door: { y: 1.82, z: 0.28, radius: 1.24, depth: 0.26 }, // the great round door: its middle above the sand and its local z (it closes against the frame's face; the branch at 2.9 m strikes its top)
    frame: 1.5, // the carved stone and brass frame's outer radius round it
    mirrorZ: -0.6, // the mirror inside, behind the door (local z)
    openAngle: 100, // the door swings open this far (degrees, on its left hinge; its bolts slide back first; it takes branch.turnSeconds)
    lecterns: [[-1.25, 3.3], [0, 3.5], [1.25, 3.3]], // the three equation plaques' stone lecterns (local x, z), clear of the door's swing
    plaqueY: 1.45, // each plaque's middle above the sand
    plaqueText: 0.09, // ...its equation's height (Run 16: 9 cm, was 7)...
    plaqueWidth: 0.98, // ...and the plaque's width (Run 16: was 0.84)
    leverY: 1.0, // each row of 4 levers
    leverGap: 0.15,
    leverPick: [0.145, 0.5, 0.36], // a lectern lever's invisible hit box (meters: wide, tall, deep; Run 13: was 0.12 × 0.42 × 0.3: the close view stands 5.4 m back)
    wingStone: [-4.0, 1.2], // room kept free at the pad's edge for the Wing Stone (Run 16; local x, z)
    lanterns: [[-2.3, 1.7], [2.35, 1.6]],
    view: { x: 0, distance: 5.4, height: 1.85, lookHeight: 1.45, seconds: 0.7 },
  },
  ringLockO: {
    lanterns: [[-2.0, 1.3], [2.0, 1.25]], // the same brass lock as Ring Lock L (ringLock), its own two lanterns
  },

  // ── ACT 4: LOGIC AND LIGHT (Run 12; rules in src/levels/, places in
  // src/levels/act4Layout.js, shapes in src/world/act4Parts.js) ──────────
  // A glass and optics observatory: brass telescopes and lens mounts,
  // prisms, armillary rings, glass domes and cases, star wheels carved in
  // stone, violet crystals and violet lamps. Every small logic beam inside a
  // machine is a glowing glass rod (lit by the machine's own draw).
  act4: {
    beat: 0.75, // the Gate's heartbeat: Act 4's inputs step one combination (00, 01, 10, 11) a beat (seconds)
    lit: '#c79cff', // Act 4's violet lamps and lit glass rods
    litGlow: 2.1, // ...how bright
    rod: 0.016, // a logic beam's glass rod (its radius, meters)
  },
  doors: {
    frameZ: 0.3, // the brass observatory frame and its two glass doors stand here (local z)
    width: 1.8, // the doorway (two doors, each half of it)
    sill: 0.7, // the doors stand on a carved stone step this high (its face carries the target and live rows)
    height: 3.35, // the doors' top above the sand (they catch the branch at 2.9 m: a glass eye at their meeting edge)
    depth: 0.1, // a door's thickness
    frameTop: 3.75, // the frame's lintel top (its glass dome and armillary ring stand on it)
    mirrorZ: -0.75, // the fixed mirror behind the doors (local z)
    openAngle: 100, // solved, the doors swing open this far (degrees, inward, each on its outer hinge; over branch.turnSeconds)
    rows: { x: -0.4, y: 0.42, gap: 0.12 }, // under the doors: the target row (left) and the live row (right) of 4 lamps each, on the step's face (middle x, height, lamp spacing)
    console: { x: 0.95, z: 1.65, width: 1.1, depth: 0.5, height: 0.95 }, // the carved stone console with the A and B rods and the three crystal sockets on its brass board
    board: { height: 0.8, emitX: -0.42, rodA: 1.6, rodB: 1.2, socketX: -0.08, joinX: 0.3 }, // the board (its height over the console), the emitters' x, A's and B's rod heights, the two input sockets' x and the join's x (all local to the console)
    demos: [[-2.05, -0.45], [-2.05, 0.5], [-2.05, 1.45]], // the three demo gates' plinths (NOT, AND, OR; local x, z)
    demoY: 1.0, // their gates sit this high
    turnSeconds: 0.35, // a crystal's half turn when clicked (seconds)
    lanterns: [[-2.55, 2.45], [2.3, 0.05]],
    view: { x: 0.2, distance: 4.0, height: 1.95, lookHeight: 1.2, seconds: 0.7 },
  },
  poppy: {
    bed: { z: 0.5, y: 0.78, pitch: 0.5 }, // the carved stone bed (its middle local z, its top above the sand) and the poppies' spacing (row 1 is the far row)
    stem: 0.34, // a poppy's brass stem above the bed
    bloom: 0.1, // its glass bloom's radius
    dip: 0.06, // a pressed poppy dips this far (meters)
    dipSeconds: 0.25, // ...and back over this long
    mirrorZ: -0.75, // its top mirror (local z), on a brass post behind the bed
    demo: { x: 2.05, z: 1.75, gap: 0.36 }, // the demo bed beside it (local x, z) and its 2 poppies' spacing
    armSwing: 0.95, // the demo's brass arm swings this far between its poppies (radians)
    lanterns: [[-2.35, 1.75], [2.3, -0.45]],
    view: { x: 0, distance: 2.8, height: 2.35, lookHeight: 0.85, seconds: 0.7 },
  },
  truth: {
    door: { y: 1.58, z: 0.25, radius: 1.45, depth: 0.34 }, // the great round carved stone door: its middle above the sand and its local z (the branch at 2.9 m strikes its top)
    roll: 3.25, // solved, it rolls aside to the right this far (meters, over branch.turnSeconds)
    frame: { x: 1.75, z: -0.3, top: 3.4 }, // its carved pillars (either side, local x and z: set just behind the door's track) and the lintel's top
    stones: [-0.78, 0, 0.78], // the three sealed truth stones set in the door (local x)
    stoneY: 1.3, // ...their height (their lamps sit over them)
    bench: { z: 1.4, width: 3.0, depth: 0.5, height: 0.85 }, // the carved stone bench in front: each stone's two levers and its cradle
    leverGap: 0.22, // a stone's A and B levers apart
    mirrorZ: -0.85, // the fixed mirror behind the door (local z)
    turnSeconds: 0.35, // a cradle's crystal turns to the next in this long (seconds)
    lanterns: [[-2.55, 1.95], [2.6, 2.3]],
    view: { x: 0, distance: 4.0, height: 1.85, lookHeight: 1.2, seconds: 0.7 },
  },
  oneCrystal: {
    boards: [[-1.62, 0.55, 0.35], [0, 0.2, 0], [1.62, 0.55, -0.35]], // the three boards in their glass cases (NOT, AND, OR): local x, z, and their turn toward the middle (radians)
    board: { y: 1.4, width: 1.15, height: 0.95 }, // a board's middle above the sand, and its size
    // where each board's pieces sit on it (u across, v up, from its middle): its A and B emitters, its crystals, and each crystal's two feed mirrors
    pieces: [
      { a: [-0.46, 0.22], b: [-0.46, -0.12], crystals: [[0.12, 0.05]], feeds: [[[-0.12, 0.15], [-0.12, -0.05]]] },
      { a: [-0.48, 0.22], b: [-0.48, -0.12], crystals: [[-0.12, 0.05], [0.3, 0.05]], feeds: [[[-0.28, 0.14], [-0.28, -0.04]], [[0.14, 0.14], [0.14, -0.04]]] },
      { a: [-0.48, 0.25], b: [-0.48, -0.17], crystals: [[-0.2, 0.2], [-0.2, -0.12], [0.3, 0.04]], feeds: [[[-0.32, 0.26], [-0.32, 0.14]], [[-0.32, -0.06], [-0.32, -0.18]], [[0.15, 0.12], [0.15, -0.04]]] },
    ],
    rowsV: [0.37, -0.36], // the carved target row (top) and the live row (bottom) on each board
    mirrorZ: -0.6, // the great NAND crystal (the top mirror), on its brass post behind the middle board
    turnSeconds: 0.3, // a feed mirror turns to its next source in about this long (seconds)
    feedPick: 0.12, // a feed mirror's invisible hit box (meters a side; Run 13: was 0.09)
    lanterns: [[-2.6, 1.8], [2.6, 1.75]],
    view: { x: 0, distance: 3.2, height: 1.8, lookHeight: 1.38, seconds: 0.7 }, // close: its feed mirrors are small
  },
  halfAdder: {
    board: { y: 1.35, width: 1.2, height: 1.05 }, // the brass and glass adder's board (its middle above the sand, its size)
    emitters: [-0.16, 0.16], // A's and B's emitters across its top (local x)
    sockets: [-0.3, 0.3], // the carry (left) and sum (right) sockets (local x)...
    socketY: 1.38, // ...at this height
    lampY: 1.0, // the carry and sum lamps under them
    table: { x: -1.55, z: 0.75, y: 1.3, width: 0.8, height: 0.9, text: 0.09 }, // the carved table of 4 rows on its stone stand (left): its middle, its size; text: its a + b = digits (Run 16: 9 cm, were 7)
    turnSeconds: 0.3, // a socket's crystal turns to the next gate in this long (seconds)
    mirrorZ: -0.45, // its top mirror (local z)
    lanterns: [[-2.4, 1.9], [2.25, 1.45]],
    view: { x: -0.45, distance: 3.4, height: 1.85, lookHeight: 1.3, seconds: 0.7 },
  },
  fullAdder: {
    stationX: [2.4, 0.8, -0.8, -2.4], // the 4 stations (local x: station 0, the 1s, on the right)
    station: { width: 0.9, height: 1.45, depth: 0.5 }, // each small glass case on its carved plinth
    stoneY: 1.78, // the two carved stones over each station (its bit of each number)
    mirrorX: [1.6, 0, -1.6], // the 3 carry mirrors on brass posts between the stations (local x)...
    mirrorY: 0.95, // ...their height...
    mirrorFront: 0.45, // ...and how far in front of the stations (local z)
    mirrorAway: 70, // a carry mirror turned away stands this far off linking (degrees)
    fifth: -3.4, // the fifth lamp (the last carry) on the left (local x)
    plaques: [[-2.3, 2.2], [0, 2.4], [2.3, 2.2]], // the three carved sums' lecterns in front (local x, z), the active one glowing
    plaqueY: 1.0, // their slanted plaques' height
    plaqueText: 0.09, // ...their sums' digits (Run 16: 9 cm, were 6.5)...
    plaqueWidth: 0.92, // ...and the plaques' width (Run 16: was 0.8)
    sumBeats: 4, // each sum is fed for this many beats before the next
    turnSeconds: 0.3, // a socket's crystal or a carry mirror turns in about this long (seconds)
    crystalPick: [0.24, 0.34, 0.22], // a carry crystal's invisible hit box (meters: wide, tall, deep; Run 13: was 0.16 × 0.28 × 0.16)
    mirrorPick: [0.3, 0.3, 0.2], // a carry mirror's (Run 13: was 0.2 × 0.22 × 0.14)
    mirrorZ: -0.65, // its top mirror (local z), on a brass post behind the middle
    lanterns: [[-4.0, 1.45], [4.0, 1.5]],
    view: { x: 0, distance: 4.6, height: 2.0, lookHeight: 1.2, seconds: 0.7 }, // wide: four stations and the fifth lamp
  },
  // ── RUN 13: The Cipher and Ring Lock V finish Act 4; The Clock, Light
  // Jars and Addresses start Act 5 (rules in src/levels/, places in
  // src/levels/act5Layout.js, shapes in world/act4Parts.js and act5Parts.js) ──
  // A shift is [x, z] in world meters (x east, z south) from the sector's middle.
  cipher: {
    relay: [-80, -100], // its branch goes first to a fixed brass relay mirror on the open sand here (world x, z: Ring 3 slice 8's far side, 24 m past the West Mirror), then on to Ring Lock V: a straight leg would cross the loop twice right beside the West Mirror
    relayGlow: 0.55, // the relay's glass glows this softly while the branch passes it
    tablet: { z: -0.25, y: 1.98, width: 3.0, height: 1.16, depth: 0.24 }, // the carved stone tablet: its local z, its middle above the sand, its size
    rowY: [2.38, 2.14, 1.9, 1.66], // the 4 coded rows (each with its live row and type wheel) on the tablet, top to bottom
    lampGap: 0.13, // between a row's 8 lamps (and the key levers under the live rows)
    codedX: -0.8, // the coded rows' middle (local x)...
    xorX: -0.13, // ...the carved XOR ring between them...
    liveX: 0.55, // ...the live rows' (coded XOR key)...
    wheelX: 1.28, // ...and the type wheels' (each shows its live byte's letter, blank if none)
    wheel: 0.075, // a type wheel's radius
    wheelSeconds: 0.3, // a type wheel rolls to its new letter in about this long
    console: { x: 0.3, z: 0.55, width: 2.2, depth: 0.5, height: 0.95 }, // the brass XOR engine in front of the tablet (its 8 key levers on its face)
    leverY: 0.68, // the key levers' pivots above the sand
    emblem: { x: -0.4, y: 0.62, r: 0.22 }, // the carved Ring 1 emblem beside the levers (on the engine's face): the disc, its outer ring lit, Ring Lock L's wedge marked
    demo: { x: -2.15, z: 0.85, y: 1.08 }, // the demo plinth (local x, z; its brass plate's height): one byte XORed with one key twice by a brass arm
    demoBeats: 2, // the demo's arm passes over the key once every this many beats (the Gate's 0.75 s)
    armSwing: 1.1, // ...swinging this far (radians) from one side of the key row to the other
    mirrorZ: -0.8, // its top mirror, behind the tablet (local z)
    lanterns: [[-2.6, 1.75], [2.35, 1.15]],
    view: { x: 0.2, distance: 3.6, height: 1.85, lookHeight: 1.45, seconds: 0.7 },
  },
  ringLockV: {
    shift: [-4.6, 2.5], // Ring Lock V stands this far from its sector's middle (west, toward the Gate): off the held loop's first leg (x = 0), which runs right through Ring 3 slice 1
    lanterns: [[-2.0, 1.3], [2.0, 1.25]], // the same brass lock as Ring Lock L (ringLock), in Act 4's violet, its own two lanterns
  },

  // ── ACT 5: THE MACHINE (Run 13: lessons 25 to 27) ───────────────────
  // An organ and engine hall: organ pipe ranks, bellows that breathe,
  // flywheels, pistons, a spinning flyball governor, riveted iron and
  // brass, ice blue lamps and crystals; every small beam a glass rod.
  act5: {
    beat: 0.75, // the Gate's heartbeat (seconds): The Clock's beat lamp, Light Jars' data rail (a byte a beat)
    lit: '#9fe6ff', // Act 5's ice blue lamps, jars and lit glass rods
    litGlow: 2.1, // ...how bright
    rod: 0.016, // a glass rod's radius (meters)
    bellowsSeconds: 3.2, // the bellows breathe in and out once in this long
    bellowsRise: 0.09, // ...rising this far (meters)
    flywheelTurns: 50, // the flywheels turn this many whole times per 300 s (the clock's loop)
    pistonStroke: 0.09, // ...and their pistons ride their cranks this far either way (meters)
  },
  clock: {
    shift: [5.8, 2.2], // The Clock stands this far from its sector's middle (east, toward the Gate): off the held loop's first leg (x = 0), which runs right through Ring 4 slice 1
    period: 0.125, // each lever count makes the tick this much longer (seconds: the 4 levers' count × 1/8 s; 0 = stopped)
    wheel: { z: 0.25, radius: 0.95, lift: 0.72, hub: 0.24, blades: 8, depth: 0.09 }, // the great shutter wheel in the branch: its local z, radius; closed its middle is `lift` under the branch's height (its glass eye catches it); solved it lifts so its open hub lets the branch through; its blades
    frame: { x: 1.13, top: 4.15 }, // its riveted iron frame: two posts (local x either side) and the top beam (the governor stands on it)
    mirrorZ: -0.8, // the fixed mirror behind the wheel (local z)
    beatLamp: { x: 1.05, z: 1.25, y: 1.5 }, // the beat lamp on its brass stand (fed by brass cables from the Gate)
    cableRun: 4.5, // ...its cables run this far along the sand toward the Gate before they dive in (meters)
    escapement: { x: -1.3, z: 1.05, y: 1.18 }, // the escapement (its wheel and anchor), its hammer and the small bell, on a stone pedestal
    console: { x: 0, z: 1.85, width: 0.95, depth: 0.42, height: 0.95 }, // the 4 levers' console
    leverGap: 0.17, // between its 4 levers (up = 1, the left one 8)
    leverY: 0.7,
    governorSpeed: 6, // solved, the flyball governor spins up to this (radians a second)
    hammerLift: 0.75, // the hammer draws back this far between strikes (radians), then falls onto the bell on the tick
    ringSeconds: 0.35, // the bell glows this long after a strike
    tickVolume: 0.07, // the bell's tick (only heard in the close view)
    lanterns: [[-2.05, 1.55], [1.8, 0.35]],
    view: { x: -0.1, distance: 3.6, height: 1.9, lookHeight: 1.35, seconds: 0.7 },
  },
  lightJars: {
    pitch: 0.3, // between the 8 jars (local x: the first, the byte's highest bit, on the left)
    jar: { radius: 0.1, height: 0.42, y: 0.92 }, // a glass jar (its foot stands on the bench this high)
    bench: { z: 0.15, depth: 0.5 }, // the riveted iron and stone bench the jars stand on
    railY: 2.15, // the data rail's 8 lamps (over the jars), fed by the branch: 4 bytes a beat each, then 4 dark beats
    beadSeconds: 1.6, // the held light runs once round a jar's little loop of mirrors in this long
    writeFlash: 0.35, // the glass rods from the rail to the jars glow this long when a write lands
    levers: { z: 1.05, x: [-0.35, 0.35], y: 0.85 }, // the write lever (left) and the clear lever (right) on their stand (local z, x, pivot height)
    springSeconds: 0.45, // a pulled lever springs back up after this long
    plaque: { x: -1.75, z: 0.85, y: 1.6, width: 0.4, height: 0.3 }, // the plaque carved 45 (eye level)
    mirrorZ: -0.75, // its top mirror, behind the bench (local z)
    lanterns: [[-2.2, 1.6], [2.25, 1.45]],
    view: { x: 0, distance: 3.3, height: 1.85, lookHeight: 1.45, seconds: 0.7 },
  },
  addresses: {
    wall: { z: -0.2, width: 1.5, depth: 0.3, top: 2.62 }, // the riveted iron memory wall (its local z, size, top above the sand)
    rowY: 2.42, // the first row (address 000) of jars, at the top...
    rowGap: 0.2, // ...each next row this far under it
    jarGap: 0.12, // between a row's 8 small jars
    jar: { radius: 0.035, height: 0.11 }, // a small jar
    dotsX: -0.68, // the row numbers, carved as 3 dots, at the wall's left (local x of their middle)
    shutterOpen: 1.35, // the chosen row's iron shutter swings up this far (radians)
    shutterSeconds: 0.35, // ...in about this long
    mirror: { x: 0.95, z: 0.45 }, // the reading mirror on its pivot in front of the wall (local x, z); it tilts to face the chosen row
    console: { z: 1.2, width: 1.5, depth: 0.45, height: 0.95 }, // the console: the 3 address levers on its face, the read register, Light Jars' byte and the comparator lamp on its board
    leverGap: 0.17,
    leverY: 0.7,
    rodY: 0.22, // the 8 glass rods from Light Jars run this high over the sand...
    rodGap: 0.022, // ...this far apart...
    postEvery: 3.5, // ...on brass posts about this far apart (meters)
    mirrorZ: -0.75, // its top mirror, behind the wall (local z)
    lanterns: [[-2.1, 1.5], [2.2, 1.35]],
    view: { x: 0.1, distance: 3.4, height: 1.85, lookHeight: 1.5, seconds: 0.7 },
  },

  // ── ACT 5 GOES ON (Run 14: lessons 28 to 32) ────────────────────────
  // The program engine (levels/program.js), shared by Instructions, Loops,
  // Choices and The Broken Program: a 4 by 4 board of lamps (cells 0 to F
  // in reading order) with a little brass pixel bot that stands on cell A,
  // and a punched brass roll of lines (an organ roll), one line run a beat.
  program: {
    restBeats: 4, // a run that ends rests this many beats (the bot glowing), then the board clears and it runs again
    stingBeats: 2, // a run stopped by a hornet (it buzzes, the machine flushes red) reruns after this many beats
    moveSeconds: 0.3, // the bot slides from cell to cell in about this long
    wheelSeconds: 0.22, // a clicked wheel turns to its next face in about this long
    pitch: 0.2, // between the roll's lines (meters, top to bottom)
    row: { pointer: -0.5, number: -0.4, op: -0.25, arg: -0.02, lamps: 0.12, lampGap: 0.047 }, // each line's parts along it (local x from the roll's middle): the pointer lamp, the carved line number, the opcode wheel, the operand wheel, the first of its 8 byte lamps (Run 16: wider apart for the bigger drums)
    wheel: { radius: 0.1, length: 0.075, digit: 0.048 }, // a hex wheel (a 16 sided brass drum on an upright axle, a hex digit carved on each face, along the axle; Run 16: digits 4.8 cm, were 3 cm on 8.5 cm drums turning on a level axle)
    hit: 0.15, // every wheel's (and line number's) invisible hit box (meters across: at least 12 cm)
    // (Run 19) THE ODOMETER WINDOW: every drum sits behind a brass faceplate with ONE window showing only the digit facing you (the drum's other faces hidden in a brass housing back to the roll)
    paneStripes: 22, // (Run 19) the window glass's glint: thin diagonal streaks, this many to a meter...
    paneShine: 0.7, // ...this bright (only the glint is drawn: the digit shows through)
    window: { gap: 0.004, width: 0.031, stepWidth: 0.08, over: 0.012, margin: 0.026, plate: 0.004, bezel: 0.003, condense: 0.72 }, // the plate's gap in front of the drum's corners (meters), the window's width (meters; a step wheel's: stepWidth), its height (the digit and this much), the plate this much wider and taller than the drum, the plate's and its polished bezel's thickness (meters), the drums' carved digits narrowed to this share of their width (odometer digits: the neighbors stay hidden from an angle)
    cell: 0.13, // the board's cell (meters)
    tilt: 0.32, // the board leans back this far (radians)
    botGlow: [0.3, 1.7], // the bot's eye glows this much while it runs, and while it rests at the end
    red: 0.75, // a sting: the machine flushes this red (0..1, the loop's red) for the sting's beats
    hornetBuzz: 0.35, // ...and the hornet it landed on shakes this far (radians)
    buzzVolume: 0.07, // ...and buzzes (only heard in the close view; 0 = silent)
    buzzSeconds: 0.6, // ...this long
    demoKeep: 4, // a demo board keeps the last this many cells lit (its program runs forever)
    // the engine hall round each program machine (local x, z): its rank of organ pipes [from x, to x, z, how many, how tall], its bellows [x, z], its flywheel and piston [x, z, radius], its steam valve [x, y, z]
    hall: { pipes: [0.3, 1.35, -0.75, 7, 1.95], bellows: [2.05, -0.45], flywheel: [-1.75, -0.55, 0.32], steam: [-0.75, 0.4, -1.2] },
    targetStand: 0.95, // a target board's stone plinth is this tall (its slab stands on it)
    targetDigit: 0.75, // a target board's carved step digits are this share of its cell (Run 16: was 0.5; with 12 cm cells, 9 cm digits)
  },
  instructions: {
    roll: { x: -0.58, z: 0.22, top: 1.95 }, // the main roll (6 lines): its middle (local x), its face (local z), line 0's height
    board: { x: 0.62, y: 1.3, z: 0.35 }, // the pixel board's middle (it leans back: program.tilt)
    target: { x: 1.65, z: 0.6, y: 1.32, cell: 0.12 }, // the target board on its plinth: the path carved as step digits (Run 16: 12 cm cells, were 8.5)
    demo: { x: -1.95, z: 0.85, y: 1.12, cell: 0.055 }, // the demo plinth: a small board running 10 21 24 31 forever
    mirrorZ: -0.8, // its top mirror, behind the roll (local z)
    lanterns: [[-2.55, 1.75], [2.45, 1.5]],
    view: { x: -0.05, distance: 2.5, height: 1.75, lookHeight: 1.45, seconds: 0.7 },
  },
  loops: {
    roll: { x: -0.55, z: 0.22, top: 1.75 }, // its roll (4 lines)
    board: { x: 0.62, y: 1.3, z: 0.35 },
    target: { x: 1.65, z: 0.6, y: 1.32, cell: 0.12 }, // the 8 step cycle carved (and its arrow from 8 back to 1) (Run 16: 12 cm cells)
    mirrorZ: -0.8,
    mirrorRing: { radius: 0.55, below: 0.36, mirrors: 8, beadSeconds: 2.4 }, // the ring of small mirrors round its top mirror (this far under it), and the bead of light running round it once solved
    lanterns: [[-2.3, 1.6], [2.4, 1.4]],
    view: { x: 0.0, distance: 2.4, height: 1.75, lookHeight: 1.4, seconds: 0.7 },
  },
  choices: {
    roll: { x: -0.58, z: 0.3, top: 1.85 }, // its roll (5 lines; the ADD wheels have only 4 faces: 1, 4, C, F)
    board: { x: 0.62, y: 1.3, z: 0.42 }, // the hornet maze: the nest on cell 0
    demo: { x: -1.95, z: 0.95, y: 1.12, cell: 0.055 }, // the demo plinth: 13 2F 44 31 counts down and lets the bot out
    shutter: { z: -0.35, width: 1.1, height: 1.0, depth: 0.08, lift: 1.2 }, // the great iron shutter in the branch (its glass eye at the branch's height); solved it lifts this far
    frame: { x: 0.74, top: 4.75 }, // its frame's two posts (local x either side) reach over the branch (it passes between them), the lifted shutter under their top beam
    stepWheel: 0.07, // the step wheels' radius (4 sided drums)
    stepLabels: { digitX: -0.021, arrowX: 0.022, arrow: 0.026 }, // (Run 19) on each face: its digit's middle and its arrow's (local x, meters, across the face) and the arrow's size (so both fit the odometer window)
    mirrorZ: -0.9, // the fixed mirror behind the shutter
    lanterns: [[-2.5, 1.85], [2.4, 1.6]],
    view: { x: -0.05, distance: 2.5, height: 1.75, lookHeight: 1.45, seconds: 0.7 },
  },
  brokenProgram: {
    shift: -10, // The Broken Program stands this many degrees round Ring 1 from its sector's middle, toward slice 7 (its pad, crystals and wisps go with it): a straight leg from slice 8's middle to Ring Lock E would run down slice 8 through The Dark Ring and the West Mirror
    roll: { x: -0.55, z: 0.25, top: 2.27 }, // its roll (10 lines, every wheel clickable; one line open at a time)
    pitch: 0.19, // (its lines are a little closer)
    board: { x: 0.68, y: 1.35, z: 0.38 },
    target: { x: 1.7, z: 0.62, y: 1.32, cell: 0.12 }, // the E carved (Run 16: 12 cm cells)
    mirrorZ: -0.8,
    lanterns: [[-2.3, 1.7], [2.45, 1.5]],
    view: { x: 0.0, distance: 2.7, height: 1.8, lookHeight: 1.45, seconds: 0.7 },
  },
  ringLockE: {
    shift: [-2.83, 2.83], // Ring Lock E stands this far from its sector's middle (world meters: 4 m south west) so the leg in from The Broken Program keeps well off the West Mirror
    lanterns: [[-2.0, 1.3], [2.0, 1.25]], // the same brass lock as Ring Locks L, O and V, in Act 5's ice blue
  },
  relayI: [0, 86], // Instructions' branch goes first to a second fixed relay mirror on the open sand here (world x, z: south of the Pulley's backstop), then on to Loops: a straight Ring 4 chord would pass 4 m outside the Gate area and cross the loop twice
  gateReceiver: {
    radius: 3.12, // the brass ring round the Gate column (meters from its middle), at the branch's height: the branch ends in it (Run 15 builds the finale on it)
    band: 0.2, // (Run 18) its slim brass band's height (meters)
    lip: 0.012, // ...its polished lips top and bottom (tube radius, meters)
    strip: { height: 0.045, out: 0.006 }, // ...the narrow glass strip in it: its height, how far it stands proud of the brass (meters)
    glow: 2.2, // the strip's warm red where the branch lands (Run 18: was 3.0, the whole band)
    glowReach: 0.55, // (Run 18) ...only this far round the spot it lands on (meters), softly; a faint rest elsewhere
    // (Run 19) ITS MOUNT: four fluted brass struts from the collar at the column's foot up to the ring (Act 5's organ and engine hall look), part of its one draw
    mount: {
      bearings: [70, 160, 250, 340], // where the struts stand round the column (degrees clockwise from north): clear of the loop's leg through the column (0 and 180), the branch's landing (311) and the processor's rods (122)
      foot: 3.24, // a strut's foot, this far from the Gate's middle (meters: on the collar, just off the column's surface at 3)
      plinth: 0.36, // ...on a small carved stone plinth this tall (a little over the collar's 0.32, so it stands before the collar rises too)
      radius: 0.034, // a strut's radius (meters); fluted: 12 flutes, each this share deep...
      flutes: 12,
      flute: 0.2,
      clamp: 0.075, // the riveted clamp round the ring where a strut meets it: its half width along the ring (meters)
      gearAt: 0.95, // a small brass gear pair on each strut this high (meters)...
      gear: 0.075, // ...the larger one's radius
      turnbuckleAt: 1.7, // a turnbuckle on each strut this high (meters)
      turnbuckle: { length: 0.22, radius: 0.046 }, // ...its barrel
      cable: 3, // a thin cable runs up this strut (its index in bearings) to the ring
    },
  },

  // ── THE GATE FINALE (Run 15: sector 33) ─────────────────────────────
  // The held loop never breaks: A's mirror cube stays at notch 6 for good.
  // The 7 gems set in the GEM CRADLE (a carved stone pedestal beside the
  // Pulley) lift a second mirror, THE CROWN MIRROR, on its own chain behind
  // the frame: one notch a gem, the 7th takes it over the top beam where it
  // tips up to face the cube. THE PROCESSOR (a brass and stone console at
  // the Gate's foot) runs a 5 line program that flashes L, O, V, E; solved,
  // each run sends the word as a beam of light (1 beat a bit) from the
  // column to the Pulley, onto the crown mirror and up into the cube at the
  // top of the dome. The cube opens; a jar sinks to the sand; the note in
  // it reads "♥" (Run 25: only the heart; it read "you won ♥"); then the final shot.
  cradle: {
    at: [-2.6, -0.35], // the cradle's carved stone pedestal (the Pulley's local x, z: beside it, left as you face it)
    top: 1.02, // the pedestal's top above the sand (its brass ring of sockets sits on it)
    ring: 0.2, // the ring of 7 sockets (radius, meters)
    socket: 0.04, // a socket's radius (each set gem glows in it)
    tilt: 0.55, // the ring leans toward you this much (radians)
    gem: '#fff1cc', // a set gem's light (pale gold and white: the Gate's crystals)
    gemGlow: 2.6, // ...how bright
    hit: 0.5, // the cradle's invisible hit box (meters across: a click sets the next gem)
    lanterns: [], // (it shares the Pulley's lanterns)
    view: { x: 0, distance: 1.55, height: 1.75, lookHeight: 1.0, seconds: 0.7 }, // its close view
  },
  crown: {
    size: 0.42, // the crown mirror plate (meters a side, in its brass bezel)
    depth: 0.05, // ...its thickness
    restY: 0.62, // resting low behind the frame: its middle this high above the sand...
    backZ: -0.62, // ...this far behind the frame (the Pulley's local z: away from the Gate)
    topY: 4.9, // one notch a gem it rides up its rails behind the frame to here (its middle)...
    frontZ: 0.48, // ...and the 7th takes it over the top beam to the front (local z), its middle at finale.beamY, tipped up to face the cube
    apexY: 5.5, // the arc over the top beam (a curve through this height)
    sheave: [5.75, -0.07], // its chain's sheave over the top beam (height, local z), on a brass gantry
    gantryX: 0.5, // the gantry's uprights (either side, local x)
    speed: 0.55, // it rides this far a second (meters)
    link: 0.055, // a chain link's length (meters)
    segment: 0.25, // its chain is shown in pieces this long (meters)
    clearance: 0.35, // its path keeps at least this far (meters) off the held loop and the branch (tested)
  },
  processor: {
    bearing: 122, // the processor stands this many degrees round from north (clockwise from the dome: south east, the side facing the Pulley)...
    radius: 9.6, // ...this far from the Gate's middle (meters): off the landing spot's view north, its low glass rods running in to the column's foot
    roll: { x: -1.0, z: 0.12, top: 1.72 }, // its roll of 5 lines (local x of its middle, its face, line 0's height)
    wall: { x: 0.42, z: -0.1, top: 2.55, pitch: 0.118, width: 0.84, depth: 0.22 }, // the memory wall: 16 rows of 8 lamps (address 0 at the top), its address carved as 4 dots
    lampGap: 0.06, // between a row's 8 lamps
    register: { x: 1.62, z: 0.22, y: 1.55, pitch: 0.13 }, // the flash register: up to 4 rows of 8 lamps (the bytes flashed this run, in order)
    rods: { y: 0.22, gap: 0.024, post: 1.6, foot: 3.45 }, // the 8 glass rods from the wall in to the column's foot: height over the sand, spacing, a brass post this often, the foot ring's radius
    footRing: { radius: 3.3, height: 0.32 }, // the brass and carved stone collar round the column's foot the rods feed
    flashSeconds: 2.2, // a flashed byte's light runs up the column in this long
    flashFrom: 0.7, // ...from this high (meters)...
    flashTo: 11.5, // ...to this high (Run 19: the train fades in over its first 1.2 m and out over its last 2.5 m)
    flash: { soft: 0.32, dark: 0.18, spacing: 0.8 }, // (Run 19) its 8 bits as soft pulses of light in a short train: a pulse's soft height (meters: its falloff, about 1.5 m top to bottom), a dark bit's pulse this share of a lit one's, between pulses (meters)
    shutterOpen: 1.2, // a flashed row's brass shutter swings up this far (radians)
    shutterSeconds: 0.3, // ...in about this long
    lanterns: [[-2.45, 0.95], [2.55, 0.85]],
    hall: { pipes: [-1.45, -0.3, -0.75, 6, 2.05], bellows: [2.2, -0.55], flywheel: [-2.05, -0.65, 0.32], steam: [-0.9, 0.4, -1.1] }, // its engine hall (local): organ pipes [from x, to x, z, how many, how tall], bellows [x, z], flywheel [x, z, radius], steam valve [x, y, z]
    enterRadius: 2.6, // walk this near its middle and it turns solid out of its hologram
    view: { x: 0.25, distance: 2.9, height: 1.85, lookHeight: 1.55, seconds: 0.7 },
  },
  finale: {
    beamY: 4.52, // the finale beam's height: from the column toward the Pulley, over everything, into its top beam's brass face (until the crown mirror is up)
    beamColor: '#ffe7b0', // its light (warm white gold: the Gate's)
    beamCore: '#fffaf0', // its core
    bitOn: 2.0, // a lit bit (1): the beam this bright...
    bitOff: 0.22, // ...a dark bit (0) this faint...
    gapBeats: 4, // ...and after the word's 32 bits it is dark this many beats
    spot: '#ff4a2a', // the red spot it burns on the top beam
    spotSize: 0.55, // ...its glow (meters across)
    cube: {
      y: 236, size: 16, glow: '#ffe2a0', edgeGlow: 1.4, spinSeconds: 40, fogLeft: 0.06, // the black cube at the top of the dome: its middle's height, its size, its glowing edges, one turn, how thin the fog looks to it
      // (Run 25) its edges IRIDESCENT (a thin film, oil slick colors), not yellow: soft, never bright
      iris: { strength: 1, view: 1.6, along: 0.045, drift: 0.02 }, // how much (0: the old yellow), how far the hue turns from facing you to grazing, along the edge (a meter), over time (a second)
    },
    chordSeconds: 7, // the deep chord when the cube takes the whole word
    stopSeconds: 3.5, // the cube's spin slows to a stop in this long...
    openAt: 3.0, // ...its faces start to open like petals this long after...
    openSeconds: 5, // ...over this long...
    petal: 1.95, // ...each side swinging out this far (radians)
    jarAt: 7.5, // the jar starts sinking this long after the cube took the word (seconds)
    fallSeconds: 26, // it sinks through the water in this long...
    jarFrom: 70, // ...from this high (meters)
    sway: 0.35, // ...swaying this far (meters)
    swaySeconds: 5.5, // ...once in this long
    jar: { at: [-2.6, 6.2], radius: 0.16, height: 0.38, glow: 1.2, block: 0.35 }, // the jar: where it lands (world x, z: the landing spot's side of the Gate), its size, its soft glow, the circle you walk round
    lidLift: 0.16, // its lid lifts this far in its close view...
    lidSeconds: 0.8, // ...in this long
    unrollSeconds: 1.4, // then the note rises and unrolls in this long
    note: { width: 0.5, height: 0.3, rise: 0.36, paper: '#e9d9b0', ink: '#4a2412', px: 1024, heart: { size: 0.3, tilt: -0.06 } }, // the note (meters), how far over the jar it floats, its old paper and warm ink, its texture's width (pixels); (Run 25) it reads only "♥": the heart's size (share of the note's height) and tilt (radians)
    view: { x: 0, distance: 1.25, height: 1.15, lookHeight: 0.62, seconds: 0.9 }, // the jar's close view
    // (Run 19) THE PLAYER'S CUES, no words: once the processor is solved a soft gold chime, and the corner map's Gate pulses until the cube has opened; once the jar lands its glow pulses and the corner map shows a small jar mark until the note is read
    cue: { chime: 0.22, chimeDelay: 1.2, jarPulse: 0.9, jarPulseSeconds: 1.8, mapJar: 3.2 }, // the chime's loudness and how long after the solve (seconds), the jar's glow pulse (extra share) and its period (seconds), the map's jar mark's size (map units)
  },
  shot: {
    top: 220, // the final shot rises to this height over the Gate (meters: under the dome, under the open cube)
    clearColumn: 126, // it rises straight up until it is over the column and its bands (meters; Run 16: 126, was 112: the column is 124 m tall now), then glides in over the middle
    riseSeconds: 8, // up in this long
    holdSeconds: 8, // it holds, looking straight down (the floor reads LOVE), this long
    downSeconds: 7, // and glides back down to you in this long
    skipSeconds: 1.6, // walking or Esc during it: back down in this long
    fov: 92, // its field of view at the top (degrees, up and down)
    fog: 0.05, // the fog thins to this share while it is up (so the floor reads from the dome)
    floorBoost: 7, // the sectors' floor glow is this many times brighter at the top
    seamReach: 460, // and their seams show this far (meters)
    sand: 2.6, // the sand sheet (it travels with you) spreads this many times wider at the top
    domeClear: 4, // the camera keeps at least this far inside the dome (meters, tested)
  },

  // ── MATERIALS: the CC0 textures and the HDR (Run 9, world/assets.js) ──
  // public/assets/: brass, patina, dark iron, rusty iron, stone, wood and
  // rock (one 2D array texture each for albedo, normal and AO/rough/metal),
  // the sand set, and the HDR (sized down, tinted by the water and
  // prefiltered once under the black) that brass and glass reflect.
  materials: {
    anisotropy: 4, // texture sharpness at grazing angles on the machines (1 = off; costs GPU time)
    sandAnisotropy: 8, // ...and on the sand (seen at grazing angles everywhere)
    envSize: 256, // the prefiltered environment's width (pixels; its height is half)
    envMax: 6, // the brightest value the environment keeps (HDR units)
    envTint: '#2e8a96', // the reflections are tinted toward this sea color...
    envTintShare: 0.6, // ...by this share (0 = the room the HDR was shot in, 1 = all sea)
    envStrength: 0.9, // how strong the reflections are
    normalStrength: 1, // how strongly the normal maps bump the surfaces (0 = flat)
    // per layer: [meters a texture tile covers, its tint (multiplied into the
    // albedo; brass a little warmer)]
    scale: { brass: 0.55, patina: 0.7, iron: 0.8, rust: 0.9, stone: 1.4, wood: 1.2, rock: 1.6 },
    stoneTint: '#5a564e', // the carved stone is tinted dark (the texture is a pale weathered rock)
    brassTint: '#ffd28a', // polished brass: the gold texture warmed toward brass
    patinaTint: '#e6c898', // aged brass with patina
    woodTint: '#a08770', // old wood, darkened by the sea
    rockTint: '#6b6a66', // rocks
    sand: { tile: 2.6, detailTile: 0.7, strength: 0.55, normal: 0.8, reach: 32 }, // the sand's texture: meters a tile covers (big and fine), how much it shows over the painted sand (0..1), its bumps, and how far out it fades (meters)
  },

  // ── THE MACHINES' SHARED LOOK (world/switchboardMaterials.js) ─────────
  machine: {
    iron: '#3a3836', // dark iron (the mirror cubes' casing; the textured iron is tinted by ironTint)
    ironTint: 1.0, // the dark iron texture's tint (1 = as it is)
    ambient: '#9cc4c8', // the water's soft light from above on the machines...
    ambientStrength: 0.42, // ...how strong (the lanterns add warm light on top)
    engraveGlow: 1.25, // the engraved 11 on the Pulley's plaque (and B's and C's arrows) glow this bright (carveGlow is the faint groove)
    scorch: 0.28, // the burn on the backstop where the beam strikes it (meters across, its soft radius)
  },

  // ── LANTERNS: warm light at every machine (Run 9) ────────────────────
  // Ornate brass and glass lanterns stand on the sand by each machine; their
  // flickering warm light lights the machine, the sand and the beam's
  // surroundings. A FIXED number of lights reaches the shaders (the nearest
  // `slots` to you, by uniforms): never a changing light count.
  lantern: {
    slots: 4, // how many lights the shaders take (fixed: changing it recompiles)
    color: '#ffb05a', // the flame's warm light
    strength: 2.2, // how strong (at the lantern)
    reach: 4.6, // how far it reaches (meters)
    flameY: 0.42, // the flame (its light) sits this high above the lantern's foot (meters, × size)
    footRadius: 0.15, // its foot's radius on the sand (meters, × size)
    blockRadius: 0.3, // you walk round a lantern (meters)
    flicker: 0.16, // how much it flickers (0 = steady; a fixed sum of waves, never random)
    flickerSpeed: 1, // how fast
    size: 1, // the lantern's size (1 = about 0.8 m tall)
    glass: '#ffd9a0', // the lit glass
    sandLight: 0.9, // how much of its light falls on the sand
  },

  // ── THE ACTS' THEMES (Run 9, GAME_DESIGN.md "Art direction") ─────────
  // Each act has a theme and a crystal color; thin obelisk crystals grow in
  // clusters round each sector's pad in its act's color (world/Crystals.jsx).
  themes: {
    // (Run 29) word: the act's wall color as the Codex says it ("a gate machine by the amber wall"), the same words as the rabbit's hints (progress/hints.js)
    act1: { theme: 'a sunken power station', crystal: '#ff3b2f', word: 'red' }, // red
    act2: { theme: 'a hive and telegraph works', crystal: '#ffb238', word: 'amber' }, // amber (Signal)
    act3: { theme: 'a clockwork counting house', crystal: '#2fdc8c', word: 'green' }, // emerald (Arithmetic)
    act4: { theme: 'a glass and optics observatory', crystal: '#a46bff', word: 'violet' }, // violet (Logic and Light)
    act5: { theme: 'an organ and engine hall', crystal: '#90dcff', word: 'pale blue' }, // ice blue (The Machine)
    gate: { theme: 'the Gate', crystal: '#e8c47a', word: 'pale gold' }, // pale gold (Run 18: was '#fff1cc', which read as flat white)
  },
  crystals: {
    clusters: 3, // clusters round each sector's pad
    perCluster: [4, 7], // crystals in a cluster (fewest, most)
    height: [0.55, 2.3], // how tall (meters: shortest, tallest)
    radius: [0.05, 0.15], // how thick (meters)
    ring: [9.8, 13.5], // how far from the sector's middle the clusters grow (meters; the pad is 8.5)
    spread: 0.9, // a cluster's crystals spread this far (meters)
    tilt: 14, // they lean up to this much (degrees)
    clearToGate: 40, // no clusters within this many degrees of the line from the sector to the Gate (your way in, the surges)
    beamClear: 1.5, // they stay this far from the beam's legs (meters)
    sink: 0.07, // their feet sink this far into the sand (so no edge floats)
    gateClusters: 9, // the Gate's own clusters (pale gold and white)...
    gateRing: [11, 32], // ...this far from its middle (meters)
    glow: 0.78, // how brightly they glow inside (Run 18: dimmer, was 1.15: a soft glow deep in the glass; Run 25: a little brighter, was 0.62: they light the dark now)
    glass: { see: 0.55, edge: 0.55, facets: 0.35, reflect: 0.6 }, // (Run 18) their glass: how much water shows through them, the light along their edges, how much the facets differ, how much water they reflect
    pulseSeconds: 9, // their slow inner breath (seconds; rounded to whole loops per 300 s; Run 25: slower, was 6)...
    pulse: 0.12, // ...at most this share either way (Run 25: was 0.22; a breath, never a flash)
    fogLeft: 0.55, // they see the fog this much thinner (their glow shows a little further)
    // (Run 27) FROSTED PRISM GLASS (Crystals.jsx, uniforms only): a satin surface, the water seen through it blurred and milky, a soft sheen
    frost: {
      blur: 0.6, // how blurred the water seen through them (0: clear glass .. 1: only a glow)
      milk: 0.5, // how milky (0 .. 1: a pale haze over what is seen through)
      milkColor: [1.45, 1.7, 1.8], // the haze: this times the brightness of what is behind (a pale cool white)
      sheen: 9, // the satin sheen's sharpness (a power: 70 was a sharp mirror's highlight)...
      sheenStrength: 0.28, // ...and its strength (0 .. 1)
    },
    // (Run 27) the rainbow inside (dispersion, like the finale cube's thin film: finale.cube.iris)
    prism: {
      strength: 0.85, // how colorful (0: grey glass .. 1)
      view: 1.4, // how far its hue turns from facing you to grazing (turns)
      depth: 3.5, // ...with the depth through the glass (turns a meter)
      facets: 0.35, // ...from facet to facet (turns at most)
      tint: 0.25, // how much of its act's color stays (0 .. 1; its light on the world stays the act's color)
    },
    edges: { strength: 0.55, width: 0.22 }, // (Run 27) the soft bright edges: how bright, how wide (a share of a face)
    // (Run 25) THE CRYSTAL GARDEN (world/crystalGarden.js): 2 or 3 more clusters in every sector, spread across it
    extra: {
      perSector: [2, 3], // more clusters a sector (seeded)...
      ring: [15, 36], // ...this far from its pad's middle (meters)
      tries: 80, // (how many spots it tries a sector)
      padClear: 2, // ...this far off every pad's edge (meters, past their spread)
      legClear: 2.5, // ...off every beam leg and Act 1's surge paths (meters, past their spread)
      wallClear: 2, // ...off every wall of light's seam, inside or out (meters, past their spread)
      clear: 1.2, // ...off every machine, lantern, stone, relay, gate machine and prop (meters, past both sizes)
      apart: 7, // ...and at least this far from any other cluster (meters)
    },
    // (Run 25) THEIR LIGHT: every cluster is one light in the lanterns' list (the
    // nearest win the fixed light slots: lantern.slots), in its act's color, breathing slowly (never a flicker or a flash)
    light: {
      strength: 1.25, // how much light it throws on the machines, props and sand near it (soft: the darkness stays)...
      reach: 5.5, // ...this far (meters)
      height: 0.9, // ...from this high over the cluster's foot (meters)
      breath: { seconds: [6, 10], amp: 0.08 }, // one breath in its own seeded time (seconds) and at most ± this share (a 16% change at most)
    },
  },

  // ── THE GATE'S FURNITURE AND THE SCATTER (Run 9, world/furniture.js) ──
  // Sea grass, rocks, the Gate's crystal clusters and sunken old world
  // pieces round the Gate; a thinner scatter of rocks and sea grass across
  // the disc that travels with you like the sand. Never in the beam's legs,
  // never blocking the landing spot's view north.
  furniture: {
    viewHalfWidth: 6, // the landing spot's view north stays clear this far either side (meters), from the landing spot to the Gate's area edge
    landingClear: 4.5, // nothing within this of the landing spot (meters)
    beamClear: 1.6, // furniture stays this far from the beam's legs (meters)
    grass: {
      gateBlades: 2600, // blades round the Gate (in clumps)
      gateClumps: 120, // ...in this many clumps
      gateRing: [6, 36], // ...this far from the Gate's middle (meters)
      scatterBlades: 2400, // blades in the travelling scatter (in clumps)
      scatterRange: 64, // the scatter fills a square this big round you (meters) and wraps
      height: [0.3, 1.05], // a blade's height (meters)
      width: 0.045, // its width at the foot (meters)
      root: '#173c33', // its color at the foot...
      tip: '#5e9a7a', // ...and at the tip
      sway: 0.16, // how far a tip sways in the current (meters)
      swaySeconds: 5, // one sway (seconds; rounded to whole loops per 300 s)
    },
    rocks: {
      gate: 46, // rocks round the Gate
      gateRing: [7, 38], // ...this far from its middle (meters)
      gateSize: [0.25, 1.5], // ...how big (meters across)
      scatter: 220, // rocks in the travelling scatter
      scatterRange: 90, // ...in a square this big round you (meters)
      scatterSize: [0.12, 0.55], // ...how big (meters across: small, under the beam)
      block: 0.8, // a Gate rock this big or bigger is walked round (and map jumps avoid it)
    },
    // the sunken old world pieces round the Gate: [bearing (degrees clockwise from north), meters from the Gate's middle, size]
    ruins: {
      columns: [[58, 15, 2.3], [302, 18, 1.5], [205, 24, 0.9]], // broken carved columns (standing stumps, their height in meters)
      fallen: [[300, 21.5, 3.6], [218, 26, 3.0]], // fallen column drums lying on the sand (length, meters)
      pipes: [[118, 19, 1.3], [275, 30, 1.0]], // half buried brass pipes arching out of the sand (arch radius, meters)
      gears: [[156, 13.5, 1.15], [28, 25, 0.9]], // half buried gears standing up (radius, meters)
      valve: [252, 11, 0.38], // an old valve wheel on a pipe stub (wheel radius, meters)
    },
  },

  // ── PARTICLES: one pooled system for sparks, steam, bubbles, wisps ──
  // One draw, one shader, a fixed pool: each particle loops on its own
  // seeded timing (whole loops per 300 s, so the clock's wrap never shows)
  // around one of a fixed number of emitter slots that the frame fills with
  // the nearest things that give off life (src/world/particles.js).
  particles: {
    pool: 1536, // particles in the pool (the quality ladder draws a share: qualityLevels.particles)
    slots: 48, // emitter slots (slot 0: the laser's sparks; slot 1: the branch's, Run 10)
    range: 70, // emitters further than this from you sleep (meters; the nearby sectors range, performance.cheapRange): far sectors cost nothing
    spark: { color: '#ffb36b', size: 0.028, speed: 2.6, seconds: 0.6, length: 0.12, strength: 2.4 }, // the laser's sparks (seconds: one burst)
    steam: { color: '#cfe4e8', size: 0.32, speed: 0.55, seconds: 2.5, strength: 0.16 }, // steam puffs from valves
    bubble: { color: '#bfeaf2', size: 0.035, speed: 0.55, seconds: 6, strength: 0.55 }, // rising bubbles
    wisp: { color: '#5f9aa6', size: 2.6, speed: 0.18, seconds: 15, strength: 0.05 }, // low drifting fog wisps
    mote: { size: 0.05, speed: 0.22, seconds: 5, strength: 0.9 }, // tiny glowing motes over crystals (their color is the act's)
  },

  // ── THE BRANCH'S LANDING CUE (Run 16, levels/landing.js) ────────────
  // When the branch lands on the next sector's receiver (often behind you,
  // high over your head), that receiver's rim pulses gold until you look at
  // it once, and a faint gold glow runs along the sand under its last leg.
  landing: {
    color: '#ffd27a', // the gold (the rim's pulse and the glow on the sand)
    rim: 3.2, // how bright the rim pulses at its brightest
    pulseSeconds: 1.1, // one pulse
    seeAngle: 14, // you have looked at it once it is this near the middle of your view (degrees)...
    seeReach: 160, // ...and this near you (meters)
    seconds: 6, // the glow along the sand lasts this long
    runSeconds: 2, // ...a bright band running from the leg's start to the receiver this often
    width: 1.1, // ...this wide on the sand (meters)
    strength: 0.55, // ...this bright (faint)
  },

  // ── CARVED LETTERS AND DIGITS (Run 16): the shared engraving code ───
  // (world/act2Parts.js carveText, stroke): every stroke a rounded stadium
  // with a slight bevel, and every glyph's corners cut by a small chamfer.
  carving: {
    bevel: 0.4, // a stroke's top is inset this share of its half width (the bevel)
    topTilt: 0.55, // ...and its top's normals lean out this much at the edge (so it shades rounded)
    sideLift: 0.45, // ...and its bevelled side's normals lean up this much
    chamfer: 0.14, // each corner of a glyph is cut this far (share of the glyph's height)
  },

  // ── THE CODEX AND THE CHEAT SHEET (Run 16): HTML overlays (no 3D cost) ─
  // C opens the Codex (Run 29: smoked glass in a riveted brass frame; pages
  // by act, every entry numbered in play order with its name and place, a
  // solved one's line and drawing, "not yet solved" for the rest); "make a cheat sheet" opens a one
  // page sheet to print (the browser's print dialog saves it as a PDF).
  codex: {
    key: 'c', // opens and closes the Codex (Esc closes it too)
  },
  cheatSheet: {
    columns: 3, // the printed page's columns
    lines: 86, // ...each this many lines tall at most (the page budget: tested in Node with everything earned; Run 20: 86 at a tighter line, was 74 at 8.6 pt, so the 8 gates' entries and the circuits table fit)
    chars: 40, // a column's line wraps at about this many characters (a safe guess at its font size)
    headLines: 2, // an act's heading takes this many lines (with its rule)
    gapLines: 0.25, // the space after each block (lines; Run 20: was 0.5)
    font: 7, // its text (points)
    lineHeight: 7.8, // ...one line (points): the column is lines × lineHeight tall (Run 20: was 8.6)
    page: { width: 190, height: 255 }, // its printed size (millimeters): fits A4 (210 × 297) and US Letter (216 × 279) with 10 mm margins
  },

  // ── THE POWER UPS (Run 16): optional, never on the main path ────────
  runStone: {
    // (it stands at First Words' pad's front right edge: firstWords.runStone)
    plateRadius: 0.9, // stand within this of the brass plate's middle (meters)...
    seconds: 20, // ...and turn round 3 full times the same way within this long
    jitter: 0.45, // turning back more than this (radians) starts the count again
    slab: { width: 1.05, height: 1.6, depth: 0.28 }, // the carved stone slab (meters)
    strip: { y: 1.05, hole: 0.022, pitch: 0.06, gap: 0.16 }, // its brass punched strip: middle height, a hole's radius, between holes (top to bottom), between bytes
    plate: { z: 1.15, radius: 0.85 }, // the round brass plate in front (local z from the slab, its radius)
    glow: 2.2, // the strip's glow once it is done
    lanterns: [[-1.05, 0.55]], // its lantern (local x, z)
    view: { x: 0, distance: 2.3, height: 1.7, lookHeight: 1.15, seconds: 0.7 }, // its close view (it has nothing to click: you read it)
  },
  wingStone: {
    // (it stands at The Vault's pad's left edge: vault.wingStone)
    slab: { width: 1.2, height: 1.5, depth: 0.28 }, // the carved stone slab (meters)
    text: 0.1, // the carved equation's height (meters)
    stones: { y: 0.82, gap: 0.2, radius: 0.065, hit: 0.18 }, // its row of 4 small stones: height, between them, size, the hit box (meters across)
    wing: { length: 1.25, feathers: 5, seconds: 2.2 }, // the wings of light: how long, how many feathers each, how long they take to unfold
    lanterns: [[1.0, 0.6]],
    view: { x: 0, distance: 1.9, height: 1.55, lookHeight: 1.05, seconds: 0.7 },
  },

  // ── THE WORKBENCH (Run 16): a free play table at the Gate ───────────
  // On the landing spot's left as you face north, off the view north.
  // Each tool appears once its lesson is solved (until then a covered
  // brass plate). One draw (the pieces shader), a close view.
  workbench: {
    bearing: 232, // it stands this many degrees round from north (clockwise from the dome: south west)...
    radius: 10.4, // ...this far from the Gate's middle (meters), facing the landing spot
    table: { width: 3.9, depth: 1.05, height: 0.86 }, // the brass and stone table (meters)
    panel: { z: -0.22, depth: 0.16, widths: [0.98, 0.8, 0.8], top: 1.72, leverY: 1.06, lampY: 1.3, readY: 1.5 }, // each tool's upright stone panel on the table top: its local z, depth, widths (the register, the gate bench, the adder), top; its levers' pivots, its lamps, its readouts (heights over the sand)
    tools: [-1.45, -0.5, 0.4], // each tool's panel (local x): the byte register, the gate bench, the 4 bit adder (the program roll stands behind the right end, clear of them)
    hit: 0.15, // every lever's and wheel's hit box (meters across)
    leverGap: 0.12, // between a row's levers (each lever's hit box is this wide: at least 12 cm)
    digit: 0.09, // the register's readouts (hex, its letter, signed): their carved glyphs' height (meters)
    lanterns: [[-2.45, 0.55], [3.1, 0.15]],
    view: { x: 0.45, distance: 3.0, height: 1.85, lookHeight: 1.35, seconds: 0.7 },
    pitch: 0.16, // the program roll's lines (meters, top to bottom: its wheels' 15 cm hit boxes fit)
    rollTop: 2.12, // its line 0's height (the roll stands behind the table's right end, on its own legs)
    roll: { x: 1.45, z: -0.78 }, // the roll's middle (local x) and its face (local z: behind the table)
    board: { x: 2.5, y: 1.45, z: -0.55 }, // its little pixel board on its own stand, beside the roll
    boardCell: 0.07, // that board's cell (meters)
    keep: 3.2, // the Gate's furniture and crystals keep this far off its middle (meters)
  },

  // ── (Run 18) THE FOUR ELEMENTS: one a ring (world/props.js, Props.jsx, the sand's shader) ─
  // The machines keep their act's look; the element dresses the land
  // round them: the sand's tint and texture, its props and its life. Kept
  // subtle, so the solved bits and LOVE still read from the dome.
  elements: {
    rings: ['water', 'earth', 'air', 'fire'], // Ring 1 (outer), Ring 2, Ring 3, Ring 4 (inner)
    blend: 5, // the sand blends from one element to the next over this many meters either side of a ring's border
    strength: 0.42, // how far the sand turns to its element's tint (0..1)
    shotKeep: 0.3, // in the final shot only this share of the elements' look shows (LOVE reads from the dome)
    water: { tint: '#527f77', ripple: 1.8, rippleSize: 1.1 }, // blue green; ribbed current ripples: this many times taller, this far apart (meters)
    earth: { tint: '#4a3828', ripple: 0.55, pebbles: 0.55, pebbleSize: 0.07 }, // darker, richer; pebbles (how many, how big: meters)
    air: { tint: '#b6b8b0', ripple: 0.8, shimmer: 0.3 }, // pale silvery; a light shimmer in its caustics
    fire: { tint: '#2c2724', ripple: 0.45, ember: '#ff5a1c', emberGlow: 0.55, emberWidth: 0.05, breathSeconds: 7.5, reach: 55 }, // warm ash dark; glowing ember cracks that breathe slowly (their color, how bright, how thin, one breath; worked out only within reach meters of you: the fog has them past it; not at low quality, nor the earth's pebbles)
    range: 70, // props are shown within this far of you (meters: the nearby range)
    repack: 6, // ...chosen again once you have walked this far (meters)
    clear: 3, // props keep this far off every beam leg and surge path (meters, past their own size)
    padClear: 3, // ...and this far past every pad's flat radius
    fenceClear: 0.8, // (Run 21) ...and this far off every sector gate's fence line (meters, past their own size)
    // the props: element, how many in all, their size range (meters), clumps (most per clump, their spread), how far apart, lean (radians)
    props: {
      kelp: { element: 'water', count: 1500, size: [0.12, 0.22], height: [1.5, 3.8], clump: 7, clumpSpread: 1.4, tilt: 0.12, footShare: 1 }, // size: the frond's width; height: how tall (taller than the grass)
      shell: { element: 'water', count: 900, size: [0.07, 0.17], clump: 3, clumpSpread: 2, tilt: 0.5 },
      coral: { element: 'water', count: 240, size: [0.22, 0.6], clump: 3, clumpSpread: 1.6, spacing: 1.1 },
      boulder: { element: 'earth', count: 230, size: [0.6, 2.8], spacing: 1.2, tilt: 0.15 },
      fossil: { element: 'earth', count: 110, size: [0.28, 0.65], tilt: 0.25 },
      root: { element: 'earth', count: 130, size: [0.9, 2.0], tilt: 0.05 },
      vent: { element: 'air', count: 90, size: [0.28, 0.5], spacing: 3 },
      jelly: { element: 'air', count: 70, size: [0.22, 0.48], height: [2.2, 7.5], spacing: 4 }, // height: how high over the sand they drift
      hotVent: { element: 'fire', count: 70, size: [0.32, 0.6], spacing: 3 },
      charred: { element: 'fire', count: 240, size: [0.3, 1.5], spacing: 1.2, tilt: 0.2 },
    },
    kelpColor: ['#24402a', '#7d9a4a'], // kelp at its foot, at its tip
    kelpSway: 0.45, // how far a frond's tip sways in the current (meters)
    kelpSwaySeconds: 7, // one sway (seconds; whole loops per 300 s)
    jellyColor: '#b9a6ff', // a jellyfish's soft glow
    jellyGlow: 0.9, // ...how bright
    jellyPulseSeconds: 2.5, // ...one pulse of its bell (seconds; whole loops per 300 s)
    jellyDrift: 1.6, // ...how far it drifts round its spot (meters)
    emberColor: '#ff6a24', // the hot vents' glowing mouths and the charred rocks' cracks
    emberGlow: 1.4,
    // their life (the particle pool)
    life: {
      currents: 40, // water: emitters of slow current motes drifting round the ring...
      currentSpeed: 0.35, // ...this fast (meters a second)
      currentColor: '#9fe2d8',
      silt: 32, // earth: emitters of silt slowly falling...
      siltFrom: 4.5, // ...from this high (meters)
      siltSpeed: 0.12, // ...this fast
      siltColor: '#b59a72',
      spread: 9, // each one's patch (meters)
      ventBubbles: 1.6, // air: a vent's bubble column (strength)
      shimmer: 0.09, // fire: a hot vent's heat shimmer (strength: faint)...
      shimmerColor: '#ffb070',
      sparks: 0.7, // ...and its sparks
      sparkColor: '#ffb36b',
    },
  },

  // ── (Run 18) THE SAND DRIFTS AND THE CONTACT SHADOWS (world/drifts.js) ─
  // The sand banks up in a soft skirt against the base of every machine,
  // lantern, stone, relay mast and the Gate column's foot (part of the
  // sand's height: you and the sand agree), and darkens softly under and
  // round them. The nearest `slots` footprints reach the sand's shader.
  contact: {
    slots: 16, // footprints the sand's shader takes (the nearest shown; fixed: changing it recompiles)
    drift: { machine: 0.18, lantern: 0.15, stone: 0.2, mast: 0.22, column: 0.25 }, // how high the sand banks up against each kind (meters: 15 to 25 cm)
    width: 1.0, // ...in a soft skirt this wide (meters)
    shadow: { machine: 1, lantern: 0.7, stone: 0.9, mast: 0.6, column: 0 }, // how dark each kind's contact shadow is (0..1 of darken; the column is a light)
    darken: 0.42, // the sand under a footprint is at most this much darker (0..1)
    reach: 1.6, // ...fading out this far from its edge (meters)
    lean: 0.45, // ...leaning this far away from the light above (meters)
    reachView: 45, // the sand works the shadows and drifts out only this far from you (meters)
    corner: 0.35, // a footprint's rounded corners (meters)
    fade: 1.2, // a footprint fades in (and out) over this long when its machine shows (seconds)
    spots: 8, // the nearest crystal clusters get a small soft dark spot...
    spotRange: 45, // ...within this far of you (meters)
    spotRadius: 1.3, // ...this wide (meters)
    spotDark: 0.28, // ...this dark (0..1)
    ao: 0.45, // (the machines' own shader) a machine darkens toward where it meets the sand by this much (0..1)...
    aoHeight: 0.5, // ...over its first this many meters above the sand
  },

  // ── (Run 18) THE JESTER: accents on top of the steampunk, never replacing it ─
  jester: {
    // the small brass bells on every lantern's top (moving pieces of its machine's draw)
    bells: { count: 2, out: 0.055, y: 0.79, size: 1, swing: 0.22, swingSeconds: 3.2 }, // how many, how far out from the finial on their little arms (meters, × the lantern's size), how high, their size, how far they swing (radians), one swing (seconds)
    // (Run 18) THE WHITE RABBIT (world/critters.js): never saved. (Run 19) It keeps you company: sitting in front of you when you stop; click it for a hint (progress/hints.js)
    // (Run 24) it plays: anywhere 3 to 15 m from you while you walk, mostly behind or beside you (`play` below)
    rabbit: {
      size: 0.35, // how tall it sits (meters)
      look: { self: 0.2, rim: 0.5 }, // (Run 19) its own small brightness (share of its white: readable in the dark water, not a light slot) and its faint cool rim light
      near: 0.9, // it hops only when its spot is farther than this (meters)...
      sitNear: 0.3, // (Run 19) ...but to its sit spot it hops until this near (so it sits where it meant to: off the dot)
      hopLength: 0.75, // a hop's length (meters; Run 19: the shortest)...
      hopMax: 2.1, // (Run 19) ...the longest, when it has ground to make up (it keeps up with your walk and jog)
      hopGain: 0.7, // (Run 19) ...a hop covers this share of the way to its spot
      hopHeight: 0.16, // ...a short hop's arc's height (longer hops arc higher)...
      hopSeconds: 0.3, // ...and how long one takes
      restSeconds: 0.12, // the pause between hops (seconds)
      stillSpeed: 0.15, // you count as stopped below this (meters a second)...
      settleAfter: 0.45, // (Run 19) ...this long: it hops to a spot in front of you and sits
      sitDist: 3, // (Run 19) ...about this far from you...
      sitDistNear: 2.4, // (Run 19) ...or this far, if a machine you face is in the way
      sitAngles: [30, 42, 48], // (Run 19) ...this many degrees to one side of where you look (inside a cone 100° wide; never under the center dot), tried in turn, each side
      besideDist: 2.2, // (Run 19) ...else beside you, this far (meters)
      roundTurn: 60, // (Run 19) a hop pushed straight back by a machine's circle turns this far aside (degrees) to go round it
      sitHops: 5, // (Run 19) after this many hops without getting there (a machine in the way) it sits where it is if that is 1.5 to 4.5 m from you and off the dot, else it tries the next spot
      sitMove: 1.5, // (Run 19) it stays sitting until you have moved this far (meters)
      aimRange: 8, // (Run 19) you aim at a machine when the center dot's line meets one within this far (meters): it never sits under the dot then
      radius: 0.25, // it keeps this far off the column, the machines and the wall (meters)
      sightClear: 1.1, // it keeps this far off the line from your eyes to the center dot (or a close view's look) (meters)
      sight: 7, // ...along the first this many meters of it
      popFar: 25, // left farther behind than this (or you jumped)...
      popJump: 6, // (meters in one frame)...
      popBehind: 5, // ...it pops back in this far behind you, out of view
      side: 2.5, // ...and this far to one side (meters)
      earEvery: 3.5, // it twitches its ears about this often (seconds)
      lookEvery: 2.6, // ...and looks round about this often
      lookTurn: 0.45, // ...this far (radians)
      groomEvery: 8, // (Run 19) sitting, it grooms (forepaws to its face) about this often (seconds)...
      groomSeconds: 1.8, // ...for this long
      turnRate: 5, // (Run 19) sitting, it turns to face you this fast (radians a second)
      useReach: 6, // (Run 19) you can click it (the center dot on it, E or a click) within this far (meters)
      alertSeconds: 2.4, // (Run 19) clicked: it sits up, its ears up, for this long...
      alertTilt: 0.38, // ...its body tipped up this far (radians)...
      alertUp: 0.045, // ...its head and ears this much higher (meters)
      cardSeconds: 8, // (Run 19) its hint card stays this long (or until you move or click again)...
      cardMove: 0.6, // ...you moving this far (meters) puts it away
      cardChime: 0.1, // ...a tiny chime as it shows (0 = silent)
      // (Run 24) THE RABBIT PLAYS (critters.js): its own spots in an area round you, and little plays every few seconds
      play: {
        area: [3, 15], // while you walk it stays this far from you (meters); farther and it bounds back with long hops (past popFar it pops in near you)
        walkDist: [4, 10], // ...its own spots, while you walk, this far from you (meters, at random between)...
        stillDist: [3, 6], // ...and nearer once you stop and it plays on near you
        behind: 110, // its spots are within this many degrees either side of straight behind you (mostly behind or beside: never ahead in your path)
        ahead: 35, // "in your path": within this many degrees of the way you are going (a play there, near you, is cut short)
        pathClear: 8, // ...within this far of you (meters)
        heading: 3, // how quickly its sense of the way you are going follows a turn (bigger = quicker)
        spotEvery: [3, 7], // it picks a new spot of its own this often (seconds, at random between)
        every: [2.5, 6], // a new play this long after the last one ends (seconds, at random between)
        // how long each play lasts (seconds, at random between), in PLAYS' order: sniff, chase, dig, loop, roll, groom, binky
        seconds: [[1.5, 3], [2, 3.5], [1.5, 3], [3, 4], [1.5, 2.5], [2, 3.5], [1, 2]],
        startMax: 10, // a play only begins within this far of you (meters)...
        abort: 12, // ...and is cut short past this (so it never strays past the area's edge)
        playNear: 0.3, // it hops after a play's target until this near (meters)
        approach: 2.5, // sniffing: it hops to its crystal cluster or lantern for at most this long (seconds), then sniffs where it got to
        sniffReach: 7, // ...one within this far of it (meters)
        mote: { start: 0.7, speed: 1.1, height: 0.32, wobble: 1.7, turn: 2.2, boost: 1.8 }, // chasing: the bubble starts this far in front of it (meters), drifts this fast (meters a second) this high over the sand (meters), weaving (its turn swings this often, radians a second, this far), and slips away this much faster when the rabbit is right under it
        loopReach: 6, // a loop goes round a prop (a lantern, a post) within this far of it (meters)...
        propSize: [0.12, 1.6], // ...one this big (its keep out's radius, meters)...
        propGap: 0.7, // ...this far out from it (meters)
        youLoop: [3, 3.5], // ...or (you stopped, near it) round you, this far out (meters)
        ownLoop: 1.2, // ...else a little circle of its own this big (meters)
        loopTurns: 1, // ...once round in the play's time
        loopLead: 0.5, // ...it hops for a point this far ahead on the circle (radians)
        rollAngle: 2.7, // rolling, it turns over this far onto its back (radians)...
        rollPivot: 0.12, // ...round its body's middle this high (meters, at its size)
        binkyHop: 2.6, // a binky: a jump this many times a hop's height...
        binkyTwist: 1.1, // ...twisting this far in the air (radians)...
        binkySeconds: 0.42, // ...this long in the air...
        binkyEvery: 0.25, // ...a pause this long between jumps (seconds)...
        binkyLength: 0.7, // ...landing this far off (meters)
        boundAt: 12, // farther than this from you it bounds back with hops this long (meters: inside its area's edge, so it never strays past it)...
        bound: 3.4,
        boundRest: 0.05, // ...resting only this long between them (seconds)
        sitChance: 0.5, // you stop: this often it hops in front of you and sits (else it plays on near you)
        puffAhead: 0.18, // digging: its puff of sand this far in front of it (meters)
        puff: { color: '#cdb790', size: 0.5, strength: 0.45 }, // ...the puff (the particle pool's steam, in the sand's color: its size and strength as a share of a steam puff's)
        bubble: { size: 1.2, strength: 0.9 }, // the bubble it chases (the pool's bubble: its size and strength)
      },
    },
    // (Run 18) THE CLOCKWORK JESTER (world/critters.js): never changes a puzzle, never saved. (Run 19) a real walking character:
    // one SkinnedMesh with a small skeleton built in code (critterParts.js); he roams near you and stays findable
    walker: {
      height: 1.5, // how tall, cap and all (meters: never over 1.7, so always under the beams)
      near: 12, // he keeps at least this far from you...
      far: 35, // ...and at most this far (meters); farther and he heads back toward you
      prefer: [16, 28], // he picks spots this far from you (meters)...
      cross: 60, // ...within this many degrees of where you look, mostly on your other side (so he crosses ahead of you, where you can see him)
      flee: 8, // come this near and he skips away (meters; never runs into you: you are a keep out to him)...
      fleeMargin: 1, // ...he starts as you reach this much farther, so you never get within flee
      fleeTo: [18, 28], // ...to a spot this far from you
      walk: 1.7, // his sneaky walk (meters a second)...
      skip: 2.6, // ...a light skip now and then...
      skipChance: 0.35, // ...this often (chance at each new leg)
      skipAway: 5.4, // ...his skip away (faster than your jog)
      catchUp: 3.8, // ...and a quicker skip when you pull away from him (faster than your walk: he stays findable)
      recheck: 1.5, // walking, he checks this often (seconds) that his spot is still within his range of you (you moved on: another)
      machineChance: 0.55, // a new spot is a machine near you this often, ahead of you first (to fiddle with or peek from behind; else open sand)
      turnRate: 3.2, // he turns this fast at most (radians a second: smooth turns)
      stride: 5.5, // his steps (radians of stride a meter)
      machineNear: 8, // a spot this near a machine becomes a visit to it (to fiddle or peek); else he juggles there, on open sand...
      openClear: 3, // ...at least this far off any machine
      fiddleChance: 0.55, // at a machine he fiddles with it (else he peeks out from behind it at you)
      fiddleSeconds: [8, 13], // he fiddles this long (seconds, at random between)...
      juggleSeconds: [6, 10], // ...juggles three brass balls this long...
      peekSeconds: [3, 5], // ...peeks this long, then skips off
      atBase: 0.45, // he fiddles this far out from a machine's footprint, at its side or back (meters)
      beamClear: 1.2, // ...never nearer a beam's leg than this (meters)
      radius: 0.3, // he keeps this far off the column, the machines and the wall (meters)
      tickEvery: 0.55, // fiddling: a tiny tick of his wrench this often...
      hear: 9, // ...heard only within this far (meters)
      tickVolume: 0.035, // ...this loud
      sparkRange: 30, // his wrench's sparks are lit within this far of you (meters)
      stuckSeconds: 2.5, // held up this long, he picks another spot
      retry: 0.5, // (Run 27) no spot fitted: he looks again after this long (seconds), never every frame
      keyTurns: 0.35, // his wind up key turns this many times a second
      crouch: 1.05, // fiddling he crouches: his hips bend this far (radians; the knees twice, the feet stay flat)...
      crouchLean: 0.3, // ...and his body leans in this far (radians)
      juggle: { period: 1.1, high: 0.34, wide: 0.17, out: 0.3, ball: 0.034 }, // three brass balls: one round in this long (seconds), how high above his hands, how wide, how far in front of him (meters), a ball's radius
      peekLean: 0.38, // peeking, he leans out this far (radians)
      popFar: 60, // farther than this from you (a jump, a flight) he pops in again...
      popDist: [20, 28], // ...this far away, out of your view (meters)
      warmPicks: 300, // at load he tries this many choices of a spot, so V8 optimizes them before he walks (rare calls run unoptimized: every number boxed)...
      warmMachines: 16, // ...and the stand-in rabbit stands in front of this many machines (its rare turns: wedged, going round, giving up a spot)...
      warmFrames: 2000, // ...and a stand-in rabbit and jester walk this many frames through every situation (a stop, aiming at a machine, a jump, a flight, a click)...
      warmPlays: 1500, // ...(Run 24) and the rabbit's rare calls run this many times on their own (a play beginning and ending, a new spot, a sit spot)
      warmLeads: 600, // ...(Run 26) and a stand-in jester is chased and leads this many frames (his lead's rare turns)
    },
    // (Run 26) CHASED, HE LEADS YOU to the next step's machine (or its gate machine while its wall stands), along the
    // way you can walk (world/leadPath.js: round every shut wall); never once everything is done
    lead: {
      chase: 1.5, // you closing on him this long (seconds)...
      within: 30, // ...within this far (meters)...
      closing: 0.6, // ...at least this fast (meters a second) starts it
      start: 6, // (none if the way from you to the machine is shorter than arrive + this: you are nearly there)
      ahead: [9, 16], // he skips this far ahead of you along the way (meters: one length a lead, at random between)...
      push: 5, // ...his point on the way this much farther (his pace keeps him where he means to be)
      speed: 3.6, // his skip, leading, right where he means to be (meters a second: a little faster than your walk)...
      look: 4, // ahead of you, he follows the way on from where he stands this far at a time (meters)
      behind: 4.5, // ...he counts as ahead once his way to the machine is this much shorter than yours (meters; till then he skips round you to get ahead)
      turn: 1.4, // leading, he turns this many times faster than his walk's turnRate
      gain: 0.8, // ...quicker by this for every meter you are nearer (a second; at most walker.skipAway), slower for every meter farther (still 4.5 m past it)
      wait: 25, // you more than this far behind (meters): he waits for you, juggling...
      resume: 18, // ...until you are this near again
      glance: { every: 2.6, hold: 0.9, turn: 1.3 }, // he glances back at you every this many seconds, for this long, his head turning this far at most (radians)
      arrive: 16, // the way from you to the machine this short (meters): he steps aside and juggles...
      aside: [6, 10], // ...this far to the side of it, off your way to it (meters)...
      asideFrom: 165, // (Run 27) ...its spot tried round the machine from this many degrees off the way back toward you (165: nearly straight past it)...
      asideStep: 8, // ...then this many degrees nearer your side at a time (both sides), until one is wallKeep off every wall
      cool: 8, // after a lead he waits this long before he leads again (seconds)
      cell: 2, // the way's grid (meters; Run 27: 2, was 3)
      wallPad: 0.8, // ...a shut wall's wedge grown by this (meters: blocked)...
      wallKeep: 4, // (Run 27) ...and every cell within this far of a shut wall (meters, from the wall itself) costs wallCost times as much, so his way keeps this far off every wall wherever it can...
      wallCost: 30, // ...(where there is no other way it squeezes past, nearer)
      seed: 9, // ...the way ends on the free cells this near the machine (meters: the machine may cover its own cell; Run 27: only cells wallKeep off every wall, so 9, was 7)
    },
    // the harlequin band round every machine's carved stone base (drawn by the machines' shader: no vertices)
    inlay: {
      from: 0.24, // its foot over the sand (meters; above the drift)...
      to: 0.4, // ...and its top
      diamond: 0.16, // a diamond's width (meters)
      line: 0.012, // its fine brass lines and edges (meters)
      red: '#7e1a1c', // its colored diamonds (Acts 1 to 3: the jester's red; the others black lacquer)
    },
  },

  // ── (Run 20) THE SECTOR GATES (levels/gates/): each fenced sector has a gate machine that teaches electricity ─
  // (Run 22) WALLS OF LIGHT: a shut sector is closed by a wall of light standing exactly on its seam lines
  // (levels/gates/walls.js the plan, world/wallParts.js the draws): no posts, no wire, no arch. (Run 25) They stand
  // FROM THE START round all 7 gated sectors (every state of the game), on both slice lines and both ring edges (none
  // along the disc's wall). You can't walk, jog, run, fly (at any height), map jump or map fly through one, and the
  // rabbit, the jester and the spider never cross one, until its gate machine (just outside, where the branch comes
  // in) is solved; then the light drains into the sand and it is gone for good. The beams pass over (the held loop at
  // 1.92 m, the branch at 2.9 m).
  fences: {
    keys: ['H', 'W', 'A', 'G', 'N', 'J', 'Lp'], // the fenced sectors (beam/branch.js stops): Honeycomb, First Words, The Abacus, Doors, One Crystal, Light Jars, Loops (Run 21: 7 gates, The Vault's removed: a prism's 7 colors, the 7 SI base units, the 7 gems)
    wallGap: 0.4, // a Ring 1 wall's slice lines stop this short of the disc's wall (meters; no wall along the wall itself: the disc's wall closes it)
    cornerClear: 1.5, // the gate spot stands at least this far (meters, past its own half width) from a corner of the seams
    gate: { width: 2.2, offset: [2.6, 3.2, 4, 5, 6.5, 8, 10, 13, 16] }, // (Run 22) the gate spot: a stretch of seam this wide clear of every beam (meters), this far along the seam from where the branch's last leg in crosses it (meters, the first clear); the gate machine stands outside it
    legClear: 1, // the gate spot's stretch stays this far (in plan, meters) off every held loop, branch and finale leg
    top: 1.8, // (Run 25) the wall of light stands this tall over the sand (meters: about eye height; the held loop passes at 1.92, the branch at 2.9)
    // (Run 25) THE WALL'S LOOK: one thin continuous sheet of light a wall (Run 22's rays with dark between are gone), in its
    // act's lamp color, translucent: brightest at its foot and along its top edge, faint in between, slow streaks of light
    // flowing up through it, a soft ripple running along it, a glowing line on the sand at its foot, the brass studs
    wall: {
      beamReach: 1.6, // where a beam crosses (in plan, within this far: meters)...
      beamGap: 0.3, // ...the wall stays at least this far under it (meters)
      segment: 0.5, // the sheet is cut into pieces about this long along the seam (meters: its height follows the beams' gaps)
      strength: 0.55, // its light (additive, a share of the act's lamp color: never brighter than this anywhere)
      body: 0.14, // the sheet between its foot and its top edge: this faint (share of its light: you see through it)
      foot: 0.55, // its glow rising from the sand: this bright at the sand (share)...
      footRise: 0.28, // ...fading over this much of its height (share)
      edge: 1, // the thin bright line along its top edge (share)...
      edgeWidth: 0.035, // ...this thick (share of its height)
      streaks: 0.5, // slow streaks of light flowing up through it (share)...
      streakEvery: 0.55, // ...about one every this far along it (meters)...
      streakRise: 0.22, // ...rising this fast (meters a second)...
      streakLength: 0.45, // ...each this long (share of the wall's height)
      ripple: 0.22, // a soft ripple of light running along it (share)...
      rippleSpeed: 1.1, // ...this fast (meters a second)...
      rippleEvery: 7, // ...its waves this far apart (meters)
      line: 0.9, // the glowing line on the sand at its foot (share)...
      lineWidth: 0.09, // ...this wide each side of the seam (meters)
      pixelAngle: 0.0014, // one pixel's angle (radians: the game's 68° view over about 850 pixels): far off the top line never gets thinner than about 1.5 of them
      near: [0.35, 1.6], // up close the sheet's body and streaks fade down to near.dim within the first (meters from your eyes) and are full by the second: never a slab beside you
      nearDim: 0.35, // ...(share left right at it)
      fogLeft: 0.5, // it sees the fog this much (share of the distance: a wall reads from afar as a soft band of light)
      range: 170, // drawn within this far of you (meters; past it the fog has it anyway; each wall is culled whole past it)
      drainSeconds: 4, // solved: the light drains down into the sand in a ripple running both ways from the gate machine along the whole wall, over this long (seconds)...
      drainSoft: 0.07, // ...its front this soft (share of the way round)...
      flare: 0.9, // ...a brief brighter swell riding the front (share of its light)
    },
    studs: { every: 3, radius: 0.06, height: 0.035, sink: 0.09, sinkSeconds: 1.4, glow: 0.32 }, // small flush brass emitter studs along the seam: about every this far (meters), their radius, how far they stand out of the sand (a hand's height at most), how far they sink once the wall is gone (meters, over this long after the drain), their glow where the light rises (additive, × the wall's strength)
    lamp: { 2: '#ffb850', 3: '#46e6a0', 4: '#c79cff', 5: '#9fe6ff' }, // the wall's light by act (the act's lamp color)
    crackle: { reach: 3.2, volume: 0.03, every: [0.6, 2.4] }, // near a live wall (meters) a faint crackle: a tiny tick this loud, every this many seconds
    keep: 0.35, // a shut wall keeps you (and the critters, the spider) this far outside its seam (meters: two walls on either side of a shared seam overlap, so no gap)
    machine: { side: [1, -1], along: [2.5, 3.0, 3.6, 4.4], out: [1.25, 1.6, 2.0] }, // the gate machine beside the gate spot, outside: which side first, how far along the seam (m), how far out past it (m): the first spot clear of the crystals, the held loop and every wall
    seat: { along: 2.2, out: 1.3 }, // the gate spot's other side, this far along and out (meters): kept clear of the held loop and every wall when the plan picks the gate machine's side (only the plan reads it: it picks every gate machine's side)
    stand: 2.6, // a map jump or a flight into a shut wall lands you this far out in front of its gate spot (meters)
    clearLoop: 3, // (tested) every gate machine stays this far off every held loop leg (meters)
  },
  // the gate machines (levels/gates/*.js the rules, world/circuitParts.js the shapes): small brass and stone machines, ONE draw each
  circuit: {
    base: { width: 1.36, depth: 0.62, height: 0.42 }, // the carved stone base (meters)
    board: { width: 1.26, height: 0.86, y: 0.46, z: -0.12, depth: 0.08, tilt: 0.12 }, // the upright brass framed board the circuit is on: its size, its foot over the base, how far back, how thick, its lean back (radians)
    wire: 0.012, // a copper wire's radius (meters)
    hit: 0.14, // every control's hit box is at least this big (meters; never under 12 cm)
    lit: { 2: '#ffc870', 3: '#64f0b0', 4: '#d2b0ff', 5: '#b4ecff' }, // its lamps' light by act
    litGlow: 2.4,
    current: { speed: 2.6, bands: 9, hot: '#ff6a1e', rest: 0.08 }, // current shows as light running along its wires (meters a second, bands a meter); a shorted wire glows hot in this color; a dead wire keeps this much of a glow
    copper: '#d9824f', // copper's tint (its coils and wires: the brass texture in this color)
    view: { x: 0, distance: 1.55, height: 1.3, lookHeight: 0.86, seconds: 0.7 }, // its close view
    lantern: [-0.95, 0.35], // its one lantern (local x, z)
    fuseSeconds: 1.4, // (Light Jars' gate) a burnt fuse: its plug clacks back after this long
    jamSeconds: 0.5, // (One Crystal's gate) a jammed latch rattles this long
    blinkSeconds: 0.18, // a lamp's blink (seconds)
    chime: 0.2, // solved: a chime this loud
  },
  // ── (Run 22) THE SPIDER ROBOT (world/spider.js its walker, gait and pose; spiderParts.js its shape; Spider.jsx in 3D) ─
  // Modern and futuristic against the steampunk. (Run 24) A harmless creature that spies on you: it keeps its distance,
  // peeks at you from behind cover, goes still when you look at it and scuttles off as you come near. (Run 27) Its
  // harmless red laser dot on the sand just ahead of you (spider.dot), all the time it is out. (Run 29) No dot: a soft red
  // beam from its main lens toward your chest while it watches you (spider.beam); its lenses glow a soft red.
  spider: {
    height: 1.2, // how tall, its knees and all (meters)
    bodyHeight: 0.78, // its body's middle over the sand (meters)
    coxa: 0.12, // a leg's hip drum stub (meters)
    femur: 0.7, // its upper leg (meters)...
    tibia: 1.15, // ...and its lower leg, to the foot
    reach: 0.95, // a foot rests this far out from its hip, along the sand (meters)
    splay: [52, 18, -18, -52], // the legs' rest angles, front to back, toward the front (degrees off straight out)
    look: { gunmetal: '#2b3038', steel: '#9aa2ad', gunmetalRough: 0.72, panel: 0.15, eye: '#ff5a46', eyeGlow: 1.5, rim: '#9fd4ff', rimK: 0.09 }, // its armored plates' dark gunmetal and their worn bright steel edges, how rough, its panel lines this far apart (meters); (Run 29) its lenses' soft red glint and how bright; (Run 26) the faint cold rim light its plates catch at their edges, and how strong (0..1)
    // (Run 26) ITS LENSES' GLOW: a small soft glow in front of its head (one soft sprite, the laser's hit glow's
    // program: no light slot, nothing new to build), reading in the dark from 40 m (it sees the fog this much thinner); (Run 29) soft red
    lensGlow: { color: '#ff6a52', size: 0.34, strength: 1.25, watch: 1.35, fogLeft: 0.32, front: 0.12, fade: 0.8 }, // its color, how big (meters across), how bright, × this while it watches you, the fog it sees (share), how far in front of its head's middle (meters); (Run 27) it fades out from this share of spy.pop's fog distance to all of it (so the spider is wholly lost in the fog there)
    // (Run 29) ITS HARMLESS RED BEAM (spider.js spiderBeam), only while it watches you: from its main lens toward your chest (`chest`
    // over your feet), ending `short` meters short of you, never into your eyes; a machine, the column or a shut wall between stops it
    // there. One fixed strip of the laser's own strip mesh and shader (its own instance: the same program; the main lasers' shaft at
    // its own share: beam.shaft, one look). No dot, no light slot, no sparks, no tone, never saved; hidden in the final shot and off.
    beam: {
      chest: 1.2, // it aims at your chest: this high over your feet (meters; your eyes are at player.eyeHeight)
      short: 0.8, // ...and ends this far short of it (meters, along the beam)
      back: 0.04, // stopped by something: it ends this far before it (meters)
      watch: [0.2, 0.85], // it fades in as its watching eases in (spider.js watchK: 0 roaming .. 1 watching), from the first share to full at the second
      fadeRate: 3, // ...and its light eases toward that this fast (bigger = quicker; a second's share)
      color: '#ff3424', // its red
      core: '#ff9a80', // its core's
      width: 0.045, // its glow's width (meters)...
      coreWidth: 0.012, // ...and its core's
      minPixels: 2.5, // never thinner than this on screen (pixels)...
      coreMinPixels: 1, // ...its core this
      strength: 0.46, // how bright (the lasers' core is 2.2; Run 27's beam 0.32)
      glow: 0.7, // its glow's share
      fogLeft: 0.28, // the fog it sees (share of its density)
      shaft: 0.5, // its shaft in a fog bank: this share of the main lasers' (beam.shaft)...
      shaftWidth: 0.45, // ...and this share of their width (a thin soft beam)
    },
    gait: { stride: 0.5, strideGrow: 0.2, lift: 0.16, bob: 0.04, settle: 0.22, settleRate: 2.2, turnReach: 0.9 }, // its legs' step: a stride's length (meters, + this many per meter a second of speed), how high a foot lifts, how much its body bobs; standing still, a foot farther than settle (m) from its rest steps back (this many steps a second); turning counts as moving this far a radian
    turnRate: 2.4, // creeping, it turns this fast at most (radians a second)
    accel: 3, // how quickly it gets up to its creep (bigger = snappier)
    // (Run 30) NEVER STUCK: wanting to move, it must make this much headway (meters) in this long (seconds); else (pinned,
    // cornered, squeezed) near you it darts past you at once (dart below), farther off it slides along what holds it or picks another spot
    headway: { meters: 0.3, seconds: 0.75 },
    gateKeep: 42.5, // it never comes within this far of the Gate's middle (meters: the Gate area is 40; the Gate spot's view north lies inside it; Run 26: it also keeps off that view, out to gateViewLength)
    gateViewLength: 56, // (Run 26) the Gate spot's view north, as a keep out for it: from the Gate spot this far north (meters; its half width: furniture.viewHalfWidth)
    radius: 1.1, // it keeps this far off the machines and the disc's wall (meters)
    start: { bearing: 0, distance: 150 }, // a fresh game: it starts far off (bearing degrees, meters from the middle), then pops in near you, out of view
    drawRange: 130, // drawn and walking its legs within this far (meters; farther it just moves)
    // (Run 24) THE SPY (spider.js stepSpider). (Run 26) Findable: nearer (15 to 30 m), lurking by the walls of light,
    // the machines and the hills, often beyond the jester (watching you both), its lenses glowing
    spy: {
      keep: [15, 30], // it keeps this far from you (meters), roaming near you so you can find it...
      pick: [17, 27], // ...its new spots this far from you (meters: inside its keep, with room to drift as you walk)
      slack: 3, // ...a spot it watches from goes stale this far outside its keep (meters): it picks a new one
      lead: 4, // ...picking its spots round where you will be this long from now, as you are going (seconds)
      leadEase: 1.5, // ...your pace as it reads it: eased over about this long (seconds)
      ahead: 1, // ...favoring spots ahead of the way you are going by this much (a score: 2 is a spot at the edge of your view)
      edge: [24, 50], // ...its spots often at the edge of your view: this many degrees off where you look
      // (Run 26) by a wall of light: a spot this close outside a shut wall (meters), tried this many times, scored this much more
      wall: { near: 4, tries: 8, score: 0.9 },
      // (Run 26) beyond the jester, watching you both: spots on the far side of him as you see him (within cone degrees of
      // the line from you through him, past him by these meters), tried this many times, scored this much more...
      beyond: { cone: 22, spread: 15, past: [4, 13], tries: 6, score: 1.3 }, // (cone: what counts as beyond him, degrees; spread: its spots within this many degrees either side of that line)
      glance: { near: 22, every: 7, hold: 1.8 }, // ...and watching, its head turns to the jester now and then: when he is within this far of it (meters), every this many seconds, for this long
      // (Run 26) you in the Gate's area: it waits at the area's edge where you can see it from the Gate (this far past its keep from the Gate's middle, meters)
      gateWait: [2, 8],
      coverMin: 0.2, // its cover: a machine or a lantern (a keep out circle at least this big, meters), or a hill (Run 26: or by a wall of light)...
      peek: [80, 150], // ...it peeks from beside or behind it as you see it: this many degrees round from the side facing you (either side)
      spotRoom: 0.3, // ...a spot this much clear of every keep out (meters, past its own radius)
      hillTries: 10, // ...and it tries this many spots on open sand for a hill between it and you...
      hillRise: 0.35, // ...one where the sand rises at least this much (meters)...
      hillAhead: 4, // ...this far toward you
      front: 4, // a spot is never on a machine's front (its usable side) within this far past its footprint (meters)
      legPad: 0.4, // it keeps off every beam leg (the held loop, the branch, the finale beam: in plan) by its radius and this (meters; it never crosses one: it pops past)...
      legClear: 2.5, // ...and its spots by this (meters)
      still: 20, // within this many degrees of where you look (the middle of your view) it goes still
      creep: 1.6, // it creeps this fast while you look away (meters a second)...
      scuttle: 5, // ...scuttles to a new hiding spot this fast...
      fleeSpeed: 6, // ...and away from you this fast
      dash: 7, // ...getting up to a scuttle this quickly (bigger = snappier)...
      dashTurn: 6, // ...and turning this fast while it does (radians a second)
      watch: [5, 12], // at a spot it watches you this long (seconds, at random between), then scuttles to another (never while it is in the middle of your view)
      flee: 12, // as you reach this far it scuttles away (meters)...
      fleeTo: [20, 28], // ...to a spot this far from you
      fleeProbe: 12, // (Run 27) ...on foot with no spot that fits: the first way clear over this many meters, straight away from you or fanned out to either side (Run 30: 12, was 6: never into the tip of a corner; none clear, it darts past you)
      never: 10, // ...and you are a keep out to it: you never get within this far (meters)
      popFar: 62, // farther than this from you (a jump, a flight)...
      popDist: [22, 30], // ...or squeezed, it pops in this far from you (meters)...
      popOut: 70, // ...at least this many degrees off where you look (out of view; Run 27: and never less than your view cone's edge plus pop.margin)
      // (Run 27) IT NEVER VANISHES IN VIEW: a pop (squeezed, cut off by a beam leg, far behind, a new spot) only when both the spot
      // it leaves and the spot it lands on are this many degrees past the edge of your view cone (either side), or both lie where
      // the fog hides this share of what stands there (its clearest water: about 46 m); otherwise it goes on foot
      // (Run 30) its spot's angle counts its size: its legs reach `body` meters round its middle (seen from you, that much
      // nearer your view's middle); and it never pops within `near` meters of you (up close it goes on foot: a dart past you)
      pop: { margin: 20, fog: 0.9, body: 1.9, near: 16 },
      headTurn: 1.2, // its head turns to track you up to this far off its body (radians)...
      headRate: 4, // ...this quickly (bigger = snappier)
      watchGlow: 1.35, // its lenses' glint while it watches you (times their rest glint)
    },
    // (Run 30) THE DEAD END POCKETS (world/pockets.js): free sand closed on three sides (behind, left, right: a quarter of
    // the way round each) by shut walls of light, the disc's wall, the column's keep or the machines, open at its mouth.
    // Worked out at load and again when the walls change; a drained wall's pockets are gone
    pockets: {
      cell: 2, // the plan's grid (meters)...
      grow: 0.35, // ...a cell under something it keeps off when its middle is within this share of a cell of it (its way keeps narrow gaps open; its exact keep outs slide it along)
      lattice: 4, // candidate end spots this far apart (meters)...
      fine: 2, // ...each pocket's end spot then refined on this finer lattice round its best one (meters)
      reach: 26, // its sides: rays round a candidate meet something within this far (meters)...
      step: 1.5, // ...sampled this often along each ray (meters)
      side: 0.6, // each of its three sides (a quarter of the rays each) closed this share at least...
      mouth: 0.5, // ...its front quarter open this share at least
      wall: 0.25, // at least this share of what closes it is a shut wall (so with every wall drained there is none)
      clear: 4, // its end spot this far off every side (meters: a wall itself, a machine's circle, the column's keep, the disc's wall)
      apart: 30, // two pockets' end spots at least this far apart (meters)
      mouthStep: 2, // its mouth: walking out from the end spot this far at a time (meters)...
      mouthOpen: 0.42, // ...where either side is closed less than this share...
      maxMouth: 40, // ...at most this far out (meters)
      minDepth: 6, // a pocket whose mouth is nearer its end spot than this is too shallow to count (meters)
    },
    // (Run 30) CHASED, IT LEADS YOU INTO A DEAD END (the jester's opposite): you closing on it for `chase` seconds within
    // `within` (as the jester's chase), it leads you along the way (pockets.js: its own way, round every shut wall, the
    // column, the machines, never across a beam leg) to the nearest pocket `far` meters off along the way (never one behind
    // you), scuttling `ahead` meters in front of you along it, glancing back, waiting (watching you, its beam on you) while
    // you are more than `wait` behind; at the end spot it turns and watches you come (dart below)
    lead: {
      chase: 1.5, // you closing on it this long (seconds)...
      within: 30, // ...within this far (meters)...
      closing: 0.6, // ...at least this fast (meters a second) starts it
      far: [30, 140], // the pocket's end spot this far from it along the way (meters, the nearest first)
      cap: 150, // its way worked out this far at most (meters along it)...
      budget: 5000, // ...this many grid cells a frame (a few frames: never a long one)
      behind: 0.8, // its way never comes nearer you than this share of how far it stands from you (never a pocket behind you)
      ahead: [10, 18], // it keeps this far in front of you along the way (meters: one length a lead, at random between)
      look: 3, // it heads for the point this far on along the way from where it is (meters)
      speed: 3.4, // its scuttle right where it means to be (meters a second)...
      gain: 0.9, // ...quicker by this for every meter you are nearer (a second), slower for every meter farther...
      max: 7, // ...never faster than this (meters a second)
      sprint: 25, // its last this many meters to the end spot at its fastest (to be there before you and turn to watch you come)
      wait: 30, // you more than this far from it (meters): it waits, watching you, its beam on you...
      resume: 22, // ...until you are this near again
      slow: 0.3, // (its pace held under this share of its speed by you lagging along its way: it waits too, watching you)
      glance: { every: 2.4, hold: 0.8 }, // scuttling ahead it glances back at you every this many seconds, for this long
      endAt: 0.8, // at the end spot within this far (meters)...
      endWait: 45, // ...it watches you come at most this long (seconds: you never came, it spies again)
      lost: 70, // you this far from it (meters)...
      lostSeconds: 8, // ...this long: it gives up the lead and spies again
      stucks: 3, // held up this many times in one lead: it gives it up
      cool: 20, // after a lead (or a dart) it won't lead again for this long (seconds)
      none: 4, // no pocket fits: it flees as before and won't try again for this long (seconds)
    },
    // (Run 30) THE DART PAST YOU: at the end spot, you within `at` meters, it darts out along the pocket's widest side, past
    // you, never within `near` of you, never through you, a wall, a machine or a beam leg, to a spot `out` meters outside the
    // mouth, and watches you from there (its beam on you): the one time it passes nearer than spy.never. The same dart is its
    // escape whenever it is held up near you (headway above)
    dart: {
      at: 14, // you this near the end spot's spider (meters): it darts
      speed: 8, // its dart (meters a second)
      near: 4, // never nearer you than this (meters)...
      clear: 0.6, // ...its way planned this much farther off you still (meters)
      lanes: [6, 7.5, 9, 5, 11, 13], // it passes you this far to the side (meters, tried in turn on the widest side, then the other)...
      aside: [0.6, 1, 0.35, 0], // ...first stepping aside from where it stands this share of that (tried in turn: never nearer you)
      out: [20, 25], // its stop this far outside the mouth (meters, at random between; held up elsewhere: this far past you)
      side: 3, // ...and at most this far to its side of the way out (meters)
      reach: 1, // at a turn of its way (or its stop) within this far (meters)
      cap: 70, // its way past you worked out over its grid this far at most (meters along it: at once, a few hundred cells)...
      find: 16, // ...its stop the cell its way reaches nearest the spot it wants, within this far of it (meters)...
      clearOf: 12, // ...past you and at least this far from you (meters)...
      tries: 8, // ...the nearest this many tried in turn (a fine spot)
      look: 2.5, // ...it heads for the point this far on along it (meters)...
      recheck: 10, // ...and you within near of it over its next this many meters: a new way (meters)
      pinned: 3, // held up nearer you than near + clear already (pinned, cornered), its way out keeps at least this far off you (meters; never nearer than it stands)...
      squeeze: 1.6, // ...and never nearer than this, squeezing past you along what pins it (meters: never through you)
      range: 16, // held up within this far of you (meters) it darts past you to get free (farther: it slides along what holds it)
      every: 0.25, // a new dart or slide at most this often (seconds)
      watch: 4, // there it watches you this long before it spies as before (seconds)
      slide: 0.6, // a slide along what holds it: this long (seconds)...
      probe: 3, // ...each way tried over this far (meters)
    },
  },

  // ── (Run 25) THE SUN AND THE MOON (world/sky.js the clock and their places, world/Sky.jsx the draw) ─────
  // Two small glowing orbs, game made (no real world data), floating over the middle of Ring 2 (the third ring out
  // from the Gate), going round counterclockwise as seen from the dome, on the game's own clock (play time, saved:
  // progress.sky.t). At a fresh game the sun is straight ahead of you (south, between you and the Gate) and the moon
  // across the Gate (north): opposite, so the moon is full. The moon goes round a little slower than the sun (a
  // real moon's day against the sun's: 24 h 50 m to 24 h), so it falls behind: a whole cycle of phases in about
  // 29.5 hours of play. Its phase comes from the angle between them; its lit side faces the sun; new, it is dark.
  sky: {
    height: 18, // both float this high over the sea floor (meters)
    radius: 152.5, // ...over the middle of Ring 2 (meters from the Gate's middle: Ring 2 runs 130 to 175 m)
    sun: {
      bearing: 180, // where it starts (degrees from north, clockwise as on the map: 180 = south, between the start and the Gate)
      minutes: 60, // once round every this long (minutes of play)
      size: 3, // across (meters)
      color: '#ffd45a', // warm yellow
      glow: 1.7, // how bright its face is (additive, over 1 blooms a little)
      halo: { size: 4.2, strength: 0.42 }, // its soft glow round it (× its size; additive)
      light: { color: '#ffd27a', strength: 0.22, reach: 90 }, // its own soft light on the sand, machines and props (its own fixed light slot): this strong, reaching about this far (meters: two sector lengths; not bright)
    },
    moon: {
      bearing: 0, // where it starts (degrees: 0 = north, across the Gate from the sun: full)
      minutes: 62.1, // once round every this long (minutes of play: 60 × 24 h 50 m / 24 h, so it falls behind the sun)
      size: 2.5, // across (meters)
      color: '#e8f0ff', // pale blue white
      glow: 1.25, // how bright its lit face is (additive)
      halo: { size: 3.6, strength: 0.3 }, // its soft glow (× its size; × its phase)
      light: { color: '#a8c6ff', strength: 0.14, reach: 90 }, // its own pale blue light (its own fixed light slot), × its phase (none at new moon)
      terminator: 0.12, // the line between its lit and dark sides is this soft (share of its face)
    },
    fogLeft: 0.15, // their glow sees the fog this much (share of the distance: they read across the disc, softly)
    shotFade: 1.2, // dimmed to nothing in the final shot (never in the way of LOVE), over this long (seconds)
    saveEvery: 15, // the clock is saved this often (seconds of play; and when the page hides)
    maxStep: 0.5, // a frame longer than this (a stall) adds only this much to the clock (seconds)
  },

  // ── (Run 18) THE GATE'S LEVEL OF DETAIL (world/gateLod.js): the speed pass ─
  gateLod: {
    machine: 40, // the Workbench and the processor are drawn only within this far of you (meters)...
    fine: 15, // ...and their fine parts (lamps, carved digits) only within this far (the pieces shader drops them past it)
    gateZone: 45, // you are "at the Gate" within this far of its middle (meters): a quality step down there may step back up 20 s after you leave (performance.stepUpAwaySeconds)
  },

  // ── THE DEV TOOLS (Run 27: off for everyone, on every host; the secret switch, engine/env.js) ──
  dev: {
    // (Run 27) THE SECRET SWITCH: hold Shift and press ? (or / with Shift) this many times within `seconds` (seconds): every dev tool on, and again off;
    // a tiny brass note says "dev on" or "dev off" for noteSeconds (seconds)
    secret: { presses: 3, seconds: 2, noteSeconds: 1.5 },
    // (Run 23) THE CHEAT (dev/cheats.js): a machine's click script, one click this often at 1x (seconds); its steps run out unsolved: it plans again after `settle` seconds (at most `replans` times), and gives up after giveUp seconds
    cheat: { every: 0.45, settle: 1.5, replans: 4, giveUp: 40 },
    // (Run 23) PLAY THE WHOLE GAME (dev/playthrough.js): a glide to each step (rising `rise` meters, between `glide` seconds at 1x),
    // a hold on the unsolved machine (`look`), the cheat, a hold on its completion (`done`), then up to `follow` seconds following the light
    play: { rise: 6, glide: [2, 4], glideSpeed: 26, look: 1.5, done: 2, follow: 6, maxSolve: 90, noteHold: 4, speeds: [1, 2, 4] },
    jumpClearance: 0.45, // a map jump lands you exactly under the click, but at least this far from a machine, the Gate column or the wall (meters)
    stoneReach: 6, // "solve this sector" solves a power up's stone, or (Run 27) a shut wall's gate machine, when you stand this near it (meters)
    // (Run 17) the "next step" button (src/dev/walkthrough.js): where it stands you, in front of the step's machine, facing it
    walk: {
      standOut: 3.0, // you stand at least this far out from the machine's middle, on its front side (meters)
      standGap: 1.2, // ...and at least this far in front of the front-most part in your way (meters)
      strip: 0.55, // a part is "in your way" when it comes this near the line from you to the machine's middle (meters, to either side)
      pitch: -8, // where you look once there (degrees: − is a little down, at the machine's middle)
    },
  },

  // ── SAVING ──────────────────────────────────────────────────────────
  save: {
    key: 'binarydroolgame.save', // the browser storage key (localStorage)
    version: 16, // the save's shape (16: the progress, the walls' gates (p.fences), the power ups and the Workbench, the cradle, the sun and moon's clock (p.sky)); a save of version 10 to 15 carries over with its progress kept (their extra old fields ignored); older ones start a fresh game. Bump when the save's shape changes
  },

  // ── THE MAPS ─────────────────────────────────────────────────────────
  // The legend map (bottom right, always on) and the full map (M).
  map: {
    legendSize: 172, // the corner map's diameter (CSS pixels)
    legendMargin: 22, // its distance from the window's corner (pixels)
    legendHz: 15, // how often your dot and arrow move on it (times a second)
    fullSize: 0.82, // the full map's diameter (share of the window's height)
    fullMaxSize: 760, // ...but never more than this (pixels)
    fullWidth: 0.92, // (Run 29) ...nor more than this share of the window's width (a phone held upright; a desktop's 900 px minimum never reaches it)
    key: 'm', // opens and closes the full map (Esc closes it too)
    gems: 7, // gems needed to lift the pulley (shown as 0 / 7 for now)
    // (Run 25) YOU on the corner map and the big map (Maps.jsx YouMark), on top of everything: a bright pulsing gold dot,
    // a ring pulsing out from it, your heading arrow (sizes in the corner map's units; the big map's × bigScale, CSS pixels)
    you: { dot: 2.3, halo: 6.5, arrow: 9, pulseSeconds: 1.3, ringSeconds: 1.8, ringGrow: 3.4, bigScale: 1.25 },
    fence: { arch: 1.6 }, // (Run 20) a wall on the maps: its gate spot's mark's half length (meters; Run 22: an open wall is gone from the maps)
    // (Run 17) THE BIG MAP (the full map, one canvas): zoom, pan, the dev crosshair, its look
    big: {
      room: 9, // room round the disc's edge at zoom 1 (meters), for the rim and the N
      zoomMax: 8, // the most it zooms in (1 = the whole disc)
      wheelZoom: 0.0016, // a wheel's scroll zooms by e^(this × pixels scrolled)
      dragPixels: 5, // a press that moves farther than this (CSS pixels) is a pan, never a click
      hz: 15, // it redraws at most this often for your dot and the pulse (times a second; a pan, a zoom or the crosshair redraw on the next frame)
      labelPx: 11, // a sector name's size at zoom 1 (CSS pixels)...
      labelGrow: 0.25, // ...growing by this share of the zoom past 1 (so names stay readable but never huge)
      labelOut: 0.74, // a name sits this far out across its ring (0 inner edge .. 1 outer: off the machine in the middle)
      labelFamily: "'Noto Serif Display', Georgia, serif", // the names' font (the page's display face)
      lockedFamily: "'Noto Sans Mono', ui-monospace, monospace", // "???" and the bits
      label: '#fff1cf', // a name
      lockedLabel: 'rgba(157, 180, 186, 0.7)', // "???"
      gateLabelOut: 0.62, // "The Gate" sits this far south of the middle (share of the Gate area's radius: off the column)
      labelHalo: 'rgba(1, 10, 15, 0.75)', // the dark rim round every name (and your arrow)
      lineWidth: 1, // the ring circles and slice lines (CSS pixels)
      line: 'rgba(255, 241, 207, 0.34)', // ...their color
      edgeLine: 'rgba(255, 241, 207, 0.6)', // the disc's edge
      sea: ['#0d4a57', '#06303d', '#02141d'], // the sea under the sectors: the middle, 60% out, the edge
      gateFill: 'rgba(242, 184, 75, 0.32)', // the Gate area
      lockedFill: '#010a0f', // a locked sector: dark...
      lockedAlpha: 0.55,
      openAlpha: 0.22, // an open one: pale (world.sectors.openColor) this strong
      newAlpha: [0.18, 0.68], // a new one: gold, pulsing between these (world.sectors.newPulseSeconds)
      oneAlpha: 0.72, // solved, its bit 1: gold this strong
      zeroAlpha: 0.5, // solved, its bit 0: cool blue (world.sectors.zeroColor)
      footReach: 7, // a footprint takes the pieces within this far of its machine's middle (meters: Addresses' rods and the processor's run far off)
      frontTick: 1.6, // the tick out from a machine's front (meters)
      machineFill: 'rgba(185, 138, 62, 0.55)', // a machine's footprint: dark brass...
      machineEdge: '#f0cf86', // ...with a pale brass edge
      machineFront: '#fff1c4', // the short tick on its front side (the way you face it)
      fenceWidth: 1.6, // (Run 20) a sector gate's wall: its line (CSS pixels), in its act's lamp color...
      archWidth: 3, // ...its gate spot's mark, a short thicker line (CSS pixels)
      extraFill: 'rgba(159, 230, 255, 0.4)', // the Gate's own pieces, both relay masts, both stones and the prism: sea-glass
      extraEdge: '#9fe6ff',
      columnFill: '#fff1c4', // the Gate column
      loopColor: 'rgba(255, 70, 50, 0.95)', // the held loop's legs (as they are live)
      branchColor: 'rgba(255, 150, 90, 0.95)', // the branch's legs (as far as it has grown)
      beamWidth: 2, // their line (CSS pixels)
      crosshair: 'rgba(255, 241, 207, 0.55)', // the dev crosshair's thin lines
      readoutFont: '12px ui-monospace, Menlo, monospace', // its world x and z readout
      readout: '#ffd27a', // ...its color
      // (Run 18) the hills layer: the sand's hills softly shaded (lit from the north west), worked out once into a picture this many samples a side
      hills: { size: 200, slope: 2.2, height: 0.06, lightAlpha: 0.22, darkAlpha: 0.4 }, // how strongly a slope and a height show, how strong the lit and the shaded sides
      // (Run 18) the elements layer: each ring's tint, over the sector colors
      elements: { water: 'rgba(70, 170, 160, 0.14)', earth: 'rgba(120, 82, 46, 0.18)', air: 'rgba(225, 230, 236, 0.1)', fire: 'rgba(255, 104, 44, 0.13)' },
    },
  },

  // ── (Run 27) THE MUSIC AND THE MUTE (engine/sound.js, codex/MuteButton.jsx) ──
  sound: {
    // (Run 29) in pieces of about 20 minutes (public/audio/, cut by tools/cut-music.mjs; their list: engine/musicList.js),
    // played in order and looping, two audio elements taking turns (engine/music.js); started by your first gesture in
    // the world, fading in; paused whenever you leave, resumed where it stopped; its place kept across a reload
    music: {
      volume: 0.3, // how loud once faded in (0 .. 1)
      fadeSeconds: 4, // the fade in (seconds, a Web Audio ramp; once a visit)
      ahead: 20, // the next piece starts loading this long before the playing one ends (seconds)
      crossfade: 0.5, // ...and the two cross fade over its last this many seconds (the pieces overlap by this much: tools/cut-music.mjs)
      saveEvery: 10, // its place (the piece and the time in it) is saved this often while it plays (seconds), and whenever it pauses
      placeKey: 'binarydroolgame.music', // ...in its own browser storage key (localStorage)
      // (tools/cut-music.mjs) how it is cut: pieces of about this long (seconds), AAC at this rate (kb/s), stereo
      cut: { seconds: 1200, kbps: 80, channels: 2, name: 'underboria' },
    },
    // the mute toggle, bottom left: a round brass button with a glass face (under the dev panel's bottom: 62 px)
    mute: {
      size: 28, // its diameter (CSS pixels)
      left: 18, // from the window's left edge (CSS pixels)
      bottom: 18, // from its bottom edge (CSS pixels; the corner map is bottom right)
      key: 'binarydroolgame.muted', // its own browser storage key (localStorage: '1' muted)
    },
  },
}

export default config
