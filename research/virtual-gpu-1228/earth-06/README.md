# Earth 06 × Virtual GPU × SATI
## The Price of Knowing

This is an offline allocator replay. It asks whether yesterday's evidence about the value of geometry or shading can replace fresh investigation. The scene is rendered anew each frame. SATI remembers the last estimate for each screen tile and the previous action. It does not copy yesterday's RGB image, nor does it track individual trees through world space.

### Watch

Both movies have six shots of 168 frames at 30 fps. Every cut clears history. The first 120 frames reproduce the Earth 05 camera and clock. The final 48 hold camera and time still. One condition changes for 24 frames and returns to its original value for 24 more. The policy gets no notification of either event.

| Start (s) | Terrain | Intervention |
|---|---|---|
| 0 | Glacial fjord | Reverse sunlight |
| 5.6 | Sandstone canyon | Raise river by 29 units |
| 11.2 | Dunes | Reverse sunlight |
| 16.8 | Tropical islands | Raise sea by 7 units |
| 22.4 | Forested floodplain | Remove canopy |
| 28 | Caldera | Lower lake by 24 units |

Earth-06-SATI.mp4 compares full reinspection on the left with selective reinspection on the right. Both use the same allocator and a previous-action penalty. The bars count tiles, not gas. Amber means new estimates and teal means reused estimates. Earth-06-Witness.mp4 shows the right view with a separate map. Violet identifies a change in action made from cached evidence alone. A change in the spending limit or in competing tiles can cause that.

### Gas ledger

Each side gets 1,296 model units per frame. This is an assumed exchange rate, not elapsed GPU time.

| Item | Every tile | SATI after the cut frame |
|---|---:|---:|
| Shared inherited-quality base render, 576 tiles | 576 | 576 |
| Investigation, 16 samples in each of q tiles | 144 | q / 4 |
| History comparison and prioritization | 0 | 12 |
| Remaining colour and depth pages | 576 | 708 − q / 4 |

SATI's first frame uses the left ledger. One page is a logical charge for one colour or depth layer. The decision grid is 32 × 18, with 40 × 40 pixel cores padded for a tent blend over an 80 × 80 footprint. Dormancy uses existing base shading and sprites for zero additional pages. Shading updates colour for one. Geometry uses the Earth 04 colour and depth pair for two. The depth switches at half geometry weight. The common scheduler and final blend are treated as fixed overhead within the shared base charge. Per-tile costs do not capture different tree densities or cache behaviour.

Each checked tile gets 16 probes on a 10 pixel lattice at offset 5. One probe bundle costs 0.25 pages in the main experiment. This cost and the fixed 12-unit tracking fee are design assumptions. prices.csv tests sensitivity. The C++ harness generates every candidate layer so it can score both policies and the audit controls. Only selected probe losses enter SATI's planner. No actual work avoidance or frame-rate improvement has been measured. An implementation that directly evaluates sparse witnesses and skips rejected work would be needed to make that claim.

### Selection

For each tile compare 16 base colours against its last checked base colours. Priority is their RGB RMSE plus twice the intervening unchecked frame count plus 460 times absolute change in the normalized approach parameter since inspection. Count priorities over 21, round up to a multiple of four, clamp to 48–480 and refresh the top q. The cap forces at least 96 unchecked tiles even after a large surprise. These are fixed heuristics. They have no terrain names, event flags or access to hidden errors. Base-image samples are available to the tracker and covered by its fee.

The solver uses the last observed mean squared colour loss of all three offers. It adds 22 squared levels for changing a tile's previous action. An exact multiple-choice knapsack allocates the remaining pages. The objective uses unblended pilot losses. The evaluation uses blended images on 912,384 non-pilot pixels per frame. The full 1% lattice is excluded even when SATI checks fewer tiles. Neighbouring pixels are correlated. No subjective quality claim follows from the error measures.

### Audit

* audit.csv contains all 1,008 frames. 'asked' counts refreshed estimates, 'unchanged' counts repeated actions, and 'inherited_unchanged' requires both an unchanged action and no recheck. The latter two rates exclude cuts in summary.csv. 'oldest' counts consecutive missed checks. The overall investigation saving includes cold starts.
* The uncharged oracle is a diagnostic only. It sees all current probes but gets SATI's rendering allowance and prior actions. 'stale_disagree' counts unchecked actions different from that control. Such disagreement is evidence of a changed decision, not proof of an inferior pixel. Its objective is approximate. 'frozen_mse' holds the opening page choices while rendering current content, leaving savings idle.
* states.txt is one row per frame. Digits 0–2 mean an unchecked dormant, shaded or geometry tile. Add 3 if checked. summary.csv pools MSE before taking the square root. Errors are in 8-bit RGB levels. Depth is mean absolute error in world units. Wins and losses compare held-out MSE. Separate rows isolate reversals from settled frames.
* The Earth 05 reference frames.csv is the archived baseline. audit.py checks every approach frame against it, every budget against the state trace, and every main-price sensitivity sample against the film run.
* prices.csv replays decision history from frame zero at probe bundle prices of 0, 1/16, 1/8 and 1/4 page. The same refresh schedule applies because it depends on base evidence only. The 12-unit fee stays fixed after the cut. Fractional total probe bills round up to whole pages. All frames are reallocated and frames 12, 36, 60, 84, 108, 120, 124, 144 and 148 per shot are independently rendered and scored. This deliberately overrepresents abrupt changes. sensitivity.csv pools those 54 views per price.

### Reproduction

On Linux with GCC C++17/OpenMP, Python 3, ImageMagick, FFmpeg with libx264 and drawtext, and DejaVu fonts, copy the virtual-gpu-1228 directory into scratch and run these commands inside its earth-06 folder. It shares the renderer with earth-05 and the three tree images with atlas/baked.

1. `bash movie06.sh` builds from base.cpp, close.h and sati, generates the comparison, audit, decision trace and binary pilots.
2. `bash prices.sh` replays prices and asserts that the main-price decisions match the saved trace.
3. `python3 audit.py` verifies the accounting and produces the summaries.
4. `bash map.sh` exports the decision film.

The pilot file consists of 1,008 frames × 576 tiles × 3 native float32 losses. It can be regenerated. Compiler and WebP differences may affect comparisons with the archived baseline. No external world database is required.

### Check the recorded decisions

Run `bash check.sh` here to audit the 1,008-frame recording, the 720 shared approach frames and the four prices without rendering new pictures. The procedure compares freshly derived summaries against the reference files.

The observed advantage depends on investigation cost. In the 54 sensitivity samples at zero cost, reusing estimates increased RGB root mean square error by 5.51%. At the assumed quarter-page price it reduced it by 15.22%. The live Survey planner uses current camera and relief estimates. It carries the previous choice for stability and has no assumed savings from stale evidence.
