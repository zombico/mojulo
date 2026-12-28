# Advanced Virtual GPU 08 · The price of beauty

Can a renderer buy more visible improvement by moving sample slots between background detail, light and foreground visibility? This is a controlled CPU experiment. The policies see only a coarse observation and any previously paid measurements. None receive the reference.

## Interfaces

Use coarseLayers(w,h,samplers) once per frame with three back-to-front callbacks. Each callback writes four premultiplied RGBA8 values at the provided index for a pixel position (x,y). The background must be opaque. Width and height must be multiples of eight. Optional retainBackground() returns a function to apply Module 07 to a static background under pure camera rotation. Change its epoch when the underlying view changes in any other way. Moving layers remain separate.

Call resolveMerit(plan,samplers,gas,'fixed') or resolveMerit(plan,samplers,gas,'adaptive'). Gas here is the incremental allowance in single-layer samples, a multiple of 64. Unspent work is possible if queues run out. Returned counts are in tiles. The optional adaptiveMerit() closure adds feedback from paid samples. Pass true for bounded feedback. Reinitialize closures between independent sequences.

## Price and selection

Each policy receives three 256 × 144 observations. Each then refines 144 eight-by-eight tiles at full resolution on one layer per tile. The harness counts 110,592 base plus 9,216 refinement calls per policy per frame. Full reference is 442,368 calls. A texture lookup, an analytic opacity and a blade coverage test all cost one sample slot. Real execution costs differ. Sorting, temporal reuse, compositing, memory traffic and the initial Shrine capture are outside the allowance.

Every policy prioritizes tiles within each layer by coarse neighbouring contrast after accounting for occlusion. Fixed divides the slots equally among nonempty queues, spilling unused slots. Adaptive compares the best available score across queues. Feedback also multiplies scores by a running ratio of observed squared colour correction to predicted contrast in previously selected tiles. That signal is biased by what was selected. It cannot establish what would have happened on unobserved tiles. The bounded variant normalizes and clamps weights to 0.8–1.25 after each update. It was added during debugging and tested on the same scenes. Early results with an incorrect interpolation height were discarded. Run merit-check.mjs for the last-row regression.

## Replay

Run from the repository root with Node 24. The optional movie uses Bash, FFmpeg, libx264 and DejaVu fonts on Linux.

```sh
study="$PWD/research/virtual-gpu-1228"
out=$(mktemp -d)
node --max-old-space-size=3200 "$study/subpixel.mjs" --source "$out/source"
node "$study/merit.mjs" "$out" "$out/source"
(cd "$out" && bash "$study/merit-movie.sh")
```

The replay uses Module 06's static Shrine capture and Module 07 rotation history. Screen-space slatted shadows and moving blades are analytic test layers. This does not run Module 05 shadow rays, combat physics or a complete game. The stationary and rapid turn sequences deliberately have only background demand. The other sequences activate a shadow layer, moving blades or both. Each sequence starts from a fresh history and spans 36 frames. At 18 fps the movie shows two seconds per sequence. Its bottom-right panel compares uncompressed per-pixel squared RGB error. Teal favours adaptive and coral favours fixed.

Results print in fixed, feedback, adaptive and bounded feedback order. Tile counts are material, shadow and visibility in that order. The movie shows fixed and adaptive with feedback. Frame error is RGB8 RMSE against the full sampling of the same layers. Change error is RMSE of the consecutive differences of signed errors within a sequence. It is a proxy for flicker that also captures motion of spatial errors.

## Results

| Condition | Fixed RGB error | Feedback RGB error | Fixed change error | Feedback change error | Mean adaptive tile split (background / light / foreground) |
|---|---:|---:|---:|---:|---|
| Stationary | 10.13 | 10.13 | 0 | 0 | 144 / 0 / 0 |
| Shadow | 12.57 | 12.60 | 10.96 | 10.26 | 38.75 / 105.25 / 0 |
| Turn | 7.00 | 7.00 | 9.81 | 9.81 | 144 / 0 / 0 |
| Sparring | 10.73 | 10.13 | 11.98 | 10.47 | 7 / 0 / 137 |
| Combined | 13.40 | 12.94 | 17.02 | 16.10 | 2.56 / 43.39 / 98.06 |

Feedback won on both measures in sparring and combined motion. It traded slightly more individual-frame error for less change error in the shadow sequence. Pure contrast and bounded feedback had sparring RGB errors of 10.41 each, versus 10.13 with feedback. The favourable figures are specific to this replay. Seven background tiles in sparring and fewer than three in combined motion leave little protection against new background detail. The next test should introduce an independent background event and measure the delay before it receives attention.
