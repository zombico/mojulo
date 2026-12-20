# 02K · Camera-dependent drawing

Based on 952ede3. Open North-Reach-Camera.html in a WebGPU browser. Leave Auto on and move Distance from 0.55× to 4×. The multiplier scales the eye's offset from the selected camera's authored target. Drag the canvas to turn. A camera button restores its authored eye and lens. Use Tray to repeat the starting view. Style remains editable while Auto runs. Editing form or light, or choosing Reset, Ensemble or Mix, pins the controls in Manual. Click Manual to resume Auto. World opens the existing world controls. Walk test and physical presets explicitly start new trials.

## Why compare history?

A world update takes a previous state and an input for a particular tick. It produces the next state. The viewer reads the resulting observation, the camera and its own recent drawing choices. It can change visible geometry, material response and shadow maps without owning collision, water transport or contact memory. The player may deliberately use the camera to aim a command. In that case the command is a physical input. The invariant here compares identical commands at identical ticks.

A distant view can draw 192 water triangles where a near view draws 2,914. If that decision also resampled the solver, it could erase a small current or change which sole got wet. Two runs might end with equal water volume but different footprint histories. A final photograph or an end-state check alone would miss this. Matching the published history gives a headless run, a replay and a live view a common basis for comparison.

## Decision rule

Enable participantWorld.roleDepiction.adaptive alongside axes in the 02J recipe. The viewer uses a private depth buffer 72 samples high, with width rounded to the aspect ratio and clamped to 8–128 samples. It projects original packed triangles using the current instance poses, active figure representation and sampled fluid depths. It clips the near plane and keeps the nearest inverse depth and role at each sample. This reads the original pack even when coarser geometry is on the GPU. That avoids a feedback loop where a simplified object changes its own eligibility.

For each mesh role, average the visible inverse view depths and divide by twice the tangent of half the vertical field of view. This estimates projected viewport heights per metre. The displayed depth is the reciprocal of the mean inverse depth. The distant shoreline has no finite depth, so its score is the fraction of samples left uncovered. Two visible samples are required. The levels are 02J's existing fine/coarse and key/diffuse/full settings.

| Role | Fine above | Diffuse above | Full above |
| --- | ---: | ---: | ---: |
| Cast | .092 | .056 | .140 |
| Props | .140 | .070 | .125 |
| Room | .125 | .074 | .095 |
| Vista | .065 | .015 | .120 |

A cut or a return to Auto uses the thresholds directly. Continuous movement requires 12% more to enter a higher level and 12% less to leave it. The retained choice belongs to the viewer. Within the band, the same camera can resolve differently depending on its approach. The probe runs on a changed camera or proxy and once per six-tick interval for a stationary live view. The renderer receives a new selection only on a change. Read window.__stats.adaptive, window.__stats.axes and window.__stats.depiction to inspect the decision, draw counts and style.

## Measurements

Tray camera, tick 300, offline Chromium and software WebGPU at 640 × 368. The table follows the recorded distance sequence.

| Range | Cast | Props | Room | Vista |
| --- | --- | --- | --- | --- |
| 0.55× | Fine, full | Fine, full | Fine, full | Coarse, key |
| 1× initial | Fine, diffuse | Coarse, diffuse | Fine, full | Coarse, diffuse |
| 1.55× | Coarse, diffuse | Fine, full | Fine, full | Coarse, diffuse |
| 3.2× | Coarse, diffuse | Coarse, key | Coarse, key | Fine, full |
| 4× | Coarse, key | Coarse, key | Coarse, key | Fine, full |

The 1.55× result illustrates why the role is measured from the current image. The visible mix of machinery changes with the view. A higher range multiplier need not lower every role. The candidate mesh totals at the two extremes are 25,872 and 13,656 triangles before visibility tests, including proxies. Vista independently moves from 48 to 512 angular segments. This is a count comparison. The probe costs CPU time, shadow maps may refresh, and several light terms are still computed. No hardware speedup is claimed.

The 02J pack is byte-identical. Eight held views and a manual comparison retained the same recorded pose, water report, role styles and all 300 previous observations. Returning to Tray reproduced the original PNG exactly. Pinning maximum settings and resuming Auto at 4× also restored the 4× PNG. Browser cuts at ticks 301, 302 and 360 with an animated cast treatment and a separate manual replay both matched the 02F observation hashes at every tick.

The separate Node sweep moves out and back, resolving against every tick of the same scripted walk. Every role exercised both forms and all three light levels. Cast changed either axis eight times, the other roles six times each. All 360 observations matched the camera-free control and archived 02F hashes. The trace represents resolver decisions, not 360 GPU captures. The comparison covers the published fields on this route, including fluid fields, occupants, gate, panels and marks. It cannot prove equality of hidden solver variables or arbitrary routes.

Limits include discrete transitions, approximate visibility for thin or transparent geometry, one decision per role and a shoreline with no parallax. Thresholds are tuned to North Reach. Dynamic camera movement can reveal the edges of the modeled set. The same visual budget does not guarantee the same frame rate across devices.

## Reproduce from control

```sh
export MOJULO_HOME="$(mktemp -d)" MOJULO_SEMANTIC_INDEX_DISABLED=1
export SQLITE_PATH="$MOJULO_HOME/data/engine.db"
export MOJULO_OUTCOMES_DIR="$MOJULO_HOME/outcomes"
mkdir -p "$MOJULO_HOME/recipes" "$MOJULO_HOME/data"
node scripts/north-reach-camera.mjs "$MOJULO_HOME/recipes/camera02.json"
node scripts/recipes.mjs --in "$MOJULO_HOME/recipes"
node scripts/mcp-stdio.mjs call export_model --json '{"ref":"camera02","format":"webgpu","write":true}'
node scripts/check-camera.mjs "$MOJULO_OUTCOMES_DIR/camera02/world.webgpu.html"
```

The optional second argument is the 02F hash file and the third is a new JSON path for the trace. The archive contains the reference, browser verifier, comparison and recorded evidence.
