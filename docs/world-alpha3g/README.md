# Alpha 3G · Bellwater compute comparison

The fastest measured warm path in this environment was four packed CPU
workers. The available WebGPU adapter was **SwiftShader**, a CPU fallback.
These measurements cannot establish hardware GPU performance.

## Workload and scope

The [Node benchmark](benchmark.mjs) rebuilds the S19 scene with live direct
rain measurements. The Alpha 3F provider supplies the reference for all 60
ordered commissions, 225,047 candidate triples and 51 feasible commissions.
All paths time the search only. World construction and final publication
are excluded. No shared world is mutated during the timed interval.

The specialized [packed implementation](packed.mjs) stores local shapes
once per commission, including three sightline masks and each squared error
term. It skips the generic per-candidate world fork. The [shader](fit.wgsl)
computes joint feasibility and approximate scores. Each block maps 64 lanes
to a job and offset. Tail guards allow 3,542 blocks instead of a rectangular
9,600. [Batch submission](../../control/lib/world/compute.js) handles buffer
allocation, upload, dispatch, readback and cleanup. The host checks the
device limits and retains responsibility for reduction and verification.

The 1e-5 guard is specific to this bounded problem. Areas are at most 5,
the cap at most 16, absolute hems at most 4, and each local area error at
most 0.600001. Float32 conversion and the few additions and subtractions
are within that guard on these ranges. The host repeats borderline predicates
and recomputes scores that can beat or tie the incumbent in double precision.
Exact ties retain the first lane. No live lanes needed a feasibility recheck.
[Synthetic cases](checks.mjs) exercise boundary rechecks, empty jobs, close
scores, exact ties and combined masks on the real adapter.

An untimed audit checks every lane's feasibility and accepted score against
the original double precision rules. All measured runs compare complete
results, including counts, proposal fields, winner IDs and exact winning
scores. The first proposal also passed the original full weather raster
cell by cell and the publication validator with 8,781 sheltered cells and
0.0423611987228853 cubic metres retained. The backend only handles this
numerical kernel. Arbitrary world edits and creative preferences stay outside it.

## Local results

AMD EPYC 9V74, Node 24.24.0, Dawn webgpu 0.6.2 and SwiftShader 5.0.0.
The original and packed worker pools start and stop for every Node batch.
The device and pipeline are reused. Eight runs per path rotate order.

| Node batch | Median ms |
|---|---:|
| Alpha 3F four workers | 954.69 |
| Packed four workers, per-job packing | 105.19 |
| Packed single thread | 10.26 |
| WebGPU via SwiftShader | 10.80 |

Dawn setup took 31.92 ms. First dispatch including packing and reduction
took 24.85 ms. Across 20 additional paired runs without packing or reduction,
CPU evaluation took 5.94 ms and WebGPU including transfer took 8.04 ms.
The general 3F provider validates speculative edits per lane. Its overhead
and worker startup make it a different cost profile from one packed batch.

The standalone browser replay on headless Chromium 141 uses the same
measurements and reference, with four persistent workers each handling
15 jobs. Each run includes dispatch, packing, evaluation, return of results
and reduction. All backends get a warm-up. Comparison is outside the timer.

| Browser, median of 12 runs | Run 1 ms | Run 2 ms |
|---|---:|---:|
| Packed single thread | 12.45 | 10.40 |
| Four warm workers | 5.40 | 5.05 |
| WebGPU via SwiftShader | 15.50 | 11.55 |

The two browser trials are local samples. WebGPU on a hardware adapter
remains an open measurement. Retain the packed CPU baseline for that test.

## Replay

From a checkout with Node 24, run the browser exporter without dependencies.
It writes a standalone HTML file in the current directory and embeds the
live measurements plus reference results. Open the file in a WebGPU-capable
browser and keep the tab visible. Check the adapter line before interpreting
a result. If no adapter is available only CPU paths are timed.

```sh
node docs/world-alpha3g/export.mjs
```

For the Node run, install the optional Dawn binding in a scratch copy of
the checkout, with a compatible system driver. No production dependency
is added. For software reproduction here the Vulkan ICD came from the
SwiftShader archive in @sparticuz/chromium 141.0.0, selected through
VK_ICD_FILENAMES. Leave that override unset for hardware runs.

```sh
npm install --no-save --package-lock=false webgpu@0.6.2
node docs/world-alpha3g/benchmark.mjs
```

Use --quick for one end-to-end run per path. In an installed control checkout
run `npx vitest run lib/world` for the world contract tests.
