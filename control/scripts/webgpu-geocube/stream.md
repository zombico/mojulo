# Splitwater

From control with dev dependencies and the esbuild CLI installed, run
`node scripts/webgpu-geocube/build-stream.mjs Splitwater.html` and open the file in a WebGPU browser.
Run `node --test scripts/webgpu-geocube/stream.test.mjs` for conservation, diversion and reconnection.

The demo opens 9.75 simulation seconds into a steady pour. Select Start dry to repeat with the current settings.
North and South move the boulder 85 cm from centre. Each gauge samples instantaneous signed net flow
across its half of the vertical section at the rock. Flow can exceed the spring rate as stored water drains.
The spring supplies 580 L/s at Steady and 1100 L/s at Surge.

The CPU runs Rupa flow on a 96 × 54 grid at 15 cm spacing with a drained final column.
WebGPU shades the sampled depths and animates foam from local outgoing flux. Foam is cosmetic.
The rock is an instantaneous bed edit. Water over raised cells flows off in subsequent steps.
There is no rigid body displacement, erosion or surface tension model.
This is a standalone valley study. GeoCube terrain export and the waterfall viewer are unchanged.

## Catchment

Run `node scripts/webgpu-geocube/build-stream.mjs Catchment.html --runoff` from control and open the output in a WebGPU browser.
The checked-in fixture is a north-first sample of the Cascades GeoCube export.
To refresh from the same World pack with Pillow installed, run
`python scripts/webgpu-geocube/catchment.py path/to/packs/World`.
Run `node --test scripts/webgpu-geocube/runoff.test.mjs` to reproduce the comparisons.

The initial view has 33 seconds of inflow. Restore terrain resets the bed and water.
Start dry keeps edits and resets the finite snow reserve. Both preserve source toggles and pause state.
Falls supplies an assumed 6 m³/s at the landing zone. Accelerated rain adds 3 mm/s everywhere.
Thaw releases up to 18 mm/s of water equivalent from an elevation-based snow reserve.
Only the southern river cells below -2.45 m in the original field drain.
Volumes refer to liquid water. Bed edits are instantaneous. Soil infiltration and erosion are omitted.
The channel already exists in the export. This measures filling and routing on that terrain.

## Whitecap

Build with `node scripts/webgpu-geocube/build-whitecap.mjs <pack-root> Whitecap.html`.
Use a river pack with packs/World/scene.json. The viewer uses the exported
terrain directly. See [environment.md](environment.md) for the recipe,
controls, simulation limits and event interface.
