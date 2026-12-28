# Pixel to Play 03D × SATI × The Moving Witness

Cedar and Slate inherit 03B geometry and the 03C default path. Choose Enable SATI, Reuse map or Lightning. The map activates history. Click it again to return to the shaded view. Stats reports the current decision. Test 720p measures the active mode on your device. Find costs returns to the 03C profiler. History requires WebGL2 with float colour attachments and at least three draw buffers.

## What survives

The scene draws current geometry every frame. Two alternating targets retain linear shaded colour before postprocessing, age, an approximate instance and face fingerprint, and depth. This WebGL adaptation draws on MOVING and LIGHT at 1228-virtual-gpu e9d7238. It estimates combined surface colour, including some view-dependent terms. It does not run those CPU solvers or recover a separate shadow field.

An eligible sample needs matching projected depth, identity and subpixel position. Motion adds a four-neighbour contrast check. A rotating one in sixteen candidates gets fresh shading. Pink marks a difference above four approximate display levels in that check. All checked samples use the fresh result. History expires after three consecutive reuses. Wet roadway and stream shaders, rain overlays and postprocessing remain live. Cuts, quality changes and lightning interrupt reuse. A fingerprint can collide and an unchecked sample can be wrong.

## Evidence

Run python build.py from this directory. Optional local target.png and a/feedback.png and b/feedback.png enable the art tabs in the distributed build. With Playwright and Chromium installed, python run-study.py replays both routes and creates the plate. The plate uses 640 × 360. The JSON records use 480 × 270.

Each route holds camera and world state identical across two separate postprocessing pipelines, alternating draw order. Counts are dynamic, fresh, reused, audited within tolerance, audited outside tolerance. Error uses the largest absolute RGB byte difference per final pixel. The ms pair gives full and history wall time including synchronous readback on SwiftShader. One observation per condition is exploratory.

| Surface reuse | Cedar | Slate |
|---|---:|---:|
| Second rain frame | 53.56% | 63.65% |
| Two degree turn | 2.82% | 3.22% |
| 0.05 unit step | 3.81% | 5.54% |
| Flash and cut | 0% | 0% |

The step had 26 and 292 pixels above four levels respectively out of 129,600. The original looser motion test had 436 and 1,884. Every interrupted frame matched exactly. Median synchronized times excluding arrival were 228 vs 292 ms and 530 vs 648 ms. The extra passes through memory cost more here. No physical GPU speedup or 60 fps claim follows. The experiment leaves history opt-in. A useful next test is to cache costly, view-independent lamp visibility on stable surfaces and relight them at the current camera.
