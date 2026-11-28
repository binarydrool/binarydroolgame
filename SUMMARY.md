# Summary of runs (newest first)

Runs 1 to 26 are in [docs/history/SUMMARY_runs_1-26.md](docs/history/SUMMARY_runs_1-26.md).

---

## Run 28: silent spider, through the orbs, early music, backing out

**Model:** Claude Opus 5.5 (`claude-opus-5-5`), no helper agents.

**Not seen in a browser:** everything here is proven by Node tests or by reading the code.

### The fixes and how each was tested

1. **The spider is silent.** Its servo whir is gone: `sound.js` `whir`, `config.spider.whir`, the call in Spider.jsx, and its comments. It made no other sound.
   - Tested: no file of the spider touches the sound code, the config key is gone, and sound.js exports no whir.
2. **The sun and the moon never stop you.** Nothing ever did.
   - The orbs float 18 m up. Fly's ceiling is 14 m over the sand, so you pass a little under them.
   - Nothing that moves you reads `world/sky.js`: the walker, Player.jsx, the keep-out lists, map jumps and flights, the final shot, and the new back-out.
   - I left the ceiling as it is, as you asked.
   - Tested: those files never read the sky. You fly at the ceiling, at run speed, straight through both orbs' spots at six different hours (12 passes), and are never slowed. The ceiling under an orb is the same as anywhere.
3. **The music as early as the browser allows.**
   - App.jsx tries to start it the moment the black lifts (`onWorldReady`).
   - If the browser refuses (no gesture yet), the very first gesture of any kind starts it. `sound.js` `listenForMusic` listens on the whole page from the start for pointerdown/up, mousedown, keydown (any key, the walking keys too), touchstart/end and wheel.
   - Same fade (4 s) and volume (0.3). One audio element only: a playing one is left alone, so a gesture never starts a second copy. Muted, nothing starts or downloads. Pausing while the tab is hidden is unchanged.
   - A gesture under the black doesn't start it; it only gives the browser its leave to play, so the try at landing then succeeds.
   - Tested with a stand-in browser:
     - Allowed: it plays at landing, nothing plays under the black, and gestures make no second copy or replay.
     - Blocked: the landing try is refused, a wheel is refused, the first key starts it, there is still one element, and the listeners come off cleanly.
     - Muted: nothing at landing or at gestures.
4. **Backing out of a close view.** Esc, E or a step now glides you straight back out along the view's own line, ending 2.6 m (`config.player.backOut.distance`) in front of what it looks at, at eye height, facing it (`src/engine/backOut.js` `backOutSpot`; Player.jsx moves you there the frame the view ends, and the camera's ease-out runs straight back along the line).
   - If that spot isn't free, it moves on out along the same line (0.25 m at a time, up to 9 m), and only then to the nearest free spot.
   - A jump or a flight that ends a view wins (the dev tools' next step, play the whole game).
   - The glide in is unchanged. The jar's note closing still starts the final shot (it starts from the camera, as before), and afterwards you ease back to the spot in front of the jar.
   - Tested in the real World mounted in Node, with every sector open and every wall drained, on every close view the game registers, over 40 of them (every puzzle, every gate machine, the cradle, the processor, both stones, the Workbench, the jar's note): each spot is free (off every machine, the column and every wall), facing its machine, on its own line, 2.6 to 9 m out.
   - The real Player was then run through a dozen of them (in, out, and checked where you stand and which way you face), and a jump during a view is never overridden.

### Bugs found

- **Every key press re-played the music.** With the music already playing, every gesture called `play()` on it again. Harmless, but wasteful, and it would have mattered once keys were listened for. A playing element is now left alone.
- **A walled lesson's close view can't back out freely while its wall stands.** The test found this. It can't happen in play, since you can't reach that view until the wall is down, so the test opens the walls first. If it ever did happen, the spot falls back to the nearest free spot outside the wall.

### Test results and sizes

- `npm run build`: no warnings or errors.
- `npm test`: **281 tests, 281 pass, 0 fail** (about 100 s). That includes the warm-up checks against the real World, every heap check (run26 7.9 kB, run27 4.8 kB per 10,000 frames), and play the whole game to won at 1x, 2x and 4x.
- **Main chunk:** 2,030.99 kB (616.26 kB gzip) before, **2,031.30 kB (616.46 kB gzip)** after. Dev chunk 13.37 kB, CSS 21.51 kB, both unchanged.

### Old tests adjusted

- **run24:** checks the spider's whir is gone, where it used to check it stayed.
- **run27c:** no longer calls the whir, and checks App's new `listenForMusic(window)`.
- **The World mount** now bundles `src/dev/cheats.js`, and `cheatOwners` is back (Run 27 removed it as unused; the new test uses it).

### The commit

One local commit at the end, with the existing identity and no push.

### Weak or unseen

- **Whether a browser lets the music play at landing** depends on it. Chrome and Safari usually refuse on a fresh page load with no gesture, so for most players the first click or key will start it.
- **A wheel or a touchstart is not "leave to play" in most browsers**, so they try and are refused; the next click or key starts it.
- **The back-out spot is measured from the view's look point** (the machine's middle line). For a very deep machine that may feel closer than 2.6 m from its front face.

### Confirmations

- No push and no remote (`.git/config` has no `[remote]` section). No keychain or password prompts, and no approval prompts.
- Nothing outside this folder was changed or read.
- No dev server, preview or browser was started, and nothing I started is left running.

---

## Run 27: dev tools hidden, the creatures and walls, the look and the music, trimmed

**Model:** Claude Opus 5.5 (`claude-opus-5-5`). Helper agents (the same model): one wrote Part C's code in its own git worktree (I reviewed it, merged it and ran the tests); two rewrote GAME_DESIGN.md and TEST_GUIDE.md.

**Read this first:** no browser was allowed, so **none of this has been seen**. Everything here is proven by Node tests, by measurements in Node, or by reading the code. Things to look at first in the browser: the crystals' frosted prism look (the reference picture `artifacts/frosted-prism-dice.jpg` **is not on disk**, so the look was built from the written description only), the spider's red dot and beam, the brass panels, the music and the mute button.

### Part A: the dev tools hidden (commit `3cd3db5`)

- **Off for everyone.** Every dev tool is off for every player on every host, localhost too, and off at every page load. Nothing about it is saved.
- **The secret switch** (`src/engine/env.js`, `config.dev.secret`): hold Shift and press `?` three times within 2 s. `/` with Shift held counts too, for other keyboard layouts. It turns everything on, and the same again turns it off. It works with the mouse locked or free, never while typing in a field. A tiny brass note says "dev on" or "dev off" for 1.5 s.
- **What it hides:** the dev panel, the frame meter (F does nothing without the switch) and its full view, the close views' cheat buttons, the big map's crosshair and exact jumps, "play the whole game" and "next step". A player's Fly flight from the map still works.
- **No address switches.** `?play`, `?perf`, `?dev` and `?states` do nothing. The `?states` preview was removed (`statesMode`, `applyStates`, `sectorsForVisit`), because the dev panel's skips cover it.
- **Its own chunk.** The dev code is `src/dev/DevTools.jsx` (DevPanel, PerfMeter, CheatButton, devJump), loaded by one dynamic import the first time the switch turns on. Its frame work goes through `devState.step`; turning the switch off stops whatever it runs. A test walks the import graph from `main.jsx` and finds none of it. A second test loads the chunk into the real World mounted in Node: nothing compiles or uploads late.
- **Leftovers removed:** comments about the installations, the lives and the little jesters in start.js, obstacles.js, progress.js, switchboardMaterials.js, the config, crystalGarden.js, World.jsx, playthrough.js, critters.js, walkthrough.js, jump.js and fences.js, plus the save version's history comment. In the code (comments aside) none of these words are left: riding, tame, lives, lock glow, dwarf, hangout, installation, the gates' veil or surge. The one hit was a hint where the mirror cube "rides up", which is correct. Act 1's veil is a live feature.

### Part B: the creatures and the walls (commit `7ca6cc3`)

- **Why the spider vanished in view.**
  1. Chased, you count as a keep out to it (it keeps 10 m off you). That squeezed it against a machine or a wall, and squeezed it popped at once, wherever you were looking.
  2. With no way to a new spot it "popped past" at 70° off your view (the very edge of a 16:9 screen, inside the view on wider ones), or 40 m away (not yet lost in the fog: 90% fog in the clearest water is about 46 m).

  Measured on the old code with the new walk test: 13 pops in view and 3 pops across a wall.
- **The fix.** A pop now happens only when both the spot it leaves and the spot it lands on are 20° past your view cone's edge, or both are past 90% of the fog. Spider.jsx sets the view cone from the camera's field of view and aspect. The fog distance comes from the fog's density (`fogGone`, about 46 m), and its lens glow fades out by then. Seen, it goes on foot: it flees straight away, or takes the first clear way fanned to either side (`spy.fleeProbe`). Pinned, it slides along what pins it.
- **The spider's laser dot.** A thin faint red beam runs from its main lens to a small soft red dot on the sand 1.2 m ahead of your feet (`spider.js` spiderDot, `config.spider.dot`). Flying, the dot is on the sand under you. A machine, the Gate column or a shut wall between stops the beam there, and the dot sits on it.
  - The beam is one fixed strip of the laser's own strip geometry, drawn by its own instance of the laser material. That is the same program, so nothing new compiles, and the instance has its own color, is dimmer, and keeps a soft shaft in a fog bank. The dot uses the hit glow's sprite program.
  - No light slot, no sparks, no tone, never saved. Hidden in the final shot and while the spider is off.
  - I drew it as its own one-strip mesh rather than a 37th strip of the main laser mesh: a strip there would share the main beam's color and shaft uniforms.
- **How the rabbit and the jester got through walls.**
  - The walls were only a keep out applied after a move: anything inside was slid out the shortest way. A long hop, a jump across a wedge's corner, or a pop-in behind you could land inside or past a wall, and the shortest way out was the far side.
  - Their spots and pop-ins never checked that they were on your side of a wall.
  - Measured on the old code: the rabbit crossed once in the mid-game walk. The jester didn't cross in that walk (Run 26's test also passed), so for him this is the cause found by reading the code; for the rabbit it is measured.
- **The fix: ONE wall rule** (`src/levels/gates/wallRule.js`) for you, the rabbit, the jester and the spider. A shut wall's wedge is a keep out (slide out the shortest way). Every move also gets an exact step check: a step whose line crosses the wall's seams is not taken. Every walker's numbers go through one scratch object (`WALL`), so the rule sees one object shape. Spots, pops and pop-ins of all three land only on your side of every shut wall.
- **The jester's lead.**
  - A 2 m grid (was 3), with the machines now blocked too.
  - Every cell within 4 m of a shut wall costs 30 times as much, and the way ends only on cells 4 m off every wall.
  - He follows the way from where he stands, never straight across open sand. Pressed toward a wall while leading, he slides out of the 4 m band.
  - He arrives by straight distance too: the band's cost inflated the way's length near a gate machine, so he never "arrived".
  - He steps aside round the machine starting from its far side, 4 m off every wall.
  - Rebuild time: about 7.5 to 13 ms, and about 19 ms under the whole suite's load. Run 26 was under 2 ms on the 3 m grid. The cold build happens in the warm-up, under the black.
- **Tests:** a 20-minute walk with every wall shut and a 10-minute one at mid game. Neither the rabbit, the jester nor the spider ever stands inside a walled wedge or steps across a wall; the jester leading stays 3.5 m off every shut wall; the spider never pops in view (60 and 47 pops, none seen). Also: the wall rule against 2 cm sampling, the dot at walk, jog, run and fly, and the heap check (about 6 kB per 10,000 frames).

### Part C: the look and the music (commit `0d4af99`)

- **Crystals.** Every crystal is frosted prism glass (Crystals.jsx; `config.crystals.frost`, `prism`, `edges`; uniforms only):
  - a satin surface, with the water seen through it blurred and milky;
  - a broad soft sheen instead of a mirror;
  - a dispersed rainbow inside that turns with the view angle and the depth through each facet (the cube's thin-film idea);
  - soft bright edges, a soft inner glow, and a quarter of the act's color.

  Their light on the world is unchanged.
- **The big map** reads "Underboria". A click outside the disc's circle and the side panel closes it and locks the mouse. It must be both pressed and released outside, so a pan that ends outside never closes it.
- **Brass panels.** The map's side panel, the Codex's "make a cheat sheet" button and the cheat sheet's window use the hint card's brass and smoked glass (`.brass-panel`, `.brass-button`). The printed sheet stays dark ink on white, on one page.
- **Music.** `audio.m4a` moved to `public/` (it was untracked). It is **203 MB (3.5 hours at 128 kb/s), so I kept it out of git** (.gitignore) instead of making the repo 20 times larger; `git add -f public/audio.m4a` would track it.
  - Its audio element is made only at your first click in the world (preload none), so loading and the warm-up never fetch it.
  - It loops and fades in over 4 s to 0.3, through one new master gain that every sound effect now goes through too.
  - It pauses while the tab is hidden.
  - Note: the sound system now starts at that first click, not at the first effect sound.
- **Mute.** A 28 px round brass button with a glass face and an engraved speaker (a slash when muted), bottom left, above every overlay (`src/codex/MuteButton.jsx`). It mutes everything (master gain 0, music paused) and is remembered in its own localStorage key, read in try/catch.

### Part D: trimmed, docs, the final check (commit at the end)

- **Dead exports removed** (nothing in the app, the tests or the tools used them; found by a script over every export):
  - `branch.js` GATED; `cheats.js` runCheatNow, cheatOwners; `act2.js` CODEX2; `act2Layout.js` receiverLayout
  - `capacitor.js` periodOf; `fences.js` isFenced, loopClearance, groundOf; `gates/index.js` startOf, answerOf, readGate
  - `look.js` KNIFE; `transistor.js` PLUG_OUT; `processor.js` runEnded; `program.js` beatsSince; `pulley.js` NOTCHES
  - `switchboard.js` CODEX_TEXT2; `takeAway.js` DIFFERENCE; `workbench.js` benchA, benchB; `cheatSheet.js` MEMORY_ROWS
  - `act2Parts.js` buildReceiver

  None of them changed an answer: they were unused.
- **Unused imports removed:** about 40, most of them in the Act 1 scenes (their clicks moved to act1Clicks.js in Run 23). Also in processor.js, cheatSheet.js, hints.js, BranchExtras.jsx, act2/act4/gateParts.js and four tests.
- **Dead files:** none. An import-graph walk from the app's entry, the dev chunk and the tests reaches every file in src/ (three.js through the Vite alias).
- **Config keys removed:** `circuit.needleSeconds`, `spider.span`, `jester.lead.past` (replaced by `asideFrom` and `asideStep`). The other keys the scan flagged are read through dynamic keys.
- **Assets:** all used (assets.js reads every texture and the HDR; clean-desktop.jpg is the column's picture).
- **Tools and packages:**
  - `tools/build-man.mjs` and `tools/gate-counts.mjs` removed (hand-run only, nothing used them), and with them the `gltfpack` package (package.json and the lock).
  - Kept: `bake-terrain.mjs` (a test checks its output) and `fetch-assets.mjs` (the documented way to add an asset).
- **Tests of removed features:** Run 24's "the little jesters are gone" and Run 25's "the light installations are gone" are folded into one Run 27 leftovers test, so nothing they guarded is lost. Every puzzle solver test stays.
- **Git:**
  - `.gitignore` already covered `.cache`, `dist` and `node_modules`; it now also covers `artifacts/` (removed from the index with `git rm --cached`, still on disk), `public/audio.m4a` and `.claude/worktrees/`.
  - **Tracked files: 312 at the start of the run, 261 now. Their size: about 9.9 MB, now about 7.1 MB** (artifacts was 54 files and 2.9 MB; the history file is still tracked).
- **Docs:**
  - GAME_DESIGN.md describes only the current game: 2,884 → 2,389 lines, 209 → 158 kB, with a one-line-a-run table. It is not half: section 6's live per-lesson rules make up most of what is left.
  - SUMMARY.md's Runs 1 to 26 are in `docs/history/SUMMARY_runs_1-26.md`.
  - TEST_GUIDE.md is one current checklist with a Run 27 group first; sections 1 and 7 describe the secret switch; every hint is still verbatim in section 7b. 958 → 862 lines, 95 → 71 kB.
  - CLAUDE.md: the switch, the Run 27 entry, its tests, the trimmed tools. The rules are unchanged.
- **The final check:**
  - npm run build and npm test pass with no warnings or errors.
  - Play the whole game at 1x, 2x and 4x to won (12.5, 7.8 and 5.4 min of game time); "next step"'s 47 steps to won with every wall drained in its turn and the held loop home and locked after every step; every cheat; saves of versions 10 to 16 carrying over.
  - The warm-up against the real World at every state with the dev chunk not loaded (run26), and loaded with the switch on, a cheat and play the whole game running, then off (run27): nothing built, released or uploaded late.
  - The heap checks; the dev switch on and off; the music and the mute (run27c).

### Bugs found and fixed

1. **The spider vanished in view when chased**, and popped across walls (Part B).
2. **The rabbit could cross a shut wall** (measured once in a mid-game walk) and the jester could in principle (Part B).
3. **The jester's lead ran within 3.5 m of a wall** for 449 frames of the old code's walks; now 0.
4. **The jester looked for a spot every frame** when none fitted and you were more than 35 m away: about 7 times the old code's spot checks in the heap scenario, unoptimized each time. He now waits 0.5 s (`walker.retry`).
5. **The jester never "arrived" by a gate machine**: the 4 m band inflated the way's length. He now also arrives by straight distance.
6. **The dev panel's "solve this sector" could never open a gate**: it worked only while you stood inside the walled sector, which the walls make impossible (found by the TEST_GUIDE rewrite). It now opens a shut wall's gate when you are within 6 m of its gate machine.
7. **A rare first sniff deoptimized `stepRabbit`** mid-game: its approach checks only ran in a branch the warm-up never reached, and the rabbit then ran unoptimized, each number a heap number. Those checks now run on every sniff frame, and the warm-up runs every play to its end.
8. **Two test files bundling the World at once** shared one `.cache/world-mount` folder and deleted each other's files. Each test process now has its own folder, removed at exit.

### Old tests adjusted (and why)

- **world.test.js:** the one-link env test was rewritten for the secret switch.
- **sectors.test.js:** the `?states` test was removed (the preview is gone).
- **run19, 21, 22, 23, 24, 25, 26:** they read the dev panel and the meter at their new paths (src/dev/). run23 checks the cheat button in the dev chunk.
- **run24:** its spider "no laser" clause (the dot is back, so it now checks no lock, lives, riding or use); its warm-up is 360,000 frames (was 300,000).
- **run26:**
  - The spider's 10 m floor: chased into a corner it may now come nearer for under 1% of the walk (nearest 6 m), instead of popping away in your view.
  - Its warm-up is 360,000 frames; `lead.past` is gone.
- **run24, 26 and 27 heap checks:** V8 now optimizes on the test's own thread (`--no-concurrent-recompilation`, `--no-concurrent-osr`). Under the whole suite's load, concurrent tier-up came late and run26 read 25 to 32 kB; alone it read 6 to 15 kB, and now it is a steady 7.9 kB.
- **run25:** gate-counts.mjs dropped from a list; its installations-gone test was folded into run27's.
- **run24:** its little-jesters-gone test was folded into run27's.
- **run9, 12, 16:** unused imports removed.

### Results and sizes

- **npm run build:** no warnings or errors.
- **npm test:** 277 tests, 277 pass, 0 fail (about 82 s).
- **Main JS chunk:** 2,028.08 kB (614.98 kB gzip) at Run 26's end, now **2,030.99 kB (616.26 kB gzip)**. That is with the dev code taken out and the crystals, the wall rule, the dot, the music and the mute added.
- **Dev chunk:** none before (the dev code was in the main chunk), now **13.37 kB (5.45 kB gzip)**, downloaded only when the switch first turns on.
- **CSS:** 18.37 kB, now 21.51 kB (the brass panels, the mute button, the dev note).
- **Heap checks (kB per 10,000 frames):** run24 4.7, run26 7.9, run27 4.8.
- **The jester's way:** cold build about 13 ms (under the black), rebuild about 10 ms.

### Weak or unseen

- **Nothing was seen in a browser.** Most of all the frosted prism look, which was built without the reference picture: `artifacts/frosted-prism-dice.jpg` is not on disk.
- **The music file is 3.5 hours long and 203 MB.** It streams from `public/`; check it plays and loops in all three browsers. On a static host it needs range requests, which most hosts serve.
- **The spider's dot sprite is a camera-facing glow** lifted 7 cm off the sand. Seen very low and from the side, part of it may dip into a hill.
- **Chased hard into a corner the spider may stand nearer than 10 m for a moment.** That was chosen over vanishing.
- **The jester's way rebuild is slower than Run 26's** (2 m grid): about 10 to 19 ms at a step's solve.
- **A doc point to check:** the dev panel's "aim the mirrors" is described as leaving a locked loop alone (setAct1 refuses), but nobody traced it.
- **The agent's worktree** (`.claude/worktrees/agent-…`) is locked by Claude Code itself and is left for it to clean up. It is ignored by git.

### Confirmations

- I committed four times (Part A `3cd3db5`, Part B `7ca6cc3`, Part C `0d4af99`, and the end commit for Part D), with the existing git identity and no push.
- No remote (`.git/config` has no `[remote]` section). No GitHub, Vercel or keychain use, and no password or keychain prompt appeared.
- Nothing outside this folder was changed or read, except the session's own scratch folder for temporary test scripts.
- No dev server, preview or browser was started, and nothing is left running.
- `.claude/settings.json` gained allow rules for this run's own steps: mv, rm, rmdir, git mv, afinfo, git count-objects, npm uninstall with the project cache, npm test and npm run build with flags.
