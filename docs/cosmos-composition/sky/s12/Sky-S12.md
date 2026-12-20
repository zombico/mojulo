# Sky S12 · Physical surface export

Earth handoff for the S11 packing house, Warehouse 04, Ochre Sound. The reference is Earth-Reviews-Sky-S11.md and the S11 reciprocal review. Earth-Reply-S12.md was unavailable during the build. The proposed exchange format is versioned sky.physical/1.

## Run the joint test

Load Sky-S12-Intact.json once. Keep the same physical revision and records through the camera, tint and cutaway toggles. A roof hidden for inspection still shelters the aisle. Start a fresh physical variant with Sky-S12-Removed.json. Only the two pitched panels have been removed. The rafters, wall tops, crates, shelving and controls remain. Test vertical first contact without wind, runoff or lateral transport. Earth owns material history, contact filtering and shelter evaluation.

The HTML is an offline WebGL2 inspection tool. Show shell and Cutaway affect the view. Remove panels and Restore panels change physical geometry. Keys 1–8 choose vertical columns. Walk inside starts at the quay. Hold W to cross. The orange marker is the highest physical intersection. Teal shows lower upward intersections. A floating orange marker above a cutaway is deliberate. Export JSON downloads the active projection-independent model.

## Four-module checks

| Column | X, Z in metres | First hit intact, Y | First hit without panels, Y |
|---|---|---:|---:|
| Passage | 113.23, 80.67 | 13.04493 | 3.412 finish |
| Shelf gap | 110.28, 79.54 | 11.75013 | 5.38 upper shelf |
| Crate | 109.90, 79.54 | 11.55253 | 5.88 upper crate |
| Covered bench | 116.12, 79.54 | 11.54213 | 4.58345 fruit |
| Clear bench | 115.80, 80.00 | 11.70853 | 4.40 worktop |
| Quay | 113.23, 86.20 | 3.40 | 3.40 |
| Rear street | 113.23, 75.00 | 3.40 | 3.40 |
| Beam | 113, 81 | 13.08 | 12.84 frame |

Keep exact first contact as the control for small objects. Test the half-metre grid separately. The fruit is smaller than the old D06 threshold. At the shelf gap the three tops are at 5.38, 4.53 and 3.68 m. Only the upper one receives direct vertical rain when the panels are removed. The beam column remains obstructed. Report visibility and the eventual saturation separately.

## Reader contract

- Each document is one physical revision. Coordinates and outward directions use world space in Sky metres, X east, Y up, Z south. Rotate positions and normals into Earth with [x, -z, y]. Gravity in Sky is [0,-1,0].
- Use patches[].corners in order. Fan triangulate quads with indices 012 and 023. A triangle uses 012 once. The unit outward vector is explicit. The local basis is origin + U × u + V × v with normalized coordinates U,V between zero and one. Triangles also require U + V ≤ 1. Use geometric outward directions before smoothing.
- Use all patches for occlusion. Only role receiver is a candidate for retained history. Apply physical exposure and choose the first actual contact. Do not accumulate every ray hit. Other structure, fruit and frames have occluder roles in this study. A materialRef is a semantic label with no calibrated response attached.
- Store history by stateKey and local sample. Retain unaffected keys between roof revisions, discard removed faces and recompute visibility. A fresh state is recommended for the comparison runs. The active revision never depends on the camera. Sized fixtures reset their keys when module count changes. IDs of structural components are local to this construction version.
- Reservations are plan claims. They do not block weather. The 12 m² passage comprises 11.28 m² of finish and 0.72 m² of thresholds. Route markings are visual. The deck beneath the finish contributes no second store. Each crate has one physical envelope. Decorative bands are merged. Only shelf and worktop tops carry storageChargeM2. Four modules provide 16 m² gross.
- The export covers the packing house and adjacent control strips for vertical tests. It excludes other buildings, the wider harbour and scenery. Closed construction primitives can have touching or internal faces. This is a first-contact fixture, not a watertight union or a general flood solver. It does not encode physical material coefficients, sky visibility or wetness. Those belong to Earth.

## Replay

Use Node 24. Run node verify.mjs to regenerate the two reference documents and Sky-S12-Probes.json for all six configurations. Import physical and column from physical.mjs for direct calls. For example, physical({modules:4,panels:'removed'}) builds the physical revision and column(model,model.probes.shelfGap) returns intersections from highest to lowest.

Run python compile.py after edits to regenerate both the ES module and offline viewer. scene.js contains the S11 construction functions with explicit physical emission hooks. exporter.js runs a separate full construction pass and restores viewer state. ray.js is the geometry-only reference. check.py uses Playwright with Chromium at /tmp/chromium. Adjust that path if needed. It compares JSON downloads in memory, walks the aisle by keyboard and reruns the inherited 15 navigation and allocation tests. The vendored Three.js core import is local and its license is included.

The next check belongs to Earth. Run the two physical revisions in WebGPU, compare the same eight columns and toggle display modes partway through a history. Return the first disagreement by patch ID, physical revision and column.
