# 1228d × Harmony 01 × The Indra of Form

An industrial lunar ship, a survey mast and an anchor pad should look like equipment the same crew could maintain. The best-finished machines in The Survey already carried a language of nested plates, worn edges, dark joints and lights with specific jobs. This experiment asks where to spend the next increment of geometry.

## Try it

Use the 1228b [WebGPU handoff](../../1228b/WEBGPU.md) as the input. Node 24 builds a separate offline playable page. The source checkout and input remain unchanged.

```sh
node research/1228b/studio.mjs new ../asteroid
node research/1228d/harmony-01/build.mjs ../asteroid/rev-0001/The-Survey.html ./Warlords-Harmony.html
```

Open the new page, select **Compare lighting**, then press **H** or click the art control to cycle Harmony → Original → Iron Rose. The first inspection is the ship. Right twice visits the mast and anchor. Keys 1–4 change the sun. In flight press V for the other camera and H to change the treatment. This selection belongs to the observer. A saved Visit keeps the pilot and mission. The art setting defaults to Harmony on reopening. Use the query `?art=ship` or `?art=original` to start elsewhere.

The WebGPU version runs the geometry and material treatments. The WebGL 2 fallback shares the geometry and keeps the previous lighting shaders. Neither requires network access. The builder targets this Survey source and rejects unexpected injection sites. It does not install new defaults into the original game or the production renderer.

## What was judged

Three independent agents reviewed the existing 16-second WebGPU reel and frames without development history. All three named the Iron Rose and anchor machinery. Two chose the ship as the first individual asset to raise. The third chose a mast. Their shared direction was to keep the walkers, make maintenance scale consistent, and protect the cyan jets and amber warnings.

[Design and limits](protocol.md) · [Per-view ledger](plates.csv) · [Motion ledger](motion.csv)

| Added triangles available | Ship only | Ensemble |
|---|---:|---:|
| Iron Rose | 5,760 | 1,920 |
| Three masts | 0 | 1,728 |
| Two pads | 0 | 1,536 |
| Cockpit | 0 | 576 |
| **Total** | **5,760** | **5,760** |

Both arrangements live in one page, with extra geometry appended to existing indexed batches. Switching changes draw ranges. The stored comparison geometry, shader work, scene setup, memory and development time are outside the triangle allowance. The original setting uses the same augmented program and buffers. In 14 matched views each arm submitted 1,735 main and cockpit draws in total. The adapter counted 4,670,945 triangles for Original, 4,722,785 for Iron Rose and 4,715,105 for Harmony. Visibility changes actual spend. Neither the ledger nor the fixed geometry ceiling includes shadow-pass triangles or proves equal frame time.

Three more agents judged five sheets of unlabelled stills at 540 × 304 per cell. They saw the same 14 moments in two lighting conditions in aggregate. Columns rotated by one place per reviewer. They shared a model family, with separate contexts. No human panel or player trials took place.

| From left to right | Whole | Ship alone | Easier pad recognition |
|---|---|---|---|
| Original, ship, ensemble | Ensemble | Ensemble | Original and ship |
| Ship, ensemble, original | Ensemble | Ship | Original and ship |
| Ensemble, original, ship | Ensemble | Ensemble | Original and ship |

All three preferred the ensemble across views. Two liked the quieter engines even in isolation. All three said the pale rim and bright ground made the anchor lights harder to find, and all three still noticed the faceted loose rocks. One felt the foreground tower competed with Rhino. The largest improvement in coherence introduced a new problem for the pilot.

## Correcting the pilot's view

The playable default includes a subsequent correction. It recesses the pad rim, gives the yellow bars a wider luminous seat, darkens the surround with distance and quiets the mast. The triangle counts are unchanged. The reviewers saw the first version only. Use `--trial` to rebuild it.

| Near pad, chase camera | Original | Reviewed ensemble | Corrected ensemble |
|---|---:|---:|---:|
| High Sun | 103.69 | 40.20 | 111.34 |
| Copper Rim | 153.70 | 71.56 | 135.78 |

The values are mean display luma at the original yellow marker pixels less the mean two to five pixels away on decoded 960 × 540 JPEGs. The two rows have different camera positions. Compare across a row. This local check was chosen after review. It estimates signal separation, not reaction time. Copper Rim remains below its original contrast.

## What travelled from the lighting hillclimb

* **06–07**. Test a changing light on the same moment. Put real surfaces around highlights, vents, rim seats and gaps. Reuse authored key, sky, dust and fixture data.
* **08–10**. Use object coordinates for worn surfaces. Thin seam detail fades with projected footprint. Close physical fittings remain stable during motion. The existing terrain and walker allocator retains its own history.
* **11**. Ask what reaches a receiver even when the source leaves the camera. Ground contact and warm light use the two actual pad centres independently of their visibility. This is a cheap local approximation. The forest's leaf selector, full indirect transport and temporal film pipeline have not been ported.

The photographic reference remains a target for inspection. This trial studies the playable approximation. Fixed lighting and stills can hide popping and missing interactions, so the release also compares moving shots and the simulation.

## Reproduce the checks

Install Python Playwright with Chromium, Pillow and NumPy. Set CHROMIUM to a compatible executable if needed. USE_SWIFTSHADER=1 selects the software test flags on a matching Vulkan installation. Run browsers sequentially on small hosts. The reference run used Chromium with SwiftShader and an offline Warlords-WebGPU.html from the closing 1228b handoff. Its SHA-256 was `7742006f2d6caa22496cf86c1873daa1569dbf5e76854fcf1c813dc5ec5d26f9`.

```sh
lab=research/1228d/harmony-01
node "$lab/build.mjs" ../asteroid/rev-0001/The-Survey.html ./trial.html --trial
python "$lab/check.py" Warlords-Harmony.html
python "$lab/replay.py" trial.html trial
python "$lab/replay.py" Warlords-Harmony.html release finish
python "$lab/replay.py" Warlords-Harmony.html moving motion
python "$lab/contrast.py" trial/original trial/harmony release/harmony
python "$lab/summarize.py" trial/original trial/ship trial/harmony release/harmony
python "$lab/summarize.py" moving/original moving/harmony
```

The ledgers list view, path fraction, light, draw count, terrain/actor pages, then triangles in the order given to summarize.py. Views 0–2 are inspection cameras. Views 3–4 follow the film. Views 5–6 replay the existing boost controller in chase and cockpit. Views 7–8 sample the opening and extraction. The state check compares the serialized pilot at sampled times, not every encounter tick. The switch test advances a pilot 45 steps and verifies that the Visit remains unchanged through art and camera changes. These checks do not replace the full 1228b regression suite.
