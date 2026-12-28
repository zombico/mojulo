# Advanced Virtual GPU 09 · WebGPU execution

The 08 decision tape contains only tile addresses, camera transforms and analytic fixture parameters. It is generated on the CPU. The WebGPU path computes its own pixel colours. It does not execute the allocator itself. This standalone test uses one pre-rendered Shrine view and the 08 shadow and blade overlays. No default runtime changes.

## Reproduce

From the repository root, use Node 24. Keep the output directory local.

```sh
study="$PWD/research/virtual-gpu-1228"
out=$(mktemp -d)
node --max-old-space-size=3200 "$study/subpixel.mjs" --source "$out/source"
node "$study/record.mjs" "$out"
node "$study/bench.mjs" "$out"
echo "$out/Shrine-09.html"
```

Open the generated self-contained page in a WebGPU browser. Pick a sequence and run the benchmark. The two paths alternate order. The first pass waits for each submission without mapping pixels. The second copies the image to staging and reads it back. Hardware timestamps, when supported, bracket compute passes in that second run. The two timing runs are separate, so their difference is not an isolated transfer measurement. The page compares the selective path with the CPU on the nineteenth frame.

For full pixel validation install NumPy and Python Playwright with Chromium. Set CHROMIUM to an existing executable if needed. Set USE_SWIFTSHADER=1 only for a software replay.

```sh
node "$study/merit.mjs" "$out" "$out/source"
for i in 0 1 2 3 4; do python "$study/webgpu-check.py" "$out" "$i"; done
```

The check reports pixels differing by more than one code value in any RGB channel. A guard fails at 0.1% per sequence. Each sequence runs in its own browser process because one long readback run crashed the test browser. The recorder extracts trusted local fixture functions from merit.mjs and depends on that file's layout.

## Execution contract

Call openMeritGPU(device,source) with the 1600 × 900 filter-prefixed RGB8 source. Await each draw(record,options) in sequence, then destroy the executor. A new segment starts with one active observation. The default leaves packed RGBA8 in the image storage buffer. Options full, read and measure select direct shading, CPU readback and timestamps.

| Resource | Selective | Direct |
|---|---:|---:|
| Layer evaluations at 512 × 288 | 119808 | 442368 |
| Compute passes | 2 | 1 |
| Queue submissions | 1 | 1 |
| Per-frame parameter upload, bytes | 2960 | 72 |
| Optional image readback, bytes | 589824 | 589824 |

Both use the same executor. Buffer allocations with timing enabled total 8,417,200 bytes, including the 5,760,000-byte resident atlas, 1,474,560-byte ring, output, staging and parameters. This excludes pipelines, driver overhead and host arrays. The selective resolve gathers projected samples from up to eight views for each unrefined background pixel. The CPU uses forward splatting. The direct pass evaluates the analytic scene immediately. The layer evaluation counts omit reconstruction, so lower counts do not imply cheaper execution.

## Chromium 158 · SwiftShader software fallback

Median timestamp intervals in milliseconds across 36 frames per sequence. Commands alternated order. All frames were read back and checked before video encoding.

| Sequence | Selective | Direct |
|---|---:|---:|
| Still | 16.31 | 5.34 |
| Shadow | 15.27 | 5.25 |
| Turn | 59.88 | 5.23 |
| Blades | 69.86 | 6.08 |
| Combined | 73.53 | 6.87 |

Across 26,542,080 pixels per path, selective differed from CPU 08 by more than one level on 39 pixels and direct differed from its CPU reference on eight. Peak difference was 69 on both paths. RGB RMSE was 0.0449 and 0.0264 respectively. These are implementation comparisons, not selective versus direct quality. Differences include finite precision and discrete boundary decisions. Physical GPU throughput, live planning, presentation and game FPS remain unmeasured.

The useful next comparison is a measured crossover between direct shading and reconstruction as the cost of actual material and light evaluation increases. On this inexpensive fixture, prefer direct.
