# Seasons at the ford

The sample is a GeoCube path with a fixed seed. Use a build containing this change. From control, call the existing tools through the CLI.

```sh
mojulo call create_sketch --json @scripts/webgpu-geocube/seasons.json
mojulo call export_model --json '{"ref":"REPLACE_WITH_RETURNED_REF","format":"webgpu"}'
```

The MCP equivalents are create_sketch with the contents of seasons.json and export_model with the returned ref and format webgpu. For another dressed GeoCube trail, set manifest.cube.seasonCycle to true. The exporter checks for a painted path and reports stats.terrain.seasonCycle. Omit the flag to retain the regular viewer.

## Walk the trail

Open the exported HTML in a WebGPU browser. Drag to turn, walk with WASD and hold Shift to run. Trail returns to the path. Tracks lays down a sample walk. The three weather buttons hold the selected climate while the surface catches up. Cycle resumes the 20 second phases from the current phase. Hold stops the weather clock and keeps walking available. +5 s resumes and advances the weather. Snow takes time to build up and thaw.

For reproducible captures use ?still&tracks&elapsed=4 for rain, 38 for snow and 51 for thaw. Elapsed is preview time in seconds, capped at 60. For a continuous run with no sample tracks, open the file with no query string.

## Scope

This is a first-person terrain viewer. Temperature, moisture, snow depth, walking pace and the timing of footprints share a preview clock. A single weather state drives the scene. Local material masks and slopes modify the visible response. Water remains open. Falling rain and snow are visual overlays. Packed prints are approximated by marks with burial depth. The detailed snow bed, impact excavation, hydrology and GeoCity street simulation are separate experiments.

The history holds 192 steps. The most recent 32 unburied marks within 22 metres are eligible for upload. Tracks disappear as the ground dries or the history rolls over. No world-sized snow texture is allocated. State lasts for the current page session.

## Connected water

Where the trail stream reaches the river, Join looks down on the mouth. Pulse sends a Vayo burst through the wet cells there. Trail returns to the crossing. Use ?still&cam=Join&wake=join&age=.55&elapsed=55 to inspect the response.

A GeoCube export with a receiving river joins the stream to its left bank, making a local adjustment to the exported bed at the mouth. The welded surface has one current vector per vertex. A pulse checks wet connectivity on a 32 by 32 grid over its reach and stores the result in two spare lanes of the existing wake buffer. Small barriers below that resolution can be missed. This restricts the radial response to reachable water, without solving reflection, pressure, backflow or water volume. The geometry is built when exporting the scene. Runtime flooding and splitting are outside this pass.

## Cascades

Use cascades.json with the same create_sketch and export_model steps. It adds a 3.4 m waterfall to the woodland. Falls looks at the sheet and Basin shows the landing. Press Release to follow a bright disturbance over the lip, then use Trail and Join to follow it downstream. The preview clock for weather is independent of the water animation.

The baked sheet uses the GeoCube jet profile and discharge. Its pool is raised to the downstream spill level and the local talus is cut in the exported height field. The original game map is unchanged. For this seed the fall takes 1.73 seconds and the downstream signal reaches the river about 8.07 seconds after release. A continuous wet path is required for that signal. The drop only transmits downstream. Pool foam, spray and the travelling highlight are visual approximations. They do not add or remove liquid mass.

This pass targets the first cliff waterfall feeding a matching straight GeoCube crossing. Falls without a compatible outlet retain their existing representation. Use ?still&cam=Basin&wake=falls&age=2.15&elapsed=55 or ?still&cam=Join&wake=falls&age=7.67&elapsed=55 for fixed views.
