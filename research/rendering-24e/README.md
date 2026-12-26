# Phase 24E · What can the renderer safely remember?

[Base 24D](https://github.com/zombico/mojulo/commit/54b15134e2e988d84d33e52c125831aba4a46545) · [Source inventory](catalog.json) · [Archive scores](results.json) · [Harbour results](harbour.json)

**Decision. Establish when a previous observation remains valid before expanding the number of things we can generate.** In the generated harbour, moving a crate changes the image without changing either the recipe digest or camera. The existing full redraw handles this correctly. Caching by those two keys would introduce a visible error.

This branch adds research, checks and a recommendation. Runtime, package version, saved worlds and recipe library are unchanged. “Functional DLSS” here means the user’s research question about reconstructing detail from fewer current samples. The recovered method uses staggered sampling, known motion and explicit validity tests. There is no trained network, vendor integration, hardware comparison or real-time claim.

## A new test in an inhabited world

[harbour.mjs](harbour.mjs) creates a 24D harbour with cargo unloading. Iva takes a step, grips block 4 and slides it east. The counterfactual camera holds pitch and heading constant. The test confirms the recipe digest is unchanged. It also reopens the save and turns 30° independently. All comparisons start with a complete previous image.

At 1200 × 620 there are 744,000 pixels. The blind rule requests one parity of every 2 × 2 group and retains the rest. The guarded rule also requests pixels within the projected rectangles of both old and new changed faces. It refreshes the entire view on a camera or background change or a changed face intersecting the near plane. The renderer supplies both reference images in full. Only the comparison uses these request masks.

| Transition | Blind errors in pixels | Guarded requests | Guarded errors in pixels |
|---|---:|---:|---:|
| Reopen identical view | 0 | 186,000 | 0 |
| Slide crate | 218,337 | 432,913 | 0 |
| Turn camera | 490,483 | 744,000 | 0 |

The slide leaves 311,087 pixels available for reuse under this test. The extra work of finding changed faces, storing images and scheduling updates has not been priced. The test assumes fixed materials and opaque local shading. Even a stationary view may change through indirect light, shadows, reflection, atmosphere or a different field. The two rectangles alone cannot prove those effects stayed fixed. The initial cache is already warm. No general claim follows about arbitrary camera motion or multiple accumulated frames.

## The recovered reconstruction result

Catapult-SR-01 contains 16 pairs of 640 × 360 and 320 × 180 Sunwell 04 captures. [replay.py](replay.py) runs the original measurement script against those pairs. A known four-pixel translation and staggered sample pattern make alignment cheap. An artificial cover hides part of the view on frames 4–7. Half the covered region changes colour starting at frame 6. Frame 8 reveals both halves. The camera cuts and history resets at frame 12.

| Method | Mean RGB absolute error, 0–255 | Frame 8 stable half | Frame 8 changed half |
|---|---:|---:|---:|
| Bilinear | 7.072 | 9.138 | 5.683 |
| Discard occluded history | 3.981 | 9.138 | 5.683 |
| Keep all hidden history | 4.316 | 2.360 | 42.199 |
| Known change notice | 3.905 | 2.360 | 5.683 |
| 8 × 8 tile residual check | 3.911 | 2.789 | 5.806 |

The notice path reduces overall error **44.8% versus bilinear**, but only **1.9% versus discarding occluded history**. Its highest value is preserving detail that survived the occlusion while rejecting false history. The experiment supplies the exact change mask, and the cheaper-looking residual check nearly ties it on this sequence. Require a blind residual baseline before investing in expensive causal tracking. Scores average the archived scorer’s rounded per-frame means. This test says little about moving geometry, depth discontinuities or general motion estimation.

## What the other lineages contribute

| Evidence | Result and implication |
|---|---|
| Shrine 01–05 | Latchwater, White Thread and Axis Mundi separate a desired action, the geometry that makes it possible and the view that communicates it. Early coverage is partial. |
| Shrine 06–14 | Search, ancestry, observation scope and competing hypotheses. The earlier Core audit reports identical wet/dry bits under two laws with different underlying supply in 8,349 of 14,641 settings. Preserve the test of the physical consequence. |
| 15–21 | Bellwater 15–16, circulation, shelter and changing wind connect construction to contact, exposure and perception. The archived 144-case subtraction reports 68 passes with shutters and 111 with an awning. Remaining failures need an explicit unresolved state. |
| 22–30 | Little Vesper, Brine Reach, Alder Bend, recursive cooking and gathering test evidence budgets, a shared moment and which alternatives to realize. Keep speculative alternatives outside the published world. |
| 31–41 and World Tree 01–03 | Stand, inheritance, dormant work, paging, interrupt and succession. Keep the existing Prime save as sole owner. Let workers return derived proposals and retain enough evidence to challenge them. |
| Shrine × GPU 01–06, Stillwater, Digital Sand | Rainfold and Bellwater connect camera, form, illumination and surface response. Stillwater fits a field and Rill evolves parcels. Their presence in 24A–D provides material detail. It does not automatically give sand physical mass or authorize a collision edit. |
| Catapult GPU 01–10 | Last Ember through Sunwell explore artistic decisions, rain, geometry, lighting and the moving player. Inspect close and distant views and preserve traversal when changing form. |
| 11–17 | Local influence, lamp light, water, dawn and adaptive lotus detail. A reflected image has a different footprint from its primary view. A single camera distance cannot decide both. |
| 18–23A | Garden geometry, distance, reinvestment, stairs and filigree. The view and surface file hashes show 18 → 19 → 20 → 21, then **two siblings**, 22 and 23A. The latter does not include 22’s stair intervention. Combine only after independent removal tests. |
| GPU 24–28 | Prior discussion records reconsideration, opportunity cost and joint evidence at 24, 25 and 27. Original executable submissions recovered for 26 and 28 reproduce their text results. In 28 three policies match 19,736 decisive synthetic cases. The guaranteed alternative changes which probe is worth buying. These are decision tests. |
| Merit 01–09 and Encirclement 01–12 | The current view can omit the cause of a shadow. History can change requested coverage even when cached coverage hides the difference. Test intermediate requests and final pixels separately. Retain provenance for ambiguous evidence. Charge the provider for discovering changes. |

For the Sunwell 23A archive, all locked files verified. The six recorded camera logs give 109 poses, 30,756,092 submitted triangles against 45,372,618 summed ceilings, 8,422 calls and 11 repeat pairs with zero mismatch. No individual pass exceeded its cap. These are archived WebGL observations. One reflection series had more changing pixels after filtering. The earlier GPU 23 handoff predates this implementation. Preserve both histories.

### Illumination and the price of memory

These are separate benchmark definitions. Compare controls **within** rows. The scores are recomputed from archived ledgers, without a new ray trace.

| Study | Observations |
|---|---|
| VI 01 | Equal 32,768 rays over 32 moments. Retention cuts mean visibility error from 0.17715 to 0.11428 and temporal error from 0.16512 to 0.04257. Recorded time rises from 14.69 to 24.08 seconds. |
| VI 02 | Five seeds under explicit access and storage costs. Standard retention averages 0.13838 against reset 0.17085. On hidden return, withholding history with the same purchases raises error from 0.14731 to 0.16936. |
| VI 03 | Five seeds over five views. The new policy averages 0.15766, reset 0.16671, the prior policy 0.14676. At the unseen north view reset even beats the new policy, 0.11861 vs 0.12352. Retain an escape path when transfer is harmful. |

## Implications for Mojulo 4.0

1. **Publish one physical result per moment.** [Shrine v1](../../world/shrine.mjs) derives a bounded layout from intent and persists a verified snapshot. Preserve this full reconstruction reference. Give generated components durable identity across reordered blocks and distinguish their shape, pose, material and illumination revisions. A block index is only local to the current snapshot.
2. **Report changes where they occur.** [Spatial handling](../../world/spatial.mjs) applies movement after constitution. Emit old and new bounds for slides and edits. Track transient helpers, body and eye changes, light and off-screen dependencies. INDRA and Bifrost can carry those facts once producers report them. Missing evidence must invalidate uncertain reuse.
3. **Keep three lifetimes separate.** Persist world facts and causes. Rebuild derived surface information when its dependencies change. Discard view history on cuts, lost devices or uncertain provenance. A cold renderer must reproduce the same playable world. Cache eviction must never change what Iva can do.
4. **Account for the entire operation.** Record validation work, transfers, bytes, resampling and GPU time alongside error and temporal stability. Include a no-cache reference, a simple discard rule and a residual test. Set a stopping condition before the trial. More elaborate supervision can cost more than recomputing the answer.
5. **Keep the authoring boundary open.** Later, allow a recipe to supply intent, a frozen realization or a deliberate override. Each needs a clear owner and version. Preserve plain authored assets and existing saves.

**Recommended 24F** — implement a change record for the generated harbour and exercise it against the full renderer. First test stationary views, a moving crate, a joining helper, an occluded edit, a camera cut, an off-screen shadow caster and a lost device. Require a cold equivalent save, no stale pixels for exact reuse, and measured end-to-end benefit on a real adapter before enabling it. Defer general recursive expansion and approximate temporal reconstruction until the reference can explain a mismatch.

## Reproduction and limits

[Catalog](catalog.json) fingerprints 83 ZIPs and two HTML witnesses. The private research handoff carries member lists, selected archive notes and the seven original ZIPs required by the scorer. The original archive names are the retrieval keys. The catalog is an inventory, not a claim that every experiment was independently reproduced. Separate executables for Shrine 03–04, Shrine × GPU 07–10 and Catapult GPU 24, 25 and 27 were not identified by those names. Some material survives under scene names or in later consolidations. This does not establish that those studies are missing wholesale.

From a Node 24 checkout, run the following from this directory. Python 3.12 with NumPy, SciPy and Pillow is required for the archive scorer. Use trusted archives and review the measurement scripts before executing them.

```sh
node --import ../rendering-24a/guard.mjs harbour.mjs > /tmp/harbour-replay.json
diff harbour.json /tmp/harbour-replay.json
python replay.py /path/to/archives > /tmp/scores-replay.json
diff results.json /tmp/scores-replay.json
```

The harbour probe bakes the Stillwater field or accepts its verified field24576.bin as argument. Set FRAMES to an existing directory to record PPM images. [24A](../rendering-24a/README.md) supplies the other rendering checks. During 24E the 24A harbour replay, original Bellwater screen checks, 6,000-record lighting probe, Shrine Core verification, Merit and Encirclement archive verification and [World Engine](../../docs/4.0/world-engine/README.md) persistence and regression checks ran. The 480 recorded searches yielded 411 recommendations and 69 infeasible outcomes. The original Bellwater geometry fixture still uses Three core in isolation. No graphics hardware or model rerun was used.
