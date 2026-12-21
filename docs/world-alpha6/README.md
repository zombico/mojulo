# Alpha 6 · Last Train

Can a fresh director carry a single image into a traversable 3D scene? We started from Alpha 5E and replaced Bellwater with a new commission. The only image used for direction and evaluation was a 1536 × 1024 GenImg painting.

> A single original aspirational environment painting for a playable 3D world, landscape 3:2. A tiny mountainside railway station at dusk looking out over a densely inhabited alpine valley, intimate and expansive at once. Quiet magic of catching the last train home. On the left a sheltered stone platform with a characterful little warm illuminated station house, projecting canopy, amber lamps, timber beams and a bench. Railway tracks disappearing around a bend, a winding pedestrian descent into town visible, scattered pinpoints of homes receding into atmospheric depth on the right, layered mountains, a pale apricot horizon fading to deep blue. Choose a clear physically plausible single perspective with striking silhouettes from a slightly elevated pedestrian viewpoint. Evocative hand-painted game environment concept art, confident shapes, restrained detail, rich light and shadow, tactile materials, expressive edges, beautiful coherent colour. Keep areas of quietness. Empty station. No people, vehicles, legible text, typography, borders or interface. Full bleed, one picture only.

The director received brief.md and the PNG, authored direction.md before construction, then reviewed five first-pass renders in critique.md. A separate implementing agent interpreted the painting, chose metric dimensions, built the meshes, and iterated on the lighting and geometry. The director selected checks and priorities. This was a collaboration, with manual registration and multiple previews during refinement. No learned 3D reconstruction or automated pixel fitting was involved.

The camera stayed at 1.72 m, with 1120 px focal length and principal point (768,584). The ridge profiles use angular observations extruded at guessed depths. A shared Three.js mesh, procedural shaders and sprite glows render all views. The scene never loads the painting. The comparison UI and scoring script do. The original view informed the reconstruction throughout, so the scores measure fit on that frame. No second ground-truth image exists.

## Results

| Original frame | First build | Refined |
| --- | ---: | ---: |
| Mean absolute channel error out of 255 | 32.90 | 29.29 |
| Pixels within ±16 in all RGB channels | 14.47% | 17.57% |
| Exact RGB matches out of 1,572,864 | 24 | 12 |

The roof cutout recovered the sunset. The reverse view gained a tunnel and the lower lamp stopped obscuring the station. The largest remaining tile error is in the upper station and tree silhouette, 52.17 up from 44.59. The refined frame improved overall while getting worse there. The village, trees and snow still look faceted. Backside terrain is approximate. The bridge and river have poor visibility. The image is far from a pixel match.

The hoverbot sampled 27.9 m of platform and 16.5 m of lower walk at 10 cm spacing. See checks.txt. No missing floor or steps over 35 cm were reported. A second check intersected the actual triangles at each sample and four 18 cm offsets. All 2,230 vertical probes found their highest surface below 1.85 m of headroom within 8 cm of the nominal floor. Thin vertical obstacles can escape this test. The two constrained walks are separate. The valley and tunnel are scenery.

## Replay

Use an installed Mojulo checkout with its capture dependencies and Chromium. For the recorded run we used Three 0.187.0 via THREE_BUILD pointing at its npm build directory, Puppeteer Core 24 and Chromium 133 with SwiftShader. Without the override the page uses the repository vendor build. Pixel counts can vary with renderer. The render and clearance checks run without the reference. For comparison use Save original PNG in Last-Train.html, placing reference.png in the output directory. audit.py verifies the file hash. The viewer embeds the PNG, render captures and Three.js with its license.

```sh
root=$PWD
src="$root/docs/world-alpha6"
mkdir -p /tmp/station-output
cd /tmp/station-output
node "$src/render.mjs" 1
node "$src/render.mjs" 2
python "$src/audit.py" > scores.json
for i in 1 2 3 4; do
  for j in 1 2; do
    convert "pass$j-$i.png" -resize 1080 -quality 90 "pass$j-$i.jpg"
  done
done
node "$src/build.mjs"
```

Use Python with Pillow and NumPy and ImageMagick for the comparison package. Set ROUTES_ONLY=1 on the second render for just the traversal checks. First-pass scene sources are frozen in first/. Both builds share capture and pose code. No runtime or chip contracts changed.
