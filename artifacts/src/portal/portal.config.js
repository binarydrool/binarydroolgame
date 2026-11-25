// ═══════════════════════════════════════════════════════════════════════
//  PORTAL SETTINGS — every knob for the landing page lives in this file.
//
//  How to read this file:
//   • Text after  //  is a note for humans. The computer ignores it.
//   • Change the number or word after a colon, save, and look at the page.
//   • Positions are PERCENTAGES OF THE PICTURE, measured from its top-left
//     corner: x 0 = left edge, x 100 = right edge, y 0 = top, y 100 = bottom.
//   • Speeds: 1 = normal, 2 = twice as fast, 0.5 = half speed, 0 = frozen.
//   • Colors are hex codes like '#ffcc66' (google "hex color picker").
//   • true = on, false = off.
//  Full walkthrough: PORTAL_GUIDE.md in the project folder.
// ═══════════════════════════════════════════════════════════════════════

// The opening's binary block plays ALONE on black first (seconds). The
// line, the gate and the camera's pull back all start the moment it's gone
// (BLOCK_END), so these three move the rest of the opening with them.
const BLOCK_LOCK_IN = 1.4 // it scrambles, then its bits lock in one by one: all locked this long after it appears
const BLOCK_HOLD = 0.4 // then it holds still, fully locked, so it reads (0.3 to 0.8 is good)
const BLOCK_FADE_OUT = 0.4 // then it fades out COMPLETELY over this long (0.3 to 0.6 is good)
const BLOCK_END = BLOCK_LOCK_IN + BLOCK_HOLD + BLOCK_FADE_OUT // = 2.2 s: the block is gone, the line fires

const config = {
  // ── THE PICTURES ──────────────────────────────────────────────────────
  // To swap in new art: drop the new file in src/assets/ and change the
  // file name on ONE of these lines. Then run  npm run cutout  (re-cuts the
  // man out of the new picture) and fix the positions further down.
  images: {
    // (Only the cutout tool reads these two; the page itself loads the
    // pictures made from them, so the originals never ship in the site.)
    desktop: '../assets/portal-desktop.jpg', // used on wide screens
    phone: '../assets/portal-phone.jpg', // used on tall screens
    // Made automatically from the two pictures above (by  npm run cutout,
    // which also runs by itself before dev/build/home). Don't edit these.
    figureDesktop: new URL('../assets/figure-desktop.png', import.meta.url).href, // the man, cut out
    figurePhone: new URL('../assets/figure-phone.png', import.meta.url).href,
    cleanDesktop: new URL('../assets/clean-desktop.jpg', import.meta.url).href, // the picture with him painted out
    cleanPhone: new URL('../assets/clean-phone.jpg', import.meta.url).href,
  },

  // Screens narrower than this shape (width ÷ height) get the phone picture.
  // 0.8 means "taller than wide-ish". A square screen is 1, an iPhone is about 0.46.
  phoneWhenShapeBelow: 0.8,

  // ── WHERE THINGS ARE IN THE PICTURE (percent of the picture) ─────────
  // Separate numbers for the desktop picture and the phone picture.
  layout: {
    desktop: {
      // The spot that stays in view when the screen crops the picture.
      // On a wide screen the top and bottom get trimmed; this keeps the man in.
      focus: { x: 50, y: 60 },
      // The glowing doorway rectangle (where the live clouds go).
      gate: { left: 36.2, top: 17.8, right: 62.9, bottom: 83 },
      // Where the gate's LIGHT actually ends, left and right (percent of the
      // picture width). Painting out the baked digits takes the picture's
      // gate glow back a little from the gate box above. The edge binary, its
      // drips and the glowing inner edge sit right on these lines, so there's
      // no dark strip between them. Measured from the clean picture.
      gateLight: { left: 36.9, right: 61.7 },
      // Center of the ENTER orb. Dead center in the gate, above his head.
      orb: { x: 49.6, y: 49 },
      // The two strips of live falling 0s and 1s (top below 0 = they start above the picture, so no edge shows).
      binaryLeft: { left: 26.5, top: -6, right: 36.4, bottom: 84 },
      binaryRight: { left: 62.6, top: -6, right: 72.6, bottom: 84 },
      // Where the 0s and 1s are PAINTED INTO the picture itself. The clean
      // plate tool paints them out here (binaryColumns.paintOutBaked).
      bakedBinary: [
        { left: 25.8, top: 0, right: 37.6, bottom: 85.5 },
        { left: 61.2, top: 0, right: 73.2, bottom: 85.5 },
      ],
      // A box around the man. The cutout tool only looks inside this box.
      figure: { left: 44, top: 60, right: 55, bottom: 87.5 }, // bottom = where his soles meet the sand
      // A point inside the man (his back) — where the cutout tool starts.
      figureSeed: { x: 49.5, y: 72 },
      // The circle logo on his hoodie: center and radius (percent of the picture width).
      logo: { x: 49.64, y: 66.72, r: 1.06 },
      // Where the sandy seafloor starts (moving caustic light goes below this).
      seafloorTop: 80,
    },
    phone: {
      focus: { x: 49.6, y: 55 },
      gate: { left: 36.2, top: 17.8, right: 62.9, bottom: 83 },
      gateLight: { left: 36.9, right: 61.7 }, // where the gate's light ends (see desktop)
      orb: { x: 49.6, y: 49 },
      binaryLeft: { left: 26.5, top: -6, right: 36.4, bottom: 84 },
      binaryRight: { left: 62.6, top: -6, right: 72.6, bottom: 84 },
      // Where the 0s and 1s are PAINTED INTO the picture itself. The clean
      // plate tool paints them out here (binaryColumns.paintOutBaked).
      bakedBinary: [
        { left: 25.8, top: 0, right: 37.6, bottom: 85.5 },
        { left: 61.2, top: 0, right: 73.2, bottom: 85.5 },
      ],
      figure: { left: 44, top: 60, right: 55, bottom: 87.5 }, // bottom = where his soles meet the sand
      figureSeed: { x: 49.5, y: 72 },
      // The circle logo on his hoodie: center and radius (percent of the picture width).
      logo: { x: 49.64, y: 66.72, r: 1.06 },
      seafloorTop: 80,
    },
  },

  // ── THE OPENING (about 5.3 seconds) ──────────────────────────────────
  // 1. The block alone: the page is black and the camera is still, zoomed
  //    in. The binary block appears at the orb's spot, BIG (about 3 times
  //    the orb's width), bright and pearly. It scrambles, locks in, holds a
  //    moment so it reads, then fades out completely. Nothing else moves.
  // 2. The line and the zoom: the moment the block is gone, the line of
  //    light fires up and down, and the camera starts its one slow pull back,
  //    which lasts the rest of the opening.
  // 3. The quiet beat: the gate opens, the pillars rain in, and glowing bits
  //    pull off them and fly in to the orb's spot. The orb forms from them,
  //    with NOTHING inside it, its ring closing in on the same curve as the
  //    bits land (gather). It finishes forming as the gate finishes opening,
  //    then the empty orb sits for a short quiet moment (quiet).
  // 4. The arrow: the up arrow fades into the orb, and the orb can be
  //    clicked. Then ENTER, then the languages: the normal loop (orb → words).
  // Most beats have a start (seconds after the scene is ready) and a length
  // (seconds). Everything after the block is timed from its end (BLOCK_END
  // at the top of this file), so changing the block's knobs moves the rest.
  // To make it all faster or slower: speed.
  intro: {
    on: true, // false = skip the opening, start on the live loop
    speed: 1, // master speed: 2 = twice as fast (about 2.7 seconds), 0.5 = half speed (about 10.6)
    block: {
      start: 0, // when it appears (seconds). Keep it 0: BLOCK_END counts from 0
      length: 0.4, // how long it takes to fade in
      lockIn: BLOCK_LOCK_IN, // all its bits locked in by this time (set at the top of this file)
      hold: BLOCK_HOLD, // then it holds still this long, so it reads (set at the top of this file)
      fadeOut: BLOCK_FADE_OUT, // then it fades out completely over this long (set at the top of this file)
      size: 3, // how big it is: its width, in orb widths (3 = three times as wide as the orb)
    },
    darkness: { start: BLOCK_END, length: 1.0 }, // black water; faint specks drift in, light rays come on from the surface (starts as the block is gone)
    line: { start: BLOCK_END, length: 0.5 }, // a thin gold thread ignites at the orb's spot and shoots up out of the top of the screen and down to the sand
    open: { start: BLOCK_END + 0.2, length: 2.0 }, // the thread widens into the gateway; clouds pour in; light spills over the sand and his rim. The orb finishes forming the moment this ends
    pillars: { start: BLOCK_END + 0.25, length: 0.7 }, // the 0/1 columns rain in (back row, middle, big front row) early, so there are bits to pull off them
    gather: {
      length: 1.6, // how long the bits fly in while the orb forms from them. It ENDS when the gate is fully open (end of "open"), so it plays while the gate opens
      curve: 2.2, // how it eases: 1 = steady, 2 = gentle start and landing, 3 = slower start, a quick middle and a long soft landing
    },
    bits: { on: true, flight: 0.7 }, // the glowing bits that fly in and build the orb. flight: seconds each one takes to fly in (they still all land within the gather, in step with it). on: false = no flying bits
    quiet: 0.4, // the quiet beat: how long the formed, EMPTY orb sits before the arrow comes (seconds; 0 = straight away)
    arrow: { length: 0.5 }, // how long the up arrow takes to fade into the orb (it starts after the quiet beat; no start time of its own). The orb is clickable from then
    darkLevel: 0.14, // how much of the picture shows in the dark before the gate opens (0 = black)
    fallbackSeconds: 4, // if the live scene isn't drawing by then, show the still picture instead
    calmFadeSeconds: 1.2, // "reduce motion" users get just a simple fade in this long
    // The camera: it holds still, close in, while the block plays alone.
    // The moment the block is gone it pulls back in one slow zoom out to
    // the normal view, over the rest of the opening.
    camera: {
      zoom: 2.4, // how close it starts (1 = no zoom, 2 = twice as close, 3 = very close)
      curve: 2, // how the pull-back eases: 1 = steady, 2 = gentle start and landing, 3+ = holds close longer, then a dramatic pull and a long soft landing
      focus: { x: 49.6, y: 49 }, // what it starts on (percent of the picture): the block, at the orb's spot
    },
  },

  // ── LAYERS (back to front). Set on: false to switch one off. ─────────
  // "depth" is how much a layer slides when you move the mouse or tilt the
  // phone. 0 = doesn't move, 1 = moves the full parallax amount.
  // The picture (water and sand) and the man NEVER move: they have no depth.
  scene: {
    on: true,
    raysDepth: 0.35, // only the light rays move with the mouse; the picture itself never does
    rays: true, // slow light shafts coming down from the surface
    raysStrength: 0.35, // how bright the shafts are (0 to 1)
    raysSpeed: 1, // how fast they drift
    raysColor: '#7fd6e0', // shaft color (sea-glass blue)
    caustics: true, // wobbly light patterns on the sand
    causticsStrength: 0.45, // how bright (0 to 1)
    causticsSpeed: 1, // how fast they wobble
    causticsColor: '#ffe2a0', // warm sunlight on sand
  },

  gateSky: {
    on: true,
    // The live gate is pinned to the painted one (so it always reads as ONE
    // gate). Only the fresh clouds inside it drift with the mouse, by this much:
    depth: 0.35,
    // The live gate runs from the sand up past the top of the picture
    // (percent of the picture; below 0 = above the top edge), so it never
    // stops partway up. The painted gate's top bar is painted out of the
    // picture (paintOutTopBar) so there's no horizontal line across it.
    top: -4,
    paintOutTopBar: true, // true = the clean plate tool removes the painted bar across the gate's top (layout → gate → top)
    speed: 1, // master speed of the clouds (multiplies the three layers below)
    // Three cloud layers, each drifting and turning its own way:
    bigSpeed: 1, // big slow billows (turn one way, rise)
    midSpeed: 1, // middle clouds (turn the other way, drift sideways)
    wispSpeed: 1, // fine fast wisps on top
    swirl: 1, // how much the clouds twist (0 = no twist)
    stir: 1, // how far the painted clouds get pushed around (0 = painted clouds hold still)
    opacity: 0.85, // how strongly the live clouds cover the painted ones (0 to 1)
    colorBright: '#fff1c4', // color of the cloud highlights
    colorGold: '#f2b84b', // main cloud gold
    colorDeep: '#3d4a5c', // color of the darker cloud pockets
    glow: 1, // overall brightness of the gate
    pulseSeconds: 6, // the gate gently breathes brighter and dimmer every N seconds
    pulseAmount: 0.18, // how much it breathes (0 = no pulse)
    edgeSoftness: 16, // how far the live clouds fade into the picture at the edges (percent of the gate's width). Bigger = no visible box.
  },

  binaryColumns: {
    on: true,
    depth: 0.55, // (not used: each row below has its own depth)
    speed: 1, // how fast the digits fall (all rows)
    speedVariety: 1, // how different each column's speed is (0 = all the same, 1 = from half to 1.5x)
    density: 0.75, // how full the columns are (0 = empty, 1 = packed)
    color: '#ffc861', // digit color
    headColor: '#fff6d8', // color of the bright leading digit
    glow: 1.3, // overall brightness (bloom picks up anything above ~1)
    flicker: 0.35, // how often digits flip between 0 and 1 (0 = never)
    opacity: 0.9, // overall see-through-ness (0 to 1)
    bottomFade: 10, // how softly the columns fade out where they meet the sand (percent of the column)
    // THE TRAIL behind each bright leading digit (the pillars AND the edge
    // binary, gateEdges): the leading digit bright, the next one or two gold,
    // then fully see-through. One smooth curve, no steps. Doesn't change how
    // fast anything falls.
    trailLength: 3, // how many digits behind the leading digit the trail is fully gone (2 = very short, 3 = default, 6 = long)
    restBrightness: 0, // how bright the digits are away from any trail (0 = fully see-through; 0.22 = the old dim body that made the trails look long)
    heads: 3, // bright leading digits running down each pillar column at once (evenly spaced). More = fuller pillars, same speed
    // How strongly the columns AND the pops crowd toward the gate: more of
    // them close to the gate's edges, fewer further out. Same counts, just
    // spread differently. 0 = evenly spread (as before), 0.45 = about 2.6
    // times as packed at the gate as at the outer edge, 0.8 = strongly
    // (about 9 times). Up to 0.9.
    cluster: 0.45,
    // Single 1s and 0s that pop up between the falling streams, in all three
    // rows: each drifts upward while it fades in, holds a moment and fades
    // out, at random spots and times. Brightest right beside the gate, dimmer
    // further out toward the sides of the screen.
    pops: {
      on: true,
      count: 70, // how many at once, both sides and all rows together (scaled down by qualityLevels → columns)
      sizeMin: 0.7, // smallest, times that row's digitSize
      sizeMax: 1.8, // biggest
      brightnessMin: 0.25, // dimmest, times that row's brightness
      brightnessMax: 1.3, // brightest
      lifetime: 1.8, // seconds each one lasts (fade in, hold, fade out); then it waits a while and pops up somewhere else
      rise: 1.2, // how fast they drift up (percent of the picture height per second). Bigger ones rise a bit faster. 0 = they stay put
      falloff: 5, // how quickly they dim away from the gate: every this many (percent of the picture width) further out, half as bright. Bigger = they stay bright further out. 0 = no falloff
    },
    // Three depth rows on each side. Each row is drawn in one go (cheap).
    //  count: columns per side (scaled down by the quality level: qualityLevels → columns)
    //  digitSize: digit height (percent of the picture height)
    //  brightness: 1 = normal
    //  blur: softness (0 = sharp, 1.5 = soft and blurry)
    //  depth: parallax, how much the row slides with the mouse (0 to 1)
    //  speed: falling speed of this row
    //  reach: how far the row spreads outward past its strip (percent of the picture width)
    //  lift: how far above the sand the row stops (percent of the picture height; far rows sit higher)
    rows: {
      back: { count: 24, digitSize: 0.8, brightness: 0.42, blur: 1.2, depth: 0.1, speed: 0.65, reach: 7, lift: 5 },
      middle: { count: 13, digitSize: 1.3, brightness: 0.8, blur: 0.4, depth: 0.25, speed: 0.85, reach: 3, lift: 2.5 },
      front: { count: 5, digitSize: 2.5, brightness: 1.5, blur: 0, depth: 0.45, speed: 1.1, reach: 0, lift: 0 },
    },
    // The stand-in picture has 0s and 1s painted into it that never move.
    // true = the clean plate tool paints them out (into dark water and gate
    // glow) so only the live columns show. Areas: layout → bakedBinary.
    paintOutBaked: true,
    paintOutThreshold: 10, // how much brighter than its surroundings a pixel must be to count as a painted digit (lower = paints out more)
  },

  orb: {
    on: true,
    depth: 0, // the orb, its words and the binary block never move with the mouse (like the man)
    // Sizes (orb diameter, percent of the picture width). After the opening
    // the orb is SMALL for every word; each word's text shrinks to fit inside
    // it with the buffer to spare. Only the binary block gets a little bigger.
    smallSize: 5, // the normal orb (ENTER and every language)
    binaryGrow: 0.25, // the binary block's orb is this much bigger than small (0.25 = 25% bigger)
    textSize: 2, // the BIGGEST a word's text can be (percent of the picture width). Long words shrink below this to fit the small orb.
    // Empty space between the text and the ring, on each side (percent of
    // the orb's width). Lower = the text fills more of the orb. Never goes
    // under 2, so the text never touches the ring.
    bufferEnter: 4, // ENTER
    bufferBlock: 4, // the binary block (its corners)
    bufferArrow: 5, // the up arrow ︽
    bufferLanguages: 6, // every other language
    // The text look: mostly white with a little transparency, a slow pearly
    // shimmer drifting across the letters (soft gold, rose, pale blue) and a soft glow.
    look: {
      opacity: 0.88, // how solid the white is (1 = fully solid, 0.7 = quite see-through)
      shimmer: 0.35, // how much color the shimmer has (0 = plain white, 0.35 = a soft hint, 1 = clearly tinted)
      shimmerSeconds: 12, // how long the shimmer takes to drift across once (bigger = slower)
      glow: 1, // the soft glow around the letters (0 = none, 2 = strong)
    },
    color: '#ffd27a', // orb glow color
    coreColor: '#fffaf0', // the white-hot middle
    glow: 1, // normal brightness
    hoverGlow: 1.8, // brightness when the mouse is over it or a finger is on it
    floatAmount: 0.6, // how far it bobs up and down (percent of the picture)
    floatSeconds: 5, // how long one bob takes
    wordSeconds: 2, // how long each word stays (on top of the change)
    changeSeconds: 0.9, // how long the change between words takes
    // The words, in order, then it loops back to the first one.
    // font: which font (see src/portal/fonts.js). size: 1 = textSize.
    // dir: 'rtl' for right-to-left scripts. seconds: this word's own stay time.
    // The loop: the up arrow, ENTER, the languages, back to the arrow.
    words: [
      // The binary block: "Binary Drool" in 8-bit ASCII, worked out in
      // OrbLabel.jsx. The bits scramble, then lock in one by one. It plays
      // ONLY in the opening (openingOnly: true), alone, then fades out; the
      // loop skips it. (Its bit count is also how many bits fly in.)
      // bytesPerRow 3 = 4 rows of 3 letters.
      // size 1 = the digits fill the block's orb (minus the buffer); 0.9 = a bit smaller.
      { binary: 'Binary Drool', bytesPerRow: 3, font: 'mono', size: 1, openingOnly: true, label: 'Binary Drool in binary' },
      // The up arrow, first in the loop, so it always comes right before
      // ENTER (two stacked up chevrons, U+FE3D), drawn by the trimmed
      // Chinese font. Its buffer is orb.bufferArrow. centerInk: centered in
      // the orb by its actual ink, not its line box (this glyph's ink sits
      // low in its box). nudge: a small extra shift down (+) or up (-), in
      // percent of the orb's width, if it ever looks off center (0 = none).
      { text: '︽', lang: 'zxx', font: 'chinese', size: 3, centerInk: true, nudge: 0, label: 'Up arrow: go in' },
      // enter: lowercase Outfit (fonts.js → enter). Its buffer is still
      // orb.bufferEnter. centerInk: lowercase has no capitals, so its ink
      // sits low in its line box (0.038em, about 1.4% of the orb); this
      // centers it by its ink. label: what the button's tooltip says.
      { text: 'enter', lang: 'en', font: 'enter', size: 1.75, centerInk: true, nudge: 0, label: 'Enter' },
      { text: '𒆭', lang: 'sux', font: 'cuneiform', size: 1.5, label: 'Sumerian: ku₄, to enter' },
      { text: 'प्रविश', lang: 'sa', font: 'devanagari', size: 1.05, label: 'Sanskrit: praviśa, enter!' },
      { text: '进入', lang: 'zh-Hans', font: 'chinese', size: 1.05, label: 'Chinese: jìnrù, enter' },
      { text: 'כניסה', lang: 'he', font: 'hebrew', size: 1.05, dir: 'rtl', label: 'Hebrew: knisa, entry' },
      { text: '𐡏𐡅𐡋', lang: 'arc', font: 'aramaic', size: 1.25, dir: 'rtl', label: 'Imperial Aramaic: ʿul, enter!' },
      { text: 'நுழைக', lang: 'ta', font: 'tamil', size: 0.85, label: 'Tamil: nuḻaika, enter' },
      { text: 'ادخل', lang: 'ar', font: 'arabic', size: 1.1, dir: 'rtl', label: 'Arabic: udkhul, enter!' },
    ],
  },

  // The edges of the gate: a dense band of 0s and 1s running down both
  // edges, glowing drips and sparks sliding down them, and the inner edge:
  // broken light leaking off the portal's edge (never a solid line). Counts
  // are per edge and get scaled down by the quality level (qualityLevels →
  // edges). All of it appears only once the opening has reached the frame.
  gateEdges: {
    on: true,
    depth: 0.1, // a small slide, so the edge light stays on the painted frame
    color: '#ffc861', // digit and drip color
    hotColor: '#fff6d8', // the bright heads and sparks
    // a. binary running down the edges
    binaryCount: 16, // columns per edge
    binaryBand: 1.8, // how wide the band is, outside the gate's light (layout → gateLight) (percent of the picture width)
    binaryInside: 0.5, // how far the band reaches into the gate's light, so there's never a dark strip between them (percent of the picture width)
    digitMin: 0.45, // smallest digits (percent of the picture height)
    digitMax: 1.1, // biggest digits
    binarySpeed: 1.3, // how fast they scroll down (each column also varies)
    binaryBrightness: 1.1, // 1 = normal; the columns nearest the opening are brightest
    binaryDensity: 0.8, // how full the columns are (0 to 1)
    binaryHeads: 4, // bright leading digits running down each edge column at once (their trail: binaryColumns → trailLength)
    // b. drips and sparks
    drips: 12, // glowing drips per edge
    dripSpeed: 1, // how fast they slide down
    dripLength: 8, // length of a drip's glowing tail (percent of the picture height)
    sparks: 10, // little sparks per edge
    sparkSpeed: 1,
    glow: 1, // brightness of the drips and sparks
    waterGlow: 0.6, // how much glow bleeds onto the water beside them (0 = none)
    // c. the inner edge of the frame: segments of light that run down and
    // fade, with gaps, uneven brightness and soft flickers, plus brighter
    // drips that slide down and dissolve
    innerEdge: 0.9, // overall brightness (0 = off)
    innerEdgeWidth: 0.12, // thickness (percent of the picture width)
    innerEdgeInset: 0.2, // how far inside the gate's light (layout → gateLight) the edge sits (percent of the picture width)
    innerEdgeDensity: 0.5, // how much of the edge is lit at once (0.1 = a few scraps, 0.9 = mostly lit, but always broken)
    innerEdgeDripSpeed: 1, // how fast the light runs down the edge (0 = frozen, 2 = twice as fast)
    innerEdgeDrips: 1, // how many bright drips slide down and dissolve (0 = none, 2 = twice as many, 3 = the most)
    innerEdgeDripBrightness: 1.4, // how bright those drips are
    innerEdgeFlicker: 0.4, // how strongly some segments softly flicker (0 = steady, 1 = strong)
  },

  figure: {
    on: true,
    // (no depth: he never moves with the mouse, and neither does the sand he stands on)
    rimColor: '#ffd98a', // color of the gate light on his edges
    rimStrength: 1.1, // how bright the rim light is
    rimWidth: 2.5, // how thick the rim is (pixels of the picture)
    pulse: true, // rim breathes with the gate (uses the gate's pulseSeconds)
    // How the cutout tool finds him (0 = black, 255 = white). Applied the next
    // time you run npm run dev / home / cutout.
    cutoutDark: 72, // pixels darker than this are definitely him
    cutoutSoft: 118, // pixels lighter than this are definitely background (higher = grabs more of his glowing edge)
    // Hoodie logo: true = the cutout tool swaps the triangle in the circle
    // on his back for an upward pentagon, same faint gray line. Spot and
    // size: layout → logo. Reruns by itself when the art changes.
    logoPentagon: true,
    pentagonSize: 0.72, // pentagon size inside the circle (1 = touches the ring)
    shadow: 0.5, // soft dark contact right where his soles meet the sand, on top of his real shadow (0 = none, 1 = dark)
  },

  sparkles: {
    on: true,
    depth: 0.65,
    goldCount: 220, // gold motes floating near the gate
    speckCount: 420, // faint specks drifting in the dark water
    farCount: 60, // big blurry out-of-focus specks far away
    speed: 1, // drift speed (each mote also has its own pace)
    size: 1, // size multiplier for all of them
    goldColor: '#ffd27a',
    speckColor: '#9fd8e6',
    brightness: 1,
  },

  // Final pass over the whole picture.
  finish: {
    on: true,
    depth: 0, // the haze stays put with the picture
    bloom: 0.7, // glow bleeding from bright things (0 = none, 2 = dreamy)
    bloomThreshold: 0.7, // only things brighter than this glow (0 to 1)
    bloomSoftness: 0.3, // how gently glow fades in above the threshold
    haze: 0.22, // blue-green underwater haze over everything (0 to 1)
    hazeColor: '#0b3a48',
    vignette: 0.55, // darkened corners (0 = none, 1 = heavy)
    grain: 0.035, // film grain (0 = none)
  },

  // ── MOVEMENT ────────────────────────────────────────────────────────
  parallax: {
    on: true,
    amount: 1.6, // how far layers slide sideways (percent of the picture) at full tilt
    // The picture (water and sand) and the man never move at all.
    // Up and down: only the far things move (light rays, the clouds in the
    // gate, the back row of pillars). The orb, the near pillars and the
    // sparkles only slide sideways.
    vertical: 0.35, // how far the far things move up and down, compared with how far they slide sideways (0 = no up/down at all)
    smoothing: 0.06, // how lazily it follows (smaller = floatier)
    phoneTilt: true, // use the phone's tilt sensor (iPhone asks permission on first tap)
  },

  // ── ENTERING THE STORE ──────────────────────────────────────────────
  transition: {
    pushSeconds: 1.6, // camera dive into the clouds
    flashColor: '#fff4d6', // the gold-white flash
    flashSeconds: 0.5, // how long the flash takes to fill the screen
    fadeSeconds: 0.9, // store fade-in afterwards
    pushDepth: 0.92, // how far into the gate the camera dives (0 to 1)
  },

  // ── CALM MODE ───────────────────────────────────────────────────────
  // People who turn on "reduce motion" on their device get this.
  reducedMotion: {
    timeScale: 0.15, // everything moves at this fraction of normal speed
    parallax: false, // no sliding layers
    sparkles: true, // keep the sparkles (they're slowed down anyway)
    wordSeconds: 4, // words change slower, with a simple fade
  },

  // ── PERFORMANCE ─────────────────────────────────────────────────────
  performance: {
    maxFps: 30, // the portal draws at most this many frames per second (60 = smoother, hotter)
    maxPixelRatio: 1.5, // sharpness cap on retina screens (1 = fastest, 2 = sharpest)
    effectsResolution: 0.5, // the glow (bloom) is worked out at this fraction of the screen size
    // 'auto' = start high (medium on phones) and step down by itself if the
    // frame rate drops. Or force one: 'high', 'medium', 'low'.
    quality: 'auto',
    autoDropBelowFps: 24, // auto steps down a level when the frame rate stays under this...
    autoDropAfterSeconds: 2, // ...for this long
    fpsMeterKey: 'f', // press this key to show or hide the frame rate meter
  },

  // What each quality level does.
  //  particles: share of the sparkle counts. columns: share of the 0/1 columns.
  //  edges: share of the gate edge columns, drips and sparks.
  //  bloom: glow on/off.
  //  detail: shader detail (2 = full, 1 = lighter, 0 = lightest).
  qualityLevels: {
    high: { particles: 1, columns: 1, edges: 1, bloom: true, bloomLevels: 5, detail: 2, pixelRatio: 1.5 },
    medium: { particles: 0.5, columns: 0.65, edges: 0.6, bloom: true, bloomLevels: 4, detail: 1, pixelRatio: 1.25 },
    low: { particles: 0.2, columns: 0.4, edges: 0.35, bloom: false, bloomLevels: 3, detail: 0, pixelRatio: 1 },
  },
}

export default config
