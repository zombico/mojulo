# Advanced Virtual GPU 02 × Benevolent Shrine · The Independent Witness

Given an already projected resident frame and its materials, resolve any pixel centre at full CPU detail before drawing an image. This replaces the precomputed oracle in the 01 experiment. The original check remains as a control.

## Handoff

```js
import {pixelWitness} from './world/render/pixel-witness.mjs'
import {detailReview} from './world/render/detail-review.mjs'

const review=detailReview() // persistent per viewer
// Per immutable frame
const witness=pixelWitness(frame,materials)
const k=y*frame.packet.viewBox.width+x
const {rgb,face,position,inverseDepth,footprint}=witness.inspect(k)

// Optional integration with 01, only if a budgeted view already exists
const result=review(view,{epoch,gas:512,sample:witness.sample})
```

Use integer coordinates in bounds, top left origin, row major. sample(k) returns packed RGB24. inspect(k) also identifies the zero-based face index in this packet and the world point. Sky returns null face and position, zero inverse depth and no footprint. The face index is local to this packet. Rebuild after camera, geometry, lighting or material changes. Do not mutate the borrowed packet or materials. Supply deterministic surface work. See README.md for view and epoch requirements.

## What is independent

The witness validates the frame, clips each quad to the resident depth interval and projects a triangle fan. It allocates geometry and material charts only. Each request scans projected bounds in draw order, tests coverage at the pixel centre and keeps one winner. A candidate replaces the winner when its inverse depth exceeds the stored Float32 value. The winner's unrounded inverse depth reconstructs the world point. Only that surface invokes the existing full-detail shader. Sky invokes none.

The witness never calls cpuFrame, perspective or retainedCPU. It shares scene preparation, illumination evidence and material equations with the CPU reference. Agreement tests the independent visibility and sampling path. It cannot detect a shared material bug. No previous colour is trusted. No full image, depth buffer or merit map is required to answer a standalone query. Module 01 itself still uses a budgeted image and a merit map.

For F faces, T retained triangles and Q queries, preparation takes geometry and chart work plus validation of shadow evidence. Storage scales with geometry. Queries perform Q × T bounds checks and at most Q shading calls. stats().tests counts barycentric tests after bounds rejection. This scan favours sparse questions. Use the rasterizer for dense images.

## Replay

From the repository root with Node 24, run

```sh
node research/virtual-gpu-1228/witness.mjs --all --time
node research/virtual-gpu-1228/check.mjs
```

Only the test harness stores full references. It computes witness answers before rendering reference frames. Omit --all for a sampled original view and --time to skip timings.

| Comparison | RGB checks | Mismatches |
|---|---:|---:|
| Original 1200 × 620 Shrine | 744000 | 0 |
| Unloading, held, moved and turned | 16404 | 0 |
| Turned 181 × 103 | 18643 | 0 |
| Three clipping and depth fixtures | 14469 | 0 |

The original 512 calls reproduced all 508 repairs from 01. The unloading variant reproduced 509. Both matched the oracle's ordered checks, repair indices and entire output byte array. The later views use a patterned field and 16-tap surface work.

One local CPU run, median of seven trials on the unloading view with prepared materials and frame, took 1.838 ms to prepare, 0.011 ms for one centre query, 0.967 ms for 512 spread queries and 253.689 ms for a full cpuFrame. These are separate timings, sensitive to runtime warmup and scheduling. They exclude world projection, display and 01 review overhead. They establish neither GPU throughput nor a frame rate.

## Next experiment

Reproject a prior hit's world point into a new camera. Compare its predicted owner and depth with a fresh inspect call, especially at newly exposed edges. Use stable surface identity across packets. Measure false acceptance and missed reuse separately before trusting inherited colour.
