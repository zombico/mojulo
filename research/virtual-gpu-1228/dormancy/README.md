# The Right to Remain Dormant

Open Right-to-Remain-Dormant-05.html offline. Use All outside, tap a building or a reflection and inspect the map. The street detail map is a crop. Entire city shows every lot. The live renderer begins with an empty house pool on every jump. Aggregate counters describe the whole city even in the cropped map. The table is from the recorded Node run.

## What was tested

The 04 software renderer and four original camera rigs were extended with a 320 by 313 grid. Omitting the last 144 lots and a 4 × 4 courtyard leaves 100,000 houses. The input is a coordinate formula, a deterministic recipe and an index range. The renderer can evaluate branch bounds and individual roof heights without allocating a mesh. An opening means actually generating the full 54 surface triangles and 54 mirrored triangles for one house. Calculating bounds is partial work and does not count as opening. Static courtyard and fighter assets are separate.

Over 36 sampled moments the first three observers begin in the courtyard. Each switches to its street after three samples. The late observer joins at moment 19 and reaches the street at 22. These are sampled viewpoints, including a cut to each route, with no continuous traversal or collisions simulated. They move out to roughly 81 world units from the centre. The repeated architecture and straight streets favour occlusion. No distance limit is applied to houses. The original ground shader ends at 85 units of camera depth.

The World Tree divides space along the longer grid dimension. Nearer branches go first. Projected bounds outside the picture, between pixel centres, or fully behind existing depth are rejected. If a depth check runs out of its local inspection allowance, the branch remains eligible. A surviving leaf gets tighter checks for walls and four roof slices. Solid surfaces draw first. The remaining floor samples identify possible reflection receivers, including the wet floor displacement. Only those samples can ask for mirror geometry. One pool per moment shares activated houses across cameras. No previous colour or depth buffers survive. The map uses final surface ownership, including reflected pixels. A visible owner need not be essential to colour if an identical colour lies behind it.

## Controls and gas

run.js uses a separate flat sweep of all 100,000 valid seeds per channel and camera. A 2.8 unit sphere at height ±1.62 safely encloses each house or mirror. This excludes only seeds entirely outside the viewing planes. Surviving geometry streams through the renderer, drawing reflections first without house occlusion pruning. Both approaches share the building formula and rasterizer. The separate scan has no budget cap and does not allocate all houses at once. All 126 RGB comparisons matched. This is agreement with a stylized CPU renderer, including its rejection of triangles crossing the near plane. It does not establish optical accuracy or hardware frame rate.

Each live camera receives the 04 ceiling of 9,000,000 work units at 512 × 288. Counted work includes vertex projections, candidate raster samples, background and rain work, box corner tests, depth probes and two extra receiver passes. Geometry generation, bookkeeping, UI and diagnostics are excluded from the proxy. House counts and elapsed milliseconds are separate. The reference gas column omits its sphere tests, so the number of reference budget overruns is conservative. Timing on a shared CPU is descriptive. No equal wall-clock or equal energy claim is made.

diagnostic.js takes the final owners after drawing and replays just those houses in a separate renderer pass. It then removes houses present only via reflection. This test uses hindsight and no gas cap. It identifies a smaller sufficient set for these frames, not a mathematically minimal set or a live prediction. The two controls use separate pools from the live path.

## Reproduction

Node 24, no packages. In a fresh copy run node run.js, then node diagnostic.js, then node stats.js. This regenerates results.json, diagnostic.json, the CSVs, summary.json and HTML. Camera IDs 0 to 3 correspond to the four labels in order. Moments are 1 to 36. views.csv counts each camera individually. moments.csv deduplicates house IDs across the current cameras. first counts houses never previously opened. departed counts those absent since the prior moment. replay.csv records the two hindsight checks. House IDs inside JSON are zero based. The UI shows one-based IDs.
