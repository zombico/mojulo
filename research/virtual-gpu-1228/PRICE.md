# Advanced Virtual GPU 10 · The price of remembering

The 09 replay made direct shading cheaper than gathering projected observations. This study varies shading cost and gives each workload its own measured choice. It leaves runtime defaults alone.

## Design

The scene uses the final combined-motion sequence from 08 at 512 × 288. Module 09 executes the recorded tile policy. A tap adds one sample to a procedural grain integral, a filtered slatted shadow mask, a rough mirrored image lookup or a local gradient calculation for surface relief. These are controlled screen-space approximations. The 64-tap relief kernel includes four neighbouring texture reads per tap. Tap counts are comparable within a workload only. Module 10 uses a different shader even at zero taps.

Try direct and selective with 1, 4 or 8 background views. A single view has no temporal history. All selective paths regenerate overlays. The direct path evaluates every pixel at the same effect settings. Each candidate receives the same input. The coarse ring is shared because the current coarse write is identical across the three selective candidates. The decision governs a sequence, not a mid-frame switch from a cold cache.

After seven warmup frames, rotate execution order for four calibration frames. Require all four frame errors to be at most 14.5 RGB8 RMSE and require more than 10% median compute savings. Choose the fastest qualifying path or use direct. Freeze the choice before reading five subsequent frames. Both thresholds are study choices, not guarantees of perceptual quality. All timings below use timestamp queries on Chromium 158 with SwiftShader. Offline software results exclude image transfer, CPU planning, host memory and display. Browser timing noise can be substantial in this small sample.

## Evidence

See swiftshader-price.csv. Selected views of zero means direct. A blank payback means no qualifying saving. The estimate divides the additional measured compute of the three selective calibration candidates by median per-frame savings and rounds up. It omits warmup, host work and ongoing checking. The payback is a projection, not proof that the workload persisted for that many frames.

Of 14 cases, seven kept direct. Three switches were faster and met test tolerance. One lost speed and three exceeded tolerance. At 64 relief taps, four views took 86.14 ms vs 196.64 direct. One view was faster but exceeded tolerance. The estimated extra calibration cost of 1132 ms would require 11 similar later frames to recover. At 64 grain taps, eight views saved time but exceeded tolerance on two of the five test frames and four of 25 frames in an extended replay. The other extended sequences were baseline, 64 shadow taps and 64 relief taps. The two shadow wins used no temporal history.

A future runtime should invalidate calibration when the scene or adapter changes, charge the cost of rechecking, and retain direct as a fallback. The measured envelope does not justify enabling this selector by default.

## Replay

Use Node 24 and the same generated source and tape as WEBGPU.md. The benchmark page is self-contained. For automated replay install Python Playwright with Chromium. CHROMIUM can point to an executable and USE_SWIFTSHADER=1 requests software execution. Run with a fresh output directory.

```sh
study="$PWD/research/virtual-gpu-1228"
out=$(mktemp -d)
node --max-old-space-size=3200 "$study/subpixel.mjs" --source "$out/source"
node "$study/record.mjs" "$out"
node "$study/price-page.mjs" "$out"
python "$study/price-check.py" "$out"
node "$study/summary-price.mjs" "$out"
```

Inspect the clock field in each grid JSON. Without timestamp queries the fallback includes readback. Never pool results from the two clocks.
