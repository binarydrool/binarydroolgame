# Portal Guide (for humans)

> **RULE: never use headless browsers on this project.** No Playwright, no
> Puppeteer, no Chromium "test" runs of any kind. Rendering the 3D scene in a
> hidden browser draws it on the CPU, which overheated this computer and shut
> it down. Check work with `npm run build` and `npm run home` only, and look at
> the page yourself by double-clicking `home.html`.

This is how to change the Binary Drool home page without knowing how to code.
You'll only ever touch a few files, and you'll mostly just change numbers.

---

## 1. See your changes

You need a Terminal window open in this project folder.

**Live editing (best for tweaking):**

```
npm run dev
```

It prints a web address like `http://localhost:5173`. Open it in your browser.
Leave it running. Every time you save a file, the page updates by itself.
Press `Ctrl + C` in Terminal to stop it.

**The double-click file:**

```
npm run home
```

That rebuilds `home.html` in the project folder. Double-click it in Finder to
open the whole site (portal and store) with no server. Run this again any time
you want the file to match your latest changes.

**Frame rate meter:** on the page, press **F** to show or hide a small
frames-per-second meter in the bottom-right corner (it also shows the quality
level the portal is using).

---

## 2. Change the common stuff

Almost everything lives in **one file**: `src/portal/portal.config.js`.
Every line has a note explaining it. Some rules of thumb:

- **Positions** are percentages of the picture, measured from its top-left corner.
  `x: 0` is the left edge, `x: 100` is the right edge, `y: 0` is the top, `y: 100` is the bottom.
- **Speeds**: `1` is normal, `2` is twice as fast, `0.5` is half speed, `0` is frozen.
- **Colors** are hex codes like `'#ffcc66'`. Keep the quote marks.
- **On/off**: `true` or `false`.

| I want to…                         | Change this in portal.config.js                    |
| ---------------------------------- | -------------------------------------------------- |
| Make the clouds churn faster/slower | `gateSky.speed` (all), or one layer: `bigSpeed`, `midSpeed`, `wispSpeed` |
| Change the cloud gold               | `gateSky.colorGold`, `colorBright`, `colorDeep`   |
| Make the gate brighter              | `gateSky.glow`                                    |
| Make the 0s and 1s fall faster      | `binaryColumns.speed`                             |
| More or fewer digit columns         | `binaryColumns.rows` → each row's `count` (see below) |
| Change the digit color              | `binaryColumns.color`                             |
| Make the orb bigger or smaller      | `orb.smallSize` (see "How the orb sizes itself")  |
| Make the binary block's orb bigger  | `orb.binaryGrow` (0.25 = 25% bigger than small)   |
| Cap how big a word's text can get   | `orb.textSize`                                    |
| More or less room inside the ring   | `orb.bufferEnter`, `bufferArrow`, `bufferBlock`, `bufferLanguages` (percent of the orb's width, each side) |
| The pearly white text look          | `orb.look` (see "The text look")                 |
| Shorter or longer digit trails      | `binaryColumns.trailLength` (digits until fully gone; the pillars and the edge binary) |
| Fuller or emptier pillars           | `binaryColumns.heads`, `gateEdges.binaryHeads` (bright leading digits per column) |
| Digits more or less packed at the gate | `binaryColumns.cluster` (see "The 0s and 1s")  |
| More or fewer popping 1s and 0s     | `binaryColumns.pops` (see "The 0s and 1s")        |
| How big the opening block is        | `intro.block.size` (see "The opening")            |
| How long the block holds, then fades out | `BLOCK_HOLD`, `BLOCK_FADE_OUT` at the top of `portal.config.js` (see "The opening") |
| How long the empty orb waits for the arrow | `intro.quiet` (see "The opening")          |
| How long the orb takes to form      | `intro.gather.length` (see "The opening")         |
| Busier or calmer gate edges         | `gateEdges` (see "The gate edges")                |
| How close the opening starts        | `intro.camera.zoom` (see "The opening")           |
| Make the orb glow more on hover     | `orb.hoverGlow`                                   |
| Change how long each word shows     | `orb.wordSeconds`, `orb.changeSeconds`            |
| Change the words on the orb         | `orb.words` (see below)                           |
| More or fewer sparkles              | `sparkles.goldCount`, `speckCount`, `farCount`    |
| More or less dreamy glow            | `finish.bloom`                                    |
| More or less sliding on mouse move  | `parallax.amount` (0 = none)                      |
| More or less up/down on mouse move  | `parallax.vertical` (see "Moving the mouse")      |
| Slower or faster dive into the gate | `transition.pushSeconds`                          |
| Retime the opening                  | `intro` (see below)                               |
| Turn the opening off                | `intro.on: false`                                 |
| Turn a whole layer off              | that layer's `on: false`                          |
| Smoother but hotter (or cooler)     | `performance.maxFps` (30 by default)              |
| Force a quality level               | `performance.quality`: `'auto'`, `'high'`, `'medium'`, `'low'` |
| Sharper or faster on retina screens | `performance.maxPixelRatio` (1.5 by default)      |
| Each column's own falling speed     | `binaryColumns.speedVariety`                      |
| How far the painted clouds move     | `gateSky.stir`                                    |
| Softer gate edges (no box)          | `gateSky.edgeSoftness`                            |
| Shadow under his feet               | `figure.shadow` (a dark contact at his soles, on top of his real shadow) |
| How far up the live gate runs       | `gateSky.top` (-4 = just past the top of the picture) |
| Bigger or smaller store icons       | `--icon` / `--icon-phone` at the top of `src/store/store.css` (see "The store") |

**The orb's words.** Each word is one line in `orb.words`, like:

```js
{ text: 'enter', lang: 'en', font: 'enter', size: 1.75, centerInk: true, nudge: 0, label: 'Enter' },
```

- `text`: what it says. Every word stays on one line.
- `font`: `enter` (Outfit, a modern sans serif, trimmed to e n t r), `display` (fancy serif),
  `mono` (typewriter), or a script font: `cuneiform`, `aramaic`,
  `devanagari`, `chinese`, `hebrew`, `tamil`, `arabic`.
- `size`: 1 is `orb.textSize`, 0.5 is half, 1.5 is bigger. Words that are
  too wide for the orb get shrunk to fit anyway, so `size` mostly matters for
  short words.
- `seconds`: (optional) this word's own stay time instead of `orb.wordSeconds`.
- `dir: 'rtl'` for right-to-left writing (Hebrew, Arabic, Aramaic).
- `openingOnly: true`: the word plays only in the opening, never in the loop.

The words play in list order and then loop: the up arrow ︽ → ENTER → the
languages → back to the arrow. So the arrow always comes right before ENTER.
The opening ends on the arrow, and going Back from the store and "Reduce
motion" start on the arrow too.

The binary block (the line with `binary: 'Binary Drool'`) plays **only in the
opening** (it has `openingOnly: true`), so the loop skips it. `bytesPerRow`
sets its shape (3 = 4 rows of 3 letters) and its `size` (1 = fill its orb,
0.9 = a bit smaller).

**The up arrow.** The line `{ text: '︽', … font: 'chinese' … }` is two
stacked up chevrons (the character U+FE3D). It's drawn by the Chinese font,
trimmed to just the letters it needs like the other script fonts (the build
warns if a font has no glyph for a word's letter). It has the same
pearly white look as the words. Its room inside the ring is
`orb.bufferArrow` (5; lower = bigger). Its `size` is set high (3) so the
buffer, not the size, decides how big it is: it fills the orb about like
ENTER does. This glyph's ink sits low in its line, so the arrow is centered
by its actual ink (`centerInk: true`), not by its line. If it ever looks a
touch high or low, `nudge` on its line moves it (percent of the orb's width,
+ = down, − = up; 0 by default).

**How the orb sizes itself.** The orb has two sizes, and only ever eases
gently between them:

- **SMALL** (`orb.smallSize`, the orb's width as a percent of the picture's
  width, 5 by default): ENTER and every language. Each word is
  measured once its font has loaded (the real letters, not the empty space
  around them). If it wouldn't fit inside the orb with its buffer of space
  on each side, its text is shrunk until it does. ENTER uses
  `orb.bufferEnter` (4), the up arrow `orb.bufferArrow` (5), every other
  language `orb.bufferLanguages` (6).
- **The binary block**: SMALL plus `orb.binaryGrow` (0.25 = 25% bigger). Its
  digits are sized so the block's corners sit just inside `orb.bufferBlock` (4).

The buffers are the space between the text and the ring, on each side, as a
percent of the orb's width. Lower = bigger text that fills more of the orb.
They never go below 2, so the text can't touch the ring. A single word can
also have its own `buffer` on its line in `orb.words`.

There is no BIG size in the loop. Only in the opening is the block drawn big
(`intro.block.size`), on its own, before the orb even exists (see "The
opening"). The block isn't in the loop at all.

- Text touching the ring? Raise that buffer (`bufferEnter`, `bufferArrow`, `bufferBlock` or `bufferLanguages`; 10 is roomy).
- Text too small? Lower it (3 is about as full as it goes; the ring's glow starts just past that).
- Block digits still too small? `bytesPerRow: 2` on the block's line makes it a squarer 6-row block, which fits a circle better, so the digits come out about a third bigger.
- Orb too small or too big? Change `orb.smallSize` (the words follow it).
- Short words (the languages) too big inside it? Lower that word's `size` or `orb.textSize`.
- Block's orb too big a jump? Lower `orb.binaryGrow` (0 = same as the rest).

**The text look.** Every word and the block's digits are mostly white with a
little transparency, a slow pearly shimmer drifting across the letters (soft
hints of gold, rose and pale blue, never strong color) and a soft glow. Knobs
in `orb.look`:

| Knob             | What it does                                                    |
| ---------------- | --------------------------------------------------------------- |
| `opacity`        | how solid the white is (1 = fully solid, 0.88 default, 0.7 = quite see-through) |
| `shimmer`        | how much color the shimmer has (0 = plain white, 0.35 = a soft hint, 1 = clearly tinted) |
| `shimmerSeconds` | how long it takes to drift across once (12 default; bigger = slower) |
| `glow`           | the soft glow around the letters (0 = none, 2 = strong)          |

On the block, the shimmer drifts across the whole block as one, not digit by
digit. "Reduce motion" users get the same look with the shimmer held still.

Add, remove or reorder lines however you like. Fonts are trimmed down to just
the letters you use, automatically, the next time you run `npm run dev` or
`npm run home`.

**The 0s and 1s (three depth rows).** Each side of the gate has three rows of
columns, set in `binaryColumns.rows`:

- `back`: many small, dim, soft columns, furthest away
- `middle`: medium columns
- `front`: the big bright digits

Each row has the same knobs:

| Knob         | What it does                                                        |
| ------------ | ------------------------------------------------------------------- |
| `count`      | columns on each side (lower quality levels use fewer, see `qualityLevels → columns`) |
| `digitSize`  | digit height, percent of the picture height                         |
| `brightness` | 1 = normal, 0.5 = dimmer, 2 = brighter                               |
| `blur`       | 0 = sharp, 1.5 = soft and blurry                                     |
| `depth`      | how much the row slides sideways when the mouse moves (0 = still, 1 = most). Only the `back` row also moves up and down, a little |
| `speed`      | how fast this row falls (each column also varies by `speedVariety`) |
| `reach`      | how far the row spreads outward past its strip (percent of the picture width) |
| `lift`       | how far above the sand the row stops (far rows sit a bit higher)    |

`speed`, `density`, `color`, `glow` and `flicker` at the top of
`binaryColumns` apply to all three rows. Each row is drawn in a single
batch, so more columns cost very little.

**The trail.** Each column has bright leading digits running down it. Right
behind each one the next digit or two are gold, and then the trail is fully
see-through. It fades on one smooth curve, with no steps and no hard lines
between digits. The same knobs drive the three pillar rows and the edge
binary on the gate's frame. None of them changes how fast anything falls.

| Knob | What it does |
| --- | --- |
| `trailLength` | how many digits behind the leading digit the trail is fully gone (3 by default; 2 = very short, 6 = long) |
| `restBrightness` | how bright the digits are away from any trail (0 = fully see-through. 0.22 was the old dim body, which made the trails look long) |
| `heads` | how many bright leading digits run down each pillar column at once (3). More = fuller pillars, same speed |
| `gateEdges.binaryHeads` | the same for the edge binary (4) |

**The pops.** Between the falling streams, single 1s and 0s pop up at random
spots and times in all three rows: each drifts upward while it fades in,
holds a moment and fades out, then later pops up somewhere else. Bigger ones
rise a bit faster than small ones. They're brightest right beside the gate
and dimmer the further out they are, toward the sides of the screen. They all
draw in one batch. Knobs in `binaryColumns.pops`:

| Knob            | What it does                                                    |
| --------------- | --------------------------------------------------------------- |
| `on`            | `false` = no pops                                               |
| `count`         | how many there are, both sides and all rows together (70; lower quality levels use fewer, `qualityLevels → columns`) |
| `sizeMin`, `sizeMax` | the size range, times that row's `digitSize` (0.7 to 1.8)  |
| `brightnessMin`, `brightnessMax` | the brightness range, times that row's `brightness` (0.25 to 1.3) |
| `lifetime`      | seconds each one lasts, fade in to fade out (1.8)               |
| `rise`          | how fast they drift up, in percent of the picture height per second (1.2). Bigger ones go a bit faster. 0 = they stay put |
| `falloff`       | how fast they dim away from the gate: every this many percent of the picture width further out, they're half as bright (5). Bigger = bright further out. 0 = all the same |

They show up as the pillars finish raining in.

**Crowding toward the gate.** `binaryColumns.cluster` (0.45) packs the
columns of all three rows, and the pops, closer to the gate's edges, with
fewer of them further out toward the sides of the screen. It doesn't add any:
the same columns and pops are just spread differently, so it costs nothing.
0 = evenly spread (how it was before Run 10). 0.45 = about 2.6 times as
packed right at the gate as at the outer edge. 0.8 = strongly (about 9
times). The most is 0.9. The bits that fly in during the opening pull off
the pillars where the columns are, so they follow it too.

**The gate edges.** The `gateEdges` section gives the gate's frame depth.
Every count is per edge and is scaled down on lower quality levels
(`qualityLevels → edges`). None of it shows until the opening has reached the
frame, near the end of the `open` beat.

**Everything on the edge hugs the gate's light.** The edge binary, its drips
and sparks, and the inner edge all sit on the line where the gate's light
really ends in the picture: `layout → gateLight` (left 36.9, right 61.7).
That's a little inside the gate box (`layout → gate`, 36.2 and 62.9),
because painting the old baked-in digits out of the picture also took back
the gate's glow near its sides. If you ever see a dark strip between the
gate's glow and the edge binary, move `gateLight` toward the glow (left
higher, right lower). If the binary covers too much of the gate, move it the
other way.

The inner edge is never a solid line. It's broken light leaking off the edge
of the portal: short segments run down it and fade, the brightness changes
along its length, there are gaps, some bits softly flicker, and brighter drips
slide down and dissolve. If it ever reads as a drawn frame again, lower
`innerEdgeDensity` (more gaps) or `innerEdge` (dimmer).

| Knob                  | What it does                                                    |
| --------------------- | --------------------------------------------------------------- |
| `binaryCount`         | columns of 0s and 1s running down each edge (0 = none)           |
| `binaryBand`          | how wide that band is outside the gate's light (percent of picture width) |
| `binaryInside`        | how far it reaches into the gate's light, so there's never a gap |
| `digitMin`, `digitMax` | smallest and biggest digits (percent of picture height)          |
| `binarySpeed`         | how fast they scroll down (each column varies)                  |
| `binaryBrightness`    | 1 = normal; the columns next to the opening are always brightest |
| `binaryDensity`       | how full the columns are (0 to 1)                                |
| `drips`, `sparks`     | how many glowing drips and little sparks slide down each edge   |
| `dripSpeed`, `sparkSpeed` | how fast they slide                                          |
| `dripLength`          | length of a drip's glowing tail (percent of picture height)     |
| `glow`                | brightness of the drips and sparks                               |
| `waterGlow`           | how much glow bleeds onto the water beside them (0 = none)       |
| `innerEdge`           | overall brightness of the light on the inside of the frame (0 = off) |
| `innerEdgeWidth`      | its thickness (percent of picture width)                         |
| `innerEdgeInset`      | how far inside the gate's light (`layout → gateLight`) it sits   |
| `innerEdgeDensity`    | how much of the edge is lit at once: 0.1 = a few scraps, 0.5 = about half, 0.9 = mostly lit (always with gaps) |
| `innerEdgeDripSpeed`  | how fast the light runs down the edge (0 = frozen, 2 = twice as fast) |
| `innerEdgeDrips`      | how many bright drips slide down and dissolve (0 = none, 2 = twice as many, 3 = the most) |
| `innerEdgeDripBrightness` | how bright those drips are (1.4 by default)                  |
| `innerEdgeFlicker`    | how strongly some segments softly flicker (0 = steady, 1 = strong) |

**Moving the mouse (parallax).** Layers slide sideways with the mouse (or the
phone's tilt) by `parallax.amount`, each by its own `depth`. The rule:
**the man and the sand he stands on never move. At all.** No slide, no lean,
no sway, no up and down. They have no `depth` knob.

- What moves sideways: the light rays (`scene.raysDepth`), the clouds inside
  the gate (`gateSky.depth`, they drift inside the gate, the gate itself stays
  put), the pillars (each row's `depth`), the gate edges (`gateEdges.depth`,
  kept small so the light stays on the painted frame) and the sparkles.
- **The orb never moves either** (`orb.depth: 0`), and neither do its words
  or the binary block: they're locked onto the orb. It only bobs gently on
  its own (`orb.floatAmount`).
- Up and down, only the far things move: the light rays, the clouds in the
  gate and the `back` row of pillars (and the pops in it). How much is `parallax.vertical` (0.35 =
  about a third of their sideways slide; 0 = nothing moves up or down).

**One gate, all the way up.** The live gate (`gateSky`) is pinned to the
painted one and runs from the sand up past the top of the picture
(`gateSky.top`, -4 = a little above the top edge), so it never stops partway
up. The bright bar painted across the gate's top is painted out of the
picture by `npm run cutout` (`gateSky.paintOutTopBar`). The gate edges and
the inner edge light run all the way up too.

---

## 3. The opening

The opening comes in four parts, about 5.3 seconds in all, as one smooth move
with no stalls. It's set in the `intro` section of `portal.config.js`.

1. **The block, alone.** The page is black and the camera holds still,
   zoomed in. The binary block shows at the orb's spot, big (about 3 times as
   wide as the orb), bright and pearly white. It scrambles, locks in fully,
   holds still for a moment so you can read it, then fades out completely.
   Nothing else moves or shows during this part. Each digit has a crisp,
   tight dark edge right on the letter and a little warm gold glow; there is
   no dark patch or any shape behind it.
2. **The line and the zoom.** The moment the block is gone, the line of
   light fires up and down, and at that same moment the camera starts its
   one slow pull back, which lasts the rest of the opening.
3. **The quiet beat.** The gate opens, the pillars rain in, and glowing bits
   pull off the pillars and fly in. They build the orb itself: each one melts
   into its glow as it lands, and the orb's ring closes in, all on one curve.
   **The orb is empty**: nothing is inside it. It finishes forming exactly
   when the gate finishes opening. Then the empty orb just sits there for a
   short quiet moment (`intro.quiet`, 0.4 s).
4. **The arrow.** The up arrow ︽ fades into the orb, and from then on the
   orb can be clicked. Then ENTER comes, then the languages: the normal loop.

**The block's three times are at the top of `portal.config.js`**:
`BLOCK_LOCK_IN` (1.4 s: all its bits are locked in by then), `BLOCK_HOLD`
(0.4 s: how long it then sits still and readable) and `BLOCK_FADE_OUT` (0.4 s:
how long it takes to fade out completely). They add up to `BLOCK_END` (2.2 s),
the moment the block is gone. Every later beat (darkness, line, open, pillars)
is timed from `BLOCK_END`, and so is the camera's pull back, so changing any
of the three moves the whole rest of the opening with it.

| What                    | Default (seconds) | What happens                                                    |
| ----------------------- | ----------------- | --------------------------------------------------------------- |
| `block` appears         | 0 → 0.4           | on black, the block fades in at the orb's spot, big, and starts scrambling |
| block lock-in           | 0.35 → 1.4        | every bit flips until about 0.35, then they lock in one by one; all locked at 1.4 (`BLOCK_LOCK_IN`) |
| block hold              | 1.4 → 1.8         | it sits still, fully locked and readable (`BLOCK_HOLD`) |
| block fade out          | 1.8 → 2.2         | it fades out completely (`BLOCK_FADE_OUT`). The camera hasn't moved yet |
| `line`                  | 2.2 → 2.7         | the moment the block is gone: a thin gold thread fires from the orb's spot, up out of the top of the screen and down to the sand |
| camera                  | 2.2 → 5.3         | starts with the line: one slow pull back over the rest of the opening |
| `darkness`              | 2.2 → 3.2         | faint specks drift in, light rays come on; he's a dark silhouette |
| `open`                  | 2.4 → 4.4         | the thread widens into the gateway; clouds pour in; light spills over the sand and his rim; the gate edges come in at about 3.6 to 4.3 |
| `pillars`               | 2.45 → 3.15       | the 0/1 columns rain in from above (back row, middle, front), early, so there are bits to pull off them |
| `gather`                | 2.8 → 4.4         | while the gate opens, the bits fly in and the empty orb forms from them, its ring closing in. It ends exactly when the gate is fully open |
| `quiet`                 | 4.4 → 4.8         | the orb is formed and empty; nothing happens for a moment |
| `arrow`                 | 4.8 → 5.3         | the up arrow fades into the orb; the orb can be clicked from 4.8 |
| ENTER                   | 5.3 + about 2.9   | after the arrow's normal stay (`orb.wordSeconds` + `changeSeconds`), ENTER comes, then the languages |

**The arrow is tied to the last bit.** The arrow has no start time of its
own. The 3D scene tells the words "the last bit landed, and the quiet beat is
over", and the arrow comes in on that frame. The block's fade-out works the
same way: the scene tells the words on the frame the line fires. So however
you retime things, they stay together. And the last bit lands when the gate
is fully open (the end of `open`), so the gate and the orb finish together.

**The opening's knobs** (in `intro`):

- `block.size`: how big the block is, as its width in orb widths (3 =
  three times as wide as the orb). It stays that size the whole time it shows.
- `block.lockIn`, `block.hold`, `block.fadeOut`: read the three numbers at
  the top of the file (above); change them there.
- `block.length`: how long the block takes to fade in at the very start (0.4 s).
- `gather.length`: how long the bits fly in while the orb forms (1.6 s). It
  **ends** when the gate is fully open (`open` start + length), so it plays
  while the gate opens. It never starts before the block is gone (if it's
  longer than the time between the block's end and the gate being open,
  it's cut down to fit).
- `gather.curve`: how it eases (2.2). 1 = steady, 2 = gentle start and
  landing, 3 = a slow start, a quicker middle and a long soft landing.
- `quiet`: how long the formed, empty orb waits before the arrow comes
  (0.4 s; 0 = straight away).
- `arrow.length`: how long the arrow takes to fade in (0.5 s).

The bits (`intro.bits`): `flight` is how long each one takes to fly in (0.7 s,
each varies a little). Each one lands when the gather curve gets to its
share, so the share of bits that have landed is how far the orb has formed.
`on: false` = no flying bits (the orb still forms and the arrow still comes
on time).

**The pillars rain in early** (`pillars`, starting 0.25 s after the block is
gone) so they're there before the bits start pulling off them (0.6 s after).
If you move `pillars` later, keep it ending around when `gather` starts.

**The camera.** The opening starts zoomed in close on the block and holds
still while the block plays. The moment the block is gone it pulls back to
the normal view in one slow zoom that lasts the rest of the opening, easing
in and out. The block's size doesn't depend on the camera. Knobs in
`intro.camera`:

- `zoom`: how close it starts (1 = no zoom, 2.4 by default, 3 = very close).
- `curve`: how the pull-back eases. 1 = steady, 2 (default) = gentle start
  and landing, 3+ = holds close longer, then a dramatic pull and a long soft landing.
- `focus`: the spot it starts on, in picture percent (`x: 49.6, y: 49` is the
  orb's spot, so the block starts dead center). If you move `layout → orb`,
  move this too.

- **Make the whole thing faster or slower:** `intro.speed` (2 = twice as fast,
  0.5 = half speed). It scales every beat together.
- **Move one beat:** change its `start`. **Make it last longer:** raise its `length`.
- **The block holds longer or fades slower:** `BLOCK_HOLD` / `BLOCK_FADE_OUT`
  at the top of the file (everything after it moves with it). **Slower or
  faster gate (and so when the orb is done):** `open.length`. **A longer or
  shorter orb forming inside the gate opening:** `gather.length`. **A longer
  or shorter wait before the arrow:** `quiet`.
- **How dark it starts:** `darkLevel` (0 = pitch black, 0.3 = dim).
- **Skip it entirely:** `on: false`.

It plays only when you first arrive. Going Back from the store skips it and
fades straight into the live loop, starting on the arrow. People with "Reduce motion" turned on get a
short simple fade instead (`calmFadeSeconds`). If the 3D scene isn't drawing
after `fallbackSeconds` (4), the still picture shows instead and the live scene
fades over it once it's ready. The still picture is also what shows if the
browser can't do 3D at all.

---

## 4. Swap in new art

1. Put your new picture in `src/assets/` (JPEG or PNG).
2. In `src/portal/portal.config.js`, at the top under `images`, change the file
   name on the `desktop:` line (wide screens) and/or the `phone:` line (tall screens).
   Example: `'../assets/portal-desktop.jpg'` → `'../assets/my-new-art.jpg'`.
3. Run `npm run dev` (or `npm run home`). It automatically cuts the man out of
   the new picture and makes a "clean plate" (the picture with him painted out).
   It also paints out any 0s and 1s baked into the picture (`binaryColumns.paintOutBaked`,
   areas in `layout → bakedBinary`) and swaps the hoodie triangle for a pentagon
   (`figure.logoPentagon`, spot in `layout → logo`), and paints out the bar
   across the gate's top (`gateSky.paintOutTopBar`, at `layout → gate → top`).
   Set any switch to `false` if your new art doesn't need it.
   Below the gate's foot the clean plate keeps the real picture, so his real
   shadow always touches his soles.
4. **Fix the positions** for the new picture (next section).

## 5. Fix the positions after new art

Open your new picture in Preview. Choose **Tools → Show Inspector**. With the
pointer over a spot, you can read its pixel position. Turn a pixel position into
a percentage like this:

> percent = pixel ÷ picture size × 100
> Example: x = 620 on a 1254-pixel-wide picture → 620 ÷ 1254 × 100 = **49.4**

Then, in `layout.desktop` (or `layout.phone`) in the config file, set:

- **gate**: the left, top, right and bottom edges of the glowing doorway.
- **gateLight**: where the gate's light really ends, left and right, in the
  clean picture (`src/assets/clean-desktop.jpg`). The edge binary sits on it.
- **orb**: the spot for the orb's center (middle of the gate, above his head).
- **binaryLeft / binaryRight**: the two strips where the 0s and 1s fall.
- **figure**: a box loosely around the man (a little room on every side).
- **figureSeed**: one point on his back. The cutout tool starts filling from there.
- **seafloorTop**: how far down the sand starts.
- **focus**: the spot that should stay on screen when the screen crops the picture.

Save, look, nudge, repeat. With `npm run dev` running you see each change instantly.

**If the cutout looks wrong** (bits of background stuck to him, or bits of him missing):
- Make sure `figureSeed` is on a dark part of him and `figure` boxes him in.
- In the config file under `figure`, try different `cutoutDark` and `cutoutSoft` numbers.
  A higher `cutoutSoft` grabs more of his glowing edge. A lower one grabs less.
  Then run `npm run cutout` (or just restart `npm run dev`).

---

## 6. Add a new layer

Layers are stacked like sheets of glass. The list is in
`src/portal/layers/index.js`. The top of the list is furthest back and the
bottom is in front.

1. Copy `src/portal/layers/_Template.jsx` and rename the copy, e.g. `Bubbles.jsx`.
2. Add `'Bubbles',` to the list in `layers/index.js`, at the spot where it should be stacked.
3. Optional: give it settings in `portal.config.js` under the same name with a
   small first letter: `bubbles: { on: true, depth: 0.8 },`

That's it. The template shows a simple glowing square you can build from.

---

## 7. The store

The store is one compact "home screen": a slim header (the logo, "Everything
beyond UNKNOWN" and the PORTAL button), then each section as a labeled group
of small rounded app icons with their names underneath. Everything fits on
one desktop screen, and nearly on a phone. Hover (or tap, on a phone) and an
icon lifts and glows, and a small card shows its blurb and a link with the
app's name and ↗. On a phone the first tap shows the card and a second tap
(on the icon or the card) opens the site.

**Icons.** Every app icon is one solid gold shape on a dark tile of faint
binary. The shapes are SVG files in `src/store/icons/`, named by the site's
`id` (for example `billshed.svg`). An app with no file there gets its
initials in gold instead (Future Primitive and Media do). To change or add
one, edit `scripts/build-icons.mjs` and run `npm run icons`. It rebuilds
every icon, the book covers and the wallet QR code, and you can add
`-- --preview some.png` to save a sheet of all the icons to look at. Where
each icon's art came from and its license: `licenses/README.md`.

**Books.** A book's card is bigger: its full front cover on the left and the
back-cover blurb on the right, then the title link. It opens below the icon,
or above it if there's no room, and stays on screen near any edge. The blurbs
and cover file names are in `src/data/books.js`, copied word for word from
each book's own project. The covers are in `src/store/covers/` (made by
`npm run icons` from each book's `site/art/cover.png`). A book with
`cover: null` shows its title, blurb and link without a picture.

**Wallet.** The footer says `binarydrool.eth`. Clicking it opens a small card
with the address, a Copy button, a QR code, an amount box and a Send button.
Send uses a browser wallet if there is one (it asks to connect, switches to
Ethereum mainnet, then sends the amount typed in the box). Without one it
opens the `ethereum:` link for a phone wallet app. Esc, the X, or a click
outside closes it. The address is at the top of `src/store/Wallet.jsx`. If
you change it, run `npm run icons` to remake the QR code.

All the store's links live in `src/data/sites.js`. To add a site:

1. Copy a line like
   `{ id: 'billshed', name: 'Billshed', url: 'https://billshed.vercel.app' },`
   and change the `id` (a short nickname with no spaces), `name` and `url`.
2. Run `npm run cards`. It visits each site and saves its blurb, and its
   preview picture unless the site already has a gold icon in
   `src/store/icons/`. A picture becomes the app icon (cropped to a square,
   from near the top). Sites with neither get their initials in gold over
   faint binary, on one of a few deep-water tints.
3. To write your own blurb (it shows in the hover panel), add
   `description: 'Your words here'` to the line.
4. To hide a site without deleting it, add `hidden: true`.
5. Other options on a line: `label: 'Screenplay'` (the card's small label,
   instead of the section's) and `tint: 'charcoal'` (the tile's colour:
   charcoal, blue, green, pink, sea, midnight, ember, seaglass or violet).
6. To show an app with a "Soon" badge but no link, add `comingSoon: true`
   (and a `description`). `npm run cards` never fetches those sites. A whole
   section marked `comingSoon` shows one "Soon" icon with its title.
7. `tag: 'NEW'` puts a small gold badge on the icon.

**The layout and motion knobs** are in the "STORE KNOBS" block at the very
top of `src/store/store.css`:

| Knob               | What it does                                                    |
| ------------------ | --------------------------------------------------------------- |
| `--icon`           | app icon size on desktop (72px)                                 |
| `--icon-phone`     | app icon size on phones (58px)                                  |
| `--icon-radius`    | corner roundness (23% = phone-app squircle, 50% = circles)      |
| `--icon-gap`       | space between icons in a group                                  |
| `--name-size`      | the app name under each icon                                    |
| `--screen-width`   | the widest the home screen gets (858px = 8 icons across)        |
| `--group-gap`      | space between the section groups                                |
| `--cols-min`, `--cols-max` | the fewest and most icons on one row (4 and 8). Every section has the same columns at a given width, as many as fit |
| `--row-gap`, `--row-gap-phone` | the space between one row of icons and the next (keeps a SOON badge clear of a two-line name above it) |
| `--lift`, `--lift-scale` | how far an icon rises and grows on hover                  |
| `--glow-strength`  | the warm glow behind a hovered icon (0 = none, 1 = full)        |
| `--hover-seconds`  | how slowly the lift and glow ease in and out                    |
| `--tip-width`, `--tip-seconds` | the blurb card's width and how slowly it fades      |
| `--book-width`, `--book-cover` | a book card's width and its cover's width           |
| `--book-text-width` | a book card's width when it has no cover                       |
| `--glyph-size`     | how big the gold shape is on its tile (64%)                     |
| `--glyph-wide`     | the same for a wide logo, like Future Primitive's (86%)         |
| `--card-max-h-wide` | the tallest a wide card gets (a video or an art gallery, full width on top; 860px) |
| `--art-backdrop`   | the dark colour behind an art gallery's pictures                |
| `--text-min`       | the room a wide card's words always keep on a desktop (label, title, subtitle and 4 lines; the video shrinks to make it) |
| `--text-min-phone` | the same on phones (label, title and 4 lines; the picture or video shrinks to make it) |
| `--arrive-seconds`, `--arrive-stagger` | the icons rising in when the store opens    |
| `--ambient`        | `paused` (the default) holds the big background layers still; `running` brings back their slow drift (light rays, glow, the little orb), which keeps the graphics chip busy the whole time the store is open |
| `--motes`          | the floating glow bits: `running` (the default) = they drift slowly up and fade in and out; `paused` = still. They stop by themselves while a card is open or the tab is hidden, and with reduce motion. `--mote-warm`, `--mote-sea` and `--mote-glow` are their colours and brightness; where they are and how fast they go is the `MOTES` list at the top of `Store.jsx` |

Each section is a group across the panel's full width. Its icons sit in
columns that share that width evenly (as many as fit, 4 to 8), the same
columns in every section, so the icons line up from one section to the next.
A section with fewer icons than columns fills from the left. Bigger
"seconds" = slower and softer.

**Info card pictures (the slideshow).** Every item has a folder in
`thumbnails/` with a `gallery/` folder inside (for example
`thumbnails/deckOfPain/gallery/`). Drop pictures in, name them `01`, `02`,
`03` … for the order, and run `npm run build` (`npm run dev` and
`npm run home` do it too; `npm run gallery` does only this step). Each is
cropped from its centre to 2:3 and saved as an 800×1200 WebP in
`src/store/gallery/`. Only new or changed pictures are redone. Books show
their cover first, then their gallery. An item with no pictures keeps its
gold icon panel. With 2 or more, the card plays them every 3 seconds; the
look and timing are at the top of `src/store/Gallery.jsx`.

**Placeholders never go live.** The gallery step writes
`src/store/gallery/placeholders.json`, a list of the saved pictures that were
made from placeholder drawings. `npm run build:live` (what Vercel runs, set in
`vercel.json`) is the normal build with those pictures left out: those items
show their gold icon panel, and it prints which items it dropped. It stops
with an error if a placeholder still got into the build. `npm run build`,
`npm run dev` and `home.html` still show the placeholders. Save a real
screenshot under the same name and it's no longer a placeholder.
`HOLD` at the top of `scripts/build-gallery.mjs` keeps real drawings off the
live site the same way (now: Cooter's Claude drawings). The same step also
writes `src/store/gallery/.gitignore` listing exactly those pictures, so they
are never committed and a fresh clone or Vercel doesn't have them at all.

**Video.** An item with `youtube: '<video id>'` in `sites.js` (Illuciferium)
shows the video full width across the top of its card (16:9), with the
words and button under it: its still frame with a gold play button, and
the YouTube player (playing right in the card) only once play is pressed.
Only in `home.html` opened as a file (`location.protocol` is `file:`)
does the play button open the video on YouTube in a new tab instead,
because YouTube can't play inside a file page. If YouTube's player reports
an error in the card, the card shows "This video can't play here" and a
"Watch on YouTube" link in the video's place.
`npm run local` builds the site and serves it at http://localhost:4173 to
try the video for real (Ctrl+C stops it).

**Art galleries.** An item with `art: true` (Digital Art, Paintings) has no
link. Its pictures (`thumbnails/digitalart/gallery/`,
`thumbnails/paintings/gallery/`, named `01`, `02` … for the order) are
never cropped: each is saved whole (longest side 1600px, WebP) with a small
thumbnail. The card shows them big on a dark backdrop, with a
Slideshow / Grid toggle by the title. With no pictures, the gold icon and
"Coming soon".

**Browsing.** The small ‹ › beside "← Back" (or the ← → keys) step through
every item in store order without closing the card.

**Speed check.** Add `?perf` to the address (`binarydrool.com/?perf`, or
`home.html?perf`) for a small corner box: frame rate, quality level, long
tasks (stutters over 50 ms) and how many times the 3D context was lost. The
F key still toggles the simple frame rate meter.

---

## 8. Phones and calm mode

- Tall screens get the `phone` picture and positions. Wide screens get `desktop`.
  The switch point is `phoneWhenShapeBelow`.
- Phones start at `medium` quality (half the sparkles, about two thirds of the 0/1 columns, lighter shaders).
- On any screen, `performance.quality: 'auto'` steps down to a lighter level by
  itself if the frame rate stays low (`autoDropBelowFps`). The levels are in
  `qualityLevels`.
- The portal draws nothing while its browser tab is hidden or while the store is open.
- People with "Reduce motion" turned on get a calm version (the `reducedMotion` settings).
  Everything still works, it just drifts slowly and fades instead of diving.
