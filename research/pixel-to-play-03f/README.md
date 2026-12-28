# Pixel to Play 03F × Benevolent Shrine × The Moving Shadow

The night keeper patrols a circuit between the inn and the shrine approach. The camera can leave, return, and observe the same patrol. Find keeper moves to a nearby viewpoint. Wait holds the walking pose while rain, cloth and the flame continue. Extinguish isolates the light. Before removes the keeper, including contact and spill. Spill map shows the modeled reach in amber, body occlusion in violet and the view-dependent glint in cyan. It visualizes potential coverage even with the flame out. Use Test 720p with and without the keeper to compare the two paths on the same device.

## Runtime

The two village builds and 03E field remain intact. keeper.mjs constructs a joint hierarchy and batches geometry per rigid link. Distance around the loop drives stance, swing, arm, head and hanging lamp transforms. The lamp centre and both feet are obtained from the same 3D transforms used to draw them. The visitor samples the village floor and follows a fixed route. No autonomous navigation, dialogue or player collision is implemented.

One live contribution is added to each eligible village shader before fog. The fragment rejects distances beyond 4.5 world units. Within the radius it tests lamp rays against three simplified upright body volumes, adds a foot contact term and approximates a glint by mirroring the lamp below the local wet surface. The reflection updates when the viewer moves. No mesh shadow atlas, full reflected character, or static-wall occlusion of the moving source is modeled. Light can leak through thin walls. The range test is evaluated per fragment and the per-frame tests cost work. No new per-frame grid or full-scene shadow render is needed.

## Reproduce

Run these commands from this directory in the consolidation checkout. The optional concept and redesign tabs need the local 03E target.png and a/feedback.png and b/feedback.png. The game works without these images. The measurement scripts use Playwright and Chromium. Set CHROMIUM to override the browser executable.

```sh
python build.py
python capture.py cedar slate
python budget.py cedar slate
MOVIE=1 python capture.py cedar slate
sh encode.sh
```

The movie has 72 simulation samples per village, each drawn twice with the same time and camera. It plays at 24 fps. This is an offline capture and makes no assertion about presentation cadence.

## Tests

The control sequence in capture.js holds the camera, rain time, quality and grid constant. Each record compares RGB bytes at 640 × 360. A pixel passes the difference threshold when any channel changes by more than four levels. The on versus off comparison includes the emissive lantern, its halo, the illuminated keeper and nearby surfaces. The clear versus on comparison removes body blocking and contact together. The walk intervention moves the keeper forward by 0.85 world units with weather frozen. Restore and removal are compared against their own earlier frames.

| Check | Cedar | Slate |
|---|---:|---:|
| Blocked centre samples out of 720 | 0 | 0 |
| Static light grid builds | 1 | 1 |
| Pixels over threshold after extinguishing | 102,134 | 110,154 |
| Pixels over threshold for blocking and contact | 17,134 | 21,858 |
| Pixels over threshold after a step | 88,266 | 89,788 |
| Any changed pixels after restoring pose | 0 | 0 |
| Any changed pixels after removing keeper | 0 | 0 |

These checks establish visible, reversible dependencies in the sampled views. The route check samples the centre point only. It does not validate the full swept body or accuracy of the shadow model.

## Rendering cost

budget.js uses the same 480 × 270 arrival camera and six paired moments after warm-up, alternating empty and inhabited draw order. The core scene draw counts exclude postprocessing. The one-pixel synchronized wall times include postprocessing. Measurements were taken on SwiftShader during other rendering work. The first Slate budget run crashed in Chromium. A retry with a short event-loop yield between pairs completed. Treat the times as diagnostics only.

| Village | Scene calls empty → inhabited | Triangles empty → inhabited | Median wall ms empty → inhabited |
|---|---|---|---|
| Cedar | 83 → 96 | 300,544 → 315,522 | 667.5 → 711.5 |
| Slate | 113 → 126 | 326,624 → 341,602 | 1,255 → 1,261.5 |

The added 13 submissions include the halo. The extra 14,978 triangles describe this view. Neither count measures fragment shading cost. Both paths use 03F with the keeper toggled, so the test does not measure overhead against a separately compiled 03E. For physical GPU cadence, compare the two Test 720p reports on the same device and browser.
