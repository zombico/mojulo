# North Reach

Open the generated North-Reach-Passes.html for the annotated sequence. Compare lets you wipe between the selected pass and the previous one. Replay.html draws the eight canvases from bundled instructions offline. Right-click any canvas to save a full-resolution PNG.

To rebuild from the Mojulo control directory with the project dependencies installed, run

```sh
MOJULO_CHROMIUM=/path/to/chromium node scripts/north-reach-2d/render.mjs out
```

The renderer needs esbuild-wasm, puppeteer-core and sharp. It runs local drawing code in headless Chromium. Only run trusted code with this launcher.

The picture is authored in paint.js. Shapes, light direction, distances, colours and placement are artistic decisions in the picture plane. The water samples strips from the painting itself. The reusable marks in lib/graph/paint-2d/operations.js accept a canvas context and a seeded random stream. The last pass spends a finite brush charge on snow and lake highlights and adds paper grain. The broad shapes use direct canvas paint. There is no trained model, external image or terrain mesh.

The snapshots are cumulative. Edit the pass descriptions in passes.json alongside the corresponding drawing calls. The build checks the pass count. A fixed seed supports repeat runs, though canvas rasterization can vary by browser.

## Visual review

Run `MOJULO_CHROMIUM=/path/to/chromium node scripts/north-reach-2d/render.mjs review-out --review` for the second study. The opening frame is the original final painting. The third frame is a rejected trial. The fourth resumes from the second. The review records decisions made while inspecting rendered images in the session. Replay executes those decisions without running a model.

Detail enlarges the area under discussion. Original compares the selected frame to the first. Compare uses the previous frame.

## Soft brushes

Run `MOJULO_CHROMIUM=/path/to/chromium node scripts/north-reach-2d/render.mjs soft-out --soft` to start with the reviewed painting and replay five additional passes.

The shared softBrush takes an ImageData layer and a picture scale. Use dab for a single oval or stroke for a path of [x,y] pairs. Flow and hardness range from 0 to 1. Angle is in radians. Aspect is the ratio of the second radius to the first. Spacing is a fraction of the radius. Omit colour to sample the starting pixel or supply [r,g,b] in bytes. Pickup mixes in local colour at each dab. This wet brush carries colour within a stroke independently of the finite dry-brush reservoir. Flush the layer with putImageData when finished.

## Lost and found edges

From control with dependencies installed, run

```sh
MOJULO_CHROMIUM=/path/to/chromium node scripts/north-reach-2d/render.mjs edges-out --edges
```

The output contains five PNGs, North-Reach-Passes.html and Replay.html. The first PNG should match the last frame of --soft when rendered in the same environment. The two ridge passes and two sail passes use locally chosen colour, broken pressure strokes and the shared soft brush. They demonstrate artistic placement, with the choices recorded in edges.js.

In the viewer, Ridge and Sail lock the crop across passes. Click the same button again for the whole painting. Original compares with the soft-brush version. Compare uses the previous frame. Try the final frame with Original selected and sweep the slider across each crop.
