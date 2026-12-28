# Pixel to Play 03B · The Cost of Beauty

Build with `python3 build.py` from this directory on 1228-consolidation. Open Kurotani-03B.html in a desktop WebGL2 browser. This uses the adjacent 03A scene files for comparison, the same ladder, Three.js, the Shrine dependency machine and the existing adaptiveGas function. Optional target.png and a/feedback.png and b/feedback.png enable the art panels. They are embedded in the distributed HTML. No reference image contributes pixels to live rendering.

Use 1–6 to inspect the six views, drag to turn, WASD to move, Shift to run, C beside the inn ladder, F then Q/E for altitude. H hides the interface. Compare 03A changes both the scene and postprocessing. Stats shows the actual internal resolution, browser cadence, p95 time, submitted triangles and scene draw calls. The optional GPU timer requires EXT_disjoint_timer_query_webgl2.

## Experiment

Two fresh GPT-6.3 Astra Medium creators independently inherited Cedar and Slate from 03A. Each received their source, live arrival image, design proposal, shared target and host contract. The same assigned ceiling permitted 10 shell calls, 34,000 UTF-8 bytes of scene source, one build and one correction after seeing live frames. Token expenditure and GPU work were not equalized. The host, instrumentation and postprocessing were shared work outside those limits. The camera, village, collision and control contract stayed fixed. No claim of a controlled comparison of the two agents is intended because the inherited scenes differ.

Cedar made stone geometry less regular, layered mountain ridges, built finer plants, added carpentry and a foundation and separated the reflected pools of light. Slate deepened the eaves and forest, added tatami, varied window light and refined highlights on the street. Both spatially grouped instances to skip work outside the view. This increases scene submissions while reducing submitted triangles.

## Frame budget

Auto 60 adapts internal dimensions from 100% down to 55% per axis within 1280 × 720. The signal also controls rain and optional detail. Fixed 1× disables adaptation. The common WebGL2 adapter adds local edge filtering, a quarter-resolution glow buffer, highlight rolloff and optional contact shading. The 03A twelve-tap shading remains cached for stationary views. While moving, a three-tap preview now covers deferred regions. Run `node governor.test.mjs` to check simulated overload, recovery and the fixed mode.

Test 720p uses full quality independent of Auto. It warms for 1.5 seconds then tracks browser animation-frame intervals for an eight-second six-metre moving shot. The 60 Hz indicator requires at least 59.5 FPS and p95 no higher than 17.17 ms, allowing 0.5 ms clock jitter around 16.67 ms. The cadence is affected by browser and display scheduling. Running both versions in the same village retains both results on screen. The most recent raw intervals are in window.benchmark. Keep the tab visible. Stop test cancels the run.

## Reproduction and limits

The test host exposed SwiftShader only, without GPU timer queries. Do not project its results onto hardware. audit.py uses Python Playwright with CHROME set to the Chromium executable. Run it in a fresh output directory with the path to the HTML and one of cedar or slate. It records seven synchronized 1280 × 720 frames. Frame zero is excluded from the median. Three remaining stationary frames and three forward offsets of 25 cm each include a one-pixel synchronous readback to force completion. Timings include submission, software rendering and synchronization. They are not normal presentation FPS. The run is short and host load varies. Frame three provides the fixed-time arrival image.

compare.py compares the 16 × 9 grid of mean RGB colours with the original target, reporting mean absolute channel difference on a 0–255 scale. It uses baseline/ and improved/ output folders. This is a coarse composition and lighting diagnostic, sensitive to weather and viewpoint. It cannot score realism, detail, gameplay, or human preference.

review.py compares a cut to the next stationary draw at the same clock and 768 × 432. It also invokes the separate CPU detailReview experiment pinned from 1228-virtual-gpu at 78c5edf6edb59b4fb3c9d9f893802ce4d77876d1. Only the offline check uses that module. The full reference draw and readback stay outside the live pipeline. Mean peak error averages the largest absolute channel difference per deferred pixel. The exhaustive count measures errors above four levels among 208,896 deferred pixels. The review's own probes are intentionally biased toward risk and do not estimate coverage. Prior and final audits use the same camera. The earlier adapter is reproduced by dropping the three-sample fallback in gpu.mjs.

## Recorded results

See results.json for synchronized samples, including the intermediate postprocessing run (pre). A 720p test here means a fixed internal size. No physical GPU was available.

| Scene | Submitted triangles at arrival | Scene draws | Median ms including readback | Target colour error |
| --- | ---: | ---: | ---: | ---: |
| Cedar 03A | 509184 | 9 | 2125 | 29.783 |
| Cedar 03B | 300544 | 83 | 1027 | 23.656 |
| Slate 03A | 883576 | 29 | 3330.5 | 28.923 |
| Slate 03B | 326624 | 113 | 3133.5 | 24.437 |

The three-tap preview reduced mean error from 5.06 to 2.42 in Cedar and 6.78 to 3.19 in Slate. Slate's three moving samples all took longer than their 03A counterparts in the final run, despite reduced geometry. This needs more sampling on a physical device before attributing cost. All six views rendered for both scenes. The ladder, navigation, version switch and benchmark control flow were checked. The benchmark control flow used simulated time and is excluded from the table.
