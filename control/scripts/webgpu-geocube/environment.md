# Reactive GeoCube terrain

Use the existing create_sketch and export_model tools in MCP or CLI. From control run

```sh
mojulo call create_sketch --json @scripts/webgpu-geocube/reactive.json
mojulo call export_model --json '{"ref":"REPLACE_WITH_RETURNED_REF","format":"webgpu"}'
```

The sample puts this object under manifest.cube.environment.

```json
{
  "seasonCycle": true,
  "surfaceMemory": true,
  "deformation": true,
  "water": { "simulation": "local", "impacts": true, "spray": "high" }
}
```

Omit environment to keep the regular viewer. The old cube.seasonCycle remains supported.
Season controls require a dressed path. Surface memory defaults on where terrain contact is supported.
Water simulation defaults to off. Local simulation needs a terrain field and a river.
It follows the first connected ford or the middle of the river if no ford connects.
A matching cliff can feed the crossing. The waterfall join currently supports a single outlet towards +X.

Local water always shares one depth field. When enabled, impacts default on and spray defaults to high
with impacts or off without. Low reduces the particle budget. Off leaves physical displacement available.
Deformation defaults off. It applies a sampled Rupa crater profile and updates the walking bed.
The current export changes in memory only. Static dressing, shadows and authored routes do not rebuild.

Use Bend to inspect the river transition and Splash for the impact location. Step, Stone and Heavy apply preset impulses. Crater edits the bed.
For game integration use world coordinates in metres in the exported page.

```js
const env = window.mojuloEnvironment
const water = env.sample(x, y)
if (water?.depth > 0.025) env.impact('stone', x, y)
```

Sample returns null outside the patch or an object with depth and surface elevation z.
Impact accepts step, stone, heavy or crater and returns whether the event was accepted.
Crater edits only the bed through this API. The preview button also triggers a heavy splash.

The simulation uses Rupa on the CPU at a fixed 50 ms tick and WebGPU for drawing.
The patch uses at most 4,096 cells, two extra draws and 2,304 transient instances.
The seed determines the field and the sequence of impact directions is repeatable.
The river starts at its authored elevation along the bend. The upstream inlet and downstream spill boundary
approximate exchange with the surrounding visual water. The diagnostic liquid balance is
initial + input − stored − out in window.__stats.runoff. Snow contributes when it melts.
Weather is accelerated. Airborne particles are visual. Erosion, infiltration and full-world
volume transfer are outside this study. Inspect stats.terrain.water in the export result for patch dimensions.
