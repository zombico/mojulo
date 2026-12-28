# Pixel to Play 03C · Where Is the Gas Going?

Cedar and Slate keep their 03B construction, shaders, weather, camera, ladder and controls. This experiment changes how work is submitted. It uses a WebGL2 differential test on the live scenes. The CPU Moving Witness module on 1228-virtual-gpu consumes CPU frame packets and was not used.

## Run

From this folder in the 1228-consolidation checkout, run `python3 build.py` and open Kurotani-03C.html on a desktop browser with WebGL2. The build reuses 03A's ladder, 03B's scenes and governor, and the repository's Three.js and alpha.52 modules. The separately distributed viewer contains the optional target.png, a/feedback.png and b/feedback.png comparison plates. The checkout builds without those plates.

1. Select a village. The initial policy keeps the standard 03B pipeline.
2. **Find costs** pauses interaction during an offscreen test. Cancel between probes with Escape. The result applies for the current session and village.
3. **Compare 03B** bypasses the selected strategy without moving the camera. If Standard won, both views use the same strategy.
4. **Test 720p** runs the existing moving presentation test at full quality. Run this for both versions to compare cadence on the same device. Stats includes an optional GPU timer, where available. The synchronized calibration times are not presentation FPS.

WASD moves, drag turns, C climbs the ladder to the left, F enables flight and 1 through 6 jump to inspection cameras. H hides controls. Profiles are available on window.profiles and the last presentation run on window.benchmark.

## What is being measured

The small probe renders at 480 × 270, includes a warm-up, then records three forward offsets with the clock held. Trial order reverses on the middle offset. Wall-clock time ends after a one-pixel synchronization. Separate full reads compare every RGB triplet. The browser may queue or block during submission. CPU submission time is a separate observation and must not be added to GPU time.

The flat diagnostic replaces the fragment program on opaque instanced structures and leaves the vertex program intact. It includes geometry, rasterization, other scene work and synchronization. The local-lights diagnostic disables Cedar's lamp and streak functions or Slate's lamp loop. Other light terms remain. Postprocessing is measured with an extra synchronization between scene and post. Differences are coarse workload indicators, not exact disjoint hardware counters. For the displayed lead, subtract post from flat, flat from local-lights-off, and local-lights-off from full. Clamp negative estimates to zero. Changing shaders also affects compilation and occupancy.

Only three full-shading strategies compete with standard. They trim individual instances outside a padded frustum, prefill depth for the opaque instanced meshes, or combine both. Compaction preserves instance order. It uses local bounds because these particular meshes have identity world transforms. It would need transformed bounds for mobile meshes. The diagnostic shaders never enter normal play.

A candidate needs zero different RGB pixels on each small pair, a median cost below 90% of standard and a win on two or more views. If one qualifies, 1280 × 720 validation compares the arrival, inn and shrine at identical poses and time. The viewer adopts the strategy only with zero different pixels, at least two wins and at least 5% less summed time. These short tests are screening heuristics. They give no guarantee of future pixel identity or speed throughout traversal.

## Recorded run

Chromium with SwiftShader, a software renderer. Original sampled data is in cedar.json, slate.json and the two -720.json files. Run `node check.mjs` to re-evaluate the saved decisions and exercise rejection cases. With Playwright and CHROME set to the Chromium path, run `python run.py Kurotani-03C.html cedar` or substitute slate in a scratch directory. The script records the small sweep. validate.py separately checks culling in the default framebuffer at 720p. The interactive viewer performs the second check in an offscreen sRGB target so the user need not see diagnostic frames. Use a fresh directory to avoid overwriting the recorded files.

| Median milliseconds at 480 × 270 | Cedar | Slate |
| --- | ---: | ---: |
| Standard | 258.5 | 612.3 |
| Flat material | 170.3 | 195.0 |
| Local lights disabled | 254.6 | 486.0 |
| Post pass | 15.8 | 18.2 |
| Object culling | 232.2 | 543.7 |
| Depth first | 348.9 | 752.2 |
| Culling and depth | 331.9 | 724.9 |

Each first validation below is one synchronized sample per condition and camera. The total percentage is the reduction across the sum of the three samples, not a frame-rate estimate.

| 720p view | Cedar standard → culled (ms) | Slate standard → culled (ms) |
| --- | ---: | ---: |
| Arrival | 889.1 → 840.2 | 2777.0 → 2619.6 |
| Inn | 736.7 → 626.8 | 2369.5 → 2195.5 |
| Shrine | 940.5 → 908.7 | 3096.2 → 2824.2 |
| Total reduction | 7.4% | 7.3% |

All six pairs matched in RGB. A follow-up interactive check on the same software backend saved only 2.5% in Cedar and won just one view, so it kept Standard. The results vary with load and render target. Physical 60 FPS remains unverified.

The Slate viewer repeat measured 582.1 ms standard versus 543.8 ms culled at 480 × 270. The 6.6% reduction missed the small gate, so Slate also retained Standard.
