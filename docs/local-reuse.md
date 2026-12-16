# Mathematical studies 02–03 · What can adjacent points share?

## 02 · Facial influence fields

A 20 mm grid indexes the skin. For every vertex riding the face, the previous
solver looked up all 27 neighbouring cells, then evaluated a Gaussian for nearby
carriers. Two points in the same cell have identical candidate lists even if
their final weights differ. The revised solver shares only the ordered lists
of populated buckets. The cache lasts one solve and uses extra memory proportional
to the number of distinct query cells. Widely scattered points may see no benefit.

On the realistic female fixture from relational-face-rig.test.js (western, seed 10),
the rest mesh passed to carriedBy contained 27,873 points. Its 13,838 queries
occupied 731 cells. Candidate bucket lookups fell from 373,626 to 19,737,
plus one cache lookup per query. The weight order, distance test, exponential
cutoff and normalization stayed unchanged. Lash roots still use their own mask.

## 03 · Print transforms

When printing many copies of one mesh, translation, rotation and scale stay
constant for a whole instance. The STL writer and print measurements now use
one batch transform. It retains the original scale, rotation and translation
order and writes directly into a new Float32Array. The scalar API remains
available for individual points and custom callbacks.

## Checks against 09c3881

On Node 24.24.0, the revised face solver matched the previous ordered index
and weight arrays exactly on the captured fixture and 60 synthetic point sets.
The fixture built a rig with 60 targets. Twenty repeated-quad payloads with
1–20 transforms each yielded identical complete STL results and print soups.

Median milliseconds per call in two runs, each with three warmup pairs and
13 measured pairs alternating baseline and candidate order. The transform
cases used 10,000 vertices (30,000 Float32 sine samples), scale 0.85, translation
[5, −2, 3] and 20 calls per timed batch. Facial samples used one call per batch.

| Operation | Before | After |
| --- | --- | --- |
| Facial weights | 156.70 / 153.39 | 127.33 / 114.20 |
| Translation and scale | 0.351 / 0.319 | 0.075 / 0.066 |
| With 0.63 radian rotation | 0.350 / 0.337 | 0.061 / 0.117 |

These are isolated operations on a shared machine. The facial saving is tens of
milliseconds on a cold solve and zero on a stored rig hit. Profile the expression
rebuilds before further tuning this step. No token or frame-rate effect was measured.

Run the focused regression tests from control with
`node_modules/.bin/vitest run --maxWorkers=1 lib/graph/polygonizer/face-carry.test.js lib/graph/scene/scene-stl.test.js lib/graph/scene/print-measure.test.js`.
