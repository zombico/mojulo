# 1231 × 04 · The Inheritance of Matter

**Pixel hypothesis.** A brick can keep its address, paint and triangle while a lamp moves or changes the hue of the light it casts. If the surface still corresponds, changing light can leave its position and texture buffers alone.

**3D outcome.** The original Lantern Chamber now has four prepared lighting choices in a single WebGL 2 scene. In the live player, fly away from the entrance and switch lights. The scene, camera and flight controls stay in place. A saved copy reopens with the chosen light at the entrance. Gameplay uses no AI service.

## Evidence at one pixel and across the screen

The same wall sample at (148, 200) landed at (1.015092, 7.75, 2.811601) on face 271 of the same stone-brick material in every check. In the crossing's Y-up convention, the Z-up point maps to (x, z, −y). Its quarter-unit CCA cell is (68, 23, 65), address 535492 in Quay. The [receipt](browser.json) includes all three corner light values, the material and nearby lamp candidates. A radius test only tells us which authored lights may reach the sample. It does not prove a clear path or attribute every contribution to the final color.

| Choice | Wall RGB | Pixels changed from original | Differences from independent control |
| --- | --- | ---: | ---: |
| Kit lighting | 143, 152, 149 | 0 | 0 |
| Lamp moved from x = 3 to x = 5 | 75, 83, 82 | 481,790 | 0 |
| Original position, authored amber | 204, 131, 70 | 486,962 | 0 |
| Original position, authored blue | 83, 140, 228 | 486,947 | 0 |

A [second camera](close.json) aimed at the tomb also matched the four reference images exactly, including a switch back to the original state. The comparison covers all 491,400 pixels at 840 × 585, fixed 500 ms. Six switches, including reversals, kept the same iframe. The blue save reopened after storage was cleared and matched the blue control. The original two controls reproduce the previous chamber apart from the page title. The new controls use the normal emitter with the new cast option. They test sharing fidelity. The warm and cool channel tests independently check the direction of the intended hue. A separate unfrozen test moved with W in Fly mode and switched lights three times.

## What was actually saved

The [paired run](cost.json) used identical choices and shell, first full replacement and then sharing. Both paths requested the moved kit light, amber and blue in order. Each measurement includes the same two extra preset redraws to settle the textures in frozen mode. This is one sequential Linux Chromium SwiftShader run. Machine load varied.

| Three switches | Independent pages | Shared room |
| --- | ---: | ---: |
| Standalone HTML | 15,862,109 B | 6,384,834 B |
| WebGL bufferData calls | 393 | 0 |
| WebGL bufferSubData calls | 0 | 84 |
| Bytes supplied to those calls | 2,177,020 | 544,488 |
| Counted drawArrays and drawElements calls | 588 | 588 |
| Median click to ready signal | 1,725 ms | 50 ms |
| Median click through settled screenshot | 4,596 ms | 2,917 ms |

**The saving is in scene replacement.** The existing buffers received about 75% fewer bytes across those switches. The compared draw count stayed flat. Full replacements also decompressed a new page on each switch. Their measured stream reads took 26–48 ms. The shared path keeps the prepared light data in memory and decodes the selected attributes on demand. The separate six-switch test measured 0.9–3.1 ms inside the update function before drawing. Marking an attribute dirty and observing a driver upload are separate events. A hidden surface may upload later.

These byte counts exclude texture transfers, GPU internals and total process memory. The ready signal precedes completion of GPU work. The screenshot timings include browser automation and PNG capture. None of these times measures gameplay FPS or hardware performance on a Mac.

## What the compiler does

1. The [room solver](../../../control/lib/graph/form/room-light.js) preserves the default neutral key of the toned kit. An explicit lamp cast takes its own hue at the solved key luminance. Other lamps keep their rules.
2. The [export pass](../../../world/stage-matter.mjs) compares independent native pages. It follows all 18,972 indexed corners, comparing position and UV bytes and checking the texture bindings. It keeps corners together only where every variant agrees on the vertex identity. This took the indexed set from 6,876 vertices to 6,902. The extra 26 vertices preserve lighting boundaries. Two base paint streams also varied, so the pass carries those differences along with the baked light. The fixture position, flame, glow, hot faces, live lamp and walk orientation are separate updates.
3. [Resident routing](../../../world/render/stage.mjs) sends a lamp change through illumination, surfaces and image. A family change keeps the full rebuild path. The [player](../../../world/browser/stage-view.mjs) verifies the shared page, updates existing attributes and looks up the hit through the existing CCA grid. Each receiver is addressed by its group and material within this scene. The CCA lookup is on demand. It does not perform the relight or maintain a world-wide occupancy index.
4. [Refusal tests](prove.mjs) change a UV, a renderer byte and a digest. All three leave the full pages intact. Shared export is opt-in, limited to one compatible stage region and up to eight authored choices. Unknown lamp edits still require authoring. A new native emitter layout needs fresh validation.

**Cost moved into creation.** [Export](export.json) took 53.29 seconds here including four full compiles. The sharing pass accounted for approximately 527 ms. This implementation proves finite prepared switches. It cannot yet solve a freely moving lamp from a single bake. Keep sharing optional until build memory, export time and likelihood of reuse are measured across different rooms.

## Replay

Use a checkout with Node 24 and core dependencies. The installed core needs the changes in this branch to accept authored casts. Use Python 3 with Pillow, Playwright and a Chromium executable with SwiftShader. Set `MOJULO_CHROMIUM` to the executable. Run from the repository root.

```sh
OUT=$(mktemp -d)
export MOJULO_HOME="$OUT/home" MOJULO_UI_NO_FETCH=1 MOJULO_SEMANTIC_INDEX_DISABLED=1
mkdir -p "$MOJULO_HOME"
node research/1231/04/controls.mjs "$OUT"
node research/1231/04/export.mjs "$OUT"
node research/1231/04/prove.mjs "$OUT"
python3 research/1231/04/browser.py "$OUT"
python3 research/1231/04/browser.py "$OUT" --cost
python3 research/1231/04/browser.py "$OUT" --second-view
python3 research/1231/04/live.py "$OUT"
```

The controls are fresh full pages. The recorded run reused the existing neutral captures after matching the source pages and captured amber and blue afresh. The browser test uses the same clock and redraw procedure as [03](../03/README.md). See [the phase plan](../../../docs/4.0/1231.md) for outstanding work.

## Regression scope

The light, browser, package preservation, offline installation and packed 03 checks passed. The browser regression exercised the fallback when no WebGPU adapter was available. The room-light suite also passed on the standard Vitest configuration.

The broad `npm run test:changed` selection (177 files plus eight deep sweeps) did not finish. The large runs were killed. Focused checks passed 111 tests in six suites covering room light, stage, buildings, geocube domains, jungle and Ebon levels. These used one worker with production modules loaded through the Mojulo loader. Importing jungle first under this setup hit an initialization cycle in the style guide. Preloading stage before the jungle suite allowed all 22 of its tests to run. No assertions or tolerances were changed for these reruns. Full-suite coverage remains open.
