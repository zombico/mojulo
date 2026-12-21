# Alpha 6G · Where relief matters

The same 6F railway cutting, camera, masonry, geology and contact surface. An observer chooses dense patches using only the coarse scene, Earth queries and a camera pose. The detailed render is withheld from selection. All policies and tolerances are authored. No agent is called along the route.

## Compare the four policies

Open Lookout.html and compare F against G at Bend. Choose Raking view, Turn away and Look back to change direction at fixed position. In live flight, choose G, turn away and request contact. The 26–30 m patch should light up by itself. Release contact to return to five coarse patches. A live decision fades over four rendered updates. Captures compare the settled states.

- D draws full relief and supplies the comparison image.
- E uses the 6F distance rule and fades displacement and normal shading.
- F uses E's patch choices, full displacement and normal shading with a 25 cm taper at coarse neighbours. It controls for the change of shading and displacement.
- G uses F's rendering with the observer's patch choices.

| Pose | E error | F error | G error | G detailed track intervals |
|---|---:|---:|---:|---|
| Station | 0.0206 | 0.0138 | 0.0138 | None |
| Platform | 1.3485 | 0.5685 | 0.1111 | 22–30 m |
| Bend | 2.1602 | 0.6543 | 0.0241 | 26–34 m |
| Raking view | 1.0754 | 0.0443 | 0.0443 | 26–34 m |
| At the seam | 0 | 0 | 0 | 26–30 m |
| Turn away | 0 | 0 | 0 | None |
| Look back | 1.9235 | 0 | 0 | 22–30 m |

Errors are mean absolute RGB differences from D on a 0–255 scale before JPEG compression. The last two directions are additional checks. Across the original five equally weighted views E averaged 0.921, F 0.256 and G 0.039. Keeping full depth and shading explains most of the E to G reduction. Selection alone reduced F error by 84.9%. At the bend F and G each submitted 352,602 triangles. G exchanged the 22–26 m patch for 30–34 m. At the platform G spent an extra 11,520 triangles. At the seam it saved 23,040 with an identical image.

Whole-scene submissions summed to 1,911,536 for D, 1,750,256 for E and F, and 1,727,216 for G. Using the unchanged 6F station baseline of 1,628,912, cliff submissions fell from 121,344 to 98,304 compared with E. The original station view alone has an independent image plan. G scored 26.5393 against it, slightly worse than E's 26.5360. Closeness to D measures representation fidelity, not aesthetic quality.

## What the observer can see

A CPU depth pass at 72 × 48 samples checks the coarse rock and a bounded subset of station geometry. It skips triangles crossing the near plane. A visible sample addresses Earth on a 12.5 cm lattice. The observer projects the difference between coarse and dense surface positions into a fixed 768 × 512 evaluation frame. It accumulates excess shift over two pixels, extra weight for horizontal occlusion boundaries, predicted differential parallax for a 24 cm sideways step and disagreement on four short ray samples toward the key light. The last signal is a local shadow proxy. The shader itself retains 6F lighting. Real moving shadows and optical flow remain untested.

The promotion threshold is 120 accumulated units per patch. Offscreen interaction overrides it above 10 mm discrepancy. The audit requested contact at 28.625 m along track and 1.625 m high. A dense mesh raycast reduced the 46.604 mm coarse discrepancy below 0.001 mm. The Earth query was precise throughout. The experiment promotes display geometry and does not change the physics engine.

In 60 moving observations from Platform towards the seam, removing the edge term would change nine patch decisions, shape seven, light one and motion zero. Counts are individual omissions from the summed score, so they can overlap. Three dense patches were built, none on replay. Warm observer cost was 4.4 ms median and 5.5 ms at the 95th percentile here, excluding drawing. The first station inspection took 42.7 ms. No end-to-end speedup is established. The threshold briefly toggled a third patch on the approach. Test separate promotion and release thresholds and reuse visibility between observations before deploying every frame.

## Replay

Use the 6F dependencies and a clean output directory containing the same Last Train reference.png. Run bash with the absolute path of replay.sh. MOJULO_CHROMIUM and THREE_BUILD can select local dependencies. The scripts produce 28 captures, a contact and replay audit, results.json and a standalone Lookout.html. The gallery works offline. Live flight requires WebGL 2. The tracked results include image scores at six decimals and per-patch evidence. Timing will vary.
