# Pixel to Play 04C × The Distance of Belief

Can two independent makers recover a cinematic target as a camera moves from gameplay to eye level? Open the standalone Kurotani-04C.html in WebGL2. The first move takes five seconds of simulation time. Drag the slider, try a three-quarter angle, and use Split against 04B or Wipe concept against the reference. B toggles revisions. Use Eyes for the matching close view and H to hide controls.

## Conditions

Each fresh GPT-6.3 Astra Medium maker inherited its respective 04B module, portrait and the same new ImageGen concept derived from the original Kurotani artwork. See brief.txt for the shared limits. Both reported eight shell calls under a ten-call ceiling, excluding image views and polling. One implementation and one correction each. No accounting for equal inference tokens. The host handled packaging, camera, comparison, a common depth-aware background filter and evaluation separately. Reference pixels appear only in the viewer overlay.

| Maker | Bytes of 34,000 | 04B → 04C triangles of 65,000 | Mesh draws of 45 | Articulated local matrices |
|---|---:|---:|---:|---:|
| Reed | 26,436 | 62,450 → 64,982 | 18 | 14 |
| Flint | 27,249 | 37,882 → 63,682 | 17 | 13 |

Reed simplifies other parts to fund a persistent sculpt, shaped eyes, hair and gilt mask. Flint adds hair and layered eye detail, changes surface response and rotates the brim as the camera approaches. Flint's hat movement is tied to the viewer. An independent observer could see that physical change. Both pay for the same mesh inventory at every distance, subject to ordinary frustum culling. Neither demonstrated a cheaper far mesh. Fine hair aliases, the scarves are visibly constructed from stiff shapes, and the target's lighting and facial softness remain ahead.

## Checks

audit.json lists Reed C, Flint C, Reed B, Flint B. Geometry attributes were finite. Neutral → ready → neutral at a fixed time returned every named local joint transform within 1e-6. Front, eyes and angled stills were rendered using the village camera at time 2. The comparison plate uses identical crops. The movie uses the actual models against a neutral studio backdrop, with a small turn during approach.

reed.json and flint.json isolate the distance parameter with camera, light, time and pose locked at the close view. 41 settings at 288 × 162, with 40 adjacent differences. The metric averages each pixel's largest absolute RGB channel difference on a 0–255 scale. Reed stayed constant. Flint ranged from 2.97 to 3.60 per step. Both restored the exact far and near images on repeating the endpoints. This samples continuity, not subjective fidelity or motion at every possible angle.

Test 720p runs the selected character's full village, 04B then 04C, without adaptive resolution. It allows 1.5 seconds of warmup then measures five seconds of browser intervals on an approach and retreat. The criterion is at least 15 intervals, mean ≥59.5 FPS and p95 ≤17.17 ms. Raw intervals are in window.lastBenchmark. Hardware performance remains unverified.

## Rebuild

From this directory on 1228-consolidation use python build.py. Place the supplied reference at concept.png to include the optional wipe. The original PNG can be extracted from the delivered HTML's target data URL. For evidence set CHROMIUM to the browser path and install Playwright for Python and FFmpeg. Scripts reuse existing captures, so use a fresh output directory for a fresh run.

```sh
python validate.py
bash plate.sh
python studio.py
python studio.py movie
bash film.sh
python perf.py
```

The 720p SwiftShader attempts required browser retries. Successful runs recorded just one interval per revision and character. Reed overlapped studio capture. No throughput comparison can be made from these logs.
