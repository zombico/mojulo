# Taiji tracer study

From control, run `node scripts/field-observatory/gpu/bake.mjs /tmp/Taiji-GPU.html`.
Open the file and select **Benchmark this device**. For an automated check use
`CHROME=/path/to/chromium node scripts/field-observatory/gpu/check.mjs /tmp/Taiji-GPU.html`.
Additional arguments go to Chromium. The check needs a WebGPU adapter. It tests
both rotations, all three views and the CPU mirror with WebGPU disabled.

## Renderer integration

Call `await createTaijiGPU(device, spec)` once with the world's taijiFields list.
A null result means there are no tracers. Call `encode(encoder, seconds, world)`
before the render pass and submit once per update. Bind `positions` as a
float32x4 instance buffer, stride 16. Draw `count` instances. The fourth component
is zero for a hidden particle, one for dust and two for a leaf. Destroy the
handle when replacing the recipe or releasing the scene. The renderer owns
the device and handles device loss.

The CPU still chooses paths, resolves actors and evaluates material responses.
WebGPU handles tracer motion only. The WebGL world remains on its existing
path. The two graphics APIs would otherwise need a transfer between devices.
An eight-root scene sends 128 bytes of clock and anchor updates per frame
versus 56,832 bytes of CPU-generated XYZ coordinates at 4,736 tracers.
This comparison excludes initial storage buffers and command overhead.

## Interpreting the table

The CPU column evaluates routes into a reusable Float32Array. CPU + upload
writes that array to a WebGPU vertex buffer. GPU compute updates the root
clocks and dispatches all particles into a resident vertex buffer. Each
sample averages 48 updates, waiting for queue completion at the end of the
batch. One warm-up batch precedes five timed batches per path in rotating
order. These are throughput measurements, not frame latency or FPS. The
table uses the median. Neither panel draws during measurement.

Readback compares XYZ at 0, 0.4, 2.75, 8.25 and 15 seconds. A 0.001-unit
check only covers these recipes and times. Float32 rounding can grow with
large coordinates or long clocks and can put a tracer across a wrap point.
Use the CPU for exact replay. SwiftShader runs on the CPU, so its timing
does not predict a hardware crossover.

## Scaling study

From control, run these commands to build and verify the self-contained page.

```sh
node scripts/field-observatory/gpu/bake.mjs /tmp/Taiji-Scale.html scale
CHROME=/path/to/chromium node scripts/field-observatory/gpu/check-scale.mjs /tmp/Taiji-Scale.html
```

Choose one pattern or run all 24 combinations in a visible tab. Save results
downloads JSON with sample times, adapter description, branch depth and checks.
Switching tabs cancels the run to avoid mixing foreground and background timing.

Eight independently seeded roots split the total count equally. The stress
fixture compiles each checked shape with an increased dust count locally.
Normal world validation still limits scenes to eight segments and 512 dust
particles per root. Route length remains six units across the three patterns.
The GPU paths share seed, frame and clock buffers. The eight-dispatch version
binds aligned slices of the seed and output buffers in the same compute pass.
Both versions submit once per update. Only the single dispatch feeds GPU + draw.
The CPU writes XYZ, while GPU positions include a fourth kind component.

Drawing uses one indexed quad draw into the same offscreen texture for both
paths. Only the untimed preview copies that texture to the screen. Timings
include a queue drain per batch, with one warm-up and five rotating timed
rounds. Each batch contains 2 to 48 updates, scaled by workload. SwiftShader and llvmpipe use
1 to 8 to bound software rasterization time. The chart
shows medians. CPU + upload includes math and a single contiguous upload.
Position checks read back both dispatch layouts at 0.375 and 2.25 seconds.
They cannot certify every time or prove pixel equivalence. A sustained lead
requires a 10% reduction at two or more consecutive sizes through 128K.
This heuristic is local to the tested adapter, load and workload. No automatic
runtime switching is enabled. Repeat runs before choosing a production policy.
