# What makes the light worth keeping?

**Keep the warm source active when it leaves the frame but still lights visible surfaces.** In the shoulder view the main fixture occupies zero pixels. Its light still changes 1,384 of 1,808 visible sleeve samples on Aphelion by eight or more levels. Shadow depth survives a camera move. Door motion changes the relevant depths even with the camera fixed.

[Build and operate the interactive view](README.md)

## The same budget, different decisions

The fixed sweep and selective policy both have 96 tiles per update. Full recomputation is a separately costed reference. The first observation in each setting builds a fresh map for the three depth-based methods. The remaining 76 observations include 16 lamp-off events. The renderer repeats the same 20 controlled states in four settings for each method.

| Treatment | Initial tiles | Later tiles | Later depth passes | Receiver MAE | Observations with a pixel off by 8+ | Median later draw and readback |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Room only | 0 | 0 | 0 | 4.320 | 44 / 80 | 382 ms |
| Linked without blockers | 0 | 0 | 0 | 14.027 | 60 / 80 | 377 ms |
| Fixed sweep | 1,024 | 5,120 | 60 | 1.092 | 36 / 80 | 478 ms |
| Selective | 1,024 | 1,094 | 28 | 0 | 0 / 80 | 458 ms |
| Full reference | 1,024 | 19,456 | 76 | 0 | 0 / 80 | 564 ms |

Across 4,433,706 receiver pixel observations per treatment, 252,816 crossed the reporting threshold under fixed sweep. Selective matched the full pass exactly on the sampled RGB target. It touched 78.6% less depth-map area than fixed sweep after startup and 94.4% less than full. Counting the initial maps, selective used 2,118 tiles and full used 20,480.

The largest selective repair occupied 70 tiles. On the first fully shut Aphelion frame, fixed sweep left 2,336 receiver pixels over threshold. They persisted for the next observation and cleared on the third. Selective needed 30 tiles at closure and cleared on the first observation. Ren and the panel moved during darkness. Restoring power triggered 60 tiles of catch-up work. A subsequent step cost 18. The next camera move cost zero.

## Transfer and controls

| Setting | Later tiles | Largest repair | Sleeve response with fixture out of view, out of 1,808 | Open floor response | Shut receiver changes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Aphelion | 318 | 70 | 1,384 | 5,162 | 0 |
| Shopfront | 280 | 63 | 1,214 | 4,742 | 0 |
| Warehouse | 225 | 49 | 1,141 | 4,466 | 0 |
| Laboratory | 271 | 63 | 1,331 | 5,205 | 0 |

The two response columns compare lamp on with lamp off at the eight-level threshold. The shut test counts differences of any size. The nine sampled blue marker pixels stayed unchanged in each open wide view. Reopening restored the original image immediately. The straight player-clearance check swept a 60 cm wide envelope, from 4 cm to 1.85 m above the floor, through five metres of the open route. Conservative geometry bounds left at least 16.9 cm beside Ren over 49 sampled poses. This is a clearance check only. The demo has no player controller.

**Why full redraw alone was insufficient.** The first version agreed with full redraw but let the mirror camera see warm surfaces under the closed panel. Switching the lamp changed 309 floor pixels in the Aphelion wide view, 72 by eight levels or more. Disabling the reflection term erased the discrepancy. Extending the wall and moving seal below the floor closed that path in the virtual camera. The original measurements are in preseal. The shoulder camera was also reframed between runs to exclude the shop's fixture. The wide camera used for the leak test stayed fixed.

## Cost and interpretation

Every method updates the pose and its bounding box on the same 16 later pose changes, visiting 487,568 vertex records and projecting 128 bounding corners. Selective made 168 additional state comparisons and projected edge checks combined. Its accumulated CPU preparation time, including pose generation, scheduling and buffer submission, was 943 ms after startup across all settings. Each depth pass still submits the whole caster set in four draw calls. Scissoring limits fragment work, and skipping a pass avoids those calls. Both colour passes and the film pass remain.

Timings are single-run elapsed values from Chromium 158 with SwiftShader at 352 × 198, including synchronized readback, in a shared environment with concurrent rendering. The fixed order, software backend and competing CPU load prevent a reliable speedup estimate. The reference shares the depth proxy, shader and filtering assumptions. Agreement establishes cache correctness here. A physical light-transport reference, independent layouts and hardware GPU timers remain open tests.

**Decision.** Reuse projected change bounds for stable, local practical lights. Keep the lamp-off and closed-door interventions in the test suite. Next, place a matte object just outside the direct beam and measure whether one diffuse bounce makes it respond correctly. The blocker must still withdraw that light on closure.
