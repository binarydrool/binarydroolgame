# Binary Drool: Build Summary

_Updated on every run. Newest run first._

---

> **RULE: never use headless browsers on this project** (no Playwright,
> Puppeteer or Chromium of any kind). Rendering the 3D scene on the CPU in a
> hidden browser overheated this computer and shut it down. Check with
> `npm run build` and `npm run home` only.

## Run 28: push Runs 21 to 27 live (2026-11-25)

### 1. Model

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code. No browser of any kind, no npx, no Vercel commands. **No password prompt or keychain popup appeared.** Nothing was written to the keychain, and no git config was changed. Both pushes used exactly `git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push`. npm only ran `npm ci` in the test copy, with `--cache /Users/pat/projects/binarydrool/.cache/npm`. `thumbnails/`, the portal, the store, the cards and the icons weren't changed.

### 2. What Vercel runs

- `vercel.json`: `"buildCommand": "npm run build:live"`, `"outputDirectory": "dist"`.
- `npm run build:live` = `npm run prep && vite build --mode live`. `prep` runs the fonts, the cut-out (`--if-changed`) and `build-gallery.mjs`.
- `thumbnails/` is git-ignored, so on Vercel the gallery step prints `gallery: no thumbnails/ folder, kept the saved pictures` and uses only the **committed** WebPs in `src/store/gallery/` and the committed `placeholders.json`.

### 3. The placeholder guard (two layers)

Run 27's guard was there and worked without `thumbnails/`. Two gaps were left: the placeholder WebPs would still have gone to GitHub if committed, and nothing covered Cooter. Both are fixed:

1. **Kept out of git.** Every gallery run reads each drawing's PNG text chunk (`binarydrool` = `placeholder`). It writes `src/store/gallery/placeholders.json` (the saved WebPs made from placeholders) and **now also `src/store/gallery/.gitignore`**, which lists exactly those WebPs. They were never committed, so a fresh clone and Vercel don't have the files at all. Save a real screenshot under the same name and the next run takes it off both lists, so it can be committed and goes live.
2. **Left out of the live build.** `vite.config.js` (`dropPlaceholders`, live mode only) still turns each listed picture into "no picture", prints a `live:` line, and **stops the build with an error** if a listed picture still got in. An item with no pictures left shows its gold icon panel.
3. **Cooter, held the same way:** `HOLD` at the top of `scripts/build-gallery.mjs` (`cooter: drawings/`) puts Cooter's **7 Claude drawings** on the same two lists, marked `"why": "Claude drawings, being replaced"`. They aren't placeholders. They're held back because you're replacing them. Delete that line when the new ones are in.
4. **Local is unchanged:** `npm run build`, `npm run dev` and `home.html` still show every placeholder and Cooter's drawings (the files stay on disk, untracked).

Vercel's log will show:
`live: left out 115 drawing(s) from 13 item(s): Geocentrology 9, Tarot 9, Cooter 7 (Claude drawings, being replaced), digiSHROOMS 9, digiBUDS 9, Deck of Pain 9, Billshed 9, MYNYM 9, WojakStats 9, Pretty 9, Meru Tickets 9, Meru Crowdfund 9, DAOit 9`

Changed this run: `scripts/build-gallery.mjs`, `vite.config.js` (the `live:` line names held items), `PORTAL_GUIDE.md` (one paragraph), the new `src/store/gallery/.gitignore`, `placeholders.json` (the Cooter entry), and this file.

### 4. Live and left out

**Live with drawings / slideshow pictures:**

| Item | Pictures live |
|---|---|
| Limbo Message | 9 (real drawings) |
| Astral Pair | 8 (real drawings; its splash `01.png` is skipped as before) |
| Deck of Pain | 1 (`workout1`, real) |

No placeholder has been swapped for a real screenshot yet. Every placeholder item still has all 9.

**Left out, so these show their gold icon panel (no pictures):** Geocentrology 9, Tarot 9, digiSHROOMS 9, digiBUDS 9, Billshed 9, MYNYM 9, WojakStats 9, Pretty 9, Meru Tickets 9, Meru Crowdfund 9, DAOit 9 (placeholders), and **Cooter 7 (Claude drawings, held)**. Deck of Pain loses its 9 placeholder drawings (02 to 10) and keeps `workout1`. Total left out: **115 pictures from 13 items.** Covers, icons, art galleries and the video still are unaffected.

### 5. Clean clone test (like Vercel)

- Exported exactly the staged tree (`git checkout-index -a`) into `.cache/clone-check/`. It had no `thumbnails/`, `node_modules` or `dist/`, and its `src/store/gallery/` held only Astral Pair 8, Limbo Message 9 and `deck-of-pain-01`.
- `npm ci --cache …/.cache/npm`: exit 0, 177 packages. npm's only notice was its usual line that fsevents (macOS only, skipped on Vercel's Linux) has an install script it didn't run. That's not a build warning.
- `npm run build:live`: **exit 0, no warnings or errors.** The `live:` line is the one above.
- Its `dist/`: 53 files, 4.0 MB, 37 images.
  - **0** of the 115 held pictures are in it, checked by name and by content hash.
  - **All 49 asset files the code points to exist**, and every image in `dist/` is referenced.
- `.cache/clone-check/` and its logs are **deleted**.
- In the project: `npm run build`, `npm run build:live` and `npm run home` all exit 0 with **no warnings or errors**. Local `dist/` (normal build) and `home.html` still include the placeholders and Cooter's drawings.

### 6. Commit and push

- Staged: 56 files (22 added, 2 deleted, 32 changed). None of `.cache`, `node_modules`, `dist`, `home.html`, `thumbnails/`, `.env`, scratch or work folders, check PNGs or keys. `.gitignore` already covered these, so it needed no change.
- **Commit `d2c7a50`**: "Runs 21-27: drawings, placeholders guard, store rows, glow bits, health check".
- **Pushed:** `0332d31..d2c7a50  main -> main`, and `git status` showed `## main...origin/main` (up to date). Vercel builds it by itself.
- This summary is pushed in a second commit with the same safe command (its hash is in the final message of this run).
- **Nothing left running:** no vite or node processes of mine, and nothing listening on 4173 or 5173. Only Adobe Creative Cloud's helpers show up.

## Run 27: glow bits, row fill, project health check (local only) (2026-11-25)

### 1. Model

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code. No browser of any kind, no npx, no Vercel commands. **No commit and no push.** No password prompt or keychain popup appeared. Git config and the keychain weren't touched. npm only ran `uninstall`, with `--cache /Users/pat/projects/binarydrool/.cache/npm`. The portal's look and timing, the icons, the covers, the card's open and close move, the tap zones, the slideshows and the placeholders weren't changed.

**One slip to report:** while removing `portal.jpg` I ran `git rm --cached portal.jpg`. That wrote to git's staging area, which breaks the "read-only git" rule. I saw it at once and ran `git restore --staged portal.jpg`, so the staging area is back to exactly what it was. Nothing is staged (`git diff --cached` is empty), and nothing was committed. Then I deleted the file with a plain `rm`.

### 2. The stuck glow bits

- **The cause:** Run 18 added the knob **`--ambient: paused`** at the top of `store.css`. The glow bits' rule (`.store-motes`) had `animation-play-state: var(--ambient, paused)`, so their 60 s rise was attached but frozen on its first frame. It never ran at all. The same knob froze the light rays, the top glow and the little orb by the name. This is in the pushed commit `dbbb1e9`, so the live site's bits are still too. Nothing from Runs 21–26 touched it. There's no paused class, and the reduce motion rule only applies when that setting is on.
- **Before Run 18**, the bits were one full-screen layer (8 dots tiled every 640 px) that slid up as a whole. That meant moving a screen-sized layer on every frame.
- **The fix:**
  - **10 tiny dots** (`MOTES` at the top of `Store.jsx`, each one `<span class="store-mote">`). Each is 8–16 px with a soft radial gradient for its glow, with no blur and no shadow. Gold and sea-glass, the same colours as before.
  - **CSS keyframes only** (`mote-drift`), animating **only `transform` and `opacity`**. There's no JavaScript loop. Each dot drifts **170–240 px up over 34–47 s** (about 5 px a second) and sways 12–22 px sideways. It fades in, holds, fades out, then starts again. Each one starts at a different point in its cycle, so they never move in step.
  - **Pauses:**
    - while an info card is open or closing (`.store.has-card` / `.card-closing`);
    - while the tab is hidden: a `visibilitychange` listener in `Store.jsx` sets `.store.is-away`. It's removed when the store goes;
    - with reduce motion, the existing rule removes the animation, so the dots just sit still, softly lit.
  - **Knobs at the top of `store.css`:** `--motes: running` (set it to `paused` to stop them), `--mote-warm`, `--mote-sea` and `--mote-glow`.
  - **Run 18's slowness doesn't come back:** the rays, the glow and the little orb stay paused (`--ambient: paused`), so no big layer moves. The 10 dots are tiny layers that the graphics chip only slides and fades, with nothing repainted. The old full-screen layer is gone.

### 3. Rows with no dead space

- **The new rules** (`store.css`):
  - Every section is a group across the panel's **full width**. Esoteric and Games no longer share a row, and nor do Media and Events.
  - Each section's icons are in a **grid**: as many columns as fit at one app's width (`--cell`, the same icon size as before), at least **`--cols-min: 4`** and at most **`--cols-max: 8`**.
  - The columns share the whole inner width evenly (`1fr`), and each icon and its name are centred in its column. Every section is the same width, so **every section has the same columns at a given width**, and the icons line up from one section to the next.
  - A section with fewer apps than columns fills from the left.
  - The 8 cap comes from the narrowest a column may be: an even eighth of the width. A wider panel makes wider columns, never a 9th.
- **The space between rows:** **`--row-gap: 14px`** (desktop) and **`--row-gap-phone: 12px`** (it was 2 px). A SOON badge pokes 1 px above its app's box, so it stays clear of a two-line name on the row above ("Limbo Message", "Meru Crowdfund"):
  - desktop, still: **13 px clear**;
  - desktop, while a mouse lifts a SOON icon (half the lift, no growth): **10.5 px clear**;
  - phones: **11 px clear**.
- **All the knobs are in STORE KNOBS at the top of `store.css`:** `--cols-min`, `--cols-max`, `--row-gap`, `--row-gap-phone`. `PORTAL_GUIDE.md` lists them.
- **Columns per row, worked out from the CSS** (`.cache/run27/rows.mjs`, overlay scrollbars):

  | Window | Panel | Columns | Column width | Row gap |
  |---|---|---|---|---|
  | 375 | 351 | **4** | 72.25 | 12 |
  | 600 | 564 | **5** | 91.2 | 14 |
  | 768 | 721.9 | **6** | 100.65 | 14 |
  | 1024 | 858 | **8** | 90 | 14 |
  | 1280 | 858 | **8** | 90 | 14 |
  | 1440 | 858 | **8** | 90 | 14 |
  | 1920 | 858 | **8** | 90 | 14 |
  | 2560 | 858 | **8** | 90 | 14 |

  - **Most columns at any width from 280 to 3840 px: 8.** No row ever holds more than 8.
  - **Where the count changes:** 454 px → 5, 535 → 6, 561 → 4 (the desktop icon size starts there), 594 → 5, 700 → 6, 807 → 7, 913 → 8. With a 17 px classic scrollbar, each change comes about 18 px later (8 from 931 px).
  - **Phones:** 320 and 360 px also get 4. Their columns are 58.5 and 68.5 px, a little narrower than `--cell`, and the icons keep their size. (Before, 360 px phones got 3.)
- **375 px phones look the same:** 4 across. Each icon is within 0.9 px of where it was, because the columns are 72.25 wide instead of 72 plus the gap. Esoteric already had its own row on phones. The only change is the bigger row gap: Writing, Apps and Media are each 10 px taller.
- **The info card keeps its size and place.** The panel's width (≤ 858) and top are unchanged, and the card is placed from those (capped at `--card-max-w`), so Run 26's card table still holds.
- **To know:** on desktops the panel now has 6 section rows instead of 4, so it's roughly 300 px taller. At 1440 × 900 the store will scroll a little. That follows from "every section the same columns". The card still opens at the panel's top.

### 4. Health check

**Builds.** `npm run icons`, `npm run build`, `npm run build:live` and `npm run home` all exit 0 with **no warnings, errors or `(!)` notices**, so there was nothing to fix. The only warning all run came from `npm uninstall`: npm's notice that fsevents has an install script it didn't run. It's harmless and not part of any build.

**React render in Node, no browser** (`.cache/run27/render-check-27.mjs`, Vite in middleware mode with no port, closed at the end): **50 checks, all passed, no React errors or warnings**, in the normal mode and the live mode.
- The store renders with its 10 glow bits. The old layer is gone, and nothing is paused while the tab is showing.
- **All 27 cards render.**
- **Every image and drawing** that the store and the cards point to (tiles, icons, covers, slideshow pictures, art thumbnails, the video still) **exists on disk.**
- **Store order = sites.js order = the ‹ › order**, and the order wraps round both ways. `Store.jsx` builds the browse order from the same list as the tiles.
- In live mode, the 11 all-placeholder items have no pictures, show the icon panel and have no dots. Deck of Pain keeps only its real `workout1` picture. The other 15 items are unchanged.

**Fixed** (safe, clearly unused or broken):

| What | Why it was safe | Change |
|---|---|---|
| `src/portal/layers/_Template.jsx` shipped in the portal's first download | the layer list loaded every `.jsx` file, even though the template is never drawn | the list now skips files starting with `_` (0.44 KB less in the first download; the portal is unchanged) |
| `@phosphor-icons/core` (dev dependency) | nothing uses it (Run 17 said so too) | `npm uninstall` |
| `portal.jpg` in the project root (605 KB) | a byte-for-byte copy of `src/assets/portal-desktop.jpg`, and nothing reads it | deleted (it's still in git history and on origin) |
| `.cache/` leftovers | git-ignored scratch, and nothing uses them | deleted, 16.4 MB in all: 18 check pictures (`check-*.png`, `dbg*.png`, `dive*.png`, `deck.png`, `fonts.png`, `pretty.png`, `cooter.png`, `geocentrology.png`, `cut-preview.png`, `clean-crop.jpg`), 7 scratch scripts (`dbg.mjs`, `dbg2.mjs`, `dive.mjs`, `peek.mjs`, `preview-cut.mjs`, `fonts-check.mjs`, `measure.mjs`), `vite.log`, and **`.cache/headless-profile`** (7.9 MB, a leftover Brave browser profile from an early run; its lock pointed at a process that no longer exists) |
| The Wallet's "Copied" timer | it was never cleared if the store went away within 1.8 s | it's cleared now |
| `--n` on every section | nothing reads it now | removed |
| `.gitignore` | `thumbnails/` (28 MB with the placeholders) was untracked but not ignored, so it could have been pushed | added `thumbnails/`, `.work/`, `*.work/`, `scratch/`, `.scratch/`, `tmp/`, `*.pem`, `*.key` (`.cache`, `node_modules`, `dist`, `home.html`, `.env` and `.env.*` were already there) |

No Cinzel is left anywhere outside this file's history (searched). No `.work` folders or other scratch files were found in the project.

**Listed, not changed (my advice):**
- **The placeholder WebPs** in `src/store/gallery/` (Billshed, DAOit, digiBUDS, digiSHROOMS, Geocentrology, Meru Crowdfund, Meru Tickets, MYNYM, Pretty, Tarot, WojakStats, and `deck-of-pain-02` … `10`) are untracked. If you commit them they go to GitHub, but not to the site, thanks to the guard. Either way is safe now. If you'd rather keep them out of the repo, leave those folders uncommitted. The live build works without them.
- **Everything else in `git status`** is real work from Runs 21–27 that belongs in the next push. That includes `scripts/make-placeholders.mjs`, `enter-0.woff2`, `currently.webp`, `placeholders.json`, and the Astral Pair, Cooter and Limbo Message drawings.
- **Exports only used inside their own file:** `cardImage` (`cards.js`), `visibleSize`, `coverBox`, `easeInOut`, `ORB_RING` (`layout.js`) and `LATIN_FONTS` (`fonts.js`). They're harmless, so I left them.
- **`src/store/icons/media.svg`** still ships (about 2 KB) because the icon folder is loaded whole. It's the fallback for an empty section. Keep it.
- **`public/cards/`** is empty. `npm run cards` writes there, so keep it.
- **The old check scripts** from Runs 21–26 in `.cache/` are kept, because this file cites them. `.cache/npm` (164 MB) is the npm cache rule 4 asks for, and `.cache/home-build` is the home build's working folder.
- **`Portal.jsx`'s `setTimeout(onEnter, …)`** when the orb is clicked isn't cleared on unmount. It fires once, and it's what leaves the portal, so it's harmless.

**Always-on work: none found.**
- **Store:**
  - The rays, glow and orb are paused.
  - The glow bits pause with a card open, a hidden tab or reduce motion.
  - The slideshow's 3 s timer only runs while a card with 2+ pictures is open. It stops on hover, a hidden tab, closing or reduce motion.
  - The card's moves (Web Animations) end or are cancelled.
  - The video player is removed on close, along with its message listener and 4 handshake timers.
  - The arrival veil goes after about 1 s.
  - The Wallet's Esc listener only runs while its card is open.
  - The F meter's frame loop only runs while it's shown.
  - `App.jsx` keeps one `hashchange` listener (an event, not a loop). Its store prefetch timer is cleared.
- **The portal while the store is open: fully shut down.** `App.jsx` mounts only one of the two. When the portal unmounts:
  - `FrameDriver` cancels its frame loop;
  - every listener comes off: tab visibility, resize, pointer, tilt, keydown, and context lost/restored;
  - the orb's timers and its 55 ms scramble interval are cleared;
  - React Three Fiber disposes the renderer and calls `forceContextLoss()` (checked in its code).

  The portal's endless pearl shimmer is CSS on the orb's words, so it goes with the portal.

### 5. The push guard (new)

**It didn't exist before.** The gallery step only printed which items still had placeholders. A plain build shipped all 108 placeholder pictures (169 files, 8.9 MB).

**How it works, in plain words:**
1. Every gallery run (`npm run gallery`, `build`, `build:live`, `home`, `dev`) reads each drawing's PNG text chunk. It writes `src/store/gallery/placeholders.json`, which lists which saved WebPs came from a placeholder. With no `thumbnails/` folder (a fresh clone, or Vercel), it keeps the saved list as it is, like the pictures.
2. **`npm run build:live`** is the normal build plus a small step in `vite.config.js` (`dropPlaceholders`, only in this mode). Each listed picture becomes "no picture", so its file isn't even copied into `dist/`. An item left with no pictures shows its gold icon panel.
3. It prints one line: `live: left out 108 placeholder drawing(s) from 12 item(s): Geocentrology 9, Tarot 9, digiSHROOMS 9, digiBUDS 9, Deck of Pain 9, Billshed 9, MYNYM 9, WojakStats 9, Pretty 9, Meru Tickets 9, Meru Crowdfund 9, DAOit 9`.
4. **If a placeholder still ends up in the build, the build stops with an error** and names the file.
5. **`vercel.json` now has `"buildCommand": "npm run build:live"`** (and `"outputDirectory": "dist"`), so the next push builds this way by itself. After that push, look for the `live:` line in Vercel's build log.
6. `npm run build`, `npm run dev`, `npm run local` and **`home.html` still show the placeholders, as now.**
7. Save a real screenshot under the same name and it no longer counts, so it goes live.

**Checked:**
- `dist/` after `build:live` has **none** of the 108. Deck of Pain keeps `deck-of-pain-01` (its real picture).
- A copy of the project **without `thumbnails/`**, built with `build:live`, said "no thumbnails/ folder, kept the saved pictures". It left out the same 108, and its 60 asset names (so their content hashes too) are identical to the main live build. The copy is deleted.
- The Node render in live mode is in 4.

### 6. Secrets

**No API keys, private keys, RPC URLs with keys, tokens or passwords were found.** I searched the repo (not `node_modules`) and the whole git history for the usual key shapes (none in history). The only word matches are harmless:
- `SUMMARY.md` (lines 16, 108, 152, 191, 275, 344, 391, 476, 490, 597, 742, 813, 899, 933, 996, 1017, 1040, 1042, 1049, before this section was added): words like "password prompt", "keychain", "token";
- `package-lock.json:1251`: an npm integrity checksum;
- `src/data/sites.js:94` and `:96`: "WOJAK token" in a blurb;
- `src/store/Wallet.jsx:11`: the public receive address, which is meant to be public.

No `.env`, `.npmrc`, `.pem` or key files exist.

### 7. Load and size

- **Code split still holds:** `dist/index.html` loads only the portal's `index-*.js` and `index-*.css`, with no preload of the store. The store chunk is fetched about 5 s after the portal starts, or when the orb is clicked.
- **Drawings load only when needed:** on the live build each picture is its own file. The slideshow mounts only the picture on show and the next one, and art grid thumbnails are `loading="lazy"`.
- **`vercel.json` caching is still right:** `/assets/*` gets `public, max-age=31536000, immutable` (hashed names), and `/` and `/index.html` get `max-age=0, must-revalidate`.

| | Before | After (local build) | After (live build) |
|---|---|---|---|
| First JS (portal) | 1,307.25 KB (gzip 363.85) | 1,306.81 KB (gzip 363.68) | 1,306.81 KB (gzip 363.69) |
| First CSS | 35.49 KB (gzip 22.18) | 35.49 KB (gzip 22.18) | same |
| index.html | 1.04 KB | 1.04 KB | 1.04 KB |
| Store JS (loads later) | 102.92 KB (gzip 31.97) | 103.76 KB (gzip 32.35) | 97.27 KB (gzip 30.58) |
| Store CSS | 25.89 KB (gzip 6.27) | 26.49 KB (gzip 6.39) | same |
| dist/ | 169 files, 8,864 KB | 169 files, 8,864 KB | **61 files, 4,384 KB** |
| home.html | 11,829,212 bytes (11.28 MB) | 11,830,214 bytes (11.28 MB) | not built |

"Before" is `npm run build` at the start of this run, which is what a push would have shipped then.

**The 10 biggest files on the live site:**

| File | Size |
|---|---|
| `index-*.js` (portal: three.js, R3F, postprocessing, React) | 1,306.8 KB |
| `clean-phone-*.jpg` (the portal picture, one file for phone and desktop) | 443.0 KB |
| `future-primitive-*.webp` (cover) | 273.8 KB |
| `deck-of-pain-01-*.webp` | 191.8 KB |
| `currently-*.webp` (cover) | 190.2 KB |
| `methadone-motel-*.webp` (cover) | 176.8 KB |
| `quicksilver-*.webp` (cover) | 152.1 KB |
| `somniferum-*.webp` (cover) | 112.5 KB |
| `Store-*.js` | 97.3 KB |
| `figure-phone-*.png` (the cut-out man) | 60.3 KB |

**Could be lighter (not done):**
- **The portal picture** (443 KB JPEG) as WebP would likely be about 30% smaller. The portal art was off limits, so I left it.
- **The covers** (905 KB together) as AVIF, or Future Primitive at a slightly lower quality, could save roughly 25–35%. Look at them side by side first.
- **`figure-phone.png`** as a WebP with transparency could roughly halve.
- **6 `.woff` fallback fonts** (104 KB) are in `dist/`, but modern browsers only download the `.woff2`, so they cost nothing. Leave them.
- **`home.html`** still packs the identical phone and desktop portal pictures twice, about 0.5 MB (Run 18's note).
- **The portal JS** is mostly three.js. Trimming it means hand-picking three.js parts, which is risky for little gain.

### 8. Checks

- **`npm run icons`, `npm run build`, `npm run build:live`, `npm run home`:** all exit 0, no warnings or errors.
- **Columns:** see the table in 3. Never more than 8. Row gap 14 px (12 px on phones).
- **Checksums:**
  - `thumbnails/`: all 162 files byte for byte the same.
  - `src/store/icons/` and `src/store/covers/`: all 35 files the same, even after `npm run icons`.
- **Git:** HEAD is still `0332d31`, `main...origin/main`, and nothing is staged: **no commit, no push**. `git status --short`:
  ```
   M .gitignore
   M PORTAL_GUIDE.md
   M SUMMARY.md
   M licenses/README.md
   M package-lock.json
   M package.json
   D portal.jpg
   M scripts/build-covers.mjs
   M scripts/build-gallery.mjs
   M scripts/build-icons.mjs
   D src/assets/fonts/cinzel-0.woff2
   M src/data/books.js
   M src/data/sites.js
   M src/portal/OrbLabel.jsx
   M src/portal/fonts.generated.css
   M src/portal/fonts.js
   M src/portal/layers/_Template.jsx
   M src/portal/layers/index.js
   M src/portal/portal.config.js
   M src/store/Art.jsx
   M src/store/Gallery.jsx
   M src/store/InfoCard.jsx
   M src/store/Store.jsx
   M src/store/Wallet.jsx
   M src/store/cards.js
   M src/store/gallery/.stamp.json
   M src/store/icons/cooter.svg
   M src/store/icons/currently.svg
   M src/store/icons/digibuds.svg
   M src/store/icons/meta.json
   M src/store/icons/paintings.svg
   M src/store/store.css
   M vercel.json
   M vite.config.js
  ?? scripts/make-placeholders.mjs
  ?? src/assets/fonts/enter-0.woff2
  ?? src/store/covers/currently.webp
  ?? src/store/gallery/{astralpair,billshed,cooter,daoit,digibuds,digishrooms,geocentrology,limbo-message,meru-crowdfund,meru-tickets,mynym,pretty,tarot,wojakstats}/
  ?? src/store/gallery/deck-of-pain/deck-of-pain-02.webp … -10.webp
  ?? src/store/gallery/placeholders.json
  ```
  `thumbnails/` no longer shows, because it's ignored now.
- **This run's changes:** `store.css`, `Store.jsx`, `cards.js`, `Wallet.jsx`, `layers/index.js`, `_Template.jsx` (one comment), `build-gallery.mjs`, `vite.config.js`, `vercel.json`, `package.json` (`build:live`, phosphor out), `package-lock.json`, `.gitignore`, `PORTAL_GUIDE.md`, the new `placeholders.json`, `portal.jpg` deleted, and this file.
- **Nothing left running:** no vite or node processes of mine, and nothing listening on 4173 or 5173. Only Adobe Creative Cloud's helpers and your own Brave browser show up.

## Run 26: Currently, Apps row, enter font (local only) (2026-11-25)

### 1. Model

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code. No browser of any kind, no npx, no Vercel commands. **No commit and no push.** No password prompt or keychain popup appeared. Git config and the keychain weren't touched. npm only ran `install` and `uninstall` with `--cache /Users/pat/projects/binarydrool/.cache/npm`. Icons, slideshows and placeholders weren't touched. In the portal, only the ENTER word changed.

### 2. Currently

- **Cover:** the source is `thumbnails/currently/cover.png`, **1024 × 1536, exactly 2:3**, so no art is cut away. It's made with the same recipe as the other covers: 800 × 1200 WebP q72, lanczos3, sharpen σ 0.6. The result is `src/store/covers/currently.webp` (186 KB).
  - `scripts/build-covers.mjs` has a new `currently` line. It uses `fit: 'contain'` on the card's dark backdrop `#070909` (`--art-backdrop`), so if the picture is ever not 2:3 it's fitted whole and centred rather than cropped. Right now it fills the frame exactly.
  - The script can now make only the covers you name (`npm run covers -- currently`), so only Currently's cover was made. The other four weren't rebuilt.
- **Blurb:** in `src/data/books.js` → `"currently"`, word for word: **"Four high school friends skip school for a trip down memory lane."**
- **Kept:** the "Screenplay" label, the SOON badge on the tile and the SOON tag on the card, with no button. The cover shows on the card and in the open/close flyer.

### 3. Apps on one row on wide desktops

- **The new knob, at the top of `store.css`: `--screen-width: 858px`** (it was 820). The comment there shows the sum:
  - One group of 8: 8 × 90 (`--cell`: the 72px icon + 18) + 7 × 10 (`--icon-gap`) + 2 × 16 (`--pad`) = 822.
  - Add the panel's padding, 2 × 18, and you get **858**.
  - A 9th app would need 100px more, so **no row can ever hold more than 8**. Icon size, gaps and padding are unchanged.
- **The card stays as it was:** the card's width follows the panel's, so there's a new knob, `--card-max-w: 820px`. `InfoCard.jsx`'s `place()` caps the card at that width and centres it over the panel. On panels 820px or narrower, the old code path runs unchanged.
- **Where Apps fits 8 across:** a window **913px** wide and up (858 ÷ 0.94, because the side padding is 3vw). With a 17px classic scrollbar it's **931px**.
- **Row breaks, worked out from the CSS** (`.cache/rows-26.mjs`). `|` = side by side on one row, `//` = a new row:

  | Window | Before (820) | Now (858) |
  |---|---|---|
  | 1280 | Writing 5 // Esoteric 3 \| Games 4 // **Apps 7+1** // Media 6 \| Events 1 | Writing 5 // Esoteric 3 \| Games 4 // **Apps 8** // Media 6 \| Events 1 |
  | 1440 | the same as 1280 | the same as 1280 |
  | 1920 | the same | the same |
  | 2560 | the same | the same |

  - **Most icons on any row,** checked at every width from 320 to 3840px: **8**.
  - **The only thing that changes, at any width, is Apps going from 7+1 to 8** (913px and up).
  - **873 to 912px wide:** the panel grows by up to 37px, but every row stays the same (Apps still 7+1).
  - **Below 873px nothing changes at all.**
  - Esoteric and Games still sit side by side. Writing, Media and Events keep their rows. Groups that fill a row are up to 38px wider, because the panel is.
- **Phones at 375px are unchanged:** the panel is 351 either way. Writing 4+1 // Esoteric 3 // Games 4 // Apps 4+4 // Media 4+2 // Events 1.
- **The info card is the same size as before:**

  | Window | Card width | Left edge |
  |---|---|---|
  | 375 | 351 | 12 |
  | 800 | 752 | 24 |
  | 873 | 820 | 26.5 |
  | 913 | 820 | 46.5 |
  | 1280 | 820 | 230 |
  | 1440 | 820 | 310 |
  | 1920 | 820 | 550 |
  | 2560 | 820 | 870 |

  These are the same before and after. The height, `min(--card-max-h, the room below)`, is unchanged, and the panel's top doesn't move.

### 4. The enter font

- **The word:** `{ text: 'enter', lang: 'en', font: 'enter', size: 1.75, centerInk: true, nudge: 0, label: 'Enter' }` in `portal.config.js`.
- **The font:** **Outfit 400**, from `@fontsource/outfit` 5.3.0 (dev dependency). It's under its own family name, **'Outfit Enter'**, in `fonts.js`, so it can't affect any other text. The existing font step trims it to `src/assets/fonts/enter-0.woff2` (936 B). Its glyph map holds **e, n, r, t and nothing else**: 6 glyphs, counting `.notdef` and one internal glyph.
- **The look:** the same pearly shimmer, glow and fit-to-orb measuring, with the same **4% `bufferEnter`**.
- **Centring:** measured with the real font (`.cache/measure-enter-26.mjs`), the lowercase ink sits **0.038em low**, about **1.4% of the orb**, so it uses `centerInk`. Because `centerInk` words used to get the arrow's 5% buffer, `bufferOf()` in `OrbLabel.jsx` now checks English first. That keeps enter on `bufferEnter`, and the arrow is unchanged.
- **Size in the orb:**

  | | Font size | Ink (share of the orb's width) | Ink centre |
  |---|---|---|---|
  | Old ENTER (Cinzel 600) | 0.629 × textSize | **86.3% wide × 18.5% tall** | 1.3% high, 1.0% left of the orb's centre |
  | New enter (Outfit 400) | 0.926 × textSize | **86.5% wide × 25.3% tall** | on the orb's centre, by its ink |

  The new word's ink circle is 92% of the orb, which leaves 4% clear of the ring on each side.
- **Accessibility:** the button's accessible name is still **"Enter Binary Drool"**. The word's label is "Enter", so the tooltip says "Enter" (it used to say "ENTER"). The keyboard Enter key is in `Portal.jsx`, which is unchanged.
- **Cinzel: removed.** Nothing else used it. `cinzel-0.woff2` and its rule in `fonts.generated.css` are gone, `@fontsource/cinzel` was uninstalled from `package.json` and `package-lock.json`, and `PORTAL_GUIDE.md` now describes the `enter` font. (The old Cinzel numbers above were measured before it was removed.)

### 5. Checks

- **`npm run build`** and **`npm run home`** both exit 0, with no warnings, errors or `(!)` notices. `home.html` is 11.28 MB. Cinzel isn't in `dist/` or `home.html`, and "Outfit Enter" is in the CSS.
- **React render in Node, no browser** (`.cache/render-check-26.mjs`): **22 checks, all passed, with no errors logged.**
  - Currently's cover shows on the card and on the flyer.
  - The blurb matches character for character, the label is Screenplay, and the SOON tag is there with no button. The tile's SOON badge is still there.
  - All 27 cards render.
  - **Every config number is the same as HEAD apart from the ENTER word:** the opening, timing, orb, arrow, binary block, languages and 3D scene, with the word order unchanged. `layout.js`, which plans the opening, and the rest of the portal code don't read the word.
  - The orb's measured copy of "enter" is set in Outfit Enter 400.
  - My first run of this check had 2 FAILs, both mistakes in the check, not the site. The HEAD copy of the config builds its image paths from where it sits (in `.cache/`), and one regex was wrong. After I fixed the check, all 22 passed.
- **Checksums:**
  - Quicksilver, Somniferum, Methadone Motel and Future Primitive covers: unchanged.
  - The other 9 font files (arabic, aramaic, chinese-0, chinese-1, cuneiform, devanagari, hebrew, tagline, tamil): unchanged.
  - The only font changes: `cinzel-0.woff2` removed, `enter-0.woff2` added, `fonts.generated.css` changed.
  - `thumbnails/`: all 162 files the same before and after.
- **Git:** HEAD is still `0332d31` and `main...origin/main`: **no commit, no push**. New uncommitted changes this run:
  - `scripts/build-covers.mjs`, `src/store/covers/currently.webp`, `src/data/books.js`
  - `src/store/store.css`, `src/store/InfoCard.jsx`
  - `src/portal/portal.config.js`, `fonts.js`, `OrbLabel.jsx`, `fonts.generated.css`
  - `src/assets/fonts/` (cinzel out, enter in)
  - `package.json`, `package-lock.json`, `PORTAL_GUIDE.md` and this file
- **Nothing left running:** no vite or project node processes. Only Adobe Creative Cloud's own helpers show up in `pgrep`.

## Run 25: Future Primitive blurb (local only) (2026-11-25)

### 1. Model

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code. No browser of any kind, no npx, no Vercel commands. **No commit and no push.** No password prompt or keychain popup appeared. Git config and the keychain weren't touched. The portal, icons, slideshows, placeholders and every other item weren't changed. `thumbnails/` was only read.

### 2. What was added and where

The source is `thumbnails/futurePrimitive/aboutsummary.md`. A script copied the text in: it cut out the `## Tagline` and `## Card Blurb` sections, split the blurb at its blank lines and wrote the strings into the files. Nothing was retyped.

- **Blurb:** `src/data/books.js`, `"future-primitive"`. `blurb: []` is now the Card Blurb's **3 paragraphs**, word for word. The source comment says `// blurb from thumbnails/futurePrimitive/aboutsummary.md (## Card Blurb), copied by script, word for word`, and the cover comment is kept. I removed the two old comments that said the blurb was "left empty on purpose" because they're no longer true.
- **Subtitle:** `src/data/sites.js`, the Future Primitive entry. `subtitle: 'Every age on Hearth thinks it learned from the last.'` has a source comment above it. It uses the same `info-sub` line as Illuciferium's subtitle: small italic, under the title.
- **Not changed:** the cover (`future-primitive.webp`), `comingSoon: true` (the SOON badge on its tile) and the SOON tag on the card. The Longer Blurb and the Facts aren't used.

### 3. Checks

- **`npm run build`** and **`npm run home`** both exit 0, with no warnings, errors or `(!)` notices. The gallery said "nothing changed (133 picture(s))", and `home.html` is 11.04 MB. The tagline is in `dist/assets/Store-*.js` and in `home.html`.
- **React render in Node, no browser** (`.cache/render-check-25.mjs`, Vite in middleware mode with no port, closed at the end): **17 checks, all passed, with no errors logged.**
  - The Future Primitive card renders. Its one `info-sub` line is the Tagline character for character.
  - It has exactly 3 `info-blurb` paragraphs, each the same as the file character for character (218, 231 and 130 characters).
  - None of the Longer Blurb's 6 paragraphs and no Facts text is on the card.
  - The cover, the SOON tag (and no link) and the tile's SOON badge are all still there.
  - The other three books' data is byte for byte the same as in HEAD, and all 27 cards render.
- **375 × 667 phone, worked out from `store.css`** (`.cache/measure-25.mjs` measures the text with the real Noto font files through opentype.js):
  - **The card:** it starts 61px down and is 592 tall and 351 wide. The picture is 592 − 158 − 150 = 284 tall (189 × 284). Under the bar and above the pinned SOON row, the words get **168px** before you need to scroll.
  - **The text inside that 168px:**

    | Line | Height |
    |---|---|
    | label | 15 |
    | gap | 10 |
    | title (one line, 197px wide) | 23 |
    | gap | 10 |
    | subtitle | 33 |
    | gap | 10 |

    That's 91px, which leaves room for about **2.9 lines of blurb** before scrolling: "Hearth is old. Before recorded history, the / Elder civilization left pyramids, underground / cities and crystal machines behind. The…" The rest scrolls inside the card.
  - **The subtitle:** it's 342px wide in a 315px column, so it wraps onto 2 lines, with "last." alone on the second.
  - **Safari with both toolbars (553px tall):** the picture shrinks to 170 and the words still get 168px, so the result is the same.
  - **So the title, the whole subtitle and the first lines of the blurb all show without scrolling.**
- **thumbnails/:** all 161 files have the same SHA-256 checksums before and after.
- **Git:** HEAD is still `0332d31` and `main...origin/main`: **no commit, no push**. New uncommitted changes this run: `src/data/books.js`, `src/data/sites.js` (the Future Primitive line) and this file.
- **Nothing left running:** no vite or project node processes. Only Adobe Creative Cloud's own helpers show up in `pgrep`.

## Run 24: newicons, Paintings icon, Apps order (local only) (2026-11-25)

### 1. Model

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code. No browser of any kind, no npx, no Vercel commands, no downloads. **No commit and no push.** No password prompt or keychain popup appeared. Git config and the keychain weren't touched. The portal, cards, slideshows, tap zones and placeholders weren't changed.

### 2. newicon art

I searched all of `thumbnails/` (every folder, any extension, any capitalisation) for names starting with "newicon". **I found only two**, not three:

| File | Item | The picture | How it was traced |
|---|---|---|---|
| `thumbnails/cooter/newicon.png` (1254 × 1254) | Cooter | black turtle clock on a see-through background. Its clear pixels are stored as black (0,0,0), so a colour test would have turned the whole background gold. | The turtle is every solid pixel (alpha > 128), whatever its colour. The gaps between the shell plates and round the clock face and eyes are see-through, so they stay cut out. The ticks and hands are gold islands inside the face. Traced at 1200 wide, cut lines widened by 4 px (at 58px the shell plates had run together), specks under 300 px dropped. 11.8 KB. |
| `thumbnails/currently/newicon.png` (1280 × 1229) | Currently | two white brains curled into a yin-yang on a see-through background, with a faint grey halo at the edge | The gold is every solid, light pixel (alpha > 128 and brightness > 140), so the halo isn't part of the icon. The brain folds and the gaps round each brain stay cut out. Traced at 1200 wide, folds widened by 4 px so they still show at 58px, specks under 300 px dropped. 10.2 KB. This **replaces the drawn screenplay page** (old section 13 in `scripts/build-icons.mjs`, now removed). |

Neither picture has a painted background, so no flattening was needed. The old Cooter emblem stays in `thumbnails/cooter/` as it is. The icon step just points at `newicon.png` now. `licenses/README.md` has the two new art sources.

### 3. Paintings icon

The palette is replaced by an **easel** drawn in `scripts/build-icons.mjs` (section 12): two front legs splayed out to the corners, a back leg straight down between them, a small ledge, and an upright canvas resting on it. The three legs meet in a small peak just above the canvas. A landscape is cut out of the canvas inside a gold frame: a round sun in the upper right corner and two soft rolling hills along the bottom, one rolling into the next. A clear gap runs round the canvas and the ledge so the legs read as behind them. It uses the same shared gold gradient and is flattened to one plain path like the other drawn icons. After seeing it next to Photography and Digital Art at 58px, I thickened the legs and the ledge to match their weight. It reads as an easel at 58px and looks nothing like the camera or the stylus. Vite inlines it as a data URI because it's small (2.9 KB).

### 4. Apps order

`src/data/sites.js`: Pretty and MYNYM swapped, each with its own comment. The Apps order is now **Limbo Message, Billshed, MYNYM, WojakStats, Pretty, Meru Tickets, Meru Crowdfund, DAOit**. The ‹ › browsing order is built from the same list, so it follows: … Deck of Pain › Limbo Message › Billshed › MYNYM › WojakStats › Pretty › Meru Tickets › Meru Crowdfund › DAOit › Illuciferium … Nothing else moved.

### 5. Checks

- **Icons drawn with sharp:** Cooter, Currently and Paintings, each on its tile at 58px, 72px and 400px, plus Paintings next to Photography and Digital Art at 58px. I looked at every one and fixed what didn't read: the Cooter shell and the Currently folds got wider cuts, the easel got thicker legs and a deeper valley between the hills. All check PNGs are deleted.
- **`npm run icons`**, **`npm run build`**, **`npm run home`**: all exit 0, with no warnings, errors or `(!)` notices. The gallery said "nothing changed (133 picture(s))". `home.html` is 11.04 MB.
- **Checksums** of `src/store/icons/`, `src/store/covers/` and `wallet-qr.svg` (35 files) before and after: only `cooter.svg`, `currently.svg`, `paintings.svg` and `meta.json` differ. In `meta.json`, Cooter's aspect went 1.05 → 1.04, Paintings' 1.14 → 0.79 and Currently's 0.74 → 0.9. Every other icon, all 4 covers and the QR code are byte for byte the same.
- **React render in Node, no browser** (`.cache/render-check-24.mjs`, Vite in middleware mode with no port, closed at the end): 18 checks, all passed, no errors logged.
  - The store renders, and the Apps data and tiles are in the new order.
  - The browse order through Apps is the new one, and every other section is unchanged from the last commit.
  - Cooter, Currently and Paintings each use their new SVG on the tile and on the card. Paintings' inlined data URI decodes to `paintings.svg` exactly.
  - All 27 cards render.
- **thumbnails/:** all 160 files have the same checksums before and after. Nothing was added, moved or removed.
- **Git:** HEAD is still `0332d31` and `main...origin/main`: **no commit, no push**. New uncommitted changes this run: `scripts/build-icons.mjs`, `src/data/sites.js`, `src/store/icons/cooter.svg`, `currently.svg`, `paintings.svg`, `meta.json`, `licenses/README.md` and this file.
- **Nothing left running:** no vite or project node processes. Only Adobe Creative Cloud's own helpers show up in `pgrep`.

## Run 23: placeholders, digiBUDS icon, Astral Pair (local only) (2026-11-25)

### 1. Model

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code. No browser of any kind, no npx, no Vercel commands, no downloads. **No commit and no push.** No password prompt or keychain popup appeared. Git config and the keychain weren't touched. The portal, the card's open and close move, the video, the tap zones and the top ← Back and ‹ › buttons weren't changed. (I couldn't open images directly this run, so I looked at every check picture as an ASCII render in the terminal.)

### 2. digiBUDS icon

- **Why it didn't update:** the icons are only made by `npm run icons`, which isn't part of `build`, `home` or `prep`. The icons were last made at 12:27 and the new picture arrived at 14:12, so the old icon stayed. Rerunning it as it was wouldn't have worked either. The old art had a grey checkerboard painted in, so the rule counted dark pixels as the bud (`lum < 90`). The new picture is really see-through, and its see-through pixels are stored as black (0,0,0), so that rule would have turned the whole background gold.
- **What I did** (`scripts/build-icons.mjs`, the digiBUDS line only): the bud is now every solid pixel (alpha > 128), whatever its colour. The ETH diamond is a see-through hole, so it stays cut out, along with the thin gold line between the diamond's upper and lower parts. The background is never part of the icon. The leaf tips were ragged and wispy, so the picture is softened a little first (a new optional `blur` setting in `traceArt`, used only by digiBUDS, set to 6), and specks under 1500 px are dropped. I removed the old cut widening because it would have thinned the diamond's line away. The result is 3 shapes: the bud, the upper diamond hole and the lower chevron hole, 7.9 KB.
- **How I checked it:** I drew it with sharp on its green tile at 58px, 72px and 600px and looked at each one. At 58px the outline is clean and the diamond reads clearly. I deleted the check PNGs afterwards.
- **Only digiBUDS changed:** I took checksums of `src/store/icons/`, `src/store/covers/` and `wallet-qr.svg` (35 files) before and after. Two files differ: `digibuds.svg`, and `meta.json`, where digiBUDS's `aspect` went from 0.95 to 0.85 (the new bud is a little narrower). Every other icon, all 4 covers and the QR code are byte for byte the same.

### 3. Astral Pair

`scripts/build-gallery.mjs` has a new `SKIP` list near the top, next to `EXTRA` and `DRAWINGS_AT`, with a comment: `'astralpair': ['drawings/01.png']`, because that picture is the splash screen with the pear logo. The file stays in thumbnails/. **The card now has 8 pictures**, and `astralpair-01.webp` is made from `drawings/02.png` (checked byte for byte).

### 4. Placeholder drawings

**`scripts/make-placeholders.mjs`** (new, run once with `node scripts/make-placeholders.mjs`): it goes through every Esoteric, Games and Apps item, including the coming soon ones. If an item's folder has no `drawings/` folder, it makes one with `01.png` … `09.png`. Each one is 1200 × 1800 and shows:
- the item's own tile tint, with the card's glows and the faint binary digits of its name (the same colours and hash as `tile.jsx`);
- its gold icon in the middle with the soft glow;
- the number (01 … 09) under the icon in the store's gold (Noto Serif Display 600);
- the small word PLACEHOLDER under that (Noto Sans Mono, spaced out, softer gold).

They're 256-colour PNGs of about 250 KB each, 28 MB for all 108. Each one has the text chunk `binarydrool` = `placeholder`, right after the PNG header. The script never overwrites a file, never touches an item that already has a `drawings/` folder, and never touches Limbo Message or Astral Pair. It's safe to run again.

| Section | Item | thumbnails/ folder | Result |
|---|---|---|---|
| Esoteric | Astral Pair | `astralpair` | already had drawings (8 shown, 01 skipped) |
| Esoteric | Geocentrology | `geocentrology` | placeholders made |
| Esoteric | Tarot (soon) | `tarot` | placeholders made |
| Games | Cooter (soon) | `cooter` | already had drawings (7, added at 14:15 today, now on its card) |
| Games | digiSHROOMS | `digiShrooms` | placeholders made |
| Games | digiBUDS | `digiBuds` | placeholders made (with the new icon) |
| Games | Deck of Pain | `deckOfPain` | placeholders made (card: workout1 + 9 = 10) |
| Apps | Limbo Message | `limbomessage` | already had drawings |
| Apps | Billshed | `billshed` | placeholders made |
| Apps | Pretty (soon) | `pretty` | placeholders made |
| Apps | WojakStats | `wojakstats` | placeholders made |
| Apps | MYNYM (soon) | `mynym` | placeholders made |
| Apps | Meru Tickets (soon) | `merutickets` | placeholders made |
| Apps | Meru Crowdfund (soon) | `merucrowdfund` | placeholders made |
| Apps | DAOit (soon) | `daoit` | placeholders made |
| Writing | Quicksilver, Somniferum, Methadone Motel, Future Primitive, Currently | `quicksilver`, `somniferum`, `methadonemotel`, `futurePrimitive`, `currently` | skipped (Writing) |
| Media | Illuciferium, Digital Art, Paintings, Photography, Music, Video | `illuciferium`, `digitalart`, `paintings`, `photography`, `music`, `video` | skipped (Media) |
| Events | Anarchadelphia | `anarchadelphia` | skipped (Events) |

### 5. How screenshots of any shape are shown

- **Every drawing is shown whole.** In the gallery step, each drawing is fitted inside 800 × 1200 (`fit: 'contain'`) and centred on the card's dark backdrop (`#070909`, `--art-backdrop`). So every WebP is exactly 2:3 and the card's 2:3 frame shows all of it, never cropped or stretched. A phone screenshot gets dark bars at the sides, a wide desktop one gets them above and below, and a 2:3 one gets none. A see-through PNG sits on the backdrop too.
- The card code didn't change. The recipe tag went to `drawings v2`, so Limbo Message's and Astral Pair's drawings were remade once. Gallery-only items (Deck of Pain's workout1, the books, the art galleries) work as before.
- **File types:** `.png`, `.jpg` and `.jpeg` (and the other types the gallery already read) all work, in number order. Save your screenshots under the same names (`01.png`, `02.jpg` …). Delete one and the card shows one picture fewer.
- **Placeholders:** the gallery step shows them like any drawing. At the end of every gallery run (`npm run gallery`, `build`, `home`, `dev`) it prints one line listing the items that still have placeholders. It only looks at the chunks before the picture data, so a real screenshot saved under the same name isn't counted.

### 6. Placeholder report (the gallery step's line, this run)

```
gallery: placeholders still in 12 item(s): Geocentrology 9, Tarot 9, digiSHROOMS 9, digiBUDS 9, Deck of Pain 9, Billshed 9, Pretty 9, WojakStats 9, MYNYM 9, Meru Tickets 9, Meru Crowdfund 9, DAOit 9
```

**Heads-up:** the placeholder WebPs are in `src/store/gallery/<item>/`, so they would ship if committed as they are. They also make `home.html` 11.03 MB, up from 5.17 MB.

### 7. Checks

- **`npm run icons`**: run for PART 1. Only `digibuds.svg` and `meta.json` changed (see 2).
- **`npm run build`** and **`npm run home`**: exit 0, no warnings or errors, no `(!)` notices. The gallery said "nothing changed (133 picture(s))", which is 108 placeholders + Astral Pair 8 + Limbo Message 9 + Cooter 7 + Deck of Pain's workout1. `home.html` is 11.03 MB.
- **React render in Node, no browser** (`.cache/render-check-23.mjs`, Vite in middleware mode with no port, closed at the end). All passed, no errors logged:
  - the whole store renders, and digiBUDS's tile uses the new `digibuds.svg`;
  - the digiBUDS card has 9 pictures (its placeholders, drawn with the new icon);
  - the Astral Pair card has 8 pictures and 8 dots: picture 1 is `drawings/02.png`, picture 8 is `09.png`, and the splash screen isn't there;
  - Billshed (a placeholder app) is a slideshow with `billshed-01` … `09` in order, and its tap zones and top ‹ › are there;
  - Quicksilver has no `drawings/` folder, the same gallery signature as the last commit, and just its cover (no dots, no zones);
  - all 27 cards render, and every non-art slideshow picture is exactly 800 × 1200.
- **Scratch test** (`.cache/run23/scratch`, a copy of the gallery script with its own made-up items and thumbnails, not the real thumbnails/; deleted afterwards). Each test picture had a red border so a crop would show:
  - a tall 9:19.5 PNG (1170 × 2535) came out as an 800 × 1200 WebP with the picture 556 × 1200 in the middle;
  - a wide 16:10 picture, as `.png`, `.jpg` and `.jpeg`, came out 800 × 500 in the middle;
  - the red border was there on all 4 sides every time, on the dark backdrop;
  - a copy of a real placeholder was reported ("Marked 1"), and a plain PNG of the same picture under the same name wasn't;
  - deleting one drawing left one picture fewer.
- **thumbnails/:** I took checksums of all 48 files that were there before (pictures, SVGs, the README, `.DS_Store` files). All 48 are byte for byte the same, nothing was moved or removed, and no folder is gone. The only additions are the 12 new `drawings/` folders listed above, with `01.png` … `09.png` each (108 files).
- **Git:** HEAD is still `0332d31` (no commit) and `main...origin/main` (no push). New uncommitted changes: `scripts/build-gallery.mjs`, `scripts/build-icons.mjs`, the new `scripts/make-placeholders.mjs`, `src/data/sites.js` (a comment), `src/store/icons/digibuds.svg`, `meta.json`, `.stamp.json`, and the new WebPs in `src/store/gallery/`. The Art, Gallery, cards and store.css changes are still Run 21's and 22's.
- **Nothing left running:** `pgrep` shows no vite or node processes.

## Run 22: slideshow tap zones (local only) (2026-11-25)

### 1. Model

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code. No browser of any kind, no npx, no Vercel commands, no downloads. **No commit and no push.** No password prompt or keychain popup appeared. Git config and the keychain weren't touched. The portal, the card's open and close move, the video, and the top ← Back and ‹ › buttons weren't changed.

### 2. What was removed

The round ‹ › arrow buttons on the sides of the picture (`.gal-arrow`) are gone everywhere they were: normal cards, the art Slideshow mode, and the art Grid's big view. Their CSS went too, including the hover rule in the art grid. The dots weren't changed.

### 3. How it works now

- **Tap zones** (`TapZones` in `Gallery.jsx`, also used by `Art.jsx`): two invisible buttons over the picture. The left 35% is "Previous picture", the right 35% is "Next picture", and the middle 30% has nothing over it. They wrap around like the arrows did. They have no background, border, outline, glow or tap flash.
- **Cursors:** only with `(hover: hover)`, i.e. a mouse. The left zone is `w-resize`, the right zone is `e-resize`, and the middle keeps the normal cursor. Phones show nothing.
- **Pausing:** a zone, a dot or a swipe pauses the auto play for 10 s (the same `go(…, manual)` path the arrows used). Hovering with a mouse still pauses it.
- **1 picture:** no zones, no dots, no swipe handlers, no special cursor.
- **Keyboard:** the zones are real `<button>`s, so Tab reaches them, and Enter or Space works. They show a faint gold ring (1px, 45% gold, inset 4px) only on `:focus-visible`. The ← → keys change the app on cards, as before, and still change pictures in the art Grid's big view, which has its own capture listener that wasn't changed.
- **Swipes and taps** (`usePictureTouch` in `Gallery.jsx`, shared by the slideshow and the big view):
  - A press that moves more than **10px** is not a tap. The zone's click right after it is skipped.
  - A swipe means a finger or pen moving **at least 40px sideways, and more sideways than vertical**. Left is next, right is previous.
  - The mouse doesn't swipe (as before). A mouse drag also doesn't count as a click.
  - `pointercancel`, when the browser takes the touch to scroll, also blocks the tap.
  - Enter or Space on a zone sends a click with `detail` 0, which always counts.
  - `touch-action: pan-y` is on the picture (`.gal-view`, `.art-big`) and on the zones, so up-and-down scrolling still works when a finger starts on the picture.

### 4. App switching kept apart from picture switching

- Every pointer handler on the picture (down and up) and both zone clicks call `stopPropagation()`. Nothing above the picture ever hears them.
- I also read the code to confirm nothing up there listens anyway. `InfoCard.jsx` and `Store.jsx` have no pointer, touch or swipe handlers at all. Their only click handlers are on their own buttons: ← Back (`onClose`), the top ‹ › (`step(±1)`), and the open-the-site button below the text (`InfoCard.jsx:367`), which isn't over the picture.
- So **only** the top ‹ › buttons and the window's ← → keydown listener call `onStep`, which changes the app. A tap on the picture never opens the site or closes the card.
- A swipe can't also fire a zone: it moves more than 10px, so `moved` is set, and the click that follows is ignored. Each new press resets the flag.

### 5. Checks

- **`npm run build`** and **`npm run home`**: exit 0, no warnings or errors (`home.html` 5.17 MB).
- **React render in Node, no browser** (`.cache/render-check-22.mjs`, Vite in middleware mode with no port, closed at the end). All checks passed, and no errors were logged:
  - The whole store rendered.
  - **Limbo Message** and **Astral Pair**: no side arrow buttons, the zones "Previous picture" and "Next picture" are there, 9 dots each, and the top Previous item / Next item buttons are still there.
  - **A made-up art gallery with 3 pictures** (Slideshow mode): no arrows, both zones, 3 dots.
  - **1-picture cards** (a made-up art gallery and a made-up normal card): no zones and no dots.
  - **The touch logic, driven with fake pointer events:**
    - a 4px tap is next once, and down, up and click all stopped at the picture;
    - a 60px left swipe ending on a zone is next once, with no extra zone click;
    - a 50px right swipe is previous;
    - a mostly vertical move does nothing;
    - 25px sideways is neither a swipe nor a tap;
    - `pointercancel` blocks the tap;
    - a 100px mouse drag does nothing;
    - a mouse click on the left zone is previous;
    - Enter or Space on a zone is next, even right after a swipe.
  - The Grid's big view only opens after a click, which Node can't do. I checked it by reading the code: it uses the same `TapZones` and `usePictureTouch` (only for 2 or more pictures). Its ← Grid button sits above the zones (z-index 3 over 2).
- **thumbnails/:** checksums of all 40 files and the list of 57 folders are identical before and after.
- **Git:** HEAD is still `0332d31` (no commit) and `main...origin/main` (no push). `git status --short`:
  ```
   M SUMMARY.md
   M scripts/build-gallery.mjs
   M src/data/sites.js
   M src/store/Art.jsx
   M src/store/Gallery.jsx
   M src/store/cards.js
   M src/store/gallery/.stamp.json
   M src/store/store.css
  ?? src/store/gallery/astralpair/
  ?? src/store/gallery/limbo-message/
  ?? thumbnails/
  ```
  (`build-gallery.mjs`, `sites.js`, `cards.js`, `.stamp.json` and the two gallery folders are still Run 21's uncommitted changes.)
- **Nothing left running:** `pgrep` shows no vite or node processes from this run.

## Run 21: app drawings in galleries (local only) (2026-11-25)

### 1. Model

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code. No browser of any kind, no npx, no Vercel commands, no downloads. **No commit and no push.** No password prompt or keychain popup appeared. Git config and the keychain weren't touched. The portal, the info card, the ‹ › browsing and the slideshow code weren't changed (only one comment in `Gallery.jsx`).

### 2. Where the drawings are

Both were in their item's own folder, so nothing needed to be found elsewhere:

| Item | Folder | Pictures |
|---|---|---|
| Limbo Message (`limbo-message`) | `thumbnails/limbomessage/drawings/` | `01.png` … `09.png` (9), each 1200 × 1800 |
| Astral Pair (`astralpair`) | `thumbnails/astralpair/drawings/` | `01.png` … `09.png` (9), each 1200 × 1800 |

Both items' `gallery/` folders are empty, so **each card now has 9 pictures**: the drawings, 01 to 09.

### 3. What changed in the gallery step (`scripts/build-gallery.mjs`)

- **Every item** now also reads `thumbnails/<item>/drawings/` if it's there, the same way it reads `gallery/`. Order: the `EXTRA` pictures (Deck of Pain's), then `gallery/`, then `drawings/`. Each set is in number order (1, 2 … 10, not 1, 10, 2). A picture that appears twice still shows once.
- **Drawings are never cropped.** They get the same 800 × 1200 WebP, quality and sharpening as gallery pictures, but they're fitted whole (`fit: 'inside'`), not centre-cropped. A 2:3 drawing comes out exactly 800 × 1200, and all 18 did. (Art items would get their drawings whole, as art.)
- **Same caching.** The drawings' names, sizes and dates are part of the item's signature, plus a `drawings v1` recipe tag only when an item has drawings. So items without drawings kept their old signatures and weren't redone. The second run printed "nothing changed (19 picture(s))".
- **Drawings in another folder:** there's a new `DRAWINGS_AT` map (empty for now), e.g. `'astralpair': 'somewhere/drawings'`, a path inside thumbnails/. A `drawings/` folder is never created.
- **Outputs:** `src/store/gallery/limbo-message/limbo-message-01…09.webp` (14–52 KB each) and `src/store/gallery/astralpair/astralpair-01…09.webp` (5–58 KB each), plus `.stamp.json`. They sit beside the other saved gallery pictures, so a clone with no thumbnails/ folder still builds. (They're new, uncommitted files. They have to be committed with the code before a real clone has them.)
- `cards.js` and `Store.jsx` didn't need any code change. `cards.js` already picks up every WebP in `src/store/gallery/<id>/`. Only comments were updated in `cards.js`, `sites.js` and `Gallery.jsx`.

### 4. Checks

- **`npm run build`**: exit 0, no warnings or errors. `dist/assets` has all 18 drawing files. **`npm run home`**: exit 0, no warnings or errors, `home.html` written (5.17 MB). I ran both again after the comment edits, with the same result.
- **Order test (scratch copy, not thumbnails/):** I made a scratch folder with gallery `1.png`, `02.png` and drawings `2.png`, `10.png`. The output order was gallery 1, gallery 02, drawing 2, drawing 10. I deleted the scratch copy afterwards.
- **React render in Node, no browser** (`.cache/render-check.mjs`, Vite in middleware mode with no port, closed at the end): the whole store rendered, with Limbo Message and Astral Pair on it. Each card rendered as a slideshow (`gal-view is-show`) with 9 pictures, `-01` to `-09` in order, 9 dots ("Picture 1 of 9" … "9 of 9") and both arrows. No errors were logged. Node has no `document` or `window`, so I gave the card a few small stand-ins for the parts it reads.
- **Fresh clone without thumbnails/:** I copied every tracked file plus the new outputs into `.cache/fresh`, with no thumbnails/. `npm run build` there exited 0 and said "no thumbnails/ folder, kept the saved pictures". The 18 drawing files were in its `dist/assets`. I deleted the copy afterwards.
- **thumbnails/:** checksums of all 40 files, before and after. All 39 pictures, SVGs, the README and the item folders' `.DS_Store` files are byte-for-byte the same, and the folder list is the same (no folder made). **The one difference is `thumbnails/.DS_Store`**, Finder's hidden view-settings file. It was rewritten at 13:39:46 while Finder was running. The build only reads in thumbnails/, and the thumbnails folder's own timestamp (13:24:59) didn't change, so Finder most likely did it (a Finder window showing that folder). I didn't touch it or put it back.
- **Git:** HEAD is still `0332d31` (no commit) and `main...origin/main` (no push). `git status --short`:
  ```
   M SUMMARY.md
   M scripts/build-gallery.mjs
   M src/data/sites.js
   M src/store/Gallery.jsx
   M src/store/cards.js
   M src/store/gallery/.stamp.json
  ?? src/store/gallery/astralpair/
  ?? src/store/gallery/limbo-message/
  ?? thumbnails/
  ```
- **Nothing left running:** `pgrep` shows no vite or node processes from this run.

## Run 20: polish, new items, pushed (2026-11-25)

### 1. Model

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code. No browser of any kind and no Vercel commands. Checked with `npm run icons`, `npm run build` and `npm run home` (all exit 0, no warnings or errors). **Pushed** to origin/main as commit **`dbbb1e9`**. No password prompt or keychain popup appeared. Git config wasn't changed, and nothing was written to the keychain. The portal wasn't touched. The card's open and close move, the ‹ › browsing and the slideshows weren't changed.

### 2. The video fallback: what caused it and what I did

- **The `file:` check was already right.** The code only shows the "open in a new tab" link when `location.protocol` is exactly `"file:"`. I checked the source and the built file in `dist/`. I also rendered the card in Node both ways: with `http:` it's the in-card play button, and with `file:` it's the YouTube link. On http://localhost:4173 that branch can't fire.
- **YouTube allows embedding this video.** Its own page says `playableInEmbed: true`, and its embed check answers 200. The local preview server sends no `Referrer-Policy` header (I started it for a moment, read its headers with curl, and stopped it).
- **So the likeliest cause is YouTube's player, not our code.** When YouTube's player refuses to play inside a page, it shows its own error screen (for example Error 153 when no web address reaches it). Clicking that screen opens the video on YouTube in a new tab. It looks exactly like our fallback firing. Without a browser I can't see which error your browser got. Common reasons are a privacy extension, or a browser setting that strips the page address (the Referer) from cross-site requests.
- **What I changed** (`src/store/Gallery.jsx` → `Video`):
  - The `file:` test now reads `window.location.protocol` each time the card draws. Still only `"file:"` opens a new tab.
  - The player's address now also gives YouTube the page's origin (`origin=` and `widget_referrer=`), with `enablejsapi=1`. That's a second way to say which site it's on, besides the Referer header.
  - The card now listens to the player, using the same handshake as YouTube's own iframe API. If YouTube reports an error, the card swaps YouTube's error screen for its own: the still frame, dimmed, with "This video can't play here." and a gold **Watch on YouTube ↗** link. Nothing opens a tab by itself, and the card never breaks.
- **If it still won't play inline at localhost**, the reason is outside the code: a browser setting or extension, or YouTube refusing it. Then the in-card message and both "Watch on YouTube" links still work.

### 3. The card

- **"← Store" is now "← Back"**, and its screen reader label is "Back to the store". The comments and `PORTAL_GUIDE.md` were updated to match.
- **The words always keep their room.** There are two new knobs at the top of `store.css`:
  - `--text-min: 195px`: a wide card on a desktop. That fits the label, the title, the subtitle and 4 lines.
  - `--text-min-phone: 150px`: phones. That fits the label, the title and 4 lines. A video card adds 24px for its subtitle.

  The text area gets that as its minimum height. The picture (phones) or video (wide cards) works out its size from what's left, so on short windows the picture shrinks a little instead of the words. The picture keeps its 2:3 shape (smallest 110px tall) and the video keeps 16:9 (smallest 240px wide on a desktop, 200px on phones). Long blurbs still scroll inside the card. Art cards have no blurb, so their art area keeps all its room.
- **Worked out from the CSS:**
  - **1440×900, normal card:** the card is 620 tall, with the picture beside the words. The text column has about 472px, room for the title and about 17 lines. (This layout was already fine. The picture there sits beside the words, not above them.)
  - **1440×900, video card:** the card is 828 tall. The video is full width (764 × 430). The words get 828 − 58 (bar) − 24 (padding) − 18 (gap) − 430 − 59 (button) = **239px**. That's the label, the title, the subtitle and **6 lines**.
  - **375×667 phone, normal card:** the card is 592 tall (it starts about 61px down). The picture is 592 − 158 − 150 = 284 tall (189 × 284). The words get **150px**: the label (15), the title (23 after its −6 margin), two 10px gaps and **4 lines** (4 × 22.9). Even with Safari's toolbars (553px tall), the picture shrinks to 170 and the words still get 150.
  - **375×667, video card:** the video is 315 × 177, and the words get about 263px (7 or 8 lines).
  - **360px wide phones:** the card is 336 wide. The heights work out the same, and every title fits on one line.

### 4. Tile colours

Only these four changed. They keep the same dark binary look and gold icon, using a new `tint:` option in `sites.js`:

| Tile | Was | Now |
|---|---|---|
| Methadone Motel | ember (orange) | **charcoal**, near black (`#232427` → `#060607`) |
| Astral Pair | deep violet | **deep blue** (`#123a7a` → `#020a20`) |
| digiBUDS | ember | **deep green** (`#15502e` → `#02130a`) |
| Limbo Message | ember | **deep pink** (`#6b1749` → `#17030f`) |

Every other existing tile still gets the same tint from its id (I checked several in the Node render). Music and Video got `seaglass` and `midnight`, so Media doesn't end in three orange tiles in a row. Names you can use: charcoal, blue, green, pink, sea, midnight, ember, seaglass, violet.

### 5. Headings

- **BOOKS → WRITING**, still "Stories to fall into."
- **ASTROLOGY → ESOTERIC**, now "Read the signs."

Astral Pair's and Geocentrology's cards still say "Astrology", which is what they are. Tarot's card says "Esoteric".

### 6. New items

Each one has `thumbnails/<folder>/gallery/` (empty), made by the gallery step. All 9 icons are drawn in `scripts/build-icons.mjs` (sections 13 to 21) with the shared gradient, and listed in `licenses/README.md`. I drew each one to PNG with sharp at 58px, 72px and big, and looked at it. I made the DAOit hub, the music note's flag and the Ⓐ bolder after the first look. Then I deleted the check PNGs. No blurbs were written.

| Item | Where | Card | Badge | Icon |
|---|---|---|---|---|
| Currently | Writing, after Future Primitive | label "Screenplay", icon panel, SOON tag | SOON | a screenplay page: folded corner, 3 brad holes down the left, 4 short lines |
| Tarot | Esoteric, after Geocentrology | label "Esoteric", SOON tag | SOON | an upright card with an inner border and a star cut out |
| Meru Tickets | Apps, after MYNYM | App, SOON tag | SOON | a ticket stub: notched sides, a perforation, the ETH diamond cut out |
| Meru Crowdfund | Apps | App, SOON tag | SOON | a coin jar (lid, coin dropping into the slot), the **same size ETH** cut out, so the two pair |
| DAOit | Apps | App, SOON tag | SOON | three nodes linked in a triangle round a disc with the ETH cut out |
| Photography | Media, after Paintings | an art gallery exactly like Paintings (whole pictures, Slideshow / Grid) | none | a camera |
| Music | Media | the gold icon panel and "Coming soon", no button | none | an eighth note |
| Video | Media | the gold icon panel and "Coming soon", no button | none | a film frame (sprocket holes) with a play triangle |
| Anarchadelphia | **Events** (new section after Media, "Things that happened.") | label "Event", no link, no button, no blurb; an art gallery like Paintings | none | a circled A, the A's peak and feet past the ring |

- Thumbnail folders: `currently`, `tarot`, `merutickets`, `merucrowdfund`, `daoit`, `photography`, `music`, `video`, `anarchadelphia`, each with `gallery/`. `thumbnails/README.txt` lists them in new lines at the end.
- **Music and Video** are `art: true` items with no pictures. That gives exactly "icon panel + Coming soon, no button", the same as Digital Art. If you drop pictures in their gallery folders, they'd show as an art gallery.
- The ‹ › order is the store order: Quicksilver → Somniferum → Methadone Motel → Future Primitive → Currently → Astral Pair → Geocentrology → Tarot → Cooter → digiSHROOMS → digiBUDS → Deck of Pain → Limbo Message → Billshed → Pretty → WojakStats → MYNYM → Meru Tickets → Meru Crowdfund → DAOit → Illuciferium → Digital Art → Paintings → Photography → Music → Video → Anarchadelphia, then it wraps round.

### 7. Checks

- `npm run icons`, `npm run build`, `npm run home`: all exit 0 with no warnings or errors. home.html is 4.30 MB (4,504,253 bytes). dist/ is 3.2 MB, 36 files. The store's code is 88 KB, because Vite packs the small icons (under 4 KB) into it.
- **Icons:** every older icon, the 4 covers and the QR code are byte-for-byte the same (checksums). `meta.json` only gained the 9 new entries.
- **React in Node (no browser):**
  - The store shows 27 tiles, all with gold icons and no letter tiles.
  - The headings are **Writing | Esoteric | Games | Apps | Media | Events** (shown in capitals by the CSS), with the right lines.
  - SOON badges: Future Primitive, Currently, Tarot, Cooter, Pretty, MYNYM, Meru Tickets, Meru Crowdfund, DAOit. There are none on Music, Video, Photography or Anarchadelphia.
  - All 27 cards render with "← Back" and ‹ › and the right labels, with **no React errors or warnings**.
  - Photography and Anarchadelphia, given 3 made-up pictures, show them whole (none cropped), with the Slideshow / Grid toggle and 3 dots.
- **thumbnails/:** all 21 files that were there before are byte-for-byte the same (checksums), `.DS_Store` included. `README.txt`'s original text is unchanged, with new lines only at the end. It gained the 9 new item folders, each holding just an empty `gallery/`. Nothing was moved, renamed or deleted.
- **Fresh build test: passed.**
  - I committed, then ran `git clone . .cache/fresh` (no thumbnails/ in it).
  - `npm ci --cache .cache/npm` installed 178 packages. The project's npm cache was empty, so this one step downloaded them into `.cache/npm`, inside the project.
  - `npm run build` ran **with all outbound network blocked** (macOS `sandbox-exec`; curl under it failed, which proved the block worked). It exited 0. The gallery step said "no thumbnails/ folder, kept the saved pictures". The fonts and cutout steps were up to date, and the still frame came from the saved file.
  - Its 35 asset files have exactly the same names, and so the same content hashes, as the main build's.
  - `.cache/fresh` was then deleted. Nothing needed fixing.
- **Push:** I checked git status, and no .env, keys, home.html, dist, .cache, node_modules or thumbnails were staged (78 files). I scanned the staged text for API keys, tokens and private keys. The only hits were the words "keychain" in this summary and "WOJAK token" in a blurb, with nothing real. I committed as **`dbbb1e9`** "Store: info cards, gold icons, slideshows, media, events (Runs 15-20)", pushed with `git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push` (`2a4edc6..dbbb1e9 main -> main`), and git status shows `main...origin/main`, up to date.
- **Nothing left running:** the preview server I started for the header check was stopped, and ports 4173 and 5173 are free.

### 8. Couldn't do / to know

- **I couldn't watch the video in a browser** (rule 1). The cause in 2 is worked out from the code, YouTube's answers and the server headers, not watched. Try `npm run local` again. If it still won't play inline, the card now says so itself and offers the link. Tell me what it says.
- **Desktop normal cards** (picture beside the words) didn't need the new minimum. Only a window under about 340px tall would squeeze their words.
- `npm ci` printed npm's notice that fsevents has an install script that wasn't run. It's harmless, and it was only in the deleted fresh clone.
- Older scratch files from earlier runs are still in `.cache/`. They're ignored by git, and I left them alone.

## Run 19: video in card, art galleries (local only, not pushed) (2026-11-25)

### 1. Model

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code. No browser of any kind and no Vercel commands. Checked with `npm run build`, `npm run home` and `npm run icons` (all exit 0, no warnings or errors). **Nothing was committed or pushed.** No password prompt or keychain popup appeared, and git config wasn't touched. The portal wasn't touched.

### 2. Error 153: the cause and the fix

- **The cause:** YouTube's player now insists on knowing which website it's on. The browser tells it with the Referer header (the page's address). When none arrives, the player refuses to start and shows **"Error 153: video player configuration error"**. The likeliest way you saw it is `home.html` opened as a file: a `file://` page has no web address, so there's nothing to send. Pages with a "no referrer" rule hit it too.
- **The fix, on the web:** the player is now the normal `https://www.youtube.com/embed/58psdTVONSU` (it was youtube-nocookie.com), loaded only after the gold play button is pressed, with:
  - `autoplay=1&playsinline=1&rel=0`
  - `referrerpolicy="strict-origin-when-cross-origin"` (it sends only `https://binarydrool.com/`)
  - `allow="autoplay; encrypted-media; picture-in-picture; fullscreen"` and `allowfullscreen`

  It plays right in the card, with no trip to YouTube. Nothing on the site or in `vercel.json` blocks the referrer (checked).
- **The fix, from a file:** when the page is opened as a file (`home.html`), YouTube can't play inside it. There, the play button opens the video on YouTube in a new tab. Everywhere else it plays in the card.
- "Watch on YouTube ↗" is still the button under the words.

### 3. Testing the video yourself

```
npm run local
```

This builds the site, then serves `dist/` at **http://localhost:4173**. Open it, go into the store, open Illuciferium and press play. It should play in the card. Press **Ctrl+C** in the terminal to stop it. (It's `npm run build && vite preview --port 4173 --strictPort`. If something else is already using port 4173, it stops with a message instead of picking another port.) I checked that the build part works but didn't start the server, so nothing was left running.

### 4. The new video layout

- Video cards (Illuciferium) now have the video **full width across the top at 16:9**. The label, title, subtitle, blurb and button sit under it. The words scroll inside the card if they don't fit, and the button stays at the bottom.
- **1440×900 desktop:** the card is about 820 × 820. The video is full width (about 764 × 430), with about 230 px for the words, which is enough for all of Illuciferium's.
- **375 px phone:** the video is full width (about 315 × 177), and the words get about 250 px on a 667 px tall phone.
- If a window is very short, the video gets a little narrower (centred) so the words always keep some room.
- Wide cards may be taller than the others: up to 860 px (new knob `--card-max-h-wide`), and never taller than the screen. The old `--video-share` knob is gone.

### 5. Digital Art and Paintings, in plain words

- **Where:** two new items in Media, after Illuciferium. They have no link and no button. Their tiles have no SOON badge.
- **Icons:** gold, with the shared gradient.
  - **Digital Art:** a stylus pointing at a 3 × 3 grid of pixels, with a thin ring cut near its tip.
  - **Paintings:** an artist's palette (four paint wells, a thumb hole and a bite out of its edge) with a brush lying across it.

  Both read clearly at 58 px and 72 px. They're drawn in `scripts/build-icons.mjs` (sections 11 and 12) and listed in `licenses/README.md`.
- **Adding pictures:** drop them into `thumbnails/digitalart/gallery/` or `thumbnails/paintings/gallery/`, named 01, 02, 03… for the order. Then run `npm run build` (dev and home do it too).
- **Never cropped:** each picture is saved **whole**, longest side 1600 px (smaller ones keep their size), as a good-quality WebP (q84). A small thumbnail (longest side 360 px) is saved beside it for the grid. Tall, wide and square pictures all keep their exact shape (tested).
- **The card:**
  - The art area is big, full width across the top. Each piece is shown whole on a dark backdrop.
  - Under it: "Media", the title, and a small **Slideshow / Grid** toggle beside the title.
- **Slideshow:** the same slideshow as the other cards:
  - a new picture every 3 s;
  - hover pauses it;
  - an arrow, a dot or a swipe pauses it for 10 s;
  - only the picture on show and the next one load.
- **Grid:** every thumbnail, whole, in a neat grid that scrolls inside the art area. Click one and it shows big in the art area, with:
  - ‹ › (or the ← → keys, or a swipe) to move through them;
  - a count (3 / 12);
  - **Esc** or **← Grid** to go back to the grid, scrolled where you left it.
- **No pictures yet** (today): the gold icon panel, and a small "Coming soon" where the toggle goes.
- Each card opens on the slideshow.

### 6. Files

- **New:**
  - `src/store/Art.jsx`: the art area, the grid and big view, and the toggle.
- **Changed:**
  - `Gallery.jsx`: the video, the file check, and the slideshow's whole-picture option.
  - `InfoCard.jsx`: the wide cards and art.
  - `tile.jsx`: whole pictures and the big icon panel.
  - `cards.js`: the thumbnails.
  - `store.css`: the wide layout, art, toggle and grid.
  - `sites.js`: the two items.
  - `build-gallery.mjs`: art is saved whole, plus thumbnails.
  - `build-icons.mjs`: the two icons.
  - `fetch-cards.mjs`: skips items with no link.
  - `package.json`: `local`.
  - `PORTAL_GUIDE.md`: the knobs, the video and the art galleries.
  - `licenses/README.md`.
- **thumbnails/:** two empty folders (`digitalart/gallery/`, `paintings/gallery/`) and new lines at the end of `README.txt`.

### 7. Checks

- `npm run build`, `npm run home` and `npm run icons`: all exit 0 with no warnings or errors.
- **home.html:** 4.26 MB (4,465,009 bytes). The only YouTube addresses in it are `youtube.com/embed` (used after play on the web) and `youtube.com/watch` (the file:// play button).
- **dist/:** 3.1 MB, 35 files.
- **React in Node (no browser):**
  - The store renders 18 tiles. Digital Art and Paintings have gold icons and no SOON badge, and they come in order after Illuciferium. The SOON badges are still the same 4.
  - All 18 cards render with no React errors or warnings.
  - Illuciferium is wide, with the play button, its subtitle and "Watch on YouTube".
  - Digital Art and Paintings are wide, labelled "Media", with the icon panel and "Coming soon" and no button.
  - With the address set to `file:`, the play button became a link to `youtube.com/watch?v=58psdTVONSU` in a new tab.
  - A made-up gallery with 5 pictures rendered whole pictures (no cropping), loaded 2 of 5, and showed arrows, 5 dots and the toggle. Its grid showed 5 lazy thumbnails.
- **Icons:** drawn to PNG with sharp at 58 px, 72 px and big, and looked at. Then the check PNGs were deleted. Every other icon, the covers and the QR code are byte-for-byte the same (checked by checksum). Only `meta.json` gained the two new entries.
- **thumbnails/:** every file there before is byte-for-byte the same (checksums), apart from `README.txt`. Its original text is byte-for-byte unchanged, with new lines added at the end. The only other change is the two empty gallery folders (inside two new item folders). Nothing was moved, renamed or deleted.
- **Nothing still running:** no node or vite process of mine, and nothing listening on 4173 or 5173.

### 8. Couldn't do / to know

- **I couldn't watch any of it in a browser** (rule 1). Look first at:
  - the video playing in the card with `npm run local`;
  - the new video layout at full screen and on your phone;
  - the art cards.

  The grid's big view (opening a picture, ‹ ›, Esc) could only be checked by reading the code, because it needs a click.
- **Whether YouTube plays at all depends on the video's own setting.** If embedding is turned off for it in YouTube Studio, it would show a different error (101/150). Then only "Watch on YouTube" would work.
- **home.html packs every art picture in.** A big gallery will make it much bigger (roughly 150–400 KB per picture). On the live site each picture is its own cached file and only loads when it's needed.
- **Outside the project:** early on I ran `npx prettier --version` to check the code style. npx re-downloaded prettier into npm's own cache folder, `~/.npm/_npx/b388654678d519d9`, which already held prettier from Oct 6. That broke rule 4. It's only npm's download cache and nothing else outside the project changed, but I didn't delete it, because that would be one more change out there. Prettier wasn't used, and the code was tidied by hand.
- **Nothing was committed or pushed.**

## Run 18: speed, slideshow, Illuciferium (local only, not pushed) (2026-11-25)

### 1. Model

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code. No browser of any kind. No Vercel commands. Checked with `npm run build`, `npm run home` and `npm run icons` (all pass, exit 0, no errors or warnings). **Nothing was committed or pushed.** No password prompt or keychain popup appeared, and git config wasn't touched. The portal's look and timing, the info card's open and close move, and the Read button are unchanged.

### 2. Black flashes: what causes them and the fixes

I couldn't watch it (no browser), so these were found by reading the code. Number 1 is the most likely "black twice".

1. **Auto quality stepping down.** When the frame rate sags, the portal steps from high to medium to low. Each step changes the canvas's sharpness (pixel ratio 1.5 → 1.25 → 1), and a resized canvas is wiped to black. Because the scene only draws 30 times a second, the redraw could wait up to two screen refreshes, so a black frame reached the screen. Two steps meant two black flashes (a window resize did the same). **Fix:** the scene now redraws at the same moment the canvas is resized (`FrameDriver` in `Portal.jsx`), so a wiped canvas is never shown.
2. **Back from the store.** The portal starts with its canvas hidden until the 3D scene is rebuilt (new graphics context, shaders, pictures, then 4 frames). That's black for roughly 0.3–2 s, straight after the bright store. **Fix:** the still picture now always sits under the canvas. Back from the store, it shows at once and the live scene fades in over it (same 0.6 s fade).
3. **The browser dropping the 3D context** (GPU reset, memory pressure, waking from sleep). There was no handling, so the canvas went black. **Fix:** `webglcontextlost` / `webglcontextrestored` are handled. The canvas hides instantly so the still picture shows. The scene is rebuilt from scratch (when the browser hands the context back, or after 2.5 s) with no opening, and fades back in. After 3 losses in one visit it settles on the still version. Losses are counted in the `?perf` box.
4. **The scene reloading its pictures.** While it reloaded (for example the screen shape changing between phone and desktop with different art), the canvas drew only its black clear colour. **Fix:** the canvas hides while it waits, so the still picture shows. (Today the phone and desktop pictures are the same file, so this wasn't firing yet. It would have with new art.)
5. **Gate → store with the store as a separate download** (new this run, see 4). A late download would have shown a black screen. **Fix:** the store is fetched quietly about 5 s after the portal starts, and again the moment the orb is clicked (the dive takes 1.6 s). If it's still late, the gold-white flash simply holds until it arrives.
- Checked and not a cause: the portal and store are never on screen together, and the gold flash and store veil meet cleanly. The info card no longer remounts when you browse.
- The still picture stays hidden during the opening (which still builds up from black). It slips in under the canvas once the live scene is on, and fades in as before if 3D fails or is slow.

### 3. Store slowness: what causes it and the fixes

- **The main cause: the store background never stopped animating, and two of its layers were blurred.** The light rays (`filter: blur(12px)` plus a mask, about 1.4 × the screen) and the top glow (`blur(20px)`) drifted and breathed forever. That made the graphics chip redo a big blur on every frame, 60 times a second, for as long as the store was open. Rising motes and the little orb by the name were also endless loops.
  - **Fix:** both blurs are gone. The gradients are softened instead (the stops are spread the way the blur spread them), so they look the same with no filter.
  - All four loops are **paused** by a new knob, `--ambient: paused`, at the top of `store.css`. With nothing moving, the store costs nothing while you read. Set it to `running` to bring back the drift. It's much cheaper now without the blurs, but it still draws every frame.
- **backdrop-filter:** there isn't any anywhere in the site (checked). The heavy blur was the background's `filter: blur` above.
- **The 3D portal while the store is open:** fully gone. Only one of the two is ever mounted. When the portal unmounts:
  - its render loop and all its listeners and timers stop (the frame loop, tab visibility, mouse and tilt, resize, the orb's word timers and the bit-scramble interval);
  - its renderer is disposed and the graphics context released (`forceContextLoss`).
- **Tiles:** the box-shadows and the icons' drop-shadows don't move, so they're painted once. Hover moves only transform and opacity. `will-change` is used only on the orb's label, which moves every frame. Left as they are.
- **Pictures:** covers are 800×1200, shown at up to about 351×527 (≈ 702×1054 on 2× screens), so they're the right size. The slideshow only loads and decodes the picture on show and the next one.
- **Other loops:** the F meter only runs while it's shown. The card's flyer and slides use the Web Animations API and stop when they finish. The store's veil is gone after about 1 s. No other loop is always on.

### 4. Load

- **Code split:** the portal is the first download. The store's code (54 KB) and styles (21 KB) are a separate file, fetched in the background (see 2.5). Its pictures were already separate files that only load when shown.
- **Unused code dropped:**
  - `@react-three/postprocessing` was pulling in **n8ao** (an ambient-occlusion effect, 43 KB) and **maath** (2 KB) for effects the portal never uses (N8AO, Autofocus). Neither package says it's side-effect-free, so they shipped anyway. Both Vite configs now say so for those two (`unusedHelpers`), and they're gone from the bundle.
  - **drei** was never imported, so it was never in the bundle. I removed it from package.json anyway (`npm uninstall`, 41 packages fewer in node_modules).
- **Fonts:** they don't hold up the first frame. The portal's first picture is the 3D canvas, which never waits for fonts. The Latin fonts are `swap`. The orb's own trimmed fonts are `block`, but they only affect the orb's words, which appear after the scene. Font files only download when used. Nothing to change.
- **WebP:** book covers and slideshow pictures are now WebP q72. I measured against the old mozjpeg q80 JPEGs: 15–25% smaller and closer to the original (1.5–3 dB better PSNR). The old cover JPEGs are deleted. JPEG is kept only for the portal's picture (the 3D texture, untouched under rule 5).
- **`vercel.json`** (new): `/assets/*` gets `public, max-age=31536000, immutable` (those file names change whenever the file does). `/` and `/index.html` get `public, max-age=0, must-revalidate`.

### 5. The hidden meter

Add **`?perf`** to the address (`binarydrool.com/?perf`, or `home.html?perf`) and a small corner box shows: frame rate, quality level, long tasks over 50 ms (a count and the longest; Chrome and Edge report them, other browsers show "n/a") and the number of lost 3D contexts. Without `?perf` none of it is set up. The **F key** meter still works as before. Files: `src/FpsMeter.jsx`, plus a `contextLosses` count in `quality.js`.

### 6. Before and after

| | Before | After |
|---|---|---|
| First JS file (the portal) | 1,395.5 KB (gzip 400.5) | **1,307.3 KB (gzip 363.9)** |
| First CSS file | 53.6 KB (gzip 27.0) | **35.8 KB (gzip 22.5)** |
| First download, JS + CSS | 1,449.1 KB (gzip 427.5) | **1,343.1 KB (gzip 386.3)**: 106 KB less, 9.6% less gzipped |
| Store code (loads after) | inside the first file | 54.1 KB JS (gzip 18.3) + 21.3 KB CSS (gzip 5.5) |
| Book covers | 838 KB (JPEG) | 715 KB (WebP) |
| home.html | 4.10 MB (4,295,459 bytes) | 4.24 MB (4,444,929 bytes) |
| dist/ | 3.08 MB, 27 files | 3.18 MB, 32 files |

home.html and dist/ grew because of what's new: the Deck of Pain picture (192 KB), the video's still frame (45 KB) and the Illuciferium icon. The smaller covers and n8ao's removal offset part of that.

**Always-on animations and loops removed (paused):**
1. `.store-rays`: 28 s drift, on a blurred and masked layer bigger than the screen (the blur is now baked in)
2. `.store-glow`: 9 s breathing, on a 20 px blurred layer (the blur is now baked in)
3. `.store-motes`: 60 s rise of a full-screen layer
4. `.brand-orb`: 4 s breathing

### 7. Icons

- **The same gold gradient on every icon**, laid corner to corner over the whole shape. Every icon already had it except Deck of Pain.
- **Deck of Pain:** the whole 💪 is now solid gold with the shared gradient. A soft touch of the emoji's shading is kept: its two shadow areas use the same gradient, 10% and 20% deeper. The emoji's SVG built its shading with clip paths, and those came out broken at tile size when drawn with sharp, so it's now drawn big and traced back into three plain paths (the arm, then two shades on top), like the other icons.
- **Future Primitive:** a logo 2× or more wider than tall now takes **86%** of its tile (others take 64%), about 35% bigger with a clean margin each side. It also takes 80% on its card panel. It's automatic: `npm run icons` saves each icon's shape in `src/store/icons/meta.json`. New knobs: `--glyph-wide`, `--card-glyph-wide`.
- **Illuciferium (new):** traced from `thumbnails/illuciferium/icon.png`. The black rose is the gold, and the petal lines and the cat's eye are cutouts (widened a little so they show small).
- Every other icon and the QR code are byte-for-byte the same.

### 8. Browsing between items

- Small **‹ ›** buttons sit next to "← Store". They show the previous or next item in store order (Books → Astrology → Games → Apps → Media), wrapping round. The picture and words slide out sideways and the next item's slide in (150 ms out, 280 ms in; a plain fade with reduce motion).
- It's still one history step, so Back returns to the store. Closing flies the item on show back into its own tile.
- **← and →** on a keyboard do the same.
- Phones use only the buttons. A swipe on the picture changes pictures.
- Stepping is ignored for the half second while the card is still flying open.

### 9. Slideshow and gallery folders, in plain words

- Every item has a folder in `thumbnails/` with an empty `gallery/` folder inside. Drop pictures in, name them 01, 02, 03 for the order, and run `npm run build` (dev and home do it too). `thumbnails/README.txt` says the same.
- Each picture is cropped from its centre to 2:3 and saved as an 800×1200 WebP in `src/store/gallery/`. Only new or changed pictures are redone. A normal build just prints "nothing changed". The new step is `npm run gallery` (`scripts/build-gallery.mjs`), and `npm run build`, `npm run dev` and `npm run home` all run it first.
- **What the card shows:**
  - books: the cover, then the gallery;
  - everything else: the gallery;
  - no pictures: the gold icon panel, as before.
- **With 2 or more pictures it plays:**
  - a new picture every 3 s, sliding in sideways over the old one (720 ms);
  - mouse hover pauses it;
  - an arrow, a dot or a swipe pauses it for 10 s, then it plays on;
  - it stops while the card closes and while the tab is hidden;
  - with reduce motion it never plays by itself, and a change is a plain fade.
- **Controls:**
  - faint ‹ › at the sides of the picture, brighter when the mouse is over it, always faintly shown on phones;
  - small dots under it, the current one gold, each clickable;
  - swipe left or right on phones.
- **Loading:** only the picture on show and the next one load. On the live site they're separate cached files. home.html packs them all in.
- The open move still flies the first picture (the cover, or the icon) out of the tile.
- **Deck of Pain:** `thumbnails/deckOfPain/workout1.png` (2:3, added after Run 17) is its first picture. It's listed in `EXTRA` at the top of `build-gallery.mjs`, because I may not move files in thumbnails. If you move it into `deckOfPain/gallery/`, it still shows once. Right now no item has 2+ pictures, so no card plays a slideshow yet.

### 10. Illuciferium

- **Media:** Illuciferium is in Media, and the SOON tile is gone. The Media group's "Coming soon." line is removed too, so the group has no line under its name. Write one in `sites.js` if you want one.
- **The card:**
  - label "Media", title "Illuciferium";
  - under it, smaller and italic: *An Animated Study of Consciousness*;
  - the blurb, word for word.
- **The video:**
  - In the picture's place is the video at **16:9**: up to 56% of the card's width on a desktop (`--video-share`), and full width on phones.
  - First it shows the still frame with a gold play button. The YouTube player (`youtube-nocookie.com`) only loads when play is pressed. Full screen is allowed.
  - The player is removed (so it stops) as soon as the card starts closing or you step to another item.
- **Button:** "Watch on YouTube ↗" opens https://youtu.be/58psdTVONSU in a new tab and closes the card the same way Read does.
- **The still frame:** YouTube's own (maxres), fetched once by `npm run gallery` and saved as `src/store/video/illuciferium.webp` (45 KB). It's packed into home.html, so home.html needs no network until play.

### 11. Checks

- `npm run build`, `npm run home`, `npm run icons`: all exit 0 with no warnings or errors.
- **home.html works on its own:** 4.24 MB. All art is packed in: 19 SVGs, 6 WebPs (4 covers, the Deck of Pain picture, the video still) and the portal pictures. The store code is inlined too, with no outside chunk. Only two web addresses appear in it:
  - the YouTube player, used only after play;
  - an `i.ytimg.com` still-frame fallback, only used if the saved still were missing (it isn't).
- **React in Node (no browser):**
  - The store renders 16 tiles, all with gold icons, 1 marked wide (Future Primitive), no letter tiles and no SOON tile for Media.
  - All 16 cards render with no errors. Each has ‹ › and the right label, picture and button (Quicksilver, Somniferum, Methadone Motel and Future Primitive show their cover, Deck of Pain its photo, Illuciferium the video still and play button with its subtitle, and the other 10 their icon panel).
  - A made-up item with 3 pictures rendered its arrows and 3 dots, and loaded only 2 of the 3 pictures.
- **Icons:** I drew every icon on its own (the way the browser loads each one) at 58 px, 72 px and big, and looked at them all. That's how I caught the Deck of Pain problem in 7. The check PNGs are deleted.
- **thumbnails/:** every file there before is byte-for-byte the same (checked by checksum), `.DS_Store` included. It gained only `README.txt` and 16 empty `gallery/` folders. Four of those are inside new item folders, made because those items had none: `billshed/`, `geocentrology/`, `limbomessage/` and `pretty/`. Nothing was moved, renamed or deleted.
- **Nothing still running:** the Vite instance used for the React check was closed, and no node or vite processes of mine are left.

### 12. Couldn't do / to know

- **I couldn't see any of it in a browser** (rule 1). The flash causes, the slideshow motion, browsing and the video were worked out from the code, not watched. Look first at:
  - Back from the store (picture, then the live fade);
  - the ‹ › slide;
  - a slideshow, once an item has 2+ pictures.
- **YouTube inside home.html opened as a file:** YouTube may refuse to play inline from a `file://` page, because there's no web address to send it (error 153). "Watch on YouTube ↗" always works. On binarydrool.com it should play inline.
- **Store background:** it's still now (see 3). If you miss the drift, set `--ambient: running`.
- **home.html packs the portal picture twice.** The phone and desktop pictures are identical files under two names, about 0.7 MB extra. On the live site it's one file. I left it because the portal was off limits (rule 5).
- **media.svg** (the gold play button) is no longer used by any tile. I kept it for any future empty "Soon" section.
- **The scratch folder:** early on, I put a few scratch files (picture previews, a size log) in Claude's temporary folder outside the project, before moving checks to `.cache/` inside it. All of them are deleted, and nothing else outside the project was touched.
- `npm uninstall` printed a note about fsevents' install script. It's harmless and nothing was run.
- **Nothing was committed or pushed.**

## Run 17: real icons and gradient (local only, not pushed) (2026-11-25)

### 1. Model

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code. No browser of any kind. No Vercel commands. Checked with `npm run icons`, `npm run build` and `npm run home` (all pass, exit 0, no errors or warnings). **Nothing was committed or pushed.** No password prompt or keychain popup appeared, and git config wasn't touched. The portal, the card's open and close animation, and the Read button weren't touched.

### 2. Info card

- **The X is gone.** Only "← Store" is left, at the top left. Esc and the browser Back button still close the card (that code didn't change). Tab now goes round "← Store" and the gold button.
- The top bar keeps the 36px height the X gave it (`min-height` on `.info-bar`), so nothing in the card moved.
- Files: `src/store/InfoCard.jsx` (the button), `src/store/store.css` (its styles removed).

### 3. Icon style

- Every icon is now a gold shape with **one shared gradient**: `#ffe6b0` at the top left, the store's gold `#ffd27a` in the middle, `#d8a04c` at the bottom right. It runs corner to corner across each icon's square, so it falls the same way on every icon. It's soft, with no shine.
- Every icon made from a picture was **traced with potrace** into a clean vector. Specks were dropped, and holes and inner lines were kept: the pill's stamped M, Cooter's clock face, Wojak's face lines, the ETH cutouts and MYNYM's iris. Where lines were too fine to show small (Cooter, Wojak, digiBUDS), the cut lines were widened a few pixels before tracing.
- Each icon is one plain gold path with the gradient on it. The one exception is Deck of Pain, which keeps the emoji's own shading.
- The icons are made by `npm run icons` (`scripts/build-icons.mjs`, rewritten). `npm run icons -- --preview sheet.png` draws a contact sheet at phone size, desktop size and big.

### 4. Every icon and where its art came from

| Icon | Art from | License |
|---|---|---|
| Quicksilver | `thumbnails/quicksilver/quicksilver.png` (moved into its folder). Same trace as before: **the path is byte-for-byte the same as Run 15's**. Only the gradient is new. | yours |
| Somniferum | pod: `thumbnails/somniferum/somniferum.png` (same trace as before). Brushes: `thumbnails/somniferum/Weathered Wooden Detail Paintbrush.png`, traced. Two copies cross in an X behind the pod, bristles out at the bottom corners and handles up behind the crown. | yours |
| Methadone Motel | `thumbnails/methadonemotel/methadoneMotel.png`, the pill logo traced with its stamped square and M as cutouts | yours |
| Future Primitive | `thumbnails/futurePrimitive/FPlogo.png` (the "FP" letters are gone) | yours |
| Astral Pair | `thumbnails/astralpair/logo.svg` (pear and crescent moon). Its line was drawn a little bolder (7 → 9.5) so it holds up small. | yours |
| Geocentrology | the Noto Emoji ☸ wheel as before, **with the solid square removed**, so the background is clear | SIL OFL 1.1 |
| Cooter | `thumbnails/cooter/Futuristic Turtle Clock Emblem.png` (its white is the gold, its black lines are cutouts) | yours |
| digiSHROOMS | `thumbnails/digiShrooms/Ethereum Mushroom Silhouette.png` | yours |
| digiBUDS | `thumbnails/digiBuds/Cannabis Bud with Ethereum Cutout.png`. That PNG has a grey checkerboard painted into it (it isn't really see-through), so only its black is traced. | yours |
| Deck of Pain | the real 💪 from **Noto Color Emoji**: googlefonts/noto-emoji `2D/svg/emoji_u1f4aa.svg` (GitHub, commit 9411589). Its 3 colours became golds: the main yellow takes the shared gradient, the mid shade `#d9a248`, the dark shade `#9c6a2b`. All its shading is kept. Source saved at `src/store/icons/source/noto-emoji-u1f4aa.svg`. | **Apache 2.0**, saved at `licenses/noto-emoji-svg-Apache-2.0.txt` (the `2D/svg/LICENSE` notice and the full Apache text) |
| Limbo Message | unchanged ghost, plus the gradient | yours |
| Billshed | same hexagon, with the **B 28% bigger** (Noto Sans Bold, size 36 → 46). It's still centred, with a clean margin. | B: SIL OFL 1.1 |
| Pretty | coins and the ETH on top are gone. Now a **big pixel bot** (antenna, head with square eyes and mouth, ears, body, arms, legs) with an **ETH diamond cut out of his chest** | yours |
| WojakStats | `thumbnails/wojakstats/wojak.png` (white face, line work cut out) | yours |
| MYNYM | `thumbnails/mynym/icon.png` (only the white eye. The purple tile is dropped.) | yours |
| Media | a **gold play button**: a rounded triangle inside a ring. It keeps its SOON badge. | yours |

Phosphor and Tabler aren't used by any icon now, so I removed `licenses/phosphor-icons-MIT.txt`, `licenses/tabler-icons-MIT.txt` and the saved Tabler SVG. `@phosphor-icons/core` is still listed in package.json as a dev dependency, but nothing uses it. You can remove it if you like. `licenses/README.md` is rewritten to match.

### 5. Card pictures

| Item | Picture | Source |
|---|---|---|
| Quicksilver | cover (unchanged) | `/Users/pat/projects/quicksilver/site/art/cover.png` |
| Somniferum | cover (unchanged), same blurb | `/Users/pat/projects/somniferum/site/art/cover.png` |
| Methadone Motel | **new cover**, 800×1200 JPEG, 202 KB | `thumbnails/methadonemotel/methadonemotelcover.png` (1024×1536). The blurb is unchanged, word for word. |
| Future Primitive | **new cover**, 800×1200 JPEG, 285 KB | `thumbnails/futurePrimitive/cover.png` (1024×1536). **The blurb is empty.** It keeps its SOON badge and SOON tag. |
| Everything else | the icon panel, now with its new icon (Media included) | above |

Covers use the same Run 16 recipe (`scripts/build-covers.mjs`): 2:3, Lanczos resize, a light sharpen, mozjpeg q80. Both sources were already exactly 2:3, so nothing was cropped. A coming-soon book now shows its cover too (`src/store/cards.js`). The Media tile gets its icon through `iconFor()` in `cards.js`.

### 6. Checks

- `npm run icons`, `npm run build`, `npm run home`: all exit 0, with no warnings or errors.
- **home.html is 4.10 MB** (was 3.38 MB, because of the two new covers). Nothing in it loads from another site: no `src`, `href` or `url()` points to http(s). The 16 icons, 4 covers and the QR code are all packed in.
- I had React render the store and all 16 info cards in Node (no browser). There are 16 tiles, every one has a gold icon, and no letter tiles are left. There's no X on any card, and every card has "← Store". Quicksilver, Somniferum, Methadone Motel and Future Primitive show covers. The other 12 show icon panels. Blurb paragraphs: Quicksilver 2, Somniferum 1, Methadone Motel 3, Future Primitive 0. SOON shows on Future Primitive, Cooter, Pretty, MYNYM and Media.
- I drew every icon to PNG with sharp at 58px and 72px (the phone and desktop tile sizes) and big, and looked at each one. They all read small, and the gradient shows on all of them. I deleted those check PNGs afterwards.
- **thumbnails/**: all 16 art files are byte-for-byte the same as when I started (checked by checksum), with the same names, sizes and dates. Nothing was added, moved or renamed. The only change is the timestamp on `thumbnails/.DS_Store` (10:12 → 10:26). That's Finder's own folder-view file, which Finder rewrites itself. Nothing in this run writes to it.
- Nothing I started is still running. The one Vite instance used for the React check was closed.

### 7. Weak spots / to know

- **Somniferum** is still the hardest one. A real paintbrush is about 50 times longer than it is thick, so it disappears at icon size. The brushes are drawn 3.2× fatter across (length and outline kept), and there's a thin gap where the metal ferrule meets the handle. The gap's spot is found from the ferrule's grey colour. That gap is what makes them read as brushes, not spikes. At 58px it reads as a pod over a crossed X of brushes, but the brush detail is fine. The knobs are at the top of that section of `build-icons.mjs` (`LENGTH`, `THICK`, `ANGLE`, `BRUSH_CUTS`).
- **Future Primitive**: the FP logo is about 3 times wider than it is tall, so in a square tile it's a short band. It reads as the logo, but it's the smallest icon.
- **Cooter**: at 58px the clock hands and ticks are tiny, but the turtle and the clock ring read.
- Every file in the request was found. Nothing was missing.
- **Nothing was committed or pushed.**

## Run 16: info cards (local only, not pushed) (2026-11-25)

### 1. Model

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code. No browser of any kind. No Vercel commands. Checked with `npm run build` and `npm run home` only (both pass, exit 0, no errors or warnings). I also had React render the store and every info card to plain HTML in Node (no browser) to catch render errors. **Nothing was committed or pushed.** No password prompt or keychain popup appeared, and git config wasn't touched. The portal wasn't touched.

### 2. What changed, file by file

| File | Change |
|---|---|
| `src/store/InfoCard.jsx` | **New.** The info card: picture, section label, title, blurb, gold button (or SOON tag), "← Store", X, Esc, keeping Tab inside the card, focus handling, and the open and close animation. |
| `src/store/tile.jsx` | **New.** The tile art, moved out of AppIcon so the card can use it too: `TileFace` (the small square icon) and `CardArt` (the card's 2:3 picture: the cover, or the gold icon panel). |
| `src/store/AppIcon.jsx` | Rewritten and much smaller. Each tile is now a plain `<button>` that opens its card. **All hover and tap preview cards are gone**, along with the "tap once to preview, tap again to open" logic and the code that kept cards on screen. |
| `src/store/Store.jsx` | Keeps track of the open card and adds the history step (Back or a phone back swipe closes the card). The panel and footer are inert while a card is open, and focus goes back to the tile when it closes. |
| `src/store/store.css` | All the `.app-tip` / book-card CSS is gone. Tiles get their lift and glow on hover only on desktops (`hover: hover`), plus on keyboard focus. New info card styles. The panel and footer fade out under the card. **Wallet address fix** (see 6). New knobs at the top: `--card-max-h` (620px desktop, 760px phones), `--card-art-share`, `--card-glyph`. |
| `scripts/build-covers.mjs` | **New** (`npm run covers`). Re-exports both covers at **800×1200** (lanczos resize, light sharpen, mozjpeg q80): Quicksilver 179 KB, Somniferum 152 KB (were 400×600). `npm run icons` calls it, so that still makes everything. |
| `scripts/build-icons.mjs` | Its cover section now just calls `build-covers.mjs`. No icon code changed, and I didn't re-run it, so **every icon, Quicksilver's included, is byte-for-byte the same**. |
| `src/store/covers/*.jpg` | The two sharper covers. |
| `package.json` | Added the `covers` script. |
| `src/data/books.js`, `src/data/sites.js` | Comments only (they described hover cards). **No blurb text changed.** |

### 3. How the open and close animation works

It's one 450 ms move, `cubic-bezier(0.32, 0.72, 0, 1)` (eased, no bounce), run with the Web Animations API. **Only transform and opacity animate.** The header doesn't move.

- **The card's spot:** fixed where the store panel is, with the same left edge, width and top (10px from the top if the page is scrolled). Its height is `min(--card-max-h, the room left on screen − 14px)`. The page behind is locked from scrolling, and a stand-in margin replaces the scrollbar so nothing shifts sideways.
- **The icon grows:** a stand-in picture (the "flyer") sits on top of everything. It starts shrunk exactly onto the tapped icon (same centre, uniform scale) and grows to the picture's place in the card. On the way, a copy of the square icon on it fades out while the 2:3 picture fades in. Once it lands, the real picture shows and the flyer hides. A stand-in is used because the real picture sits inside a scrolling box, which would clip it while it moves. The tile's own icon stays hidden while its card is open, so the icon looks like it left the grid.
- **The panel turns into the card:** the card's glass ("shell") starts stretched over the visible part of the store panel and settles to the card's size, fading in. At the same time the real panel and footer fade out.
- **The words and buttons** fade up 10px, starting about 110 ms in.
- **Closing** (← Store, X, Esc, or Back): the same move backwards. The picture shrinks back into the tile (and the square icon fades back in), the glass stretches back over the panel as it fades, and the panel fades back in. If you close while the card is still opening, the move simply turns around.
- **The gold button** opens the site in a new tab, and the card is gone at once (no animation). Its history step is taken back off too, so Back still behaves.
- **History:** opening adds a history step (same address, so the portal's `#store` routing doesn't notice). Back pops it and closes the card. Closing with a button takes the step back off quietly, so it never closes twice.
- **Keyboard:** focus goes to the card when it opens. Tab and Shift+Tab go round ← Store, X and the gold button. Esc closes it, and focus goes back to the tile.
- **Reduce motion:** a plain 160 ms fade in and out. No flying or stretching.

### 4. What each card shows

Every picture is 2:3, with 16px corners and a fine gold edge. Desktop: picture on the left, then the label, title (Noto Serif Display, gold), blurb and gold button on the right. Phones (any card under 600px wide): picture on top, sized so the title still shows, then the words, scrolling inside the card, with the button pinned at the bottom. "Icon panel" means the item's gold icon (or its gold letters), big and centred on a 2:3 panel of the same dark binary tile, in the tile's own colours.

| Item | Label | Picture | Blurb (word for word, from) | Button |
|---|---|---|---|---|
| Quicksilver | Book | cover, from `quicksilver/site/art/cover.png`, 800×1200 | `src/data/books.js` (unchanged) | Read Quicksilver ↗ |
| Somniferum | Book | cover, from `somniferum/site/art/cover.png`, 800×1200 | `src/data/books.js` (unchanged) | Read Somniferum ↗ |
| Methadone Motel | Book | icon panel (gold pill), since no cover exists | `src/data/books.js` (unchanged, 3 paragraphs) | Read Methadone Motel ↗ |
| Future Primitive | Book | icon panel (gold FP) | **none** (see 5) | SOON |
| Astral Pair | Astrology | icon panel | `previews.generated.json` | Open Astral Pair ↗ |
| Geocentrology | Astrology | icon panel | `sites.js` | Open Geocentrology ↗ |
| Cooter | Game | icon panel | `sites.js` | SOON |
| digiSHROOMS | Game | icon panel | `previews.generated.json` | Play digiSHROOMS ↗ |
| digiBUDS | Game | icon panel | `previews.generated.json` | Play digiBUDS ↗ |
| Deck of Pain | Game | icon panel | `sites.js` | Play Deck of Pain ↗ |
| Limbo Message | App | icon panel | `previews.generated.json` | Open Limbo Message ↗ |
| Billshed | App | icon panel | `previews.generated.json` | Open Billshed ↗ |
| Pretty | App | icon panel | `sites.js` | SOON |
| WojakStats | App | icon panel | `sites.js` | Open WojakStats ↗ |
| MYNYM | App | icon panel | `sites.js` | SOON |
| Media | Media | icon panel (gold M) | the store's existing placeholder line, "Something is taking shape on the other side." | SOON |

SOON cards open normally. The gold SOON tag takes the button's place.

### 5. Future Primitive

`/Users/pat/projects/FuturePrimitive/` exists, but it has **no back cover, pitch or blurb file**. I searched file names for back cover, pitch, blurb, synopsis, logline and jacket, and searched the text for "back cover", "blurb", "elevator pitch" and "logline". The nearest thing is **`FUTURE_PRIMITIVE_SYNOPSIS.md`**, a 1,701-word series synopsis. That isn't a blurb, and using it would have meant picking an excerpt, so **its card shows no blurb**. I didn't write one. Its opening section, up to the first `---`, could go in word for word if you want it.

### 6. Wallet fix

The 0x address is now always one line (`white-space: nowrap`, no more `word-break`). Its monospace size works out to `min(11.5px, (min(330px, 100vw − 32px) − 64px) ÷ 25.6)`. The 42 characters are 25.2em wide, and the room is the card width minus its padding and the box's padding, with 4px to spare. That's about **10.4px on every screen 362px and wider**, phones included (it was 11.5px and wrapped). It's smaller only below that: 8.75px at 320px. The whole address always shows. Nothing else in the wallet card changed.

### 7. Checks

- `npm run build`: exit 0, no warnings. `npm run home`: exit 0, no warnings. home.html is **3.38 MB** (was 3.06 MB, because the covers are now 800×1200). No `src`, `href` or `url()` in it points to another site. All art is packed in, and site links only open when clicked.
- Rendered the store (16 tiles) and all 15 site cards with React in Node: no errors. Each card had the right picture type, button text, SOON tag and blurb paragraphs (table in 4).
- **1440×900 desktop** (worked out from the CSS): header ≈ 58px, so the card starts at 58px. Height = min(620, 900 − 58 − 14) = 620, ending at 678px (well inside even a ~790px tall browser window). Width is 820. Picture = min(620 − 84, (820 − 56) × 0.46 × 1.5) = 527 tall × 351 wide. The text column is 379px. The page doesn't scroll (the card is fixed and the page behind is locked). Methadone Motel's 3 paragraphs come to about 510px of text column (≤ 536 available), so they fit. Quicksilver's and Somniferum's fit with room to spare.
- **375px phone** (worst case: Safari with both toolbars, ~553px tall): the card starts at ~61px and is 478px tall and 351px wide. Picture = clamp(150, 478 − 210, …) = 268 × 179. The title ends ~386px down, above the pinned button bar (which starts ~408px down), so the title shows without scrolling. The blurb scrolls inside the card. At 360px wide the card is 336px wide and the button and bar fit. On taller phones the picture grows (up to 760px of card).
- Nothing I started is still running (the check above used Vite in Node with no server port, and closed it). The only node processes running are Adobe's.

### 8. Not done / to know

- I couldn't see it in a browser (rule 1). The motion and layout were worked out from the code and CSS, not watched. Things to look at first: how the 2:3 picture crossfades from the square icon, and the Methadone Motel text column on short desktop windows (it scrolls inside the card there).
- On phones, if you scroll a long blurb down and then close, the flyer starts from where the picture has scrolled to (possibly partly under the bar) before shrinking into the tile.
- If you reload while a card is open, the first Back press does nothing visible (it pops the card's leftover history step).
- The PORTAL button stays clickable with a card open (Tab stays inside the card, but a click still works).
- Future Primitive has no blurb (see 5).

---

## Run 15: store icons and cards (local only, not pushed) (2026-11-25)

### 1. Model

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code. No browser of any kind. No Vercel commands. Checked with `npm run build` and `npm run home` only (both pass, exit 0, no errors or warnings). I looked at the icons by having sharp draw them to PNG (no browser). **Nothing was committed or pushed.** No password prompt or keychain popup appeared, and git config wasn't touched.

### 2. Icons

Every icon is now one solid gold shape (`#ffd27a`, the store's `--gold`) on the same dark binary tile the letter icons use. They're SVGs in `src/store/icons/`, made by the new `npm run icons` (`scripts/build-icons.mjs`). License files are in `licenses/`, and `licenses/README.md` has the full list.

| App | Icon | Art from | License |
|---|---|---|---|
| Quicksilver | hornet | traced from `thumbnails/quicksilver.png` with potrace (5× upscale, specks dropped) | your art |
| Somniferum | poppy pod over crossed paintbrushes | pod traced from `thumbnails/somniferum.png`, stood upright (crown on top, stem down), holes and specks filled into one silhouette. Brushes: Phosphor "PaintBrush" fill | pod: yours. Brushes: MIT |
| Methadone Motel | pill with a stamped M in a square | hand-drawn SVG, plain blocky M | yours |
| Limbo Message | ghost: round top, two oval eyes, four tabs | hand-drawn SVG | yours |
| Billshed | hexagon with the B cut out | hand-drawn hexagon. The B is Noto Sans Bold's B | B: OFL 1.1 |
| Astral Pair, Geocentrology, Cooter, digiSHROOMS, Deck of Pain | 🍐 ☸ 🐢 🍄 💪 | Noto Emoji monochrome (weight 600, @fontsource/noto-emoji 5.3.2), outlines pulled with opentype.js | OFL 1.1 |
| digiBUDS | cannabis leaf | **Tabler Icons "cannabis" filled** (see below) | MIT |
| Pretty | 3 coins, ETH diamond, pixel bot | hand-drawn SVG | yours |
| WojakStats (new) | Phosphor "ChartLineUp" fill | @phosphor-icons/core 2.1.1 | MIT |
| MYNYM (new) | Phosphor "Detective" fill | same | MIT |
| Future Primitive (new) | gold "FP" letter tile | the store's own letter style | yours |

Media, and the Soon badges on Cooter and Pretty, are unchanged.

Things to know:

- **digiBUDS:** Phosphor has **no Cannabis icon** in any published release. I checked @phosphor-icons/core 2.1.1 (the latest), react 2.1.10, vue 2.2.1 and web 2.1.2. I used Tabler Icons' filled "cannabis" instead (also MIT). Its source is kept at `src/store/icons/source/`.
- **Somniferum:** Phosphor's PaintBrush is short and stout, with a big head and a hollow handle. Crossed small, it kept reading as leaves or bells. To make it read as brushes, I drew them longer and slimmer (2.3×) and filled in the hollow handle. They cross behind the lower pod like crossbones: bristles out at the bottom corners, handle tips up by the crown. The pod has no face. It reads as a pod with an X at icon size, but the brushes are the weakest part. The knobs are at the top of that section of `scripts/build-icons.mjs` if you want it changed.
- The Noto Emoji ☸ comes inside a solid square (that's how the font draws it), so the Geocentrology icon is a gold square with the wheel cut out.
- The old photo icons (`public/cards/quicksilver.jpg`, `somniferum.jpg`, `astralpair.png`) aren't used anymore, so I deleted them. They were still being packed into home.html. `npm run cards` now skips pictures for any site that has a gold icon. The files are still in git history.

### 3. Store changes

- Titles: **Quicksilver**, **Somniferum** and **Astral Pair**, under the icons and in the cards.
- Every card's link now shows the title and ↗ (for example "Quicksilver ↗") instead of the domain, in normal case. Links go to the same sites as before. On a phone, once a tap has opened a card, tapping the card opens the site too.
- Books: **Future Primitive** added after Methadone Motel, with a Soon badge, no link and no blurb (I didn't write one for a book).
- Apps: **WojakStats** → https://www.wojakstats.xyz/. The backup line with https://wojak-phi.vercel.app/ is commented out right under it in `sites.js`, with a note that it's the fallback if the domain lapses. Blurb: "Live stats for the WOJAK token: price, market cap, holders and charts."
- Apps: **MYNYM**: Soon badge, no link (see 6). Blurb: "A private messenger. Chat under a made-up name instead of your phone number."
- Phones: the gap between icons went from 10px to 4px, so four books (and four games) fit in one row on phones 375px and wider.

### 4. Book cards

The cover is on the left and the blurb on the right, then the title link. The card is 470px wide on desktop and never wider than the screen minus 20px. It opens below the icon. If there's no room there, it opens above. If neither side has room, it uses the roomier side and scrolls. It shifts sideways near the left and right edges. It uses the same slow fade and lift. On a phone it opens on tap. Covers are saved in `src/store/covers/` (400×600 JPEG, about 45 KB each) and packed into the build. Nothing loads from the book sites.

| Book | Cover | Blurb (word for word) |
|---|---|---|
| Quicksilver | `/Users/pat/projects/quicksilver/site/art/cover.png` | `quicksilver/site/index.html` back cover page. It matches `quicksilver/story/back-cover.md` exactly. |
| Somniferum | `/Users/pat/projects/somniferum/site/art/cover.png` | `somniferum/story/back-cover.md` (## Blurb). It matches `somniferum/site/index.html` exactly. |
| Methadone Motel | **not found**: no local folder, and the live site has only the pill logo and game sprites | from the live site's landing page (https://methadone-motel.vercel.app). It sits in front of the access gate, so it was readable. The card shows the title, the blurb and the link, with no picture. |

There's no folder named LookingGlass anywhere under /Users/pat/projects. Quicksilver's files are in `/Users/pat/projects/quicksilver`. The blurbs were copied by script from those files, not retyped. They're in `src/data/books.js`, with the source noted on each.

### 5. Footer wallet

The footer now says **binarydrool.eth**, in the same style as before. Clicking it opens a small card in the store style with the name, the address `0x538384891ef5Cb8ce9CA7cC045D7829aCbFC9360`, a Copy button, a QR code of `ethereum:0x538384891ef5Cb8ce9CA7cC045D7829aCbFC9360` (made at build time by `qrcode`, MIT; I decoded it with jsQR and it reads back exactly), an amount box (blank) and Send.

- **Send, with a browser wallet:** asks it to connect, switches to Ethereum mainnet if needed, then sends the amount typed in ETH. If the box is still blank after connecting, it asks for an amount.
- **Send, with no browser wallet:** opens the `ethereum:` link (with `@1?value=` in wei if an amount was typed) for a phone wallet app.
- No WalletConnect, and no wallet libraries.
- Closes with Esc, the X, or a click outside.
- It's all in `src/store/Wallet.jsx`.

### 6. Link and ENS checks (plain fetches, 2026-11-25)

- **https://www.wojakstats.xyz/**: **loads** (200, "WOJAK Stats"). The backup https://wojak-phi.vercel.app/ loads too and serves the same page.
- **https://mynym.app**: **does not load** (404 `DEPLOYMENT_NOT_FOUND` from Vercel). So MYNYM has a **Soon badge and no link**. When the site is live, delete `comingSoon: true` from its line in `sites.js`.
- **ENS:** `binarydrool.eth` → `0x538384891ef5Cb8ce9CA7cC045D7829aCbFC9360` (api.ensideas.com). It **matches** your address exactly.

### 7. Checks

- `npm run build` and `npm run home` both pass, exit 0, no warnings. home.html is **3.06 MB** (was 3.54 MB, because the old photo icons are gone). It contains all 14 icon SVGs, both covers, the QR code, the blurbs and the wallet. No `src` or `href` points to another site.
- **Desktop, one screen:** worked out from the CSS sizes (no browser). The groups still wrap into 3 rows, the same as before: Books+Astrology / Games / Apps+Media. The footer's height is unchanged.
- **Phone:** Books and Games each fit in one row at 375px and up. Apps (now 6) wrap to 4+2. Book cards fit the screen width.
- Nothing I started is still running. The portal, its 30 fps cap and auto quality weren't touched.

### 8. Not done / to know

- No Phosphor Cannabis exists, so digiBUDS uses Tabler's (see 2).
- No Methadone Motel front cover anywhere, so its card has no picture.
- The Somniferum brushes are stretched Phosphor brushes, not Phosphor's exact proportions (see 2).
- I couldn't see the store in a browser (rule 1). The layout was checked by working out sizes from the CSS, and the icons by sharp renders.
- `thumbnails/` is still untracked in git. `npm run icons` needs it to remake the traced icons. The finished icons are saved, so the site builds without it.
- New dev dependencies: potrace (GPL 2.0, build tool only, output is your art), opentype.js, @phosphor-icons/core, @fontsource/noto-emoji, qrcode, sharp. Nothing new ships in the site except the SVGs, covers and the small Wallet component.
- **Nothing was committed or pushed.**

## Run 14: tagline tweak (2026-11-24; pushed)

### 1. Model

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code. No browser of any kind. No Vercel commands. Checked with `npm run build` and `npm run home` only (both pass, exit 0, no errors or warnings). Nothing was left running.

### 2. What changed

- **Tagline** now reads **Everything *beyond* UNKNOWN**. The word "the" is gone. "beyond" (gold italic) and "UNKNOWN" (bold monospace, smaller) look exactly as before, with one normal space between words.
- **Hidden screen reader heading** now says "Binary Drool: everything beyond unknown" to match.
- Only file changed: `src/store/Store.jsx`. `store.css` didn't need any spacing change.

### 3. Push

Pushed to `binarydrool/binarydrool` `main` (commit `911d4d1`) with `git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push`, using gh's existing login. Nothing was written to the keychain, no password prompt or keychain popup appeared, and git config wasn't changed. This SUMMARY update was pushed the same way.

## Run 13: store tagline (2026-11-24; pushed)

### 1. Model

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code. No browser of any kind. No Vercel commands. Checked with `npm run build` and `npm run home` only (both pass, exit 0, no errors or warnings). Nothing was left running.

### 2. What changed

- **Tagline** is now **Everything *beyond* the UNKNOWN** (was "Everything beyond the gate"). "beyond" is untouched (gold italic). The title BINARY DROOL is untouched. The hidden page heading, which repeats the tagline for screen readers, now says "everything beyond the unknown" to match.
- **"unknown"** is bold small caps in a terminal monospace. Noto Sans Mono has no real small-caps glyphs (its only features are `ccmp dnom frac locl numr`), so the word uses the bold *capitals* at 0.82em with 0.04em tracking, which gives small-cap height and keeps the strokes fully bold. The browser's fake small caps would thin them, so `font-synthesis: none` stops the browser from faking bold or small caps. It sits on the line's normal baseline with `line-height: 1`, so the line doesn't get taller. It's the same color as the rest of the line (`--ink-dim`), so "beyond" stays the only gold word. The HTML text is still lowercase "unknown".
- **Font:** Noto Sans Mono **Bold (700)**, from `@fontsource/noto-sans-mono` (already installed). It's trimmed by the existing font step to just **U N K O W**: `src/assets/fonts/tagline-0.woff2`, 992 bytes, under its own family name `Noto Sans Mono Tagline` so it can't affect other mono text. To support this, `src/portal/fonts.js` entries can now carry a `text` field, and `scripts/build-fonts.mjs` trims to those letters too. Every other font file came out byte-identical. `fonts.generated.css` only gained the new rule and a new input hash.
- Files: `src/store/Store.jsx`, `src/store/store.css` (new `.brand-unknown` rule), `src/portal/fonts.js`, `scripts/build-fonts.mjs`, `src/portal/fonts.generated.css`, `src/assets/fonts/tagline-0.woff2`.

### 3. Phone width

I measured the text with the real font files (HarfBuzz, no browser). The tagline is 188px wide on desktop (13px) and 166px on phones (11.5px, under the name). Next to the Portal button, the phone header has room for it at **360px wide and up** (most phones today). On a 320px screen (first-generation iPhone SE) the line is about 18px too long and ends in "…", using the ellipsis the header already had. The old tagline just fit there.

### 4. Push

Pushed to `binarydrool/binarydrool` `main` with `git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push`, using gh's existing login. Nothing was written to the keychain, no password prompt or keychain popup appeared, and git config wasn't changed.

## Run 12: GitHub push (2026-11-24, three attempts; pushed)

### 1. Model

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code, for all three attempts. No browser of any kind. No Vercel commands. Nothing was left running.

### 2. Status: PUSHED (third attempt)

**Third attempt (same day, same model):** the repo is created, `main` is pushed, and nothing was written to the keychain.

- **Repo:** https://github.com/binarydrool/binarydrool
- **Visibility:** PRIVATE
- **Default branch:** `main`. Local `main` tracks `origin/main`.

What I ran, in order:

1. `gh repo create binarydrool --private --source . --remote origin`: created the repo and added `origin`. Nothing was pushed in this step.
2. `git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push -u origin main`: pushed `main` (`* [new branch] main -> main`). The empty helper switched off git's `osxkeychain` helper for this one command, so git used gh's existing login and saved nothing.
3. `gh repo view binarydrool --json url,visibility,defaultBranchRef`: returned `{"defaultBranchRef":{"name":"main"},"url":"https://github.com/binarydrool/binarydrool","visibility":"PRIVATE"}`.
4. `git config --global --list` and `git config --local --list`: neither has a credential helper. `--global` still holds only `user.*` and the git-lfs filters. `--local` holds the `core.*` defaults plus `remote.origin.*` and `branch.main.*`, which steps 1 and 2 added. The only credential helper anywhere is still the system default `osxkeychain` (from `/Library/Developer/CommandLineTools/usr/share/git-core/gitconfig`), and it was switched off for every push.

**Keychain:** gh read its own login, which it already had saved. Rule 1 allows that. Nothing was written or added to the keychain. I didn't run `gh auth login` or `gh auth setup-git`, and no password prompt or keychain popup appeared. This SUMMARY update was committed and pushed with the same command from step 2.

Earlier attempts: the first one stopped at the keychain. The second one stopped before step 1, because the rules then said never to read the keychain, and gh's token is stored there.

Note: `binarydrool/binarydrool` used to redirect to `geocentrology`, which GitHub kept after a rename. The new repo now takes that name, so old `binarydrool/binarydrool` links open this repo. The geocentrology repo itself wasn't touched.

### 3. What I checked

- **`.gitignore`**: already covered `node_modules`, `dist`, `dist-home`, `home.html`, `.cache`, `.DS_Store` and `*.log`. **Added `.env`, `.env.*` and `.vercel`** (commit `24ee569`). Checked with `git check-ignore`.
- **Secrets**: all 64 tracked files, and every file and commit in the history (11 commits), are free of `.env` files, keys and tokens. I searched file names and contents for API keys, secrets, passwords, private keys and GitHub/AWS/Slack/OpenAI token patterns. Nothing turned up.
- **Everything a fresh copy needs is committed**: the source art (`src/assets/portal-desktop.jpg`, `portal-phone.jpg`), the cutout and clean plates (`figure-*.png`, `clean-*.jpg`, `.cutout-stamp`), the trimmed fonts (`src/assets/fonts/*.woff2`), `src/portal/fonts.generated.css`, `src/data/previews.generated.json` and the card pictures (`public/cards/astralpair.png`, `quicksilver.jpg`, `somniferum.jpg`).
- **The prep step on a server**: both prep scripts are plain Node (`subset-font`, `jpeg-js`, `pngjs`). They don't need native tools, a browser or the network. Both skip their work by checking file *contents*, not dates: the fonts compare a hash stored in `fonts.generated.css`, and the cutout compares `.cutout-stamp`. So a fresh clone prints `fonts: up to date` and `cutout: up to date` and changes nothing. No change was needed.

### 4. Fresh build test

I cloned the repo into a temporary folder outside the project, then ran `npm ci` (109 packages) and `npm run build`. **Exit 0, no errors, no warnings.** Both prep steps skipped, and `git status` in the clone stayed clean afterwards. The built JS matched the local build byte for byte. The desktop and phone pictures are identical files, so Vite ships only one copy (named `*-phone`). The local build does the same, so that's expected. Nothing needed fixing. The temporary folder is deleted.

### 5. Vercel settings for the import

| Setting | Value |
|---|---|
| Framework preset | **Vite** |
| Build command | `npm run build` (the default) |
| Output directory | `dist` (the default) |
| Install command | `npm ci` (the default; `package-lock.json` is committed) |
| Root directory | `./` |
| Node.js version | 22.x or 24.x (Vite 8 needs 20.19+ or 22.12+; tested here on 24.21) |
| Environment variables | none |

## Run 11 (2026-11-24)

### 1. Model

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code. No browser of any kind. Checked with `npm run build` and `npm run home` only (both pass, exit 0, no errors or warnings). Nothing was left running.

### 2. What changed, file by file

- `src/portal/portal.config.js`: `SOLO` is gone. The top of the file now has `BLOCK_LOCK_IN` (1.4), `BLOCK_HOLD` (0.4) and `BLOCK_FADE_OUT` (0.4), which add up to `BLOCK_END` (2.2). `darkness`, `line`, `open` and `pillars` are timed from `BLOCK_END`. `intro.block` is now `start`, `length`, `lockIn`, `hold`, `fadeOut` and `size` (was `startSize`). `solo`, `shrink`, `shrinkCurve` and `calmGlare` are gone. New `intro.gather` (`length` 1.6, `curve` 2.2), `intro.quiet` (0.4) and `intro.arrow` (`length` 0.5). `intro.enter` is gone. `camera.curve` is now 2 (was 2.6). In `orb.words`, ︽ now comes before ENTER. The opening's comments are rewritten.
- `src/portal/layout.js`: `introPlan` is rewritten for the new beats: lock-in, hold, block out, block end, gather, landed, quiet, arrow and end. `cameraZoomAt` holds at full zoom until the block is gone, then pulls back over the rest of the opening. New `orbRingAt` (the ring closing in) and `blockScale` (a fixed size, no shrink). Removed: `blockScaleAt`, `blockCalmAt`, `blockCalmArea`, `calmUv` and `CALM_GLSL`.
- `src/portal/layers/Orb.jsx`: the orb forms in the scene, empty, at its normal size, with its ring closing in on the gather curve. It now sends two cues from the 3D clock: `onBlockOut` on the frame the line fires (that's when the block starts fading out) and `onArrive` at landing + quiet (the arrow comes, and the orb can be clicked). The block is drawn at a fixed screen size until the arrow comes.
- `src/portal/layers/GatherBits.jsx`: the bits now land at random spots inside the orb's glow, not on the block's digits. They melt in with the existing flare and follow the orb's size as it forms. Same count (96), still one draw call.
- `src/portal/OrbLabel.jsx`: the opening has phases: block, then block out (the orb is left empty), then arrow. The loop starts on the arrow, and so do Back from the store and reduced motion. The block fades out over exactly `fadeOut`.
- `src/portal/Portal.jsx`: the words' timeline now has `blockOut`, `arrowIn` and a fallback after the arrow. The cue fields are now `blockOut`/`onBlockOut` and `arrived`/`onArrive` (were `landed`/`onLand`). Camera comment updated.
- `src/portal/layers/Scene.jsx`, `GateSky.jsx`: the glare hold-down is removed (its uniforms, its shader code and its per-frame updates).
- `src/portal/portal.css`: comment only.
- `src/portal/fonts.generated.css`: regenerated by the font step. Only the order of its rules changed, because the word order changed. The font files themselves are unchanged.
- `PORTAL_GUIDE.md`: the opening in four parts, the new table, the block's three numbers, the quiet beat, the arrow cue, the new loop, and the cheat-sheet rows.

### 3. The opening timeline (speed 1, about 5.3 s)

| Beat | Start → end (s) | What happens |
|---|---|---|
| block appears | 0.0 → 0.4 | on black, it fades in at the orb's spot, 3 orb widths wide. The camera is still, zoomed in |
| lock-in | 0.35 → 1.4 | every bit flips, then they lock in one by one (`BLOCK_LOCK_IN`) |
| hold | 1.4 → 1.8 | fully locked and still, so it reads (`BLOCK_HOLD`) |
| block fade out | 1.8 → 2.2 | it fades out completely (`BLOCK_FADE_OUT`) |
| line | 2.2 → 2.7 | fires up and down the moment the block is gone |
| camera | 2.2 → 5.3 | holds at 2.4× until 2.2, then one eased pull back (about 2.29× at 2.8, 1.78× at 3.5, 1.13× at 4.4) |
| darkness | 2.2 → 3.2 | specks and light rays come up |
| open | 2.4 → 4.4 | the gate opens; its edges come in at about 3.6 to 4.3 |
| pillars | 2.45 → 3.15 | the columns rain in |
| gather | 2.8 → 4.4 | the bits fly in and the empty orb forms from them, its ring closing in, on one curve |
| quiet | 4.4 → 4.8 | the orb is formed and empty |
| arrow | 4.8 → 5.3 | ︽ fades in; the orb is clickable from 4.8 |
| ENTER | about 8.2 | after the arrow's normal stay (2 + 0.9 s) |

The loop: ︽ → ENTER → 𒆭 → प्रविश → 进入 → כניסה → 𐡏𐡅𐡋 → நுழைக → ادخل → ︽.

### 4. Calls I made on my own

- **I retired the glare hold-down completely.** It only dimmed the gate's light behind the big block while the gate opened. Now the block is gone before the line fires, the orb is empty while the gate opens, and the arrow comes after the gate is fully open. That's the same light the loop has always run on without a hold-down. So nothing needed it, and removing it also drops a little shader work.
- **The block's three times are plain numbers at the top of the config** (like `SOLO` was), and `intro.block` reads them. The later beats are written as `BLOCK_END + …`, so changing the hold or the fade-out moves the rest of the opening with it. I also gave the lock-in its own number (it was a fixed "0.4 s before the solo ends").
- **The opening is counted as ending when the arrow is fully in (5.3 s).** ENTER then comes after the arrow's normal stay in the loop (about 2.9 s), not straight after it. "Arrow, then ENTER, then the loop" reads that way, and it keeps ENTER from flashing by.
- **Both the block fade-out and the arrow are cued from the 3D clock**, not from HTML timers. So the line fires on the exact frame the block finishes fading, and the arrow can't drift from the last bit's landing. Only the scramble and lock-in still run on HTML timers, as before.
- **The orb now forms in the scene** (it follows the camera like the gate does), not at a fixed screen size. Its ring starts 35% wider and closes in on the gather curve, and the camera's pull back adds to that closing. The block, while it shows, is still drawn at a fixed screen size.
- **The bits land in a disc inside the orb's glow** (out to 40% of its width), still 96 of them, with random 0s and 1s. Bits landing on the left half mostly come from the left pillars. Their size where they land is 15% of the orb.
- **`camera.curve` went from 2.6 to 2.** The pull back now has about 3.1 s rather than 4.5 s, and at 2.6 it would barely move for the first half-second after the line. At 2 it visibly starts with the line.
- **The block's fade-out uses the normal word-out animation** (a fade with a slight blur and grow), timed to `fadeOut`. It ends at fully transparent.
- Old configs still load: `block.startSize` is read if `size` is missing, and `gather.length` falls back to 1.6.

### 5. Broken or unfinished

- Nothing known broken. As always, it's checked only by building (no browser), so the look is untested on screen.
- The lock-in runs on HTML timers but the fade-out runs on the 3D clock. They can differ by the one frame it takes the words to mount, so the still hold could be a frame or two shorter than 0.4 s. You shouldn't be able to see it.
- With nothing held down behind it, the forming orb's extra glow (`uBloom`) now sits on the gate's full light. If the middle looks too white while it forms, the orb's `bloom` factor in `Orb.jsx` (0.9) is the place to lower it.

### 6. Look at first

1. The first 2.2 s: the block alone on black, the camera still, fully locked by 1.4, still until 1.8, fully gone at 2.2. Does the line fire right as it vanishes, with the zoom starting at the same moment?
2. 2.8 to 4.4: do the bits read as building the orb (melting into its glow), with the orb empty and done exactly as the gate finishes opening?
3. The quiet beat (4.4 to 4.8), then the arrow fading in. Tune with `intro.quiet` and `intro.arrow.length`. Then check that ENTER follows the arrow every time round the loop, and after Back from the store.

---


## Run 10 (2026-11-24)

### 1. Model

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code. No browser of any kind. Checked with `npm run build` and `npm run home` only (both pass, exit 0, no errors or warnings). Nothing was left running.

### 2. What changed, file by file

- `src/portal/portal.config.js`: new `SOLO` (1.8) at the top of the file: how long the block plays by itself. `intro.block.hold` is now `block.solo` (it reads `SOLO`), and `darkness`, `line`, `open` and `pillars` are timed from `SOLO`. `open` is now 2.0 s (was 1.05), `pillars` 0.7, `shrink` 1.6, `enter` 0.5 (was 0.8). In `orb.words`, the block has `openingOnly: true` (and lost its `seconds`). New word ︽ after ENTER (`font: 'chinese'`, `size: 3`, `centerInk: true`, `nudge: 0`). New `orb.bufferArrow` (5). New `binaryColumns.cluster` (0.45).
- `src/portal/layout.js`: `introPlan` is rewritten. The block's solo comes first, and the lock-in ends 0.4 s before the solo does. The gather now **ends** at the moment the gate is fully open and starts `shrink` seconds before that (never before the solo ends). The last bit lands, ENTER comes and the gate finishes opening all at the same moment. Comments updated.
- `src/portal/OrbLabel.jsx`: the loop skips `openingOnly` words (`nextInLoop`), so it runs ENTER → ︽ → languages → ENTER. The loop start, Back from the store and reduced motion all land on ENTER. `inkRadius` is now `inkFit`: for `centerInk` words it fits the ring around the ink's own middle and returns a shift. The word is then moved by that shift (CSS `translate` on `.orb-ink`, plus `nudge`), so its ink sits dead center. New `bufferArrow`.
- `src/portal/layers/BinaryColumns.jsx`: new `clusterOf` / `clusterShare`. Columns in all three rows are placed with the cluster warp. The pops' strip now starts at its gate side, and the shader warps each pop's spot the same way (new `uCluster` uniform, same single draw call). The counts are unchanged.
- `src/portal/layers/GatherBits.jsx`: the bits pull off where the clustered columns are. Comments updated: they now fly while the gate opens. Their landing logic is unchanged (it already follows `introPlan`).
- `src/portal/layers/Orb.jsx`, `src/portal/Portal.jsx`: comments only.
- `src/assets/fonts/chinese-0.woff2` (new contents, 804 B: only ︽), `chinese-1.woff2` (new, 1108 B: 进入), `src/portal/fonts.generated.css`: regenerated by the font step.
- `PORTAL_GUIDE.md`: the new opening (table, `SOLO`, `shrink` ending at the gate), the new loop, the up arrow and its knobs, and `cluster`.

### 3. The opening timeline (speed 1, about 4.5 s; was 3.8)

| Beat | Start → end (s) | What happens |
|---|---|---|
| block appears | 0.0 → 0.4 | on black, the block fades in at the orb's spot, 3 orb widths wide |
| block solo | 0.0 → 1.8 | the block plays **by itself**: every bit flips until 0.35, then they lock in one by one. All locked at 1.4, then 0.4 s still and readable |
| darkness | 1.7 → 2.7 | faint specks and light rays come up (nothing visible before about 1.8) |
| line | 1.8 → 2.3 | the thread fires from the block, up and down |
| open | 2.0 → 4.0 | the gate opens around the block; the edges come in at about 3.2–3.9 |
| pillars | 2.05 → 2.75 | the columns rain in, early, so there are bits to pull off them |
| shrink + bits + orb | 2.4 → 4.0 | while the gate opens, the bits fly in, the block shrinks into the orb and the ring closes in, all on one curve. About 25% done at 3.0 and 85% at 3.5 |
| last bit lands = gate fully open | 4.0 | the block turns into ENTER (still cued from that frame in code); clickable from 4.0 |
| ENTER | 4.0 → 4.5 | the block dissolves into ENTER |
| glare hold-down | 1.8 → 4.0 | comes up with the line, fades out on the shrink curve |
| camera | 0.0 → 4.5 | one eased pull back over the whole opening |

The loop after that: ENTER → ︽ → 𒆭 → प्रविश → 进入 → כניסה → 𐡏𐡅𐡋 → நுழைக → ادخل → ENTER.

### 4. Calls I made on my own

- **`SOLO` is a plain number at the top of the config**, and the later beats are written as `SOLO + …`. So one knob moves the whole rest of the opening. That's the only spot in the config that isn't "a number after a colon"; it has its own note.
- **"Total 4 to 4.5 s"**: I counted the ENTER dissolve in it. The last bit lands at 4.0, and ENTER has fully replaced the block at 4.5. `enter.length` went from 0.8 to 0.5 to fit.
- **The gate opens more slowly** (2.0 s, was 1.05) so the 1.6 s gather fits inside it and both finish together. A shorter `open` means a shorter gather: the gather can never start before the solo ends.
- **The lock-in ends 0.4 s before the solo ends** (fixed, no knob), so "fully locked and readable" has a moment of stillness before the line.
- **Darkness starts 0.1 s before the line** (`SOLO - 0.1`), so in practice the solo is pure black. Only a hint of specks shows in that last tenth. Note that the camera's pull back does run during the solo, but on black it can't be seen, and the block's size doesn't follow the camera.
- **The block stays in `orb.words`** with `openingOnly: true`, rather than moving to its own section. The opening, the flying bits and the measuring all read it from there. Its `seconds` is gone because it never plays in the loop.
- **The arrow is centered by its ink.** I checked the font itself: in Noto Sans SC, ︽'s ink runs from 0.088 em below the baseline to 0.355 above it, but the line box's middle is 0.436 above. So drawn as plain text it would sit about **0.3 em low**. `centerInk` measures the ink in the browser and moves it onto the orb's middle. I left the optical `nudge` at 0: the two chevrons have an even stroke from top to bottom, so the ink box's middle is also its visual middle.
- **Arrow size:** `size: 3`, so the buffer decides the size rather than the size cap. `bufferArrow` 5 makes it about 80% of the orb wide and 38% tall, which is about as full as ENTER (about 90% wide but much shorter).
- **The arrow's font:** the trimmed `chinese-0.woff2` holds only ︽. I checked the built file: U+FE3D maps to a real glyph with an outline (936 × 443 units), and it's inside that file's `unicode-range`.
- **The cluster curve** is a straight-line change in density, not a power curve: a power curve would stack columns right on the gate's edge. 0.45 makes the columns 2.6× as packed at the gate as at the outer edge. It applies to all three pillar rows, the pops and where the flying bits leave from. It doesn't apply to the edge binary on the gate frame, which already hugs the gate.
- Old configs with `block.hold` still work (it's read when `solo` is missing).

### 5. Broken or unfinished

- Nothing known broken. As always, it's checked only by building (no browser), so the look is untested on screen.
- The arrow's centering relies on the browser's text measuring (`measureText`'s font box) matching the CSS line box. That holds in current Chrome, Safari and Firefox. If it ever looks off, set `nudge` on its line (percent of the orb width, + = down).
- The cluster reshuffles which column sits where, so the pillars will look a little different from Run 9 even at the same counts. `cluster: 0` gives the even spread back.

### 6. Look at first

1. The opening, start to finish. Is the block alone on black and fully locked in before the line fires (about 1.4 to 1.8 s)? Do the bits start flying while the gate is still opening (about 2.4 s)? Do the orb, the last bit and the gate all finish together at 4.0, with ENTER right then? Is there no pause anywhere?
2. The ︽ in the orb: centered (not high or low), pearly, and about as full as ENTER. Tune it with `orb.bufferArrow` and `nudge`.
3. The pillars and pops crowding toward the gate. Tune with `binaryColumns.cluster` (0.3 = gentler, 0.6 = stronger).

---


## Run 9 (2026-11-24)

### 1. Model

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code. No browser of any kind. Checked with `npm run build` and `npm run home` only (both pass, no errors). Nothing was left running.

### 2. What changed, file by file

- `src/portal/portal.config.js`: new opening (about 3.8 s, below): `block` (`length` 0.4, `hold` 1.5, `shrink` 1.5), `darkness`, `line`, `open`, `pillars`, `bits.flight` (0.7) and `enter` (0.8) are all retimed. New `intro.block.calmGlare` (0.45). The trail: `trailLength` is now 3 (digits until the trail is fully gone), `restBrightness` 0 (was 0.22), and there's a new `heads` (3). New `gateEdges.binaryHeads` (4).
- `src/portal/layout.js`: the lock-in now ends 0.3 s before the last bit lands, instead of before the hold ends. New `blockCalmAt`, `blockCalmArea`, `calmUv` and `CALM_GLSL`: the soft hold-down of the light around the block.
- `src/portal/layers/Scene.jsx`, `GateSky.jsx` (the gate and the line): each one dims its light softly around the block while the gate opens. It's a few lines in shaders that already run. No new pass.
- `src/portal/portal.css`: the dark oval behind the block (`.orb-word.is-hero::before`) is deleted. The big block now gets a crisp, tight warm-dark edge on each glyph plus a small warm gold glow.
- `src/portal/OrbLabel.jsx`: a new `--glow-gold` variable (follows `orb.look.glow`). Comments updated.
- `src/portal/Portal.jsx`: comment only.
- `src/portal/layers/GatherBits.jsx`: each bit now lands exactly when the shrink curve reaches its share. Early landers make a shorter hop (at least 0.3 s), and none leaves before the gate is fully open.
- `src/portal/layers/BinaryColumns.jsx`: a new trail curve, several heads per column, and the column body is see-through by default.
- `src/portal/layers/GateEdges.jsx`: the edge binary now uses the same short trail (it was ignoring it, see 4).
- `PORTAL_GUIDE.md`: the new opening table, `calmGlare`, the block's new look, and the trail knobs.

### 3. The opening timeline (speed 1, about 3.8 s; was 7.5)

| Beat | Start → end (s) | What happens |
|---|---|---|
| block appears | 0.0 → 0.4 | on black, the block fades in at the orb's spot, 3 orb widths wide |
| hold | 0.0 → 1.5 | the block stays big while the scene builds |
| darkness | 0.0 → 1.0 | specks and light rays come up |
| line | 0.2 → 0.7 | the thread fires from the block, up and down |
| open | 0.45 → 1.5 | the gate opens around the block; the edges come in at about 1.1–1.45 |
| pillars | 0.65 → 1.5 | the columns rain in |
| shrink + bits + orb | 1.5 → 3.0 | bits fly in from the pillars. The block shrinks into its orb as they land, and the ring forms, all on one curve |
| lock-in | flips until about 0.7, all locked at 2.7 | ends 1.0 s earlier than Run 8 (3.7) |
| ENTER | 3.0 → 3.8 | the last bit lands → ENTER (still cued from that frame in code); clickable from 3.0 |
| glare hold-down | 0.2 → 3.0 | comes up with the line, full while the gate opens, fades out on the shrink curve |
| camera | 0.0 → 3.8 | one eased pull back over the whole opening |

### 4. What made the trails so long

Two things:

1. **The edge binary never used the trail knob.** `GateEdges` called the shared column shader with `trail = 0`, which takes the old fallback: a fade over the whole length of the column (`pow(1 - behind, 2.6)`). Those columns are 80–190 digits tall, so they stayed half bright for about 20–45 digits behind each head.
2. **On the pillars, `trailLength` worked, but the curve and the floor made the trail read long.** The curve (`1 − smoothstep`, squared) starts flat: about 80% bright one digit behind the head and still 42% at two digits. It only reached zero at 5 digits. Then, instead of reaching zero, it settled onto `restBrightness` 0.22, the dim body every digit in the column had. So behind each head the light faded into a body that never went dark. The first two trail digits were also bright enough to pass the bloom threshold, which smeared them further.

The fix: one shared curve, `(1 − d/trailLength)^1.8`. It drops fast right behind the head (about 48% at one digit, 14% at two) and lands smoothly at exactly zero at `trailLength` (3). The body is 0, so behind that it's fully see-through. Only the leading digit now passes the bloom threshold. The fall speed and the head speed are untouched. The same curve and knobs drive all three pillar rows and the edge binary.

### 5. Calls I made on my own

- **Timing conflict.** "1 s earlier" and "fully formed by 3.0 s" can't both hold for the orb and the bits. In Run 8 they landed at 6.6, and 1 s earlier would be 5.6. I went with 3.0 for the landing and ENTER because it's the hard number. The lock-in end moved exactly 1 s, from 3.7 to 2.7. The whole opening is now about half as long.
- **The lock-in is now tied to the landing** (0.3 s before it), not to the hold, so the block keeps scrambling and locking in while it shrinks.
- **Gate and pillars squeezed** to finish at 1.5 s, so the bits still only leave once the gate is fully open and the pillars have rained in.
- **"A crisp, tight soft edge on the glyph"**: I read it as a thin warm-dark rim hugging each digit (0.025 em plus 0.05 em drop-shadows), then a gold glow. I dropped the old white halo, which blurred the glyph edge. If the rim reads as an outline, lower its alpha in `portal.css` (`.orb-word.is-hero .bin-block.orb-ink`).
- **The glare hold-down** dims the light layers behind the block (the picture's gate glow, the clouds, the opening's edge glow and the line) inside a soft Gaussian oval. Less light in means less bloom out, so the bloom pass itself is untouched. The oval follows the block's on-screen size (it shrinks with the camera pull back and with the block). `calmGlare` 0.45 = 45% dimmer at the center.
- **`restBrightness` is now 0** because you asked for the trail to be "fully transparent". To keep the pillars and the edge band from going empty, I added several heads per column (`heads` 3 for the pillars, `binaryHeads` 4 for the edges), evenly spaced, at the same speed. To get the old look back: `restBrightness: 0.22`, `heads: 1`.
- `bits.flight` went from 0.9 to 0.7 to suit the 1.5 s shrink.

### 6. Broken or unfinished

- Nothing known broken. As always, it's checked only by building (no browser), so the look is untested on screen. The shader edits are small and I checked them by hand. If a layer goes missing, the console names the shader.
- The pillars will look different: with the body see-through, they read as rain made of short bright streaks, not solid columns. If they feel too empty, raise `heads` (or `binaryHeads`), or bring a faint body back with `restBrightness` 0.05–0.1.
- The opening is now fast (3.8 s). If it feels rushed, `intro.speed` 0.8 stretches everything together.

### 7. Look at first

1. The opening from start to finish. Is the block readable over the line and the opening gate, with no oval behind it and no white blowout? Is the orb fully formed and ENTER arriving at about 3 s? Does it flow with no pause at 1.5 s, when the bits leave?
2. The trails on all three pillar rows and on the edge binary: a bright head, one or two gold digits, then nothing. Tune with `trailLength`, `heads` and `binaryHeads`.
3. The glyph edge on the big block. Is it crisp, and not an outline? And `calmGlare`: is there enough hold-down, with no visible edge?

---


## Run 8 (2026-11-24)

### 1. Model

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code. No browser of any kind. Checked with `npm run build` and `npm run home` only (both pass, exit 0, no errors). Nothing was left running.

### 2. What changed, file by file

- `src/portal/portal.config.js`: new opening (about 7.5 s, below). `intro.block` now has `startSize` (3, in orb widths), `hold` (4), `shrink` (2.6), `shrinkCurve` (2.2) and `length` (0.5, the fade in). The `orb` beat is gone (the orb forms during the shrink). `bits` is now `{ on, flight }`. `enter` has only a `length`: it starts when the last bit lands. `darkness`, `line`, `open` and `pillars` are retimed so the gate is fully open at 3.9 s, just before the hold ends. New `layout.desktop/phone.gateLight` (36.9 / 61.7). New `binaryColumns.pops.rise` (1.2) and `pops.falloff` (5).
- `src/portal/layout.js`: new `introPlan` (the one shared plan: hold end, when the gather starts, when the last bit lands, ENTER, lock-in times). New `gatherAt`, the single curve for the shrink, the orb and the bit landings. New `easeInOutInverse` and `gateLightEdges`. `blockScaleAt` now holds the block big, then shrinks it on `gatherAt`. `introEnd` now counts the plan. `orbForm` is removed.
- `src/portal/Portal.jsx`: the words' timeline comes from `introPlan`. ENTER no longer has its own timer. The shared intro ref carries a `landed` flag and an `onLand` cue.
- `src/portal/layers/Orb.jsx`: the frame the last bit lands, it sets `landed` and calls `onLand`. The ring wraps the block and closes in with it on `gatherAt` (fill and bloom on the same curve). The orb and the words are drawn at the block's size during the whole opening.
- `src/portal/OrbLabel.jsx`: ENTER and click arming run from the `onLand` cue, with a safety timer 3 s later that only matters if the 3D scene stops drawing. In the opening the block's lock-in uses the hold's timing (flips until 1.0 s, all locked by 3.7 s). The opening's block gets an `is-hero` class. The measured block size now includes its orb's diameter, so `startSize` can be given in orb widths.
- `src/portal/portal.css`: the `is-hero` look. Scrambling bits at 0.82 opacity (was 0.55), a stronger pearly glow, and a soft dark pool behind the block so it reads over the line and the gate.
- `src/portal/layers/GatherBits.jsx`: the bits leave only after the gate is fully open and the hold is over. Each lands at a time picked from the shared curve, so the share of bits that have landed follows the shrink. The last lands exactly at the end of `shrink`.
- `src/portal/layers/BinaryColumns.jsx` (pops): each pop rises over its life. Bigger ones rise faster (0.6× to 1.4×, and a little faster in nearer rows). Brightness halves every `falloff` percent of the picture width away from the gate's light. Same single draw call.
- `src/portal/layers/GateEdges.jsx`: the edge binary band and the drips and sparks are anchored on `gateLight` instead of the gate box.
- `src/portal/layers/GateSky.jsx`: the inner edge also sits on `gateLight`, with its own inset per side (new `uRimIn`).
- `PORTAL_GUIDE.md`: the new opening and timeline table, the block knobs, ENTER being tied to the last bit, the pop rise and falloff, `gateLight` and the edge knobs.
- `src/assets/.cutout-stamp`: rewritten by the prep step because the config changed. The pictures themselves did not change.

### 3. The opening timeline (speed 1, about 7.5 s; was 6.0)

| Beat | Start → end (s) | What happens |
|---|---|---|
| block appears | 0.0 → 0.5 | on black, the block fades in at the orb's spot, 3 orb widths wide, pearly and bright |
| hold | 0.0 → 4.0 | the block stays big. All bits flip until 1.0, then lock in one by one until 3.7 |
| darkness | 0.0 → 1.8 | specks and light rays come up; he's a silhouette |
| line | 0.7 → 1.6 | the thread fires from the block, up and down |
| open | 1.3 → 3.9 | the gate opens around the block; the edges come in at about 2.9–3.8 |
| pillars | 1.8 → 3.8 | the columns rain in; the pops fade in with them |
| shrink + bits + orb | 4.0 → 6.6 | the bits fly in from the pillars. The block shrinks from 3 orb widths into its orb, and the ring forms around it, all on one curve |
| ENTER | 6.6 → 7.5 | the last bit lands → the block dissolves into ENTER (first time it shows); clickable from 6.6 |
| camera | 0.0 → 7.5 | one eased pull back over the whole opening |

### 4. What caused the edge gap

The clean picture, the one with the baked-in digits painted out that the 3D scene draws on, loses the gate's glow near its sides. The paint-out boxes (`layout → bakedBinary`, 25.8–37.6 and 61.2–73.2) reach into the gate box (36.2–62.9), and the paint-out replaced that strip with a dark fade. I measured the clean pictures (desktop and phone, which are the same art). The gate's light ends at about **36.9 on the left and 61.7 on the right**. The edge binary, its drips and the inner edge were all centered on the gate box's edges (36.2 and 62.9). That left a dark strip about 0.7% of the picture wide on the left and **1.2% on the right**, which is why it showed most on the right. The fix anchors all three on the new `layout → gateLight` lines, in both the desktop and phone layouts. The band still reaches `binaryInside` (0.5) into the light, so the two overlap.

### 5. Calls I made on my own

- **"3 times the orb's width"** means the block's own orb, the one it shrinks into. That orb is 25% bigger than the ENTER orb. So the block starts about 280 px wide on a 1440-wide desktop and about 160 px on a 390-wide phone. `startSize` is now in orb widths, so the old 2.4 meant something else. The block's real width is about 0.88 of its orb, so 3 orb widths draws it at about 3.4× its normal size.
- **The block's size doesn't follow the camera.** It holds big for the whole hold and then shrinks on the gather curve. The camera pull back still spans the whole 7.5 s on its own curve (`intro.camera.curve` 2.6), so most of the zoom happens between 2 and 5 s.
- **The shrink is a straight blend** from the start size to 1 on the shared curve (`shrinkCurve` 2.2). The orb's fill and glow and the bit landings use the same curve.
- **The orb ring wraps the block as it shrinks.** It starts 18% wider than the block's orb and closes in with it. It's invisible during the hold.
- **ENTER is cued from the 3D frame loop.** That's the same frame the last bit lands. There's also a safety timer at landing + 3 s, in case the scene stops drawing. It never fires in normal play.
- **The dark pool behind the block** (CSS, not a new 3D pass) is how I kept it readable over the line's glow. On black it's invisible. It goes away with the block when ENTER comes.
- **Lock-in timing** comes from the hold: it starts at a quarter of the hold and ends 0.3 s before the hold ends. There's no separate knob.
- **`gateLight` = 36.9 / 61.7.** That's where the clean picture's light falls to 70% of the gate's inside brightness, averaged at five heights (it varies 36.5–37.1 and 61.7–61.8). I also moved the inner edge onto it, so the edge binary, drips and inner edge stay together.
- **Pop rise:** 1.2% of the picture height per second for an average pop, so about 2% over its life. The biggest rise about 2.3× faster than the smallest. **Falloff:** half as bright every 5% of the picture width away from the gate. The farthest back-row pops are about 10% as bright as the nearest.
- The old `bits: false` still works, and so does `bits: { on: false }`.

### 6. Broken or unfinished

- Nothing known broken. As always, I checked only by building (no browser), so the look is untested on screen.
- The dark pool behind the big block is a CSS gradient. It's soft, but you may see it as a faint dark oval over the gate while the gate opens. Tune or remove it in `portal.css` (`.orb-word.is-hero::before`).
- The pops are now dimmer on average (because of the falloff). If they feel too few, raise `pops.falloff` or `pops.count`.

### 7. Look at first

1. The opening from start to finish. Is the block big and readable over the line (0–4 s)? Does the lock-in finish just before the shrink? Do the bits, the shrink and the orb feel like one move? Does ENTER come exactly as the last bit lands (about 6.6 s)?
2. Both gate edges, especially the right one, on desktop and phone. Is the dark strip gone? Nudge `layout → gateLight` if needed.
3. The pops: do they drift up nicely, and are they bright near the gate and dim out wide? Use `pops.rise` and `pops.falloff`.

---


## Run 7 (2026-11-24)

### 1. Model

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code. No browser of any kind. Checked with `npm run build` and `npm run home` only (both pass, no errors or warnings). Nothing was left running.

### 2. What changed, file by file

- `src/portal/portal.config.js`: new timeline (about 6 s, below). `intro.block.startSize` (2.4). `orb.depth` is now 0. `orb.buffer` is replaced by `bufferEnter` (4), `bufferBlock` (4) and `bufferLanguages` (6). New `orb.look` (`opacity`, `shimmer`, `shimmerSeconds`, `glow`). New `binaryColumns.trailLength` (5 digits), `restBrightness` (0.22) and `binaryColumns.pops` (`on`, `count`, `sizeMin`/`sizeMax`, `brightnessMin`/`brightnessMax`, `lifetime`).
- `src/portal/layout.js`: new `cameraZoomAt` (the camera's zoom curve, now shared) and `blockScaleAt` (the block's start size, shrinking on that same curve).
- `src/portal/Portal.jsx`: the orb layer is pinned like the scene and the man, so it never moves with the mouse. The camera uses `cameraZoomAt`.
- `src/portal/layers/Orb.jsx`: the words are sized by `blockScaleAt` during the opening instead of riding the camera's zoom, so the block starts at `startSize` and shrinks on the camera's curve. They're still placed on the orb every frame, so they stay locked on it.
- `src/portal/layers/StreamBits.jsx` → `layers/GatherBits.jsx`: the bits now fly inward. Once the gate is fully open, 96 bits (one for each bit of the block) pull off the pillars, from all three rows and both sides, and land on their own spots in the block. Each starts at its row's digit size, brightness and parallax slide, brightens as it pulls off and flares as it lands. One draw call.
- `src/portal/layers/BinaryColumns.jsx`: the pillar trail is now a short smooth fade (in digits) behind a soft-edged head, and cell edges are soft (no hard lines between digits). The fall speeds are untouched. New `Pops`: random 1s and 0s across all three rows (one instanced draw call, scaled by the quality level's `columns`), following each row's parallax. The gate edges keep their old long trail.
- `src/portal/OrbLabel.jsx`: a separate buffer for each kind of word (never under 2%). The pearl look's CSS variables come from `orb.look`. Each block bit gets its spot (`--x`) so one shimmer crosses the whole block. Words sit in an `.orb-ink` span.
- `src/portal/portal.css`: the pearl look. The text is clipped to a pale gradient (white, gold, rose, pale blue) that slides slowly, with a soft glow from a static drop-shadow. The old gold text-shadow is gone (it would wash out clipped text). "Reduce motion" holds the shimmer still.
- `PORTAL_GUIDE.md`: the text look, the three buffers, the trail and pops knobs, the orb never moving, and the new opening timeline.

### 3. The opening timeline (speed 1, about 6.0 s; was 5.1)

| Beat | Start → end (s) | What happens |
|---|---|---|
| block | 0.0 → 0.25 | on black, the binary block appears big (2.4×) at the orb's spot, already scrambling |
| darkness | 0.0 → 1.4 | specks and light rays come up; he's a silhouette |
| line | 0.5 → 1.3 | the thread ignites at the block and shoots up and down (both ends arrive at about 0.9) |
| open | 1.1 → 3.0 | the thread widens into the gate; the edges come in at about 2.2–2.9 |
| pillars | 1.5 → 3.0 | the columns rain in while the gate opens; the pops fade in with them |
| bits | 3.0 → 4.5 | gate fully open → bits pull off the pillars and fly in to the block (each flight is 0.55–0.8 s; the last lands at 4.5) |
| orb | 3.4 → 4.5 | the ring fades in wide and closes in as the bits land, settling at 4.5; clickable from 4.5 |
| block locks | 0.0 → about 4.0 | flipping until 0.9, then locks in bit by bit |
| enter | 5.1 → 6.0 | the block dissolves into ENTER; the loop goes on |
| camera + block size | 0.0 → 6.0 | one eased pull back; the block shrinks from 2.4× to 1× on the same curve |

### 4. Calls I made on my own

- **Block start size.** Reading the code, the HTML words were already being scaled by the camera's zoom. The label size came from the camera's distance, so the block may already have started at about 2.4×. It looked tiny because the block's digits are small at rest (about 5 px on a 1440-wide screen). The block's size is now set directly by `startSize` on the camera's curve, instead of riding the camera. At 2.4 it may look about the same as Run 6 at first, plus the bigger digits from item 4. If it still feels small, raise `intro.block.startSize` to 3–4.
- **Buffers:** ENTER 4, block 4, languages 6 (was 7 for all). The ring's glow line starts at about 94% of the radius, so 4% keeps the text clear of it. ENTER is a wide word, so its four corners are what limit it. Going from 7 to 4 makes it about 7% bigger, and the block about the same. That's about as far as it can go without touching the ring. A much bigger block needs a squarer shape: `bytesPerRow: 2` gives about 33% bigger digits. I didn't change the block's shape, but the guide mentions it.
- **ENTER's buffer** applies to the word with `lang: 'en'`. Any word can also take its own `buffer`.
- **The trail keeps a dim body.** Away from the heads the digits stay at `restBrightness` 0.22 (the old floor), so the pillars still read as pillars. Only the bright fade is short now. Set it to 0 for streams that go fully clear.
- **Bits:** one per block bit (96). About 40% come from the back row, 35% from the middle and 25% from the front. Bits from the left half of the block mostly come from the left pillars. No digit disappears from a pillar when a bit leaves it.
- **Shimmer direction and shape:** it drifts left to right at a slight slant across the block. Calm mode holds it still.
- **The glow** is a static `drop-shadow` filter, not a text-shadow. A text-shadow paints over clipped gradient text.
- **The orb's float bob is kept.** It isn't mouse movement.
- Renamed `StreamBits` to `GatherBits`.

### 5. Broken or unfinished

- Nothing is known to be broken, but none of it has been seen running. There's no browser by rule, so the shaders (the new trail, the pops, the inward bits) only compile when you open the page. I checked the GLSL by hand. If a layer is missing, the console will name the shader.
- The shimmer animates `background-position`, which repaints the orb's text each frame (outside the 30 fps cap, which only limits the 3D scene). The text is small, so it should be cheap. If it costs anything, raise `shimmerSeconds` or set `shimmer: 0`.

### 6. Look at first

1. The opening from start to finish: does the block start big enough, and do the bits arrive inward after the gate is open, with the ring settling as they land (about 4.5 s)?
2. The pearly text on ENTER and the block: is the tint soft enough, and is the glow right? Use `orb.look`.
3. The pillar trails and the pops. Tune with `trailLength` and `pops.count`/`lifetime`.
4. Move the mouse: the orb, its words and the block should stay dead still while the pillars, clouds and sparkles move.

---


## Run 6 (2026-11-24)

### 1. Model

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code. No browser of any kind. Checked with `npm run build` and `npm run home` only. Nothing was left running.

### 2. What changed, file by file

- `src/portal/portal.config.js`: new opening beats `block`, `bits` and `orb`. `gather` and `blockShowsAt` are gone. The camera now starts on the orb's spot (49.6, 49). The "Binary Drool" text word is deleted. `scene.depth` became `scene.raysDepth` (only the rays move). `figure.depth` is gone (he never moves). New `gateSky.top` (-4) and `gateSky.paintOutTopBar`. New `finish.depth: 0`. The other depths are lowered so they move about as much against the picture as before (see calls below).
- `src/portal/layout.js`: `birthGrow` is replaced by `orbForm`. New `liveGate` (the gate box running up past the top of the picture). `introLine` now grows both ways. `introEnd` counts the new beats.
- `src/portal/Portal.jsx`: the Scene and Figure layers are pinned (depth 0, never move). The words' timeline gets `blockAt` (0), `blockIn`, and `armAt` at the end of `orb`.
- `src/portal/OrbLabel.jsx`: the block shows first, at full size, fading in over `intro.block.length`. The `--g` growth is removed.
- `layers/Orb.jsx`: the orb no longer grows from a point. A soft ring fades in 35% wider than the block's orb and closes in, settling at the end of `orb`.
- `layers/GatherBits.jsx` → `layers/StreamBits.jsx`: the bits now fly OUT of the block (each from its own spot) and arc to the pillars, landing where the rain has already reached. Bits from the block's left half mostly go left. `intro.bits: false` turns them off.
- `layers/GateSky.jsx`: the gate plane is pinned to the painted gate and runs from the sand up past the top of the picture. Only the fresh clouds drift with the mouse (a shift inside the shader). There is no top fade. The inner edge light runs all the way up. The line ignites at the block and shoots up and down at once, with a tip at each end.
- `layers/GateEdges.jsx`: the edge binary and the drips run up to the top too.
- `layers/Scene.jsx`: the picture never moves. The rays slide on their own (`raysDepth`). The darkness mask covers the full-height gate. The thread's glow on the water follows both tips, and its pool on the sand only appears when the lower tip lands. Caustics no longer light the dark shadow right under his feet.
- `layers/Figure.jsx`: the lean shader is deleted. There is no rim light on his shoes or soles (the rim now starts 6% up his box). The contact shadow is now a thin dark band at the sole line instead of a wide pool.
- `scripts/cutout.mjs`: under the gate's foot (from 84.5% down), the clean plate keeps the real picture, so his real shadow sits under his real shoes. New `paintOutTopBar` removes the bright bar painted across the gate's top (found at row 227, ±6 px).
- `src/assets/clean-*.jpg`, `.cutout-stamp`: regenerated. `cinzel-0.woff2` and `fonts.generated.css` were re-trimmed automatically (Cinzel now only needs ENTER).
- `src/store/Store.jsx`, `src/store/AppIcon.jsx` (new), `src/store/store.css`: the store is rebuilt as a phone-style home screen (below). `Card.jsx` is deleted.
- `PORTAL_GUIDE.md`: the new opening, the loop, the "never moves" rule, "one gate, all the way up", the cutout's new jobs, and a store layout knob table.

### 3. The opening timeline (speed 1, about 5.1 s; was 6.1)

| Beat | Start → end (s) | What happens |
|---|---|---|
| block | 0.0 → 0.25 | on black, the binary block appears at the orb's spot, already scrambling; the camera is 2.4× close on it |
| darkness | 0.0 → 1.4 | specks and light rays come up around it; he's a silhouette |
| line | 0.6 → 1.5 | the gold thread ignites at the block and shoots up out of the screen and down to the sand together (both ends arrive at about 1.2) |
| open | 1.3 → 3.5 | the thread widens into the full-height gate, clouds pour in; the edges come in at about 2.6–3.4 |
| bits | 1.5 → 2.5 (+0.6–0.85 s flight) | bits stream out of the block into the pillars |
| pillars | 1.7 → 3.3 | the columns rain in, catching the bits |
| orb | 2.3 → 3.5 | the orb closes in around the block as the gate finishes opening; clickable from 3.5 |
| block locks | 0.0 → about 3.3 | flipping until 0.76, then locks in bit by bit until 3.3 |
| enter | 4.2 → 5.1 | the block dissolves into ENTER; the loop goes on: languages, block, ENTER… |
| camera | 0.0 → 5.1 | one slow eased pull back from the block |

### 4. What caused the double gate

Every live gate layer stopped at the painted frame's top (`layout.gate.top`, 17.8%), but the picture doesn't:

1. **The GateSky plane ended at 17.8% and faded out over its top 20%** (17.8% → 30.6%). Above that, the static painted gate showed through: its clouds spill up to about 8%, and its frame lines go up to about 4%. The live part pulses ±18% in brightness and the painted part doesn't, so the seam breathed.
2. **The picture has a bright 2–3 px bar painted across the gate's top** at row 227 (18.1%). That was the horizontal cutoff line.
3. **The cloud plane moved up and down with the mouse** (Run 5's vertical parallax) while the picture stayed put. Its top edge slid over the painted one, and the stirred painted clouds inside it split from the same clouds outside it.
4. **The inner edge light faded out between 72% and 97% of the frame's height**, the edge binary stopped about 1–3% above the frame, and the drips started at the frame's top. All of them marked the same line.

The fix: the live gate runs from the sand to 4% above the picture, with no top fade. It's pinned (only the clouds inside it drift), the bar is painted out of the clean plate, and the edge light, edge binary and drips all run to the top. The darkness mask during the opening covers the full height too. Bloom and the haze weren't involved (the haze's clear patch is a soft oval with no straight edge).

### 5. The gap under his feet: cause

The clean plate (the picture with him painted out) filled the hole under his soles with bright sand copied in from either side. The cutout also fades out its last 3 rows at his soles, and his real shadow only starts below the cutout box. So a strip of bright, copied sand showed between his soles and the shadow. On top of that, the caustics added light there and the rim light caught the bottom edge of his shoes. Now the clean plate keeps the real picture there, the caustics skip the dark shadow around his feet, the rim stops above his shoes, and the contact shadow is a thin band right at the sole line.

### 6. The store

A slim header holds the orb logo, BINARY DROOL, "Everything *beyond* the gate" in small italic, and the ↩ PORTAL pill. Below it is one glassy "screen" (at most 820 px wide). Each section is a labeled group (BOOKS · *Stories to fall into.*) with small rounded-square icons (72 px, or 58 px on phones) and the name underneath. Each group is as wide as its icons and grows to fill its row. On desktop it's 3 rows: Books + Astrology, Games + Apps, Media. On a phone it's 5 short rows. Book covers and AstralPair use their picture. The rest get name art: their initials in gold over faint binary, on one of five deep-water tints. Hovering lifts the icon and fades in a warm glow and a blurb panel (name, blurb, host ↗). Everything eases slowly and only moves transform and opacity. Coming-soon apps (Cooter, Pretty, Media) are dimmed, have a gold SOON badge and never open.

### 7. Calls I made on my own

1. **The other depths are lowered**, because the picture stopped moving and everything is now measured against a still picture. Gate clouds 0.35, gate edges 0.1 (so the edge light stays on the painted frame), orb 0.35, sparkles 0.65, pillar rows 0.1 / 0.25 / 0.45, rays 0.35, and the haze 0.
2. **The gate itself never moves**, only the fresh clouds inside it. Moving the plane is what split the live and painted clouds apart.
3. **The space above the frame (between the pillars, up to the surface) is now gate.** It gets the live cloud treatment, so the surface water there reads gold and cloudy, as one gate to the top.
4. **The block appears when the scene's first frames are drawn** (the opening's time 0), not before. Until then the screen is black, as before. It fades in over 0.25 s (the normal 0.9 s word fade felt too slow for "instantly").
5. **The orb "forms around" the block** as a ring closing in from 35% wider. I read "forms around" as surrounding it, not growing up from inside it.
6. **I kept the flying bits but reversed them:** they now stream out of the block into the pillars.
7. **On phones, the first tap on an icon shows the blurb and the second opens the site.** On a desktop, a click opens it right away.
8. **An empty section (Media) shows one SOON icon** with the section's title, and I hid its "Coming soon." blurb (the badge says it).
9. **The Run 4 glare and tilt hover is gone**, replaced by the lift, glow and panel. The footer is just a small © line. The "Back through the gate" footer link was dropped because the PORTAL button does the same.
10. **The contact shadow is a bit lighter** (`figure.shadow` 0.55 → 0.5), since his real shadow now does most of the work.

### 8. Performance

The 30 fps cap, pixel ratios, bloom, auto quality and draw calls are all unchanged (StreamBits replaces GatherBits one for one). The full-height gate costs more pixels only where the extra part is on screen. On a wide desktop window, everything above about 32% of the picture is cropped off, so there's no change. On phones and near-square windows, the gate's cloud shader covers up to about a third more pixels. That's the most expensive shader, and auto quality steps down if it matters. Main JS is 1,345.5 KB (Run 5: 1,346.0). `home.html` is 3.36 MB.

### 9. Broken or unfinished

- **Nothing was looked at in a browser** (by rule). Both builds are clean. Every shader change was checked only by reading. If the portal shows the still picture instead of the live scene, a shader failed, and the browser console will name it.
- **The painted-out top bar** is rebuilt from mirrored rows just above and below it. Under the live clouds (85% cover) it should vanish, but a faint mirrored seam may show at about 18% on near-square or phone screens.
- **The gold, cloudy treatment above the frame** may read stronger or weaker than you want there. The only knob is `gateSky.top`. Setting it back to 17.8 brings back the seam.
- **On a short phone** the store may need a small scroll (I estimate about 800 px tall).
- **Name-art monograms:** digiSHROOMS and digiBUDS show "dS" and "dB". Give them pictures (`image:` in `sites.js`) if you'd rather.

### 10. Look at first

1. Double-click `home.html` with the window close to square, so you see the top of the picture. Check that the gate is one column of clouds running up out of the top, with no line at about 18% and no second painted gate above.
2. Watch the first 4 seconds. The block should be the first thing on black, then the line shooting both ways from it, the gate opening, bits flying out into the pillars, and the orb closing around the block as the gate finishes.
3. Move the mouse hard left, right, up and down. He and the sand should not move by a single pixel.
4. Look closely at his shoes. His shadow should start right at his soles.
5. Click the orb and check the store at full screen. It should all fit with no scrolling. Hover a few icons, then try it on your phone.

---

## Run 5 (2026-11-24)

### 1. Model

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code. No browser of any kind. Checked with `npm run build` and `npm run home` only. Nothing was left running.

### 2. What changed, file by file

- `src/portal/portal.config.js`: the opening is retimed (see the timeline below). The `intro.orb` pop beat and `orb.birthPopSize` are gone. New inner edge knobs in `gateEdges`: `innerEdgeDensity`, `innerEdgeDripSpeed`, `innerEdgeDrips`, `innerEdgeDripBrightness`. `innerEdgeFlicker` now controls the soft flicker of single segments (default 0.4). New `parallax.vertical` (0.35). The `figure.depth` note explains that it only leans his upper body now.
- `src/portal/layout.js`: `introEnd` no longer counts the pop beat. New `edgesOpen` (how far the opening has reached the frame) and `verticalShift` (the small up/down for far layers only). `birthGrow` now ends smoothly at full size and stays.
- `src/portal/Portal.jsx`: layer groups slide sideways only, never up or down. The man's group slides exactly with the picture (`scene.depth`). The orb can be clicked once it's fully grown (end of `gather`).
- `layers/Scene.jsx`: until the light reaches them, the gate, a margin around it, and anything warm and bright in the picture (the painted gate glow on the water and sand) are fully black, not 14% dim. The light rays are masked over the gate until it opens. The rays are the only part of this layer that moves up and down.
- `layers/GateSky.jsx`: the inner edge is rewritten. Short segments of light run down it and fade, with gaps, uneven brightness along its length, a slight sideways waver and soft flickers. Brighter drips slide down and dissolve. The whole-edge flicker is gone. The edge only appears once the opening reaches the frame, and only pixels near the edge pay for it. The cloud plane gets a small up/down parallax.
- `layers/GateEdges.jsx`: the edge binary and the drips wait for the opening to reach the frame. Before, they came in with the pillars, when the gate was still a line.
- `layers/Figure.jsx`: a new vertex shader leans the top of his box sideways while his soles stay fixed, so his feet never slide or lift off the sand. Before the gate opens, any warm gate glow caught in his cutout stays black.
- `layers/Sparkles.jsx`: the gold motes (clustered around the gate) and the big blurry specks come in with the opening. Only the faint specks drift in during the darkness.
- `layers/Finish.jsx`: the haze is even until the gate opens. Its clear patch over the gate used to draw a gate-shaped hole in the dark.
- `layers/BinaryColumns.jsx`: only the back row moves up and down, a little.
- `layers/Orb.jsx`: the pop is deleted. The orb grows smoothly through `gather`, and its extra birth glow fades to nothing as it reaches full size.
- `layers/GatherBits.jsx`: bits leave only from parts of the pillars the rain has already reached, since they now start leaving earlier.
- `PORTAL_GUIDE.md`: the new timeline, the "nothing before the line" rule, the "keep `gather` and `open` ending together" rule, a new "Moving the mouse (parallax)" section, and the new edge knobs.

### 3. The opening timeline (speed 1, about 6.1 s; was 6.4)

| Beat | Start → end (s) | What happens |
|---|---|---|
| camera | 0.0 → 6.1 | starts 2.4× close, one slow eased pull back |
| darkness | 0.0 → 1.6 | black water, faint specks, light rays; nothing of the gate; he's a silhouette |
| line | 0.8 → 1.8 | the gold thread shoots up from the sand out of the top of the screen |
| pillars | 0.9 → 2.5 | columns rain in (back, middle, front) |
| gather | 1.4 → 3.8 | bits start pulling to the center while the gate is still a line; the point of light grows with them; the block shows from about 2.2 and grows with the orb |
| open | 1.6 → 3.8 | the line widens into the gate, clouds pour in, light spreads; the gate edges (binary, drips, inner edge) come in at about 2.9–3.7 |
| orb full size | 3.8 | lands smoothly on the block's size as the gate finishes opening; no pop; clickable from here |
| block locks in | about 2.2 → 5.2 | scramble, then lock-in, one bit at a time |
| enter | 5.2 → 6.1 | the block dissolves into ENTER, then the loop |

### 4. Performance

The 30 fps cap, pixel ratios, bloom and auto quality are unchanged. There are no new draw calls or passes (still 14 at rest). The new inner edge costs about 2 small noise lookups and 5 hashes, and only for pixels near the edge (about 9% of the gate's width on each side). The rest of the gate pays one comparison. Before this, every gate pixel did a little edge math. The darkness masks are a few math operations and run only during the opening. Main JS is 1,346.0 KB (Run 4: 1,341.4). `home.html` is 3.37 MB.

### 5. Calls I made on my own

1. **The water and the sand are one picture**, so the picture itself gets no up/down at all. The "water" up/down comes only from the light rays. The far layers that move up and down are the rays, the gate's clouds and the back pillar row, each by `parallax.vertical` (0.35) of its sideways slide.
2. **His feet are locked sideways too.** His layer slides exactly with the sand. His own `depth` now only leans his upper body (a skew: 0 at his soles, full at the top of his box), so he still reads as being in front of the background. Set `figure.depth` to 0.35 (the same as `scene.depth`) if you'd rather have no lean.
3. **Sparkles, the orb, the middle and front pillars and the gate edges get no up/down.** They aren't on your far list.
4. **What counted as "gate light" in the dark:** the gate box plus a margin of 0.14 picture heights, anything warm and bright in the picture (and in his cutout), the rays over the gate box, the haze's clear patch, the gold motes and the big blurry specks (my best guess for the "soft blobs"), and the gate edges.
5. **The gate edges come in with the opening reaching the frame**, not with the pillars. Otherwise they'd draw the frame while the gate is still a line.
6. **The orb is clickable from 3.8 s**, when it's fully grown (was 6.0).
7. **The whole opening is 6.1 s** (was 6.4). Removing the pop freed the end, so `enter` moved to 5.2. The block still has about 3 s to lock in.
8. **The glowing edges of the widening slit** (the two bright lines that move outward while the gate opens) are still there. They move and are gone at full open, so they never read as a fixed border.
9. **`innerEdgeFlicker`'s meaning changed** from "the whole line flickers" to "some segments flicker", and its default went from 0.25 to 0.4.

### 6. Broken or unfinished

- **Nothing was looked at in a browser** (by rule). Both builds are clean, but every shader change was checked by reading only. If the portal goes blank or shows the still picture, a shader failed, and the browser console will name it.
- **The darkness mask is tuned blind.** If a faint gate glow still shows in the dark, the painted glow reaches past the 0.14 margin or isn't warm enough to be caught. If too much of the sand goes pitch black before the light reaches it, the warm and bright catch is too wide. Both live in `BASE_FRAG` in `Scene.jsx` (`0.14`, and `smoothstep(0.1, 0.35, lum)`).
- **The upper-body lean is a skew.** At full mouse tilt his head moves about 0.6% of the picture's width relative to his feet. If that looks bent, lower `figure.depth`.
- **The inner edge's look (segment lengths, gaps, drip pace) is a guess.** Tune it with the new knobs.

### 7. Look at first

1. Double-click `home.html` and watch the first 4 seconds in a dark room. Check that before the line there's no gate, no clouds and no blobs, only specks and rays. Then check that the bits start flying while it's still a line, and that the orb lands on its size as the gate finishes opening, with no pop.
2. Move the mouse slowly up and down, then side to side. His feet should stay glued to the same spot of sand.
3. Look closely at both gate edges for 10 seconds. They should look like light dripping off the edge, never a line. Tune `innerEdgeDensity`, `innerEdgeDripSpeed`, `innerEdgeDrips` and `innerEdgeDripBrightness`.
4. Press F to check the frame rate.

---

## Run 4 (2026-11-24)

### 1. Model

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code. No browser of any kind. Checked with `npm run build` and `npm run home` only; nothing was left running.

### 2. What changed, file by file

- `src/portal/portal.config.js`: new `intro.camera` (`zoom` 2.4, `curve` 2.6, `focus`). `intro.orb` is now the pop (5.0 → 6.0). New `orb.smallSize` (5), `orb.binaryGrow` (0.25), `orb.birthPopSize` (15). `orb.textSize` is now the largest a word's text can be. New `gateEdges` section. New `qualityLevels.*.edges` (1 / 0.6 / 0.35).
- `src/portal/layout.js`: new helpers `introEnd`, `easeInOut` (ease with adjustable strength) and `birthGrow` (how big the newborn orb is, shared by the orb, the flying bits and the HTML block).
- `src/portal/Portal.jsx`: the camera starts zoomed in and pulls back over the whole opening. It's a pure zoom around one fixed point, so the focus starts dead center and nothing slides sideways. The camera now updates before the layers, so the orb's HTML lines up in the same frame. Mouse parallax is scaled down while zoomed in so it doesn't swing.
- `layers/Orb.jsx`: the ring trace is gone. Birth: a point of light at the center grows with the incoming bits, then pops to BIG with a bright bloom and closes to SMALL. After that it eases gently between SMALL and the block size and never goes BIG again. It sets `--g` so the HTML block grows with it.
- `src/portal/OrbLabel.jsx`: every word gets the SMALL orb. Each word's text shrinks to fit inside it with the buffer (measured from the real letter shapes), and Binary Drool stays on one line. The binary block's digits fill SMALL × 1.25 minus the buffer. In the opening the block scales with `--g`.
- `layers/GatherBits.jsx`: the bits fly into the growing orb. Their landing spots spread outward as it grows. They are sized for the camera zoom.
- `layers/GateSky.jsx`: the gold thread moved out of the gate shader into its own thin strip, from the sand to well above the top of the screen. It keeps the same flicker, hum and glow, and it's hidden once the gate has opened. The gate shader now draws the thin bright inner edge of the frame on both sides. It breathes with the gate, flickers softly, comes in with the pillars and fades toward the top. It's in the same shader, so it adds no draw call.
- `layers/GateEdges.jsx` (new layer, between GateSky and BinaryColumns): (a) a dense band of 0s and 1s down both edges, with mixed sizes and speeds, brightest at the edge (1 instanced draw call); (b) glowing drips with tails, and twinkling sparks, with a soft halo onto the water (1 instanced draw call). Both rain in with the pillars.
- `layers/BinaryColumns.jsx`: the column drawing is now a shared `Columns` component, with a size for each column and an optional top fade, so the gate edges reuse the same shader.
- `layers/Scene.jsx`: the thread's light on the water now runs the full height, not just the gate's height.
- `layers/Sparkles.jsx`: sparkles scale with the camera zoom.
- `layers/index.js`: added `GateEdges`.
- `src/store/store.css`: new "CARD HOVER KNOBS" block at the top. Glare: twice as wide, about 40% of the old brightness, fades over 0.9 s. Border: 1 px, 0.1 at rest, the hover highlight at 0.3 (was 0.95), fades in over 1.6 s, and one lap takes 18 s (was 2.6 s). It pauses where it is when the mouse leaves instead of snapping back. Hover shadow fades over 0.9 s. Picture zoom is 1.03 over 1.6 s, the sheen sweep is at 0.1, and the name-card bits pause instead of jumping back.
- `src/store/Card.jsx`: the tilt (3° max, was 7–9°) and the glare follow the mouse through a small eased loop: two smoothing steps, so they start and stop softly. The tilt glides back to flat when the mouse leaves. The loop runs only while something is moving. Transform and opacity only.
- `PORTAL_GUIDE.md`: the two orb sizes, the camera zoom, the new `orb` beat, a table of the gate edge knobs, and the store hover knobs.

### 3. The opening timeline (speed 1, about 6.4 s)

| Beat | Start → end (s) | What happens |
|---|---|---|
| camera | 0.0 → 6.4 | starts 2.4× close on his upper body and the thread, one slow eased pull back to normal |
| darkness | 0.0 → 1.6 | black water; sparkles and light rays fade in; he's a silhouette |
| line | 0.8 → 1.8 | the gold thread shoots up from the sand and out of the top of the screen |
| open | 1.6 → 3.1 | the thread widens into the gate; clouds pour in; light spreads |
| pillars | 2.2 → about 4.2 | columns rain in (back, middle, front); the edge binary rains in from about 2.7; drips, sparks and the inner edge fade in from about 2.8 |
| gather | 3.1 → 4.6 | bits pull into the center; a point of light forms and grows with them; the block appears at 3.6 and grows with the orb |
| block locks in | about 3.6 → 5.1 | scramble, then lock-in, one bit at a time |
| orb pop | 5.0 → 6.0 | blooms open to BIG (peak about 5.2), then closes to SMALL; clickable from 6.0 |
| enter | 5.5 → 6.4 | the block dissolves into ENTER (in the SMALL orb), then the loop |

### 4. Performance

The 30 fps cap, pixel ratios, bloom and auto quality are unchanged, and there are no new full-screen passes.

| | high | medium | low |
|---|---|---|---|
| Edge binary columns (both edges) | 32 | 20 | 12 |
| Drips + sparks (both edges) | 44 | 26 | 16 |

- **Draw calls:** 14 at rest (Run 3: 12): +1 edge binary, +1 drips and sparks. During the opening there's one more at most: the thread until 3.1 s, then the flying bits from 3.1 s, never both. The inner edge is free (in the gate shader).
- **Pixel work:** the edge columns are thin strips using the cheapest shader in the scene. Each drip is a small quad (about 1.4% of the picture wide by 8% tall) with no texture lookups. The inner edge adds a few math operations per gate pixel, with no noise lookups.
- **Bundle:** main JS 1,341.4 KB (Run 3: 1,329.9). `home.html` 3.36 MB.

### 5. Calls I made on my own

1. **SMALL is 5% of the picture's width.** I estimated it from the Arabic word's Run 3 orb: its letters at size 1.1 plus the 7% buffer come to about 2.5 text sizes, or 5%. **BIG is 15%**, estimated the same way from ENTER. Neither was measured on screen.
2. **Long words get small.** At 5%, Binary Drool on one line inside the buffer comes out as fine text, roughly 8–10 px tall on a 1920 px wide screen. That follows the brief. If it's too small, raise `orb.smallSize`.
3. **`orb.textSize` is now a cap**, not the size. Short words (the languages) use it unless they'd overflow.
4. **The pop is its own beat**, `intro.orb` 5.0 → 6.0. It peaks just as the block finishes locking in (about 5.1) and closes while the block dissolves into ENTER (5.5). The orb becomes clickable at 6.0 (was 5.3).
5. **The HTML block grows with the orb** while the bits build it, and the bits land on spots that spread out as it grows. Otherwise the digits would have stuck out past a tiny orb.
6. **The camera zoom is a pure zoom around a fixed point**, with the pull-back on a log scale so it feels even. The default curve is 2.6: it holds close a little, then pulls back dramatically, then lands softly.
7. **Mouse parallax is divided by the zoom** during the opening, so a mouse move doesn't swing the close-up.
8. **The thread's water glow goes all the way up** with the thread.
9. **The inner edge only shows on the sides**, fading out toward the top. The picture's gate has no hard top edge (the clouds spill over it).
10. **The gate edges reuse the pillars' `flicker`, `glow` and `opacity`**, so they match.
11. **Orb size changes are a bit slower than before** (smoothing time `changeSeconds / 3.5`, was `/ 5`) to keep them gentle.
12. **Store knobs are CSS variables** at the top of `store.css`. `Card.jsx` reads the four motion ones (`--glare-follow`, `--glare-travel`, `--tilt`, `--tilt-follow`) once per card.
13. **I also softened the other store hover pieces** (the sheen sweep, picture zoom, name card orb, the "Open ↗" nudge, the bits) to match the new pace.

### 6. Broken or unfinished

- **Nothing was looked at in a browser** (by rule). Both builds are clean, but the shaders (new thread strip, inner edge, edge columns, drips) were checked by reading only. If the portal shows the still picture or goes blank, a shader failed, and the browser console will name it.
- **The orb sizes are estimates** (see call 1). Watch one loop and adjust `smallSize` / `birthPopSize`.
- **`innerEdgeInset` (0.2) is a guess** at where the painted gate edge sits. If the bright line floats off the painted edge, nudge it.
- **If the camera zoom feels too tight on a phone**, lower `intro.camera.zoom`. The same picture percentages are used on phones.
- **If you hover a card, change `store.css` in `npm run dev`, then hover the same card again**, it keeps the old motion knobs until you reload the page.

### 7. Look at first

1. Double-click `home.html` and watch the first 6.5 seconds: the zoom out, the thread leaving the top of the screen, the point of light growing, and the pop.
2. Watch one full word loop. Check that every word sits inside the SMALL orb without touching the ring, that Binary Drool is on one line and readable, and that the block's step up is gentle. Tune `orb.smallSize`, `binaryGrow` and `buffer`.
3. Look closely at the gate edges. Tune `gateEdges` (counts, `innerEdgeInset`, `waterGlow`).
4. Hover a few store cards slowly, then quickly. Tune the "CARD HOVER KNOBS" block in `store.css`.
5. Press F to check the frame rate.

---

## Run 3 (2026-11-24)

### 1. Model

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code. No browser of any kind was used. I checked with `npm run build` and `npm run home` only, and nothing was left running.

### 2. What changed, file by file

- `src/portal/portal.config.js`: new `intro` section (a start and length for every beat, `speed`, `blockShowsAt`, `darkLevel`, `fallbackSeconds`, `calmFadeSeconds`). New `binaryColumns.rows` (back / middle / front, each with `count`, `digitSize`, `brightness`, `blur`, `depth`, `speed`, `reach`, `lift`). New `gateSky.bigSpeed` / `midSpeed` / `wispSpeed`. `qualityLevels.*.columns`. New word order (binary block first). `orb.buffer` 9 → 7. Removed `binaryColumns.columnsPerSide` and `digitSize`, which the rows replace.
- `src/portal/Portal.jsx`: the canvas is visible from the start and the opening plays inside it. The still picture only shows if WebGL fails, or if the scene isn't drawing after 4 s (then the live scene fades over it with no opening). The opening clock starts once the scene has drawn 4 frames. The orb's button mounts at that point and gets the words' timeline. The Enter key is ignored until the orb has lit.
- `src/App.jsx`: going Back from the store passes `skipIntro`.
- `src/portal/layout.js`: shared opening helpers (`beat`, `introTime`, `introLine`, `smooth`).
- `layers/Scene.jsx`: the picture starts dark. The gate stays shut except for the part that has opened, and the gate light spreads outward over the water and sand as it opens. The gold thread lights the water around it and pools on the sand. Light rays fade in during the darkness beat, and caustics fade in as the gate opens.
- `layers/GateSky.jsx`: three cloud layers that each drift and turn their own way, using the same noise budget as before. Also draws the gold thread (flicker plus a moving hum), the opening that widens from the middle with glowing edges, and the clouds pouring in and unfolding.
- `layers/BinaryColumns.jsx`: rewritten as three instanced rows (one draw call each, both sides together). Every column has its own speed, brightness and height, and each row has its own parallax. Back rows are blurred for free by sampling a smaller mipmap level. In the opening the columns rain in from the top with a bright leading edge: back row first, then middle, then front, staggered.
- `layers/GatherBits.jsx` (new): 96 glowing bits, one per real bit of "Binary Drool", in one draw call. Each one flies off a pillar on an arc and lands on its own spot in the block, then fades as the HTML block takes over. It is only drawn during the opening.
- `layers/Orb.jsx`: the orb eases to the size of the current word (two smoothing steps, done in about one word change). In the opening a ring of light traces round clockwise from the top with a spark at its tip, then the orb fills in. It also passes the base text size to the HTML as `--t`.
- `src/portal/OrbLabel.jsx`: each word is measured by its real letter shapes (canvas text metrics), not its line box, and the orb is told the current word's diameter. Text size no longer depends on the orb size, so the words don't grow or shrink while the orb does. Adds the opening timeline: empty, then the block (its scramble and lock-in squeezed to fit before ENTER), then ENTER, then the normal loop. The button is disabled until the orb has lit. Its timers pause while the tab is hidden and still work with React's double-run in dev.
- `layers/Figure.jsx`: he starts as a dark silhouette, and his body light and rim light come up with the gate.
- `layers/Sparkles.jsx`: the sparkles fade in out of the dark.
- `src/portal/StaticPortal.jsx` + `portal.css`: the backup orb also hugs each word and eases its size. Canvas fade rules updated, the orb fades in when there's no opening, and the button is disabled during the opening. Calm mode keeps its fade.
- `PORTAL_GUIDE.md`: new section "3. The opening", how the orb sizes itself, a table of the pillar row knobs, and updated knob table rows.

### 3. The opening timeline (speed 1, about 6.4 s)

| Beat | Start → end (s) | What happens |
|---|---|---|
| darkness | 0.0 → 1.6 | black water at 14% brightness (`darkLevel`); sparkles and light rays fade in; he's a silhouette |
| line | 0.8 → 1.8 | the gold thread shoots up from the sand to the top of the gate, flickering and humming |
| open | 1.6 → 3.1 | the thread widens into the gate; the clouds pour in, turning and unfolding; light spreads over the sand; his rim light comes up |
| pillars | 2.2 → about 4.2 | columns rain in: back row from 2.2, middle from about 2.5, front from about 2.9 |
| gather | 3.1 → 4.6 | bits fly into the gate; the HTML block appears at 3.6 (`blockShowsAt` 0.35) and scrambles, then locks in |
| orb | 4.3 → 5.3 | the ring traces round (4.3 → 4.9), then the orb fills in (4.65 → 5.3); clickable from 5.3 |
| enter | 5.5 → 6.4 | the block dissolves into ENTER, then the loop goes ENTER → Binary Drool → languages → binary block |

Back from the store: no opening; the live loop fades in from black in 0.6 s, starting on ENTER. Reduce motion: no opening; 1.2 s fade, starting on ENTER. Slow start (over 4 s): the still picture, then the live loop fades over it.

### 4. Performance

The 30 fps cap, pixel ratios, bloom and auto quality are all unchanged.

| | high | medium | low |
|---|---|---|---|
| 0/1 columns (both sides) | 84 (48 back, 26 middle, 10 front) | 54 (32 / 16 / 6) | 34 (20 / 10 / 4) |
| Run 2 columns | 18 | 18 | 18 |
| Sparkles | 700 | 350 | 140 |
| Opening bits (only during the opening) | 96 | 96 | 96 |
| Gate cloud noise lookups per pixel | 14 (same as Run 2) | 9 (same) | 8 (same) |

- **Draw calls in the scene:** 12 (Run 2: 11). The columns went from 2 strips to 3 rows. During the gather beat there's one more (13) for the flying bits; it's hidden at all other times. The post effects are unchanged.
- **Extra pixel work:** the column quads now cover about twice the area the two strips did (more columns, overlapping). They are still one texture lookup and a few hashes per pixel, the cheapest shader in the scene.
- **Opening-only extras:** the thread and opening edges (one small noise lookup, inside a branch that's off once the gate is open) and the darkness/light math on the picture (switched off by a uniform once the gate is fully open).
- **Bundle:** main JS 1,329.9 KB (Run 2: 1,314.8). `home.html` 3.35 MB.

### 5. Calls I made on my own

1. **The loop starts on ENTER** after the opening, after Back and in calm mode. The block is first in the list, but the opening has just built it, and ENTER is the call to action.
2. **Text sizes are unchanged.** Only the orb hugs tighter. ENTER at `size: 1.75` is still a wide word, so its orb is only somewhat smaller than Binary Drool's. The languages get small orbs. If you want ENTER small, lower its `size`.
3. **The binary block keeps its exact Run 2 digit size**, so its orb is about the old size minus the smaller buffer.
4. **The buffer went from 9 to 7**, and it's now measured from the letter shapes rather than the line box, so the hug is much tighter.
5. **The block's scramble and lock-in run faster in the opening only** (about 1.9 s between appearing and ENTER, against 3.4 s in the loop) so the opening stays near 6 s. The loop timings and animation are untouched.
6. **The flying bits are the real 96 bits** and land on their own spots. The HTML block fades in as they arrive and does the scramble and lock-in.
7. **Gate light** spreads outward in a widening circle from the gate, so the sand and water light up from the gate outward.
8. **Back row blur** comes from reading a smaller mipmap level of the digit texture, so it costs no extra pass.
9. **Column rows:** back reaches 7% of the picture width further out than the strip and stops 5% higher; middle 3% and 2.5%; front sits on the strip. That makes the sides fuller and gives a sense of depth.
10. **The layer's own `binaryColumns.depth` is no longer used.** Each row's `depth` decides its parallax.
11. **Clouds:** the painted clouds are stirred a little harder (0.085 → 0.11) and the live layers mix in more strongly so the motion reads. The noise budget is unchanged.
12. **The orb can't be clicked or entered with Enter** until it has lit (5.3 s).
13. **Fixed undefined GPU math** (`pow` of a negative number) in the orb ring, which was there before this run, and avoided it in all the new shaders.

### 6. Broken or unfinished

- **Nothing was looked at in a browser** (by rule). Both builds are clean. I checked the shaders by reading them; they could not be compiled here. If you only see the still picture, or nothing after 4 s, a shader failed: the browser console names it.
- **The opening's timing and look are untested by eye.** The brightness of the thread, the gate light spread and the darkness level are educated guesses. Everything is a knob in `intro`.
- **The landing spots of the flying bits** are worked out from the block's layout, not read from the page, so they may sit a hair off the HTML digits. They fade out as the block fades in.
- **The cloud look has changed** (stronger live layers). If the painted art gets lost, lower `gateSky.opacity` or the layer speeds.
- **If you switch tabs during the opening**, the 3D part pauses while the words' timers pause on their own clocks, so the two can drift by a frame or two.

### 7. Look at first

1. Double-click `home.html` and watch the first 6 seconds. Then retime the opening in `intro`.
2. Watch the orb change size through one full loop. Check that ENTER, Binary Drool and the block all clear the ring.
3. Look at the three column rows. Tune each row's `count`, `brightness` and `blur` in `binaryColumns.rows`.
4. Watch the gate clouds for 20 seconds. Tune `bigSpeed`, `midSpeed` and `wispSpeed`.
5. Press F to check the frame rate on your machine.

---

## Run 2 (2026-11-24)

### 1. Model and how the run went

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code.

**This run was interrupted.** The computer overheated and shut down partway
through. The likely cause was the headless browser speed test (`scripts/perf.mjs`),
which renders the 3D scene on the CPU. The run restarted from scratch: only
`perf.mjs` had been written before the shutdown, and it has now been deleted.
This time I used no browser of any kind and checked only with `npm run build`
and `npm run home`. Nothing was left running.

### 2. What changed, file by file

**Safety cleanup**
- Deleted `scripts/perf.mjs`, `scripts/check-home.mjs`, `scripts/browser.mjs`. Removed the `check` script from `package.json`.
- Uninstalled `puppeteer-core` (the only headless browser package) and removed its empty leftover folder. The lockfile has no puppeteer, playwright or chromium.
- Added the no-headless-browsers rule to the top of `PORTAL_GUIDE.md` and this file.
- Added `@fontsource/cinzel` (dev only, trimmed to 2.3 KB in the build).

**Performance**
- `src/portal/Portal.jsx`: the canvas no longer redraws on every screen refresh. A new frame driver draws at most `performance.maxFps` (30) frames a second, draws nothing while the tab is hidden, and watches the frame rate to drop quality by itself. Pixel ratio is capped at 1.5. Also: the load-in sequence and the orb sizing hookup.
- `src/portal/quality.js` (new): the quality levels (high, medium, low) and the live numbers for the meter.
- `src/FpsMeter.jsx` (new) + `src/App.jsx` + `src/styles.css`: press **F** to show or hide a frame rate meter. On the portal it shows the 3D frame rate and quality level; in the store, the page frame rate.
- `src/portal/glsl.js`: noise now takes a layer count (`fbmN`), normalized so fewer layers keep the same brightness.
- `layers/GateSky.jsx`: 25 → 14/9/8 noise lookups per pixel; wider soft fade at every edge (no box); its own `stir` knob; a little livelier.
- `layers/Scene.jsx`: caustics 10 → 6 steps (3 on low); rays 3 → 2 noise layers below high; rays drift a bit faster.
- `layers/Finish.jsx`: bloom runs at half resolution (`performance.effectsResolution`), with fewer levels, and is off on low quality.
- `layers/Sparkles.jsx`: count comes from the quality level (replaces `sparkles.phoneShare`).
- `layers/Orb.jsx`: 4 → 3 noise layers (2 below high); size now comes from the words.
- `layers/Figure.jsx`: rim light 12 → 8 samples below high; new soft contact shadow under his feet (`figure.shadow`).
- `src/store/store.css` + `Card.jsx`: no card animates at rest. The gold edge used to spin on every card all the time, and name cards had falling bits running all the time; now both play only on hover. The edge arc spins with `transform` and fades in with `opacity`; the shine follows the mouse with `transform` (it used to repaint a gradient); the hover shadow is a layer that fades in. The store background's drifting motes now move with `transform` instead of repainting, and the always-on shimmer on the Media "Coming soon" title is gone.

**Portal fixes**
- `scripts/cutout.mjs`:
  - **Paints out the baked binary.** It finds the gold digits, then rebuilds those spots from the real water just outside each strip (mirrored in, so ripples, light rays and sand carry on) plus the gate's glow fading out from the gate. Switch: `binaryColumns.paintOutBaked`; areas: `layout → bakedBinary`.
  - **Feet.** The man's gap is now filled by mirroring the sand from both sides (Run 1 averaged and blurred it, which was the smear). His box now ends at his soles (87.5%, was 87.8%, which took in part of the shadow), and the faded rows at his feet went from 10 to 2.
  - **Hoodie logo.** The triangle becomes an upward pentagon. The tool measures the ring's line (1.4px, gray 72) and the cloth color, erases the inside and redraws. Switch: `figure.logoPentagon`; spot: `layout → logo`.
  - All of this reruns by itself when the art or these settings change.
- `layers/BinaryColumns.jsx`: each column has its own speed (`speedVariety` knob). The strips start above the top of the picture (so no top edge shows when the layers slide) and only fade softly into the sand (`bottomFade`).
- `src/portal/portal.css` + `Portal.jsx`: load-in. It starts on black, the still picture fades in (1.2s), and once the live scene has drawn a few frames it blends over the picture (1.6s). The still picture is now the clean plate plus the man, so it has no stuck binary and has the new logo, and it adds nothing to download.

**Orb**
- `src/portal/OrbLabel.jsx`:
  - The cycle is ENTER → Binary Drool → binary block → the languages → loop. Each word stays `wordSeconds` (2s) plus `changeSeconds` (0.9s); the binary block has its own `seconds: 2.5`. The cycle pauses while the tab is hidden.
  - Every word is measured once its font loads. The orb is sized so the longest word fits with `orb.buffer` (9%) to spare, and every word stays on one line.
  - The binary block sizes itself to fill the orb. It shows 4 rows of 3 bytes in Noto Sans Mono: the bits start scrambled and flipping, then lock in one by one in random order, all inside the slot, then fade out with the normal word change. With "Reduce motion" turned on it shows the final bits without scrambling.
- `src/portal/fonts.js` + `scripts/build-fonts.mjs`: Cinzel 600, trimmed to just the letters used (2.3 KB), for ENTER and Binary Drool. ENTER's text is 38% bigger than before.
- `StaticPortal.jsx`: the backup orb (no WebGL) is sized the same way.
- `portal.config.js`: new knobs `orb.textSize`, `orb.buffer`, `words[].seconds`, the `binary` word, `performance.*`, `qualityLevels`, `gateSky.stir`, `binaryColumns.speedVariety`/`bottomFade`/`paintOutBaked`/`paintOutThreshold`, `figure.logoPentagon`/`pentagonSize`/`shadow`, `layout.bakedBinary`, `layout.logo`. Removed: `orb.size`, `sparkles.phoneShare`, the old `quality` block.

**Store**
- `src/data/sites.js`: Pretty and Cooter are back as show-only cards (`hidden: false` by omission, `comingSoon: true`). Blurbs: Cooter "A crowdfunding platform with NFT gated chat." and Pretty "A trading bot."
- `src/store/cards.js` + `Card.jsx`: coming-soon cards render as a plain box, not a link. No URL or host is shown, they get a gold-edged "Coming soon" badge and "Not open yet" in the footer, and they still tilt and shine on hover.
- `src/data/previews.generated.json`: deleted everything fetched from cooter.xyz (the casino title and blurb) and from Pretty's page. There were no pictures from either in `public/cards/`.
- `scripts/fetch-cards.mjs`: never fetches `comingSoon` sites (or sections).

### 3. Performance, before → after

These are measured or computed without a browser (the frame rate itself has to be read with the F meter on your machine).

| | Before (Run 1) | After (Run 2) |
|---|---|---|
| `home.html` | 5.39 MB | **3.50 MB** (−35%): the unused original pictures no longer ship |
| `dist/` total | 3.13 MB | **2.44 MB** |
| Main JS | 1,305.7 KB | 1,314.8 KB (+9 KB of new code) |
| CSS | 39.6 KB | 44.4 KB |
| Frames per second | every refresh (60, or 120 on ProMotion screens) | **30 max** (`performance.maxFps`) |
| Tab hidden | the browser throttles it | **nothing drawn** |
| Store showing | portal removed | portal removed, renderer disposed (checked) |
| Pixel ratio (retina) | 2 | **1.5** high / 1.25 medium / 1 low |
| Scene pixels, 1440×900 retina window | 2880×1800 = 5.18M | 2160×1350 = **2.92M** (−44%) |
| Bloom pixels | full size, 5.18M, 7 levels | **half size, 0.73M**, 5 levels (off on low) |
| Pixels drawn per second (scene) | 5.18M × 60 = 311M (622M at 120Hz) | 2.92M × 30 = **87M** (−72%) |
| Particles | 700 desktop / 280 phone | 700 high / 350 medium (phones start here) / 140 low |
| Gate cloud noise lookups per pixel | 25 desktop / 15 phone | **14** high / 9 medium / 8 low |
| Caustic steps per pixel | 10 desktop / 6 phone | **6** high and medium / 3 low |
| Ray noise per pixel | 3 | 3 high / 2 below |
| Orb noise per pixel | 12 desktop / 6 phone | 9 high / 6 below |
| Rim light samples | 12 | 12 high / 8 below |
| Store animations always running on cards | 17 (10 spinning edges that repaint + 7 name-card bit falls) | **0** (all hover-only, transform and opacity) |

Auto quality: if the frame rate stays under 24 for 2 seconds, it steps down one level (high → medium → low). It never steps back up during a visit, so it can't flicker between levels.

### 4. Calls I made on my own

1. **Store open = no portal at all.** App.jsx already unmounted the portal in Run 1. I confirmed that this disposes the WebGL renderer and kept it that way, which is stronger than `frameloop="never"`.
2. **"Postprocessing at half resolution"** applies to the bloom, which is the expensive part. Vignette and grain are one cheap final pass at full resolution: halving it would blur the whole picture.
3. **Quality levels:** high = all particles, bloom with 5 levels, full detail, pixel ratio 1.5. Medium = half the particles, 4 bloom levels, lighter shaders, 1.25. Low = 20% of the particles, no bloom, lightest shaders, 1. Phones start at medium. This replaced `sparkles.phoneShare`. Auto only steps down.
4. **The still picture is built from the clean plate plus the man** (the same two files the 3D scene uses), not the original art. So it has no stuck digits, it has the pentagon, and the original pictures no longer ship (the 1.9 MB saving). To make that possible, `images.desktop`/`phone` in the config are now plain paths that only the cutout tool reads.
5. **Binary block layout: 4 rows of 3 bytes** (each row is 3 letters: "Bin", "ary", " Dr", "ool") rather than 3 rows of 4. A squarer block fills a circle better, so the digits come out bigger. Change `bytesPerRow` to try 4 (3 rows) or 2 (6 rows, about 33% bigger digits).
6. **The binary block gets 2.5s** instead of 2s, so the scramble and lock-in aren't rushed. Knob: its `seconds`.
7. **The orb is sized by the Cinzel words; the binary block fills whatever room is left.** Binary Drool on one line is the longest word, so the orb is now about 16.5% of the picture width (it was 11%). This is the honest trade-off between "bigger text", "one line" and "fits inside the orb". `orb.textSize` scales the text and the orb together.
8. **Baked binary removal method.** A first try (erasing thin bright shapes) left wide glowing gold bars, because the art glows between the dense columns. Instead, the tool mirrors the real water from outside each strip and adds a glow that fades out from the gate. The areas are 25.8–37.6% and 61.2–73.2% of the width, from 0 to 85.5% down.
9. **Contact shadow** under his feet: a soft dark pool on his own layer, so it moves with him. The long shadow in the art stays.
10. **Live strips start 6% above the top of the picture** so sliding never shows a top edge. They fade only at the sand.
11. **Gentle speed-ups:** clouds +33%, rays +43%, and the painted clouds get pushed about 20% further, so nothing reads as frozen. All of these are knobs.
12. **Gate edge fade** went from 4% to 16% of the gate width.
13. **Coming-soon cards** show "Not open yet" where the web address was. Cooter's URL stays in `sites.js` for later but is never shown or fetched.
14. **Store background:** the drifting motes now move with transform and the Media title's shimmer is gone. Neither was on a card, but both repainted constantly.
15. **Cinzel weight 600**, so it reads clearly at small sizes.

### 5. The Binary Drool bit sequence

8-bit ASCII, 12 bytes, 96 bits. Checked by hand and in code (it decodes back to "Binary Drool"):

```
B        i        n        a        r        y        (space)  D        r        o        o        l
01000010 01101001 01101110 01100001 01110010 01111001 00100000 01000100 01110010 01101111 01101111 01101100
```

How it shows on the orb (4 rows × 3 bytes):

```
01000010 01101001 01101110     B i n
01100001 01110010 01111001     a r y
00100000 01000100 01110010       D r
01101111 01101111 01101100     o o l
```

### 6. Broken or unfinished

- **Nothing was looked at in a browser** (by rule). Both builds are clean with no warnings. I checked the shader code by reading it; there was no way to compile it here. If the portal shows only the still picture, a shader failed to compile: the browser console will say which.
- **Orb size:** it's bigger than Run 1 (about 16.5% vs 11% of the picture width) because Binary Drool now sits on one line. Binary Drool's letter size is about the same as before; it reads bigger because it's all Cinzel capitals on one line. ENTER is 38% bigger. If you want the orb smaller, lower `orb.textSize`.
- **Binary block digits are small** (about 0.8% of the picture width). `bytesPerRow: 2` makes them about a third bigger.
- **Painted-out strips:** at the very top, the mirrored surface ripples make a faint V where they meet the strip's outer edge. There's also a faint vertical line where the strips meet the top corners of the gate. The live columns and clouds cover most of both.
- **The still picture only roughly matches the live haze and bloom**, so the 1.6s blend shows a gentle shift in glow rather than a cut.
- **The orb's size is measured from each word's line box**, so it's a touch roomier than the letters strictly need.
- **Auto quality never steps back up** during a visit (on purpose).

### 7. What to look at first in home.html

1. **Open it and watch the first 3 seconds:** black, then the picture fades in, then it blends into the live scene with no pop.
2. **Press F:** it should read about 30 fps, quality "high" (medium on phones). Leave it a minute and check that your computer stays cool.
3. **The pillars:** only live, moving 0s and 1s, each column at its own speed. No stuck digits behind them, no box edge inside the gate, and the columns run from the top down to the sand.
4. **The orb:** ENTER and Binary Drool in Cinzel (Binary Drool on one line, clear of the ring), then the binary block scrambling and locking in, then the languages.
5. **His feet** standing on sand with a soft shadow, and the **pentagon** on his back.
6. **The store:** cards should be still until you hover. Pretty and Cooter have the "Coming soon" badge, aren't clickable, and still tilt on hover.

---

## Run 1 (2026-11-24)

### 1. Model

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code.

### 2. What got built, file by file

**Setup**
- `package.json`: scripts `dev`, `build`, `home`, `check`, `cards`, `cutout`, `fonts`, `prep`. Vite 8, React 19, three, @react-three/fiber 9, drei 10, postprocessing.
- `vite.config.js`: the normal site build (`dist/`).
- `vite.home.config.js`: the single-file build (vite-plugin-singlefile) that becomes `home.html`.
- `index.html`: page shell with an inline orb favicon.
- `.gitignore`: covers `home.html`, `dist`, `node_modules`, `.cache`.
- `src/assets/portal-desktop.jpg` and `portal-phone.jpg`: copies of your `portal.jpg` (stand-ins).
- `src/assets/figure-*.png`: the man, cut out. `clean-*.jpg`: the picture with him painted out. `fonts/*.woff2`: tiny font subsets. All three are generated automatically.

**Portal** (`src/portal/`)
- `portal.config.js`: every knob, with a plain-English note on each line. Image swap is one line.
- `layers/index.js`: the ordered layer list. A new layer is one file plus one name in the list.
- `layers/Scene.jsx`: base picture, drifting light shafts, moving caustics on the sand.
- `layers/GateSky.jsx`: churning, swirling gold clouds. It stirs your painted clouds and blends fresh shader clouds on top. The gate breathes on a slow pulse.
- `layers/BinaryColumns.jsx`: live streaming 0s and 1s on both sides, with bright leading digits and flickering bits.
- `layers/Orb.jsx`: the glowing ENTER orb, floating, brighter on hover or tap. It also moves the HTML button over itself every frame.
- `layers/Figure.jsx`: the man on his own layer, with a gate-light rim that pulses with the gate.
- `layers/Sparkles.jsx`: gold motes near the gate, faint specks in the dark water, big blurry far specks.
- `layers/Finish.jsx`: underwater haze, then bloom, vignette and a touch of grain.
- `layers/_Template.jsx`: a starter file for new layers.
- `Portal.jsx`: the canvas, parallax (mouse and phone tilt), camera dive, gold-white flash, and the loading poster.
- `OrbLabel.jsx`: the orb's real HTML button and the cycling words with morph transitions.
- `StaticPortal.jsx`: backup portal for browsers without WebGL (CSS orb, same spot).
- `layout.js`: "cover the screen" math. Turns picture percentages into positions.
- `device.js`: phone vs desktop picture by screen shape, low-quality mode, reduced motion.
- `fonts.js` / `fonts.generated.css`: which font each orb word uses. The CSS file is generated.
- `glsl.js`: shared noise shader code plus `useShader`.
- `portal.css`: flash, orb button and word animations.

**Store**
- `src/data/sites.js`: all the links. Edit this file to add sites.
- `src/data/previews.generated.json`: fetched preview blurbs and pictures. Written by `npm run cards`.
- `public/cards/`: saved preview pictures, no hotlinking.
- `src/store/Store.jsx`: hero, section chips, sections, "coming soon", footer, and the fade-in from the gold flash.
- `src/store/Card.jsx`: animated card with 3D tilt, cursor shine, spinning gold edge, sheen sweep, and a styled name card when there's no picture.
- `src/store/cards.js`: merges sites.js with the fetched previews and packs the pictures into the build.
- `src/store/store.css`: the deep-water and gold look, plus phone layout and reduced motion.

**Tools** (`scripts/`)
- `cutout.mjs`: cuts the man out and makes the clean plate. Runs automatically, but only when the art or the settings change.
- `build-fonts.mjs`: trims each Noto font down to the letters the orb uses. Runs automatically.
- `fetch-cards.mjs`: `npm run cards` fetches og:image and description and shrinks big pictures.
- `finish-home.mjs`: moves the single-file build to `home.html` and warns if anything wasn't packed in.
- `check-home.mjs` + `browser.mjs`: `npm run check`, the headless test of home.html.

**Docs:** `PORTAL_GUIDE.md` (non-coder guide) and this file.

### 3. Calls I made on my own

1. **Layer order: Scene goes at the back.** Your list put the base picture 4th, behind GateSky, BinaryColumns and Orb. A solid picture would cover all three, so Scene is first and the rest follow your order.
2. **Clean plate.** Parallax slides the layers apart, which would show a second copy of the man in the base picture. So the cutout tool also paints him out of the base ("clean plate"), and he exists only on his own layer.
3. **The orb's words are HTML text, not 3D text.** 3D text libraries can't properly shape Tamil, Devanagari or joined Arabic. The browser can, and a real button also works with keyboards and screen readers. It's moved over the orb every frame.
4. **drei is installed but unused.** I first used drei's `<Html>` for the orb label, but it didn't come back after pressing Back from the store. I replaced it with my own positioning. drei stays in package.json because you asked for it.
5. **Fonts are trimmed** to only the needed glyphs. Each is 1–4 KB instead of megabytes (the full Chinese and Cuneiform fonts are huge). This reruns by itself when you change the words.
6. **Cutout and fonts run automatically** before `dev`, `build` and `home`. That keeps the art swap at one line, and they skip the work when nothing changed.
7. **Desktop crop.** The stand-in art is square, so a wide screen must crop top and bottom. I set the desktop `focus` to keep the man and the orb in view. The top of the gate is cropped on 16:9 screens. Wide final art fixes this.
8. **Phone positions** are the same as desktop for now, because it's the same picture. Only `focus` differs.
9. **Orb center** is at 49.6% / 49%: the gate's center, about 12% of the picture above his head.
10. **Card pictures** are imported from `public/cards/` and packed into the build, so they also work inside home.html. That's why `publicDir` is off.
11. **Book covers** were 2.3 MB PNGs. They're now 900px JPEGs (about 200 KB each). Portrait covers show whole over a blurred backdrop.
12. **Blurbs I wrote**, because the sites had none: Geocentrology ("Live 2D and 3D sky charts…") and Deck of Pain ("Fifty-four cards. One graveyard…"). I also wrote the store's hero line ("Everything beyond the gate") and the section blurbs.
13. **Cooter is hidden.** See section 8 below.
14. **Extras:** pressing Enter on the keyboard also enters. Tilt permission on iPhone is asked on the first tap that isn't on the orb. Browsers without WebGL get a still version with a working CSS orb.
15. **Hebrew uses the noun** כניסה (entry) rather than a gendered command. See section 4.

### 4. Translation check

All code points were confirmed against the Unicode database. I rendered all 10 words with the bundled fonts in headless Chromium, and all seven script fonts reported "loaded" with correct shaping: the प्र conjunct, the Tamil vowel signs, Arabic joining, and right-to-left Hebrew and Aramaic.

| Word | Script | Reading | Confidence |
|---|---|---|---|
| `01000101 01001110 01010100 01000101 01010010` | ASCII | E N T E R (0x45 4E 54 45 52) | ✅ certain |
| 𒆭 | Sumerian cuneiform (U+121AD, sign KU₄) | ku₄, "to enter" | ⚠️ **medium**: the sign is right for the verb ku₄, but it's a bare verb stem, not a command form. Worth a check by an Assyriologist. |
| प्रविश | Sanskrit (Devanagari) | praviśa, "enter!" (pra + √viś, imperative) | ✅ high |
| 进入 | Chinese (Simplified) | jìnrù, "enter" | ✅ high |
| כניסה | Hebrew | knisa, "entry / entrance" (the usual label on Hebrew enter buttons) | ✅ high. The command would be gendered: היכנס (m) / היכנסי (f). |
| 𐡏𐡅𐡋 | Imperial Aramaic | ʿul, "enter!" (imperative of ʿ-l-l; compare Syriac ܥܘܠ ʿūl) | ⚠️ **medium**: the root and form are standard Aramaic, but the spelling with the vowel-letter waw is my reconstruction. Old texts may write just 𐡏𐡋. |
| நுழைக | Tamil | nuḻaika, "enter" (formal command) | ✅ medium-high. The plain command is நுழை. |
| ادخل | Arabic | udkhul, "enter!" (m. sg.) | ✅ high. A neutral alternative is دخول ("entry"). |

### 5. Figure cutout

**Good.** It's a threshold flood-fill from a point on his back, kept inside a box around him, with soft anti-aliased edges, pinholes filled, and a fade into his shadow at the feet.
- The hood, shoulders, arms, the gap between his legs, and the triangle logo all came out clean.
- Small flaws: a thin warm fringe on parts of his outline (gate glow baked into those pixels) and a few shadow specks by his shoes. Both are pixels from your own art in the exact same spot, so on screen they're essentially invisible. The rim light also fades out near his feet.
- The clean plate (him painted out) is a smooth smear of gate light. It only ever peeks out a few pixels at his edges when the layers slide.

### 6. Pretty safety check

**FAILED → `hidden: true`.** Rendered in a headless browser without logging in, https://pretty-neon.vercel.app shows the full "PrettyMEV" dashboard:
- a WALLET SYSTEM panel with a "Connect" wallet button
- hardware-wallet panels labelled Ledger #1 OWNER and Ledger #2 SWEEP, with balances
- KMS signing hot-wallet panels
- DEPLOY buttons for executor contracts on Base, Mainnet and Arbitrum
- engine LIVE/STOPPED controls, P&L, trade history and Export Tax CSV

It stays out of the store until it's behind a login.

**Also hidden: Cooter.** https://www.cooter.xyz now redirects to a Turkish betting and casino "news agency" full of Jojobet gambling spam, not your game. It looks like the domain lapsed or was taken over. I set `hidden: true` so your home page doesn't link to it. Remove the flag once the domain is yours again.

### 7. Cards

- **Real preview pictures (3):** QUICKSILVER, SOMNIFERUM, AstralPair
- **Styled name cards (7):** Methadone Motel, Geocentrology, digiSHROOMS, digiBUDS, Deck of Pain, Limbo Message, Billshed
- **Hidden (2):** Pretty (safety), Cooter (domain is gambling spam)
- **Media:** a "Coming soon" panel

### 8. Broken or unfinished

- **The camera dive is untested at real speed.** Headless software rendering is too slow to watch it. The flash, the store fade-in and the Back button all pass, but watch the dive on a real screen and tune `transition.pushSeconds` / `pushDepth` if needed.
- **Not tested on a real phone or in Safari.** Only headless Chromium, at phone size with touch emulation. iPhone tilt needs a permission tap.
- **The stand-in art is square,** so the top of the gate is cropped on wide desktop screens. Fix: wide desktop art and tall phone art.
- **The JS bundle is 1.3 MB** (370 KB gzipped), mostly three.js and postprocessing. That's fine for now and can be trimmed later.
- **home.html is 5.1 MB.** It holds both pictures, the clean plate, the cutout, fonts (including some unused .woff fallbacks of about 100 KB) and card pictures.
- **Cooter and Pretty need your decision** (see sections 6 and 7).

### 9. What to look at first when you open home.html

1. **The orb.** Watch it cycle all 10 words (about 26 seconds). Check each script looks right to you, and hover over it to see it brighten.
2. **Move your mouse slowly** across the screen. Check the layers slide in depth and that no second man appears behind him.
3. **The man's rim light.** It should glow gold on his edges and breathe with the gate. Look closely at his outline for cutout fringes.
4. **The gate clouds and the binary columns.** Check the speed and brightness feel right. Knobs: `gateSky.speed`, `binaryColumns.speed`, `finish.bloom`.
5. **Click the orb.** Watch the dive, the gold-white flash and the store fade-in.
6. **The store.** Hover the cards, check the blurbs, and decide about Cooter and Pretty.
7. **Press Back.** You should land on the portal again.
8. **Make the window tall and narrow** (phone shape). The phone layout should kick in with the orb still dead center above his head.
