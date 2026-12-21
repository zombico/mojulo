# Alpha 5E · Register the Sky plan

The task is to bring the generated Bellwater imagery back into the acceptance test for the playable world. This study builds a measurement baseline and one new 3D appearance pass. The image match is incomplete.

## Reference roles

* A, After the Rain, is the perspective target. The original generated image is 1536 × 1024. Use its entire frame.
* B, the ivory maquette, helps identify volumes and negative space.
* C, the River Market plan, is an orthographic layout reference. Use 32 pixels per metre and the estimated bridge centre at (688,568). Overlay both actual S19 polylines. The stair and lower walk depart from the drawing. The plan and the perspective painting also disagree on the upper stair.
* D, the four-pass breakdown, gives visual guidance for subsequent work on illumination and reflection. B and D remain inspection references.

No source raster is read by the renderer. It uses the existing S19 geometry, 5D mounts and the first beat of the published evening. The diagnostic after-rain treatment uses world-coordinate noise and material colours, lights in the market and at the stairs, shadows and a less dense blue haze. The lights are presentation probes. They do not add decisions to the world. The material work is manually directed and specific to this scene. Camera fitting is numerical. The comparison page reads the original files only after rendering.

## Findings

| Comparison against A | Mean error on five check points, px | Mean absolute RGB error, 0–255 | Pixels within 16 on every channel |
| --- | ---: | ---: | ---: |
| S19 overview with 5D fog | 108.8 | 78.396 | 5,696 |
| Registered 5D fog | 51.3 | 78.310 | 5,450 |
| Same camera with new appearance | 51.3 | 35.238 | 213,429 |

Seven manually estimated correspondences from a 960 × 640 preview guide a robust least-squares camera fit with weak position priors. Five other landmarks are omitted from that solve. Both passes keep the original 49° vertical field of view. An exploratory variable-lens fit reached a 75° bound, with check error around 78 px. Choice of lens was informed by inspecting the image and residuals, so this is a diagnostic within one scene. Several anchors, especially stairs and roof ends, are ambiguous. The 5D fog was designed for a close player or editorial camera, and heavily obscures a distant overview.

Raw RGB differences include perspective, geometry, illumination and surface errors together. The 96 tiles of 128 × 128 give locations for inspection. The channel tolerance is descriptive. It does not score perceptual quality. Exact pixel matches in the revised frame number only 29 of 1,572,864. C has a separate pixel comparison. Its illustrative shading and the 3D view differ even where the route matches.

Keep the registered camera fixed for the next geometry test. Priorities include the missing near-left path, the central river opening interrupted by the lower walk, the stairs beside the maple and the market roof. Preserve traversal while comparing geometric alternatives. Do not use colour alone to decide whether those problems are solved.

## Reproduce

Use the 5B prerequisites plus NumPy and SciPy. Place the four original PNGs in a separate output directory with the filenames listed in compare.py. The source imagery stays outside the repository. Use the same browser and Three version as 5D to reproduce the measured values. From the output directory, with study pointing to this checkout's docs/world-alpha5e directory, run

```sh
python3 "$study/fit.py"
node "$study/render.mjs"
python3 "$study/compare.py"
```

The first two steps require no original PNGs. The third packages Sky-Registration.html. The generated calibration, paths and numerical results are checked in for inspection. All four renders matched on two runs with Chromium 133, SwiftShader and Three 0.187.0.
