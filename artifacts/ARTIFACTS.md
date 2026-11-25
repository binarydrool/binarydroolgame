# Artifacts: the portal reference shelf

This folder is a trimmed copy of the binarydrool.com site, kept only as a
reference for how the portal looks and works. **The game never imports from
here.** Anything the game needs is copied into the game's own `src/` folders.

Safety: `.git` was deleted first (there was no `.vercel` folder in the copy),
and `vercel.json` was removed, so this folder can never reach the GitHub repo
or the Vercel project. It has no `node_modules` and does not build on its own.

## What was kept

| Piece | What it is |
| --- | --- |
| `PORTAL_GUIDE.md` | The plain-English guide to the portal: every knob, the opening's timing, the layer system. Read this first. |
| `src/portal/portal.config.js` | Every portal knob with notes: positions in the picture (percent), the opening, each layer's colors and speeds, performance and quality levels. |
| `src/portal/Portal.jsx` | The portal's shell: the 3D canvas, the 30 fps frame driver (stops when the tab is hidden, steps quality down when frames drop), lost-context recovery, the still poster under the canvas, the camera's opening zoom and the dive on enter. |
| `src/portal/layout.js` | Turns picture percentages into 3D positions ("cover" crop with a focus point), plus the opening's shared timing math. |
| `src/portal/glsl.js` | Shared shader noise (value noise, fbm) and the material helper every layer uses. |
| `src/portal/quality.js`, `device.js` | Quality levels and the screen/device check. |
| `src/portal/layers/` | The painted look, stacked back to front (order in `layers/index.js`): |
| · `Scene.jsx` | The clean picture, light rays from the surface, caustics on the sand. |
| · `GateSky.jsx` | The live churning gold clouds inside the gate (stirs the painted clouds, three noise layers) and the broken inner edge light. |
| · `GateEdges.jsx` | Binary, drips and sparks running down the gate's edges. |
| · `BinaryColumns.jsx` | The binary pillars: three depth rows of falling 0s and 1s plus "pops". Digits come from a tiny 0/1 canvas atlas. |
| · `Orb.jsx`, `GatherBits.jsx` | The glowing orb (smoky amber glass, ring, halo) and the bits that fly in to form it in the opening. |
| · `Figure.jsx` | The man, cut out, with the gate's light rimming his edges. |
| · `Sparkles.jsx` | Floating gold motes, faint specks and far blurry specks. |
| · `Finish.jsx` | Underwater haze, bloom, vignette and film grain. |
| · `_Template.jsx` | Starter file for a new layer. |
| `src/portal/OrbLabel.jsx`, `StaticPortal.jsx`, `fonts.js`, `fonts.generated.css`, `portal.css` | The orb's HTML words (ENTER and the languages, the binary block), the no-WebGL fallback, the font setup and the portal's CSS. |
| `src/assets/portal-desktop.jpg`, `portal-phone.jpg` | The original painting (1254 × 1254; the two files are identical). |
| `src/assets/clean-desktop.jpg`, `clean-phone.jpg` | The "clean plate": the painting with the man and the baked-in digits painted out. |
| `src/assets/figure-desktop.png`, `figure-phone.png` | The man, cut out on a transparent background (same size as the painting). |
| `src/assets/fonts/` | Trimmed script fonts for the orb's words (Outfit "enter", cuneiform, Aramaic, Devanagari, Chinese, Hebrew, Tamil, Arabic, the tagline). |
| `src/assets/.cutout-stamp` | Marker the cutout tool uses to skip unchanged work. |
| `scripts/cutout.mjs` | Makes the clean plate and the man's cutout from the painting. |
| `scripts/build-fonts.mjs` | Trims the script fonts to the letters used. |
| `src/FpsMeter.jsx`, `src/styles.css`, `src/main.jsx`, `src/App.jsx`, `index.html` | The site shell: the frame rate meter (`?perf`), global colors and fonts. `App.jsx` still mentions the store, which is gone; it is kept only to show how the portal was mounted. |
| `package.json`, `package-lock.json`, `vite.config.js`, `.gitignore` | The site's stack and versions (Vite 8, React 19, three 0.187, React Three Fiber 9, postprocessing). Reference only. |
| `licenses/noto-sans-OFL-1.1.txt` | License for the Noto fonts. |
| `SUMMARY.md` | The site's run-by-run history (portal and store), kept for the reasoning behind portal decisions. |

## What was removed

- `node_modules/`, `dist/`, `.cache/` (build logs, scratch scripts, the npm cache), `home.html` (the 11 MB single-file build).
- `.git/` (deleted first), `vercel.json`, `vite.home.config.js`, `scripts/finish-home.mjs`.
- The store: `src/store/` (store page, info cards, galleries, video, icons, covers, the wallet card and its QR code), `src/data/` (books, sites, previews), `thumbnails/`, `public/cards/`.
- Store-only scripts: `build-icons.mjs`, `build-covers.mjs`, `build-gallery.mjs`, `fetch-cards.mjs`, `make-placeholders.mjs`.
- Store-only licenses: the icon list (`licenses/README.md`), Noto Emoji, potrace, sharp, qrcode, opentype.js.
- `.DS_Store` files.

## What the game copied from here (Run 1)

- The clean plate and the man's cutout (`src/assets/`), used by the opening frame.
- The portal layers, `layout.js` and `glsl.js`, adapted into `src/frame/` to draw the
  painted frame in its finished state (no opening, no orb words).
- The cloud, caustic, ray, sparkle and binary digit shader ideas, rebuilt for the 3D
  world in `src/world/`.
- The frame driver idea (30 fps cap, pause when hidden, auto quality) and the `?perf` meter.
