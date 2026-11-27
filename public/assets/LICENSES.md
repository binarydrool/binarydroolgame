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

## The font (Run 15)

The note in the jar ("you won ♥", the game's only words) is drawn in **Caveat**, a
handwriting font, under the **SIL Open Font License 1.1** (https://openfontlicense.org).
It is not in this folder: it comes from the npm package `@fontsource/caveat` (5.3.0)
and Vite bundles its files into the build (`src/styles.css` imports `latin-400.css`).
The note is drawn into a texture once, under the black (`src/world/note.js`).

| Font | What | Source | Page | License |
| --- | --- | --- | --- | --- |
| Caveat (latin, 400) | the note's handwriting | Fontsource `@fontsource/caveat` (Copyright 2014 The Caveat Project Authors, https://github.com/googlefonts/caveat) | https://fontsource.org/fonts/caveat | SIL OFL 1.1 |
