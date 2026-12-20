# Earth D13 · After the rain

From the repository root, build the interactive WebGPU export with Node 24.

    node control/scripts/d13/build.mjs

Open control/scripts/d13/final/Packing-House-D13.html. To regenerate the comparison and measurements as well, see Replay below. The bundled fixtures are lossless gzip copies from the Sky S12 and Earth D10 studies. The build checks the uncompressed bytes. Generated files stay under final/.

## What improved

Start with the Cargo view in Earth-D13.html. Drag the divider across the front crate, then try Materials alone and Lighting and reflection. The fourth comparison puts the generated target alongside the WebGPU capture. Landing isolates the difference between an original and a replacement. Open final/Packing-House-D13.html in a WebGPU browser to switch cameras, layers and histories directly.

The biggest measurable change came from material values. Darkening the slate, separating oak rails from planks, breaking up the masonry and shading contact brought the broad distribution of light much closer to the target. The lighting pass adds the reflection of the actual rack and crate, a warmer opening, and a clearer separation between sky-lit and sheltered surfaces.

| Cargo image | Shadow P10 | Median | Highlight P90 | Mean absolute difference from target |
|---|---:|---:|---:|---:|
| Generated reference | 23.1 | 62.2 | 155.9 | — |
| D10 control | 57.7 | 93.7 | 165.0 | 27.33 |
| D13 materials with D10 light | 43.2 | 76.3 | 138.1 | 11.17 |
| D13 full | 34.3 | 66.1 | 139.2 | 11.35 |

These are display-space luma levels on a 0–255 scale. The last column averages absolute differences between corresponding cell means on a 16 × 9 grid. The target was generated from a capture at the same camera and has slight structural differences. This diagnostic tests broad value placement. It cannot judge the correctness of reflections, image quality or the experience of moving through the scene. The material-only pass edges out the full pass on this measure. Full lighting gets the median and darkest tenth closer, while highlights still fall short.

## What is real in the scene

- **Sky** supplies the frozen S12 packing house. The D12/S16 transfer experiment remains separate. The new cameras are inspection views. The mesh bytes, original camera set, material assignments and environment inputs are checked against the baseline at build time.
- **Earth** supplies the existing 27 recorded states. At the 60 s edit the moved crate carries 3 mm and its same-pose replacement carries zero. Retention and access come directly from the stored fields. No additional collision, rain, damage or thermal simulation was added.
- **WebGPU** uses Mojulo bakeAssembly and writePage with an opt-in earthSurface 13 shader. Face-local coordinates control grain, rail wear, iron corners and rivets. Stone uses projected courses. Fine grain and seam detail fade with the screen footprint. The main comparison holds the state and camera fixed.
- **The reference** is an art target only. It is embedded in the offline comparison. The live export requires no generated texture or external image.

## Where the rules stop

The iron, oxide, stone staining and scuffs are procedural appearance. They do not add mass, protrude beyond a silhouette or record physical damage. The moving crate carries its original D10 material address. Rupa controls the water film. Highlight shape and darkening are depiction choices.

The exporter locates four window centres from the dimensions and orientation of this specimen’s masonry and derives the reflection plane from the west slab. An approximate nearest-window contribution, warm directional fill and soft haze supplement the existing direct shadows. This is a first pass for this building. Nearest-window shading can change abruptly between openings, and light can spill through an obstruction. The floor uses Mojulo’s reflected scene pass at one elevation. Higher wet lids use approximate sky and window highlights. The existing local contact estimate still assumes a fixed building shell.

The generated target retains finer broken silhouettes, more irregular block edges, stronger light around the window and less repetitive timber. The main remaining visual problem is how light reaches the interior. A useful next study would keep D13 materials and compare the current nearest-opening approximation with visibility-weighted light through actual apertures. Include a camera moving across the midpoint between two openings.

## Replay

Run sh run.sh from control/scripts/d13 with Node 24, Python 3, NumPy, Pillow, Playwright and a WebGPU-capable Chromium. Set CHROMIUM_PATH to its executable. The tests use SwiftShader and explicit 1536 × 864 capture resolution. The extra reflection pass and shader detail have a cost. No hardware frame-rate claim is made.

For a quick check with the included captures run node build.mjs, python verify.py, python measure.py and python compare.py in that directory. The control uses the D10 shading path inside the D13 export. The second comparison holds D10 lighting, and the third holds D13 material rules. The roof comparison changes history and time as labelled. Its crate stayed on the shelf. Capture names encode camera, branch, step, mode and cut flag. The evidence directory contains the original audit and readings. See final/gpu.json for the sampled readbacks and final/value-study.json for the measurements.
