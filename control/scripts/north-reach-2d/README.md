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
