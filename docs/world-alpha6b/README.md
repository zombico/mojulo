# Alpha 6B · Selective refinement of Last Train

A fresh director received the painting, five Alpha 6 captures, a grayscale absolute-error map at 3× gain and the mean error of each 64 × 64 block. It recorded selection.md before editing, then changed meshes, materials and illumination and checked preview renders. The implementer supplied the harness, raised a rail-clearance concern, independently compared variants, ran the five final views and packaged the viewer. The director moved trees clear of the bend. No rendering code reads the painting or error field.

The new page starts from the exact Alpha 6 second pass. The no-change replay produced a byte-identical original-frame PNG. Poses, projection, paths, reference, horizon module and checks are inherited. The experiment measures fit on the image used to guide selection. There is no independent target for the other four views.

## What changed

Lower mean absolute RGB error is closer. Native resolution is 1536 × 1024 with no image alignment after rendering.

| Area | Alpha 6 | Director |
| --- | ---: | ---: |
| Fir skyline | 67.34 | 34.36 |
| Wooded bank | 43.28 | 19.70 |
| Leaves and loft | 40.29 | 31.84 |
| Bench and window | 38.22 | 35.93 |
| Union of chosen areas | 40.56 | 33.22 |
| Outside | 23.95 | 23.75 |
| Full image | 29.29 | 26.79 |

The four rectangles in selection.md overlap. Their union covers 32.13% of the frame and accounts for 94.53% of the net error reduction, computed from unrounded sums. At 64 px resolution, 134 tiles improved by over 0.01 and 84 worsened by over 0.01 out of 384. The share within ±16 on every channel rose from 17.57% to 19.01%. See scores.json. Small shifts in thin edges still incur strong penalties.

| Replaced modules | Full frame | Bench and window |
| --- | ---: | ---: |
| Station only | 26.75 | 35.66 |
| Shader and lamp glow only | 29.36 | 38.66 |
| Shader only | 29.32 | 38.46 |
| Station and lamp glow | 26.77 | 35.72 |
| Director, all three | 26.79 | 35.93 |

Station includes foliage, masonry, windows, lamp placement and local pigments. This comparison isolates the effect of swapping modules. The forest silhouette and framing drove the gain. We kept the director's full treatment for the walk and exposed the closer station-only variant in Lighting. No claim about aesthetic preference follows from a 0.04 difference. Dark door recesses, angular rock faces, and stylized distant houses remain. The two paths are separate and the backcountry is scenery.

The first view went from 273,413 to 323,092 triangles and 193 to 196 draw calls. The hoverbot reported no gaps or steps above 35 cm along 27.9 m and 16.5 m. All 2,230 sampled vertical probes passed the original 8 cm support tolerance and 1.85 m clearance test. These probes do not certify full collision or train clearance.

## Reproduce

Use the dependencies from ../world-alpha6/README.md. Save the original PNG from the viewer in a clean output folder as reference.png. Run bash with the absolute path to this directory's replay.sh from that folder. Use absolute THREE_BUILD and MOJULO_CHROMIUM overrides if needed. The script regenerates the baseline, selection inputs, alternatives, scores and offline viewer. It replays the frozen edits. The original director's decisions are documented in selection.md.

For a quick traversal check run ROUTES_ONLY=1 node with the absolute path to render.mjs. HERO=1 limits rendering to the registered image. PICKS is a comma-separated list of replacement modules, with an empty string selecting the baseline.
