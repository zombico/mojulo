# 02L · What does the world draw on its own?

Earth track, starting at a730a59. Open North-Reach-Earth.html in a WebGPU browser. Select a trial and scrub the same six seconds. The time control restarts the trial and replays its commands to the chosen tick. Hide collapses the panel. The camera buttons are available for inspection. North-Reach-Earth-Study.html compares recorded frames with a graph of the measured flow.

## Controls

The 02J asset payload, draw shader and postprocessing sources are unchanged. All roles use the continuous Challenger treatment, fine geometry and full light. Automatic adaptation is off. Every trial uses the same freshwater lookup, water tint, roughness, surface rules, sky, lights, capture and participant commands. The main camera is Tray at 640 × 368. A second fixed view at 896 × 504 looks back at the prints. All pixel comparisons use the same view within each pair.

The only new simulation input is a tick command for the existing upstream fill operation. It is applied before the specified integration step. We added no tipping, contact, print or optical rule. All trials start with 127.0 mm on the upstream 13 × 32 cells at 0.125 m pitch. That is 6.5 m² and 825.5 L. A 0.2 mm addition supplies 1.30 L. The initial head deliberately brackets the 02E model's loose freshwater tipping threshold near 127.09 mm. This is a sensitivity test of the model, not a claim about real concrete.

Ash starts moving at 2.5 s. The early input precedes the first step. The late input follows 240 completed ticks, so the two cases share the same final water input but different transport histories. Arrival means the first tick at which the cell nearest (0, −2) has at least 1 mm of water. The viscosity variant is a synthetic coefficient override that preserves the same optics. Reinforcement here increases resistance by increasing weight. The solver has no rebar bending model.

## Six-second observations

| Input | Tipped | Arrival | L downstream | Wet steps | Prints |
| --- | ---: | ---: | ---: | ---: | ---: |
| Loose, no dose | 0 | — | 0 | 0 | 0 |
| Loose, dose at 0 s | 32 | 1.85 s | 588.29 | 7 | 7 |
| Loose, dose at 4 s | 32 | 5.85 s | 363.70 | 0 | 0 |
| Bonded, dose at 0 s | 0 | — | 0 | 0 | 0 |
| Reinforced, dose at 0 s | 0 | — | 0 | 0 | 0 |
| Loose, dose at 0 s, 0.2 Pa·s | 32 | 1.88 s | 555.73 | 7 | 7 |

The late trial and the no-dose control match tick for tick through tick 240 and diverge at tick 241. Their tick-240 PNGs also match. Each six-second browser history matched its own independent Node run for all 360 published observations. The final participant transforms matched across all six. The early repeat reproduced its original PNG. All runs conserved volume within 1e−9 m³.

Changing the dose time alone changed 30,677 of 235,520 pixels in the Tray frame at six seconds. The extra load versus baseline changed 29,865, and viscosity alone changed 14,263. Count a pixel when at least one RGB channel changes by more than 8 out of 255. This includes reflections, antialiasing and bloom. It measures the reach of an intervention in this framing. It cannot measure a percentage of artistic authorship.

Bonded and loose reinforced trials produced byte-identical PNGs at six seconds. The physical reports identify different materials and resistance. With the same panel positions and liquid geometry the renderer has no reason to distinguish them. A Sky decomposition can infer a holding divider from this sequence. It cannot uniquely identify the cause from that frame.

## Ownership across the graphics PCB

| Responsibility | Existing path and limits |
| --- | --- |
| Form | The barrier solver determines failure. Pose binding lowers failed panels. Depth samples set the water vertices. The model does not animate a structural collapse. |
| Surface | Contact and stride memory determine whether, where and when wet marks appear. Existing graphics rules draw the heel and toe shapes and darken the surface. |
| Material response | Depth affects the mix with the freshwater tint. The computed slope affects normals. The lookup supplies the tint and roughness. No new optical property follows from changing viscosity. |
| Illumination | Sun, lamp and emission parameters stay fixed. Existing lighting evaluates changed surfaces. |
| Visibility | The wet cutoff, depth test, shadow maps and reflection pass read the altered geometry. No special image is supplied for a breach. |
| Medium | Existing atmosphere and dust remain in place. No foam, spray or mist is generated from the flow by this study. |
| Capture | Fixed lens within each comparison, exposure and output transform. The clock drives existing animated details at the same tick. |

The evidence supports a causal chain from load through panel state, liquid transport, wet contact and retained marks to pixels. The engine still supplies explicitly authored visual rules, materials and shape. Concrete absorption, residual drying films and structural fracture are outside this test. Results are specific to this scene, scripted walk and offline Chromium using software WebGPU.

## Reproduce from control

```sh
export MOJULO_HOME="$(mktemp -d)" MOJULO_SEMANTIC_INDEX_DISABLED=1
export SQLITE_PATH="$MOJULO_HOME/data/engine.db"
export MOJULO_OUTCOMES_DIR="$MOJULO_HOME/outcomes"
mkdir -p "$MOJULO_HOME/recipes" "$MOJULO_HOME/data"
node scripts/north-reach-earth.mjs "$MOJULO_HOME/recipes/earth02.json"
node scripts/recipes.mjs --in "$MOJULO_HOME/recipes"
node scripts/mcp-stdio.mjs call export_model --json '{"ref":"earth02","format":"webgpu","write":true}'
node scripts/check-earth.mjs "$MOJULO_OUTCOMES_DIR/earth02/world.webgpu.html" > "$MOJULO_HOME/lchecks.json"
```

The archive contains the six independent hash sequences, samples, browser controls and reports, unmodified frame captures and offline comparison builder.
