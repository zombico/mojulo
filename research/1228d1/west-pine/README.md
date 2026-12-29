# 1228d × Virtual GPU • Town 01E
## Built to be used

West & Pine keeps Town 01D's dusk sky, light sources, display, pavement and exposure. Seven matched cameras test how construction changes the way the light describes the street. The offline viewer contains 28 ray-traced frames at 1280 × 720 and 16 samples per pixel. Drag the divider or focus it and press the arrow keys. Façade and Fixtures isolate successive additions. Distance test compares the two finished streets with different background meshes.

## Rules for the next block

- Keep the footprint, opening centres and broad planes. Give a window a head, jambs, a sill and a way to carry the balcony. Look for a visible shadow under the sill and a distinct silhouette against the lit opening. Here the windows get radial stonework, fanlights, bracketed slabs and open ironwork. The door gets a stepped threshold, inset panels and a separate brass pull.
- Ask what has to open, carry weight or accept a tool. A postbox can have a turned shell while the service door stays flat. The hydrant gets a dome, flanges, chained caps and flat wrench faces. The bench keeps straight boards on a curved seat profile. Open space below the seat runs between the supports.
- Prefer a profile when it changes a silhouette, creates a shadow or catches a highlight at the intended scale. A flat colour map suffices for the collection notice. Check the result at hand height and across the street. Retain a straight edge where it explains the construction.
- Audit the exchange. Remove the displaced geometry. Render with the previous distant meshes, then try coarser meshes and compare the actual camera images. Re-evaluate for other cameras and other light.

## What was measured

| Pass | Change | Submitted triangles |
| --- | --- | ---: |
| 16 | Inherited Town 01D | 759,416 |
| 17 | Façade and doorway | 776,754 |
| 20 | Plus the street fixtures | 785,120 |
| 19 | Same close detail with distant simplification | 756,187 |

The new profiles add 29,198 triangles and replace 3,494. The two distant mesh settings differ by 28,933 triangles. Net saving is 3,229 relative to Town 01D. This measures mesh submission only. It says nothing about equal GPU time, ray counts or total rendering cost.

The pre-compression comparison of passes 20 and 19 counts pixels with an absolute change above 10 in at least one 8-bit channel. Counts out of 921,600 are 0 for windows, 4 for the door, 6 for the postbox, 0 for the hydrant, 126 for the bench, 0 for the pavement and 17 for the clock tower. The viewer uses lossy WebP. See observed.json for exact source-frame measurements including peak and mean differences.

## Scope and reproduction

The model is a scene-specific art study. The arched surrounds and pillar box are design choices. Geometry, material response and some local shading approximations change together. The custom finish in craft.h approximates reflected sky, shop spill and warm glass. Some neighbouring buildings and fixtures retain their original profiles. The assembly is visual and has no moving hardware. No live camera or automatic detail scheduler is included.

Run `bash rebuild.sh` in this folder on x86-64 Linux with Python 3, NumPy, Pillow with WebP, GCC with OpenMP and libembree4.so.4. The original scene data and textures are included. The supplied type.raw contains the postbox lettering. To change it run `python3 text.py` with DejaVu Serif Bold available. The first render computes the dusk.cache sky. Remove the cache after any sky changes. Numerical results may vary by platform.

The earlier Town 01D detail settings in rules.json and refine.py are held fixed. In craft.h the front, entry, window, mailbox, hydrant and seat functions define the new geometry. The prune function uses the existing mesh IDs and locations on this block. Check those bounds before moving a fixture. light.h contains the cameras in shots. The background clustering in relax.py applies to vertices with y > 49 or x > 55 in meshes 117, 118, 119 and 136. The inherited scale is 0.28 and compact.py uses 0.42. These thresholds are specific to this street.

After rebuilding, `python3 verify.py` exercises the viewer with Playwright and Chromium. The optional `bash board.sh` uses ImageMagick 6 and DejaVu fonts to create the comparison board. Its labels record this run.
