# Earth 05   /   Where should detail go?

This is an offline replay of a Virtual GPU page allocator on six Earth 04 scenes. It tests a single terrain-blind policy. A material renderer still knows which world it is drawing. The allocator receives only trial errors, a previous choice for each location and the page cap. It neither trains a model nor reads terrain IDs, camera targets, water levels or species.

## Film

Each shot lasts four seconds at 30 fps. The camera continues the final part of the Earth 04 approach with lateral travel. Tree geometry and water motion come from the underlying renderer. The bar under each panel shows area by decision, before feathering. The separate atlas maps all 576 choices at each endpoint. Amber indicates geometry, teal indicates shading, slate indicates dormancy. A dormant tile retains a rendered view.

| Start | Site |
|---|---|
| 00s | Glacial fjord |
| 04s | Sandstone canyon |
| 08s | Dune sea |
| 12s | Tropical archipelago |
| 16s | Forested floodplain |
| 20s | Volcanic caldera |

## What gas measures

Both columns have a shared base view and 576 optional logical pages per frame, plus the same probe allowance. The base view includes Earth 03 shading, canopy sprites and base depth. Each 40 × 40 decision has an 80 × 80 footprint with padding for feathering. The three offers are

* 0 pages. Keep the base colour and depth.
* 1 page. Read a new material colour layer evaluated on old relief, retaining sprites and base depth.
* 2 pages. Read Earth 04 colour and its depth layer, with displaced rock, sand and woody forms.

The left column spends all 576 pages on shading. The right spends exactly 576 on the selected combination. This forces equal counts for geometry and dormancy. Their equality is bookkeeping, not a discovered rule. A full geometry schedule under this accounting costs 1,152 pages. A simple separable tent blends neighbouring colours. Depth chooses the new surface where geometry weight is at least half. Only the core decision is tinted on the atlas.

Gas here is a simulated page admission charge. The implementation computes all candidates first for replay and gathers chosen values from arrays. Colour and depth each count as one logical page. There is no hardware page cache or measured bandwidth advantage. The padded footprint overlaps, so this is not a claim of halving the bytes of a dense framebuffer. Probe generation, rendering, scheduling, blending and encoding are outside this cap. The adaptive scheduler costs additional CPU time. A live renderer would have to generate sparse witnesses cheaply and skip rejected work.

## Decision rule

For each page location, sample 16 points on a fixed grid offset five pixels from the origin in each axis, every ten pixels. This is 9,216 of 921,600 pixels per frame. Both schedules have access to the same probe table, although uniform ignores it. The high-detail candidate is the reference at these points. Compute each offer's mean squared RGB error and add a 22 squared-level penalty for changing a previous decision. An exact multiple-choice knapsack over the 576 locations minimizes summed trial costs with the page limit. It does not optimize the blend or depth explicitly. Reset history at every cut. Scores on the remaining 912,384 pixels never feed the allocation. The probes do see sparse samples of the reference, so this is assisted selection. Neighbouring pixels are correlated.

## Audit

frames.csv records per-frame counts, pages, mean squared RGB errors on 8-bit channels and mean absolute depth errors in renderer units. summary.csv reports the square root of pooled MSE, relative reductions, tile shares, number of frames won and decision turnover. Turnover compares screen locations, which need not track the same object. decisions.txt has one row per frame in row-major order, digits 0, 1 and 2. placement.csv compares the final frame of each shot to 100 seeded permutations using the same mix of pages and identical blending. The last summary column compares endpoint MSE against that control. No human quality or perceptual score is inferred. Ground truth means the Earth 04 renderer, including its limitations.

## Reproduce

Copy earth-05 and the sibling atlas/baked inputs into a scratch folder. Inside earth-05 run the commands below on Linux with GCC C++17, OpenMP, ImageMagick, FFmpeg with drawtext and libx264, DejaVu fonts and Python 3. The Flora 01 tree inputs are shared with Atlas. No previous movie is required.

```sh
bash movie.sh
bash control.sh
python3 analyze.py
bash sheet.sh
bash map.sh
```

For a shorter comparison of the native policy with the shared JavaScript allocator, run `bash research/virtual-gpu-1228/earth-05/check.sh` from the checkout root. That check compares the final two poses in each scene starting with a fresh history. It does not infer performance or compare the intervening movie frames.

The reference directory retains the original trial data. To examine the arithmetic independently, copy frames.csv and placement.csv into a scratch folder, decompress decisions.txt.gz there and run analyze.py in that folder. The 720 recorded rows describe the offline six-site comparison only.
