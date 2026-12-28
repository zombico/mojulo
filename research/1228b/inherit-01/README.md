# Virtual GPU × Consolidation 01 | The Right to Inherit Beauty

An opt-in CPU rendering study for 1228b, separate from the published CLI and the Survey runtime. Both panels read the same Earth 10 terrain bytes and use its original 600 poses. No base elevations, water levels or gameplay data are edited. The second run changes the seed for geology and adds correlated 2.7 m amplitude relief to the same survey before rerouting the channel. The unchanged cameras can miss the bank. This is a related terrain variation, not a test of generalization across unrelated biomes.

## Rebuild
Use Linux, Node 24, Python with NumPy, SciPy and Pillow with WebP, GCC C++17 with OpenMP, FFmpeg with libx264 and drawtext, and DejaVu Sans. Work from research/1228b/inherit-01. The download includes ../earth-10/new.bin, survey.bin and station.json. In a clean repository first run node survey.mjs and python3 bed.py from ../earth-10. Run bash build.sh from this folder. Outputs default to /mnt/data, which must be writable. Change the prefix in export.sh, viewer.py and validate.cjs to relocate them. The transfer script creates relative symlinks to the Earth 10 inputs in transfer/.

## Interpretation
Each row of main.log and second.log after preparation gives frame, shot, original and candidate CPU seconds, candidate scatter probes, crown clusters, blades, larger stones, history samples accepted and pass index. The budget is measured against baseline thread CPU time per complete run. It is an after-the-fact comparison rather than an enforced scheduling deadline. Inputs, codecs, file output and baseline-independent terrain generation are excluded. The candidate is charged wind-cache process CPU plus illumination, noise, and plant setup once per run. Each rendering thread measures baseline then candidate, with temporal resolve measured separately and included. Scheduling, caching, compiler and branch order can affect the result. Frame wins exclude setup. Native GPU throughput and time to display were not measured. A 30 fps export does not imply real-time rendering.

The baseline is the original Earth 10 drawing code. The candidate uses more widely spaced ray steps, a truncated sky pass, early culling, cached noise and lighting, and projected detail tiers. It trades some spatial precision for new work. Output differences are intentional. There is no quality oracle or percentage of beauty. The materials are chosen by authored rules using wetness, prior sediment, vegetation, size, depth and distance. The capability set and two ecology sampling windows were supplied by the implementer. No agent has autonomously discovered the modules.

## Cumulative treatments
1. New terrain sampler, stone shading, finer grain and water optics. This is a bundled base renderer change.
2. Select debris near large stones on the deposited shoreline. An adaptation of the Earth 08 idea. It does not replay the entire erosion history.
3. Branching and tapered trunks with nested crown clusters. Bark uses a lighting stripe, not a detailed bark solver.
4. Flora 04's four-population update at tick 60 with competition and dispersal. Local light and moisture determine seed heads, flower choices and blade height. No grazing event. Regions use fixed windows around the two original camera sites.
5. The original windField extracted from control/lib/graph/vegetation/wind.js at 33bfcca60649096c29784ab57d3e294a92470556 provides a 6 by 4 wind sample grid. The two separated sites reuse the same local wind pattern. Responses are approximations.
6. Approximate cached tree shadows and directional colour. No path tracing.
7. Depth- and colour-tested reprojection and alternating subpixel terrain offsets. History resets at each cut. This is a new implementation inspired by SATI, not the entire previous scheduler.
8. Projected crown and tuft size choose variable numbers of primitives. No learned optimizer.

The HTML compares the middle of each five-frame diagnostic sequence, using either the original or the previous pass as a wipe. Its history steps are 1.25 seconds apart, unlike the 30 fps films. Pass timings are diagnostic, not isolated costs. The full films use consecutive frames. The downloadable package includes timing logs, terrain fingerprints and the standalone viewer source.
