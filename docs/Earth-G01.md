# Earth G01 · Where does the gorge recede?

The Sky S02C limestone gorge is a separate Earth validation scene. North Reach 02O remains intact. The six frozen checksums passed. Sky’s original run record and both requested clay frames reproduced byte for byte, including the adapted dry geometry. The two fixed cameras are the entrance at z = 0 and the arch approach at z = 48 m.

**Finding.** The prior code stores and releases moisture. It supplies resistance and fracture parameters, but it does not remove the gorge surface on drying. A new, deliberately uncalibrated cyclic damage rule selects different failure sites when the exposure moves. The result is evidence of causal, history-dependent surface change in this model. It does not establish natural limestone erosion, new joint formation or crack propagation.

## Experiments

One continuous west-bank section spans −4 to 68 m upstream, including wall to y = 17 m, shelf and its river-facing edge. Everything starts from Sky’s Shared beds geometry. Field off is not an erosion control. It leaves other authored relief and would change the surface exposed to the source.

| Run | Changed samples | Wall | Shelf | Edge | Maximum proxy retreat | Loss-weighted z |
|---|---:|---:|---:|---:|---:|---:|
| Dry | 0 | 0 | 0 | 0 | 0 | — |
| Repeated wetting with retention alone | 0 | 0 | 0 | 0 | 0 | — |
| One soak at 9 m | 0 | 0 | 0 | 0 | 0 | — |
| Twelve cycles at 9 m | 1,665 | 920 | 592 | 153 | 29.32 mm | 7.86 m |
| Twelve cycles at 55 m | 307 | 0 | 199 | 108 | 21.09 mm | 55.35 m |
| 9 m, uniform resistance | 1,190 | 641 | 437 | 112 | 17.38 mm | 7.88 m |
| 9 m, granite resistance | 366 | 241 | 94 | 31 | 10.65 mm | 8.11 m |

All seven trials finish dry. Counts are mesh samples, not areas or volumes. Centroids use sample weights and are mesh dependent. The 46 m source move displaced the loss centroid by 47.49 m. The source moves laterally with Sky’s bank. Its finite reach already confines the response, so localisation by itself is a weak result. More informative are the loss of the wall response at 55 m, the resistance controls and the equal-dose soak.

At the waterline (edge samples within 0.3 m of y = 0), 110 and 159 samples received spray respectively. None failed. The river in Sky is static. There is no inferred hydraulic scour, transport, dissolution, self-weight collapse or talus deposition. Surfaces are initially sculpted with Sky’s existing joints. The uniform-resistance control removes their extra mechanical influence while retaining the geometry and its occlusion. It cannot undo the original sculpture.

## Ownership and assumptions

- **Sky** supplies metre scale, seed, geometry, route and landmark intent, cameras and the bedding and joint hypotheses. The original bedrock weights remain dimensionless. Existing noise, undercuts, grooves and the split block are authored. The D0 image is a reference, never a measurement of loss.
- **Earth** reuses Mojulo’s ray-triangle test, the 02N per-cell water store, Rupa matter and block resistance. The generic stone entry denotes granite. There is no calibrated limestone entry here. The primary proxy uses the existing sandstone record with cohesion 300 kPa, fracture cost 60 J/m² and toughness 100 kJ/m³. The existing terrain erosion solver operates on a height field, which cannot represent this overhang and shelf together. The new bridge below is an experiment. It does not invoke the terrain incision solver or claim the full North Reach world clock ran.
- **Graphics** reads the changed triangles, recomputes their normals and applies the unchanged clay treatment. No wet tint, added lights, new sand, camera-specific displacement or gain. The WebGL 2 clay replay is the reference. A standalone WebGPU translation shares geometry and movement, separate from Mojulo’s standard production exporter. Its dry mean absolute RGB differences from the reference are 0.142 and 0.097 levels out of 255. Loss only is an inspection channel on the original surface. White represents 30 proxy mm. It has no effect on the clay.

## Reproducible rule

Each coupon is a vertex sample of the frozen section. Use the original pre-relief coordinates for fabric and the existing sculpted point for exposure. Cast from (bank(z) + 3, 8.5, z) to each point against the original collision triangles. For a visible point within 12 m the dose fraction is (1 − (distance / 12)²)². It is zero outside or behind an occluder. The source is an experimental spray. Reach, cycle schedule, capacity, work budget and weakening are declared assumptions. Exposure is frozen through the run. There is no self-shadow update as the surface recedes.

Run 576 quarter-second steps. Twelve four-second spray pulses each have eight seconds to dry. Compare a 48 s soak followed by 96 s dry. Both deliver equal incident depth at every sample. Maximum input is 0.25 mm/s. Storage holds 1 mm and loses 0.125 mm/s on exposure to air. Surplus is discarded, not routed. Samples are independent test coupons, so summing their volumes would be misleading.

The new rule adds squared peak saturation to D whenever a wetted store returns to zero. Assign 600 J/m² of equivalent work per unit D. With b and j denoting the original bed and crack weights, let w = min(1, max(b, j)). The resistance budget B is fracture cost + cohesion × 0.008 m / (1 + 3w). The first step with 600D > B is recorded as a local failure proxy. Retreat is max(0, 600D − B) divided by toughness. It is dimensionally a length, with no fitted geological timescale. A single soak can contribute at most 600 J/m², below this proxy’s minimum threshold of 660 J/m². That null result is a consequence of the chosen law, not independent evidence for natural fatigue.

The displacement axis points into each chart (−x on wall and edge, −y on shelf, shared corner bisected). This is a geometric approximation. No faces are deleted or split. We record the displacement in metres at unit gain. No simulated through-cracks or detached fragments exist. Further work needs independent resistance measurements, a coupled runoff or dissolution model and a neighbourhood failure rule before claiming those phenomena.

## Collision before preservation

**Blocked coordinates: none. Missing centreline supports: none.** No preservation override was applied. All seven reference runs and the three WebGPU replays passed 1,401 centreline samples, both 140 m traversals, the nine lateral checks and five camera anchors. Minimum river-side margin was 0.53478 m. Arch crossing reached z = 78 m at y = 10. The arch ceiling stop remained y = 17.08392 m, boulder stop x = 4.6875 m and roof stop y = 11.28358 m.

Displaced vertices go to the original triangle spatial index before collision. The walking envelope follows only the change in local support. A second vertical intersection test reads the actual collision buffer independently of the envelope. At 9 m, 32 centreline heights changed by up to 15.75 mm. At 55 m, 10 changed by up to 5.25 mm. The largest mismatch between the support shift and that test was below 0.000001 m. The inherited gap between slab and grooves reaches 0.155 m. This is a camera traversal, not foot-placement proof.

## Minimal handoff

See Sky-Earth-G01.json. Supply immutable reference points, starting surface and connectivity, material identity and side, inferred fabric in material coordinates, and an independently testable route and landmark contract. Do not supply a wear image. Earth returns state and displacement against stable IDs plus violations. The renderer can change appearance without moving the physical surface. If a route eventually fails, report it before Sky decides whether to relocate, reinforce or accept it.

A useful next test is to hold early surface relief fixed and change the fabric coordinates alone, then change the actual water level with an explicit flow history. The present dry waterline is a baseline for that test.
