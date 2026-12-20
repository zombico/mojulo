# Sky S09 · Ochre Sound

Open s09/Sky-S09.html offline in a WebGL2 browser. Select A–D and Walk in 3D. The same walks are standalone in s09/A/walk.html through s09/D/walk.html. Each one contains its own painting and submitted prompt. The four PNGs are the original generated results.

## Reproduce

From s09 with Node 24, run (cd A && node audit.mjs) for the A variant and repeat in B, C and D. These tests do not depend on the browser. Each checks deterministic replay, inherited geometry and route clearance. It does not test every possible path. The adjacent JSON files store the results.

To rebuild the variants, use Python 3 with Playwright and set CHROMIUM to the Chromium executable, then run python replay.py and python build.py. The frozen S07 and S08 sources are included. The parameter choices in replay.py are manual approximations. Array order is in fits.json. They are small variations on a common base to isolate interpretation. No geometry was automatically recovered from pixels.

The original guides are included. Optional planner regeneration uses Mojulo 3.3.0 installed under .mojulo-runtime at archive root, with node make.mjs and python render.py in s09. camera.py uses the included S08 page. For guide generation and check.py adjust /tmp/chromium to your browser path. Quay-Plan.png is explanatory only. Camera.png includes a single extra raster row from browser rounding. Zones.png is the ideal 1600 by 900 projection. Its grey background preserves the framing. It does not separately colour the editable kerb. The guide is advisory.

## Evidence

observations.json stores the manual measurements as width, height, beacon x and y, blue left and right, red left and right. Each image was read at the recorded scale. The reference roof tip was read by eye from the frozen camera. The comparison canvas is 4.6 m wide and spans z 84.23 to 85.51. The test compares silhouette midpoints in projection. It cannot determine absolute depth from a painting. Awnings were absent from the camera input. Their exact comparison shape comes from the S08 fit. The common prompt specified two middle buildings and order only.

The art direction also requests a distant viaduct. The camera and local plan give no lock on that feature. Its appearance in all four paintings is not a reason to insert another crossing into S07. The outputs are single samples. Differences of a few pixels, especially around the chosen tolerance, should not drive a decision. Rung counts are editorial and exclude implementation effort shared by all four arms.
