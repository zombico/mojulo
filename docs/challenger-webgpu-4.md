# Mojulo 4.0 · Challenger graphics plan

Scope update · [Engine plan](Engine-4.md). Keep 03A as the visual control. World Study 00 and the two-person threshold take priority over the switchboard transfer experiment.

Decision, 19 December 2026. Accelerate the existing Mojulo WebGPU export. Keep GeoCube, Rupa, authored assets, camera, animation, lighting and export work. Freestyle can change how an agent chooses and composes them. A deterministic handoff preserves relationships, physical consequences and edit history across agents. Two coasts can look different.

## Release bar

Use the nearest playable camera. Check silhouette on approach, construction, connected endpoints, grounded contact, readable attached markings, wear that follows the part, motivated light, and stability while moving. Keep the art target independent of performance tiers. A count of triangles or a passing schema check cannot approve a picture.

1. Reproduce the Steel Serpents west inspection pump through a saved recipe and export_model with format webgpu. Compare Unit03A, Intake, Valve and Drive with the specialist build at identical lens, pose, time and resolution. Keep the room's contributing shadow set. Record what the export still omits.
2. Test a walk and slow pan, then translate the assembly one metre in a valid direction. Check local stamps and wear, floor contact, occlusion, route clearance, collision and interaction. Undo, rebuild clean and compare. Require independent contact, finish and local-shadow controls.
3. Prove transfer on the switchboard with different construction. Require the same public path without an object-name branch in the renderer. Keep a quarry and terrain test alongside it. Compare Vexar and Sand with one neutral prop in the same light before unifying colour transforms.
4. Profile on hardware before setting budgets. Record adapter, limits, sustained frame times, setup, visible sets, allocations and first frame. Preload contributing sets across thresholds including reflected and spill light. Cache static depth by geometry and relative light placement. Preserve quality when changing exposure.

## Ownership

- Resolve placements once. Rendering, light space, camera attachments, Rupa and interaction must agree. Object-local detail follows the object. World moisture comes from the owning field where available. Declare painted wetness separately.
- Retain existing handoff and pack formats. Add typed material intent and contact ownership. Reject ambiguous channels. Share the local-depth implementation. Keep specialist geometry formats where they earn their cost.
- Give any agent named views, material roles, controls and an honest export report. A fresh agent should be able to tune the result without writing a shader. Treat markdown and catalysts as guidance. The saved composition and the exported page remain usable without the agent.
- Defer renderer replacement until a measured failure on a controlled scene warrants it. The isolated room experiment removed the two unrelated shadow sets and retained the Unit03A JPEG at 960 × 540. This says nothing about the crossing or hardware throughput.

## First slice · 03A

The input is a saved static assembly with a three-bay lighting profile. This is a fidelity test for already authored work. The archived project contains the mesh bytes, contact bake, decals and cameras. The importer only reads data. It strips the crossing, translates the docked room into metres at its own origin and separates the west assembly from the shell. It never runs the archived scripts.

From an installed checkout in `control/`, start with an empty folder for the recipe and use the original `Steel-Serpents-03A.html` from the archive. Skip the first two commands if you have the prepared recipes folder.

```sh
mkdir -p /tmp/inspection-recipes
node scripts/webgpu-geocube/import-03a.mjs /path/to/Steel-Serpents-03A.html /tmp/inspection-recipes/challenger03a.json
node scripts/recipes.mjs --in /tmp/inspection-recipes
node scripts/mcp-stdio.mjs call export_model --json '{"ref":"challenger03a","format":"webgpu","write":true}'
```

Open the returned world.webgpu.html. Use the view buttons, drag and WASD. Use `?fly=1` for free movement. The CLI and MCP share export_model. A mesh-assembly v1 goes straight to GeoCube's pack layout because these vertices were already packed. Other levels retain their existing handoff and bake. Both use the same page writer, renderer, camera and export contract. There is no post-export edit.

### What an agent can edit

- Change frames.west.at in metres. The shared instance row moves the four parts and their local shadow casters. The finish origin, floor mask and clearance boxes follow the frame. The bolt ring and support pads are local. Navigation boxes approximate the floor plan. The fixture has no mission events or Rupa water simulation.
- Each part owns local 28-byte vertices, local uint32 triangle indices, a role and an explicit normalW encoding. Contact is a nonnegative signed-normalized value at byte 15. Unused must be zero. The allowed roles are shell, sign, lamp, enamel, stencil, aggregate and alloy. Signs and stencils carry PNG stamps. The new material data follows the existing quarry and plank fields.
- The aisle rig expects three strips, six sides, three rear lights and a sweeping lamp. Its positions, warm and cool colours, floor markings, wear guides, walk barriers, still time and lenses are data. Wetness is art directed. Light falloffs, wear style and rig topology are still specific to this register. This does not automatically upgrade an arbitrary GLB.
- For comparisons use `?cam=Unit03A&still&hud=0&res=960x540&readback&reflect=0`. Try `&contact=0`, `&localShadows=0` or `&materials=0` separately. The last one falls back to standard material shading. The exported stats report meshes, triangles, vertices, stamp count, contact mesh count, named views and local lights.

### Evidence on Chromium with SwiftShader

Four matched stills at 22 s, 960 × 540, no reflections. Reference uses the specialist build at full berth. Values are absolute differences between decoded quality-96 screenshots per 8-bit RGB channel. They include JPEG error. All four captures also matched when switching cameras on the CLI page at fixed time. The final walk limit changed from 0.56 to 0.28 m to admit the front view. The viewer, geometry, materials, lights and cameras were unchanged by this correction.

| View | Mean | 99th percentile |
| --- | ---: | ---: |
| Unit03A | 0.140 | 2 |
| Valve | 0.224 | 3 |
| Drive | 0.160 | 2 |
| Intake | 0.096 | 2 |

The 20 parts have 162,844 vertices, 147,876 triangles and 12 stamps. Through the front frame the local array used 78 faces at 320 × 320. Including sun depth gives 79 depth-only passes against 373 in the full project. This is a room-only comparison. The full build also carries the ship and port. No sustained hardware performance claim follows.

A one-metre translation of the west frame along Y moved all four instance rows and material origins together. The floor mask moved from 5 to 6 m. At 60 simulated steps per second the forward stop moved from 2.877 to 3.885 m. Vertex and index bytes, lamps and cameras stayed fixed. Undo reproduced scene.json and scene.bin. This checks data and clearance. Review the moved assembly in context for pipe continuity and new contact before treating it as a finished edit.

The deferred graphics transfer gate is the switchboard. Reuse the profile with its own construction and masks. Preserve the historical bake as a reference while testing a fresh contact bake. Do not claim a general graphics upgrade from this single scene.
