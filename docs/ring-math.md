# Ring mathematics study 01

Which quantities remain constant as a local shape moves through space?

## Sweep a circle along a path

The moving frame changes at every sample. The circle in that frame stays fixed.
Evaluate each radius-scaled sine and cosine once per sweep and reuse the pair.
Keep the final angle at 2π because floating-point sine at 2π can differ from sine
at zero. Keep the original addition order when applying the frame. Sampling stays
inside the call so different math scopes and radii stay independent.

For 64 path points and 16 sides, the circle takes 17 sine/cosine pairs instead of
1,088. Frame transport, wall normals, shading and cap work remain. An initial
version that only moved the trigonometry outside the loop showed mixed timings.
The revised loop also avoids constructing three temporary vectors per sample.

## Loft through changing profiles

A profile direction depends on its ring and vertex. Each of the four adjacent
wall faces can use that same direction. Retain two rings of directions while
walking the path. Keep the original grouping of sums and independent corner
arrays. For 64 rings of 16 vertices with no pinched or truncated walls, this
reduces direction normalizations from 4 × 63 × 16 = 4,032 to 64 × 16 = 1,024.
Pinched faces previously skipped this work, so savings depend on the shape.

## Reproduce

From the changed checkout at the repository root, with the baseline available locally,

```sh
git worktree add --detach ../baseline f31be6e
node control/scripts/ring-math.mjs ../baseline
```

Node 24.24.0 matched all 96 serialized face lists against the baseline across
two generators, four path lengths, three side counts, capped smooth and open
linear examples, and native and deterministic math scopes. Sweeps have no
interpolation setting. Two-point smooth lofts use internal subdivisions.

Native math elapsed time reductions (%) for complete capped 16-sided face
generation. Three independent processes each alternated order for 20 batches,
discarded the first five and compared median batch times per call.
Negative values indicate slower execution.

| Path points | Sweep runs (%) | Loft runs (%) |
| --- | --- | --- |
| 2 | 12.0, 16.5, 12.1 | 21.6, 27.2, 28.9 |
| 16 | 6.7, 21.4, 11.4 | 6.5, 30.5, 30.7 |
| 64 | 23.7, −30.5, 14.1 | 26.8, 31.2, 27.0 |
| 128 | 12.1, 18.8, 8.0 | 9.1, 50.7, 54.7 |

Shared CPU and allocation noise limit timing precision. These are small synthetic
workloads. They establish no frame-rate, whole-scene or inference savings.
A useful follow-up is to measure the fraction of a representative production
build spent generating these faces before investing in more arithmetic changes.
