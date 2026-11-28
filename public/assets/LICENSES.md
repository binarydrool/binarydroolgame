# Asset licenses

Every texture and the HDR here is **CC0 1.0 Universal** (public domain dedication:
https://creativecommons.org/publicdomain/zero/1.0/). Made by `tools/fetch-assets.mjs`
(downloaded, sized down and packed; machine maps are strips of 512 px layers).

| File (layer) | What | Source | Page | License |
| --- | --- | --- | --- | --- |
| machine_*.webp (layer 0) | polished brass | ambientCG `Metal048B` | https://ambientcg.com/view?id=Metal048B | CC0 1.0 |
| machine_*.webp (layer 1) | aged brass with patina | ambientCG `Metal058B` | https://ambientcg.com/view?id=Metal058B | CC0 1.0 |
| machine_*.webp (layer 2) | dark iron | ambientCG `Metal063` | https://ambientcg.com/view?id=Metal063 | CC0 1.0 |
| machine_*.webp (layer 3) | rusty iron | Poly Haven `rusty_metal_02` | https://polyhaven.com/a/rusty_metal_02 | CC0 1.0 |
| machine_*.webp (layer 4) | carved stone (tinted dark in the shader) | Poly Haven `rock_pitted_mossy` | https://polyhaven.com/a/rock_pitted_mossy | CC0 1.0 |
| machine_*.webp (layer 5) | old wood | Poly Haven `dark_wooden_planks` | https://polyhaven.com/a/dark_wooden_planks | CC0 1.0 |
| machine_*.webp (layer 6) | sea rock | Poly Haven `dark_rock` | https://polyhaven.com/a/dark_rock | CC0 1.0 |
| sand_*.webp | sea floor sand | Poly Haven `coast_sand_01` | https://polyhaven.com/a/coast_sand_01 | CC0 1.0 |
| env.hdr | reflections (industrial pipes and valves) | Poly Haven `industrial_pipe_and_valve_01` (1k) | https://polyhaven.com/a/industrial_pipe_and_valve_01 | CC0 1.0 |

Poly Haven: https://polyhaven.com/license · ambientCG: https://docs.ambientcg.com/license/

## The fonts

Every font is under the **SIL Open Font License 1.1** (https://openfontlicense.org).
None is in this folder: they come from the npm `@fontsource` packages and Vite bundles
their files into the build (`src/styles.css` imports them). (Run 29: the jar's note has
been a hand drawn heart with no words since Run 25, so Caveat now sets only the printed
cheat sheet's title.)

| Font | What | Source | Page | License |
| --- | --- | --- | --- | --- |
| Caveat (latin, 400) | the printed cheat sheet's title | Fontsource `@fontsource/caveat` (Copyright 2014 The Caveat Project Authors, https://github.com/googlefonts/caveat) | https://fontsource.org/fonts/caveat | SIL OFL 1.1 |
| Noto Serif Display (latin, 400 and 400 italic) | the display face: names, titles | Fontsource `@fontsource/noto-serif-display` (Google, https://github.com/notofonts) | https://fontsource.org/fonts/noto-serif-display | SIL OFL 1.1 |
| Noto Sans (latin, 400) | the hints and notes | Fontsource `@fontsource/noto-sans` (Google) | https://fontsource.org/fonts/noto-sans | SIL OFL 1.1 |
| Noto Sans Mono (latin, 400 and 600) | bits, digits, the loading ring's 0s and 1s | Fontsource `@fontsource/noto-sans-mono` (Google) | https://fontsource.org/fonts/noto-sans-mono | SIL OFL 1.1 |

## The music (Run 29)

`public/audio/underboria-01.m4a` to `-10.m4a` are the game's own music, cut by
`tools/cut-music.mjs` from the owner's original (`media/original/audio.m4a`, kept out of
git). It is **not** one of the CC0 assets above: its rights are the owner's. (The cut is
made with ffmpeg from the `ffmpeg-static` dev package, a build tool only: nothing of
ffmpeg is in the game.)
