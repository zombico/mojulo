# Pixel to Play 03E × Virtual Illumination × The Cost of Knowing

Build with `python build.py`. Run the offline HTML in WebGL2. The default enables the grid. Direct light switches to analytical evaluation, Light map shows the sources used, and Dim lamps scales the main outdoor diffuse and reflected light terms to 12%. Emissive artwork and separate accent lighting retain their appearance. The 03C profiler returns to direct mode. Optional local target.png and a/feedback.png and b/feedback.png enable the distributed edition's concept tabs.

## What persists

The existing 03B village shaders supply the light equations. A 97 × 41 × 133 grid at 0.2 world unit spacing records diffuse illumination at unit power for six axis normals and distance to the nearest contributing lamp. Two RGBA16F textures occupy 8,463,056 bytes together in GPU storage, plus CPU arrays. The application computes the volume on the CPU when entering the village. Slate's position list is checked on each use. Cedar's lamps have fixed positions and piecewise selection rules. Power changes scale the lookup. Rebuilding for a new camera, flash or wet surface is unnecessary.

The grid approximates existing unoccluded point lights. Occlusion and indirect bounces are outside this test. Oblique surfaces, areas near lamps, Cedar selection boundaries and positions outside the volume use the original calculation. Reflections, fog and lightning remain live. Slate still loops over the lamps for specular highlights. Green on the map identifies a diffuse lookup. Gold identifies a direct evaluation. Other materials and overlays can retain their own colours.

## Paired replay

With Playwright and Chromium installed, use `python run-study.py` from this directory to write separate rerun files and the 640 × 360 comparison plate. CHROMIUM optionally selects an executable. The bundled records use 480 × 270 and Chromium SwiftShader. Each row shares one world update between two independent post pipelines. Order alternates. The extra count pass classifies visible instanced village geometry excluding overlays and the ladder. Counts give other, direct, grid. Error is largest absolute RGB byte difference per pixel against direct evaluation. PowerDelta counts changed channels versus the recovered frame at identical time and camera.

| Measure | Cedar | Slate |
|---|---:|---:|
| Grid fraction after turn | 22.19% | 42.28% |
| Grid fraction during flash | 22.25% | 42.70% |
| Grid builds across 12 frames | 1 | 1 |
| CPU generation ms excluding upload | 88.3 | 128.5 |
| Pixels above 4 levels across 12 frames | 3 | 29 |
| Largest channel error | 17 | 31 |
| Median direct / grid ms after arrival | 254 / 257 | 566 / 549 |

Both dimming tests changed the image and both restores were byte-identical to the pre-dim grid frame. Timings include synchronized readback. There is one sample per condition. These measurements establish neither a hardware speedup nor 60 fps. Coverage measures diffuse light alone and cannot be compared directly with 03D's full shaded colour reuse.
