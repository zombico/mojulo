# 1231 × 13 · The Constitution of Manifestation

31 December 2026 · [Programme](../../../docs/4.0/1231.md) · [Measurements and observations](results.json)

**Pixel hypothesis.** A recipe revision identifies a particular description. A surface needs an identity that can survive a revision. A consumer can then compare the actual inputs it last displayed with the current ones. An unchanged identity alone never permits a reuse decision.

## Gem Trail

Bay stayed on turn 14 with ten gas. We replayed the sealed 12 states and checked the digest of each pinned manifest before deriving the extra ownership fields that a new turn now supplies. Twelve RGB images encoded as PNG matched their recorded hashes. Each retained draw also matched its full CPU rendering. The radius control changes a landing in the [earlier trial](../12/README.md). No landing was committed during this replay.

| Edit and camera | RGB changed | CPU scheduled | WebGPU plan | Prior CPU ms | Current CPU ms | Direct full CPU ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| X move, forward | 0 | 0 | 364,560 | 95.64 | 11.94 | 76.00 |
| X move, down 72° | 78,145 | 90,683 | 98,102 | 142.27 | 50.04 | 105.22 |
| X move, inspection | 1,214 | 2,048 | 20,332 | 174.81 | 23.93 | 85.28 |
| Radius, forward | 0 | 0 | 0 | 112.96 | 8.00 | 75.68 |
| Radius, down 72° | 0 | 0 | 0 | 104.30 | 5.50 | 83.83 |
| Radius, inspection | 0 | 0 | 0 | 110.28 | 4.05 | 87.98 |

The old path scheduled all 364,560 pixels in each case. Its floor address contained the full recipe digest. To isolate the cost we omitted the new ownership facts from the same state and used the same retained renderer. The direct full renderer has less bookkeeping than a forced full redraw in that renderer. Sample arrays in the results are ordered direct full, retained with ownership, retained with the old address.

Times are median Node 24 main-thread CPU milliseconds per draw in this Linux workspace. Each path had two untimed draws followed by six forward and six reverse draws. The order of the three methods rotates through all six permutations. The host was shared with other tests, so the file includes the more variable elapsed samples separately. Timings include the retained checks and result copies. They exclude world compilation, projection, first material preparation, presentation and game input. No hardware GPU timing, frame rate or universal speed ratio follows from this test.

### Rules implemented

* Scope a unique, immovable, generated Trail floor to its recipe reference. Keep the current revision, source revision and numbered slot descriptions separately. The save still checks the complete revision. Receipt fields are derived from the pin and do not alter the source recipe. The existing authoring gate permits one changed pickup at a time.
* The consumer checks the last packet it actually received. Missing evidence, ambiguous movement across two slots, changed item types, different visible slot lists and mismatched owners break continuity. Unqualified recipes retain the ordinary snapshot addresses. The renderer compares resolved geometry, paint, shadows and material inputs even with stable names. It redraws on camera changes.
* Both CPU repair bounds and the rasterizer now clip the old and new polygons using the same projection. A polygon below the eye can cross the near plane while covering no pixels. The GPU uses a single conservative rectangle and still takes the full path at uncertain depth. We calculated its plan without running GPU hardware. Clipping alone and identity alone were separated by [12's temporary naming control](../12/rebind.mjs) and the independent clipping sweep in check.mjs.
* The sampled downward pixel (418, 298) leads to pickup 3, table facet 2 and byte offset 14,256 in the virtual vertex packet. The address remains meaningful in its region and recipe. A physical monitor does not expose this provenance.

## Workshop

We exported the [10 workshop](../10/README.md) again from the same SQLite save with the same motion take. At creation, the compiler checked the COSMOS rooms route and obtained bounds from the actual room geometry. Shrine now carries that named stage form, including the Rupa analogue for an explicit finish. An oak finish can point to oak timber in Rupa. It does not prove the bench is solid timber, change its physics or substitute for an authored material. Kit surfaces remain unassigned. A stage form uses the existing room emitter. It does not rerun the Harbour generator.

In the exported WebGL player a named hit connects the active region, recipe reference and prop ID to the current form, surface group, room resource, light layer, executed jobs and CCA cell. The player checks ownership and expected dependency edges, rejects stale inspection requests and verifies that a hit lies in the named bounds. A ray identifies the nearest named geometry. It cannot attribute every optical contribution. The CCA cell indexes this observation. It does not decide every lighting operation.

One turn moved the actors. A blue lamp then changed 488,896 of 491,400 pixels. The bench at (420, 329) kept its face, CCA address 649164 and room resource. Its colour went from #53331D to #1F3D61. The player retained 13 surface buffers, marked 51,624 bytes for upload and marked zero pose bytes. This measures requested updates. The compiler had already prepared three light choices. Arbitrary new lights still need a bake. Reopening rebuilt the room and reproduced all pixels. Five captures matched 10 byte for byte under offline Chromium with software WebGL.

## Repeat

Run `node research/1231/13/check.mjs` on Node 24 for the dependency-free generated world, negative controls, 58 cold comparisons and stage checks. The camera sweep includes ten partially visible and 25 fully hidden cases in which the GPU plan took its near-plane fallback.

For a full replay, supply the extracted 12 evidence folder as STUDY12, the original 10 output directory including its world and PNGs as STUDY10, and the motion file identified in 10 as TAKE. Use the control dependencies, Python with Pillow and Playwright, and MOJULO_CHROMIUM pointing to a Chromium with software WebGL. Use a disposable copy of the save. The output folder must be new.

```sh
D=research/1231/13
OUT=$(mktemp -d)
mkdir "$OUT/trail" "$OUT/bench"
node "$D/replay.mjs" "$STUDY12" "$OUT/trail"
node "$D/bench.mjs" "$STUDY10/world" "$TAKE" "$OUT/bench"
python research/1231/10/offline.py "$OUT/bench"
node "$D/verify.mjs" "$OUT/trail" "$OUT/bench" "$STUDY10" "$OUT/results.json"
python "$D/report.py" "$OUT/trail" "$OUT/bench" "$OUT/report.html" "$OUT/results.json"
```

The player and report work without network requests. Runtime rendering and the test visits use zero model calls. The automated checks do not establish artistic quality. The next step is to report fit, material and illumination conflicts while the creator can still act on them.
