# 02H · Independent depiction

Base 25c8417 on 1219-challenger-webgpu. Open North-Reach-Depiction.html in a WebGPU browser. The standard exported page starts held at tick 300. Use 1 for Clay, 2 for Challenger and 3 for Painterly. Changing the drawing plan leaves the camera and simulation alone. Open World to take one more scripted step, finish the walk or resume live control. The material presets and Walk test start fresh trials. Use ?headless for the 02F launch panel or ?plan=painterly to choose the initial plan. North-Reach-Compare.html shows recorded output offline.

## One pack, three plans

The 02H recipe enables participantWorld.depictionStudy on the independent North Reach tray. It goes through export_model and the regular WebGPU page writer. The title is deliberately shared with 02F so every embedded pack entry compares byte for byte. There are no replacement images or separate actors. The extra controls and WGSL live in the viewer. The two spare uniform lanes carry one mode to the mesh and output stages. The drawing controls receive no world clock. The active plan and the actual reflection flag are available in window.__stats.depiction and window.__stats.reflect.

| G responsibility | Clay | Challenger | Painterly |
|---|---|---|---|
| Form | Same geometry, pose and sampled depth | Same | Same |
| Surface | Plaster, darker participant, retained marks | Aggregate, paint and wet marks | Slanted dabs and bristles anchored to mesh coordinates |
| Material response | Matte, blue slip for liquid | Authored response and liquid lookup | Roughness variation and softened highlights |
| Illumination | Neutral values derived from existing light | Existing scene | Warm light, cool fill |
| Visibility | Keep shadow sampling, skip planar mirror | Standard mirror and occlusion | Retain occlusion, broaden reflection |
| Medium | Neutral distance wash | Scene haze | Cooler distant surfaces |
| Capture | Reduced chroma and local contrast | Room response | Low-variance sector filter, grouped values and paper grain |

The house depiction resolver supplies continuous, sculpt and pigment settings. The projected pigment functions are shared with the existing house shader. The diagnostic plaster response is specific to this viewer. All roles share one choice. The painterly path combines surface treatment with a 36-sample neighbourhood filter in the final pass. The screen grain is intentionally view-relative. Stable rest positions alone do not demonstrate temporal stability during motion. Use normal FX settings for the complete capture treatment. With fx=0 the post pass is absent.

## Controls and results

At 1040 × 600 on the Tray camera, tick 300, the percent of pixels with any 8-bit RGB channel changing by more than eight against Challenger was 99.8093% for Clay and 84.7168% for Painterly. Returning to Challenger changed 0.0040%. At 640 × 368 the Challenger result differed from the archived 02G control of 02F by 0.0059% above threshold. These numbers measure visual reach. They do not rank artistic merit.

At the held tick the divider had tipped, 580.47 L had crossed, and seven wet steps had left two marks. The offline Chromium audit compared JSON hashes of every published physical observation with the independent 02F sequence. A mixed run changed treatment at ticks 300, 301 and 302, then finished at 360. Three explicit replays also matched all 360 observations each. End state was 584.792826 L across, seven wet contacts and seven marks. The comparison includes fluid depths and fluxes, occupants, pose, gate, panels, reports and marks. It covers this scripted route on software WebGPU. It does not certify private solver variables, other scenes, pixel determinism across devices or hardware frame rate.

## Reproduction

Apply North-Reach-Depiction.patch to the base commit. From control with dependencies installed, run the following.

```sh
export MOJULO_HOME="$(mktemp -d)" MOJULO_SEMANTIC_INDEX_DISABLED=1
export SQLITE_PATH="$MOJULO_HOME/data/engine.db" MOJULO_OUTCOMES_DIR="$MOJULO_HOME/outcomes"
mkdir -p "$MOJULO_HOME/recipes" "$MOJULO_HOME/data"
node scripts/north-reach-depiction.mjs "$MOJULO_HOME/recipes/depiction02.json"
node scripts/recipes.mjs --in "$MOJULO_HOME/recipes"
node scripts/mcp-stdio.mjs call export_model --json '{"ref":"depiction02","format":"webgpu","write":true}'
node scripts/check-independent.mjs "$MOJULO_HOME/outcomes/depiction02/world.webgpu.html"
node --test scripts/webgpu-geocube/*.test.mjs scripts/graphics-trace.test.mjs
npm run test:changed
```

In a disposable copy of the study archive, set CHROMIUM_PATH to Chromium, install Python Playwright, NumPy and Pillow, then run python verifyH.py 1040 600 followed by python verifyH.py 640 368 --walk. The test harness controls browser frames and uses software WebGPU with the Chromium sandbox disabled for the supplied local page. Run python measureH.py and python compareH.py to refresh the checks and recorded viewer. The reference hashes are from 02F.
