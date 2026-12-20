# Alpha 3E.1 · Bellwater Cut

Open the generated HTML offline. Start with the gorge, then market and bridge.
Compare letters before revealing the key. Record the first place you looked,
where your eye moved next and which area you would simplify. Letters are
stable across cameras. No responses are collected.

## Reproduce

Use Node 24 and Python 3 with NumPy, SciPy and Pillow with WebP support.
The optional sheet assumes DejaVu Sans at its Linux installation path.
From the repository root run in a fresh scratch directory.

```sh
src="$PWD/docs/world-alpha3e1"
cd "$(mktemp -d)"
node "$src/scene.mjs"
node "$src/raster.mjs"
python "$src/render.py"
python "$src/distribute.py"
python "$src/review.py"
python "$src/sheet.py"
```

The scene uses the S19 triangle generator with a group tag per triangle.
Alpha 2 live measurements and the Alpha 3D objective select lane 4200.
The same three covers and 263,744 total triangles feed all three cameras.
A study-specific CPU rasterizer generates shared depth, face and shadow
buffers. The large river top is intersected analytically. Other triangles
crossing the near plane are skipped. The palette and lighting are specific
to this study. No production renderer or simulation state changes.

## Treatment key

| Letter | Allocation |
|---|---|
| A | Authored connections between several subjects |
| B | Uniform |
| C | Stronger suppression outside the authored connections |
| D | Alternating emphasis in world coordinates |
| E | Concentration around one subject with a soft falloff |

Two channels control edge definition and material marks. Each mask is
normalized separately to a mean of 0.425 except C, which uses 0.145.
These are weights, not measured perceptual contrast. C varies both placement
and amount. A versus C alone cannot isolate the cause of a preference.

The fields use world coordinates, visible groups and screen-space filters.
Directions are authored separately for each view. The study tests still
images and does not establish gaze paths, moving-camera continuity,
autonomous direction or GPU performance. The builder checks budget tolerances
and verifies 15 distinct, decodable 1920 × 1080 frames.
