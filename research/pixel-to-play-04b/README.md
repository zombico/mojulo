# Pixel to Play 04B × Virtual Graphics Pack × The Weight of Cloth and Steel

Can two independent makers improve a swordsman's materials without losing the style, silhouette or movement of 04A? Compare the same pose in the same Slate village. Choose Portrait → Split, drag across the hat rim and shoulder, then choose Sword hand. Toggle B for a full-frame comparison. Wetness controls the character surface, independent of village rain. The concept is a separate reference layer.

## Experiment

Two fresh Astra Medium makers each inherited only their own 04A model for editing, the same concept, matching views of their respective model, and MATERIAL.md and surface-memory.mjs from 1228-virtual-gpu. Both translated principles into their own WebGL2 shaders. No surface cache runtime was added. Each had one implementation and one correction, up to 10 shell calls excluding image views, 34,000 final source bytes, 65,000 character triangles and 45 character draws. Reed reported 10 calls, Flint 8 plus a poll. Equal ceilings do not establish equal token consumption or identical starting complexity. Host integration and measurement are separate.

| Character | 04A → 04B triangles | Mesh draws | Final bytes | Moving joint matrices | Return drift |
|---|---:|---:|---:|---:|---:|
| Reed | 51,838 → 62,450 | 18 → 18 | 22,250 | 14 → 14 | 0 |
| Flint | 34,430 → 37,882 | 17 → 17 | 19,742 | 13 → 13 | 0 |

Reed spends extra geometry on ties, rim construction, grip wraps and raised trim. Flint keeps the broad faceted planes and adds crossed lacing, a hat weave and grip inlays. Both use mipmapped, locally anchored material tiles with different wet highlights across surfaces. Wetness approximates appearance. Cloth dynamics, extra sword mass and water transport were outside this study. My visual read favors Flint for economy and Reed for close inspection. Shading cost remains independent of mesh count.

## Evidence

- audit.json orders Reed B, Flint B, Reed A, Flint A. check.js traverses the character meshes separately from the world, inspects local transforms at time 2 through neutral → ready → neutral (tolerance 1e-6) and captures the same camera, time and lighting budget. Chromium required a retry during capture. All 13 images completed.
- reed.json and flint.json contain three matched 448 × 336 studio views each. Restoring wetness produced zero maximum pixel difference after drying in all six. Changed pixels measure sensitivity, never quality. Cropped views can cull parts of a model.
- Each frames pair gives isolated 04A then 04B milliseconds with alternating submission order, two warmups and 12 measured pairs, synchronized by one pixel readback. SwiftShader medians were 145.8 → 229.3 ms for Reed and 143.2 → 129.6 ms for Flint. These noisy software timings omit the village and display. No hardware speedup or frame rate is established.
- Test 720p measures browser frame intervals for the selected character in the full village at 1280 × 720, full detail, starting with 04A. Each version gets 1.5 s warmup and 5 s of movement. The viewer requires at least 15 intervals, average ≥59.5 FPS and p95 ≤17.17 ms. Keep the tab visible. Raw intervals are available in window.lastBenchmark. Split renders both characters and Auto 60 can resize the scene, so neither is used for timing.

## Reproduce

Run from this directory in the 1228-consolidation checkout. Supply the original 04A concept.png locally to enable the reference overlay. It is embedded in the delivered HTML. Set CHROMIUM to a Chromium executable for the Playwright Python scripts. Use fresh output directories for repeat runs as the scripts resume existing captures and measurements.

```sh
python build.py
python validate.py
bash plate.sh
python studio.py
python studio.py movie
ffmpeg -framerate 24 -i frames/%03d.jpg -pix_fmt yuv420p -c:v libx264 -crf 15 -movflags +faststart Kurotani-04B.mp4
python perf.py
```

The movie is an eight-second offline material study in neutral light. The comparison plate comes directly from the village viewer.

The first full-scene software run in reed-720.json and flint-720.json returned “Too few samples” for all four conditions, with one measured interval each. A second Flint job overlapped the first, adding contention. Those logs exercise the benchmark and cannot rank the models or validate 60 FPS.
