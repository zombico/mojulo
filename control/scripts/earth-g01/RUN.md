# G01 replay kit

Read Earth-G01.md first. Open Gorge-Study.html offline. The corresponding interactive worlds are Gorge-Clay.html (reference) and Gorge-WebGPU.html (WebGPU browser). Use the exposure menu, keys 1 and 3 for the registered views, G for a tour, and H to hide the controls. Allow time for reconstruction after changing trials. Both pages are standalone. The browser reads precomputed loss without rerunning the exposure solver.

The supplied src, views, Sky-S02C.html, D0.png and Sky-S02C-Principles.json are from the verified Sky-S02C.zip. The sky archive SHA-256 is in FREEZE.sha256. The unmodified core modules were taken from Mojulo 00ae089 with the shared rayQuad export. Earth-G01.patch contains the shared rayQuad export, G01 adapter, tests, docs and interface for an isolated copy of that tree. No North Reach files are replaced. To start from a repository, apply the patch from the root, then run python control/scripts/earth-g01/prepare.py followed by the path of the outer frozen ZIP and a new output directory. The prepared directory and this kit use the same commands.

Use Node 24 and Python 3 with numpy, Pillow, playwright and Chromium. CHROMIUM_PATH defaults to /tmp/chromium. Run only in a trusted isolated environment since the headless browser scripts disable its sandbox. Use a working copy since these commands overwrite results. No network or npm install is needed for the bundled solver.

```sh
python baseline.py
node solve.mjs
sha256sum -c EXPECTED
node build.mjs
python test.py
python test.py --gpu
python live.py
python projection.py
python audit.py
python study.py
python review.py
```

The optional byte comparison and baseline screenshots assume the same runtime, rasterizer and viewport. The clay screenshot checks use SwiftShader, 1672 × 941. The web viewer rebuilds dynamically. For automated WebGPU captures test.py disables the animation loop and calls draw directly. live.py separately checks real animation frame scheduling and camera switching. The original Sky principles.py references an S02B sibling directory outside the freeze. audit.py rechecks its applicable invariants directly.

## Data

records/summary.json contains inputs, source positions, resistance values, wetting history and aggregate outputs. records/audit.json contains geometry, support and pixel checks. replay contains camera images, route/contact records, and per-station support arrays [x,z,slabY,changeY,triangleY]. records/fields.json contains all seven loss arrays. Every primary spatial record is a gzip-compressed JSON object in records. Read columns alongside rows. Each row describes one registered material sample. Coordinates and depths are metres. The cause is given by the trial key, input schedule, source index and per-sample ray status, dose, excursions, threshold and crossing step. A ray value of 0 means no source or out of range, 1 occluded, 2 exposed. The time of a crossing in study seconds is firstFailureStep × 0.25. A null step is no failure. The chart slot is a cross-section index, null for wall. Generation order is stable for the frozen source only. The study display rounds measurements. Use records for full precision.

```python
import gzip,json
d=json.load(gzip.open('records/near.json.gz'))
print(dict(zip(d['columns'],d['rows'][46685])))
```
