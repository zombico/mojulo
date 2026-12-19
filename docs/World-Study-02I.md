# 02I · Independent art direction

Built on 4f3bca6. Open North-Reach-Roles.html in a WebGPU browser. North Reach opens on the Tray camera at tick 300. Reset puts every role on Challenger (continuous). Change one menu, then press Ensemble to recall the starting mix. World exposes the existing participant controls. Walk test and the physical presets deliberately begin new trials. Changing a drawing menu never calls them.

## What the resolver controls

The existing depiction resolver supplies four weights for each role. The viewer compiles a small table of allowed choices during export and updates four vec4s in the frame uniform when the menus change. The existing shared depict function runs on lit meshes with the scene's Z-up axis and light inputs. Each material gets a separate role index. Conflicting material ownership and missing prop groups fail the export. Slots stay with the material in both main and reflected draws.

| Role | Ownership in this export | Ensemble | Pixels changed alone |
| --- | --- | --- | ---: |
| Cast | Participant rows including proxy rows | Animation | 645 |
| Props | Iron, lamps, shutter, tray rim and 32 divider panels | Sculpt | 32,835 |
| Room | Remaining surfaces including concrete, rails, steps and water | Pigment | 172,755 |
| Vista | Sky fragment seen through the opening | Pigment | 6,231 |

The four menus offer Challenger, Animation, Pigment and Sculpt. The last three use the shared mesh treatment math. The sky has no material or surface normal, so it uses a directional gradient, bands or a wash selected by the same weights. The sky used for lighting stays fixed. A separate distant building or landscape was outside the scope of this scene. Materials shared across roles would need splitting or a per-instance role. Cels, anime and arbitrary blends remain outside this study.

This keeps the seven PCB responsibilities shared. Geometry, physical state, light sources, shadow tests, haze and capture stay fixed. The treatment interprets surface and light response before haze and capture. A prop's reflection can still change a water pixel. Global 02H clay and painterly capture passes remain available in 02H. Selecting Sculpt for one object uses the shared sculpt treatment.

## Evidence

The embedded asset payload matches 02H byte for byte (2,488,068 bytes of serialized payload). The saved recipe and viewer hold the direction. Inspect window.__stats.depiction for the selected plan and the sixteen numbers sent to the GPU.

The table compares each switch against the reset frame on software WebGPU in offline Chromium at 640 × 368. Count a pixel once if any RGB channel changes by more than 8 out of 255. All four together changed 206,985 pixels. The props and room masks overlapped at 5,539 pixels. Cast and room overlapped at 14, room and vista at 17, and all other pairs at zero. These counts include reflections, filtering and bloom. They measure reach and cannot attribute each shared pixel to a particular pass.

Initially 63 pixels drifted after reset because lamp dust used elapsed browser time. In 02I the shader reads the current tick divided by 60. Camera motion remains available. Reset then reproduced the complete PNG byte for byte on this run.

At tick 300, 580.47 L had crossed the divider. The mixed run switched treatments at 300, 301 and 302, then finished at 360. An explicit Ensemble replay repeated the same route. Both runs compared every published world observation to 02F using SHA-256. This covers the water field, gate, divider, participants and marks on this route. It does not certify private solver state, hardware frame rate or cross-device pixel identity.

## Reproduce from control

```sh
export MOJULO_HOME="$(mktemp -d)" MOJULO_SEMANTIC_INDEX_DISABLED=1
export SQLITE_PATH="$MOJULO_HOME/data/engine.db"
export MOJULO_OUTCOMES_DIR="$MOJULO_HOME/outcomes"
mkdir -p "$MOJULO_HOME/recipes" "$MOJULO_HOME/data"
node scripts/north-reach-roles.mjs "$MOJULO_HOME/recipes/roles02.json"
node scripts/recipes.mjs --in "$MOJULO_HOME/recipes"
node scripts/mcp-stdio.mjs call export_model --json '{"ref":"roles02","format":"webgpu","write":true}'
node scripts/check-independent.mjs "$MOJULO_OUTCOMES_DIR/roles02/world.webgpu.html"
```

The study archive also includes the offline Playwright verifier, recorded frames, baseline hashes and the interactive comparison.
