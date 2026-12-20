# North Reach 02F · Attach graphics to an existing world

Base 234db1c. Retain the 02E construction, material data, solver, actors and route. The independent study flag starts the standard WebGPU page in a world-only phase. The existing 02E recipe can select that phase with `?headless`. Use `?live` on 02F for the regular immediate viewer.

## Try it

Open North-Reach-Independent.html in a WebGPU browser. Advance to tick 300 and choose **Attach WebGPU**. The first frame is held at five seconds with a failed divider, 580.47 litres across it, seven wet contacts and two traces. Change camera or press L to switch the rig display. **+1 tick** continues the same scripted walk. **Finish walk** advances the remaining ticks to 360, where seven traces remain. **Resume** hands movement to WASD. Material buttons, depth changes and **Walk test** explicitly start new trials. Reload to choose a new point of attachment.

For a separate process with no graphics, run `node North-Reach-Clock.mjs 300`. The standalone module exports createClock(onTick). It includes the physical definition and solver functions. It reads no page, image, shader, mesh or installed package. The web page and Node runner each own an independent instance. There is no cross-process migration.

## Contract

- **C** owns tick number, bodies, support, gate clearance, barrier failure, fluid depth and flux, stride and contact memory. The host supplies commands. A tick lasts 1/60 s. Tick 0 is initial state. The first 150 ticks are stationary. The next 210 move Ash forward. The host can advance integral ticks or accumulate fractional elapsed time.
- **Publication** returns a detached copy of the current observation. It includes the depth field, contact marks, material ID, panel states and poses. An optional audit reader includes the full fluid field. Observers can discard or edit their copy without touching the live state. Cloning a revision does not capture private stride accumulators for later restoration.
- **G** owns draw buffers, pose projection, mesh selection, camera, tint, roughness and trace display. It binds the current pose to fresh instance rows before shadow setup. It samples the published depth field. The first frame never has to integrate the missed ticks.
- **Host** owns the study controls, explicit restarts and input timing. The delayed path waits at the requested tick during GPU initialization. The active viewer still uses animation callbacks to supply elapsed time. Physics consumes fixed ticks with a carried remainder. Equal histories require equal commands at equal simulation ticks. A suspended browser is not a continuously running simulation service.

## Evidence and boundaries

The original 02E live step divided each frame independently. In the six-second schedule experiment 60 Hz ended with 584.792826 L downstream and 120 Hz ended with 584.553805 L. The new clock produces the 60 Hz result at 24, 30, 60, 90, 120 and 144 updates/s.

The Node comparison checks every tick against an uninterrupted headless run, including field, flux, reports, people, marks, gate and panels. A separate digest of the 02E subset (field, report, gate, transforms and marks) matches the archived 02E trace. Each of the 361 boundaries gets a new observation and a CPU projection into fresh row storage. The browser test samples actual WebGPU attachments, counts adapter requests, changes camera and LOD, advances one tick and finishes the walk. Audit mode is opt-in via `?auditWorld` and window.onWorldTick. Hashes use JSON-serialized observations. This is a same-runtime regression test, not a cross-platform floating point guarantee or a proof over every private variable.

The exporter still derives some collision dimensions from packed geometry at build time. This study separates execution. Physical-world authoring still depends on the existing construction pipeline. The browser loads a self-contained HTML file containing all assets. It defers reading scene.bin and requesting the adapter. The software WebGPU tests measure correctness, not throughput.

## Reproduce from control

Apply the supplied patch at the base commit. Use the repository dependencies and an isolated home.

```sh
export MOJULO_HOME="$(mktemp -d)" MOJULO_SEMANTIC_INDEX_DISABLED=1
export SQLITE_PATH="$MOJULO_HOME/data/engine.db" MOJULO_OUTCOMES_DIR="$MOJULO_HOME/outcomes"
mkdir -p "$MOJULO_HOME/recipes" "$MOJULO_HOME/data"
node scripts/north-reach-independent.mjs "$MOJULO_HOME/recipes/independent02.json"
node scripts/recipes.mjs --in "$MOJULO_HOME/recipes"
node scripts/mcp-stdio.mjs call export_model --json '{"ref":"independent02","format":"webgpu","write":true}'
page="$MOJULO_OUTCOMES_DIR/independent02/world.webgpu.html"
node scripts/check-apron.mjs "$page"
node scripts/check-independent.mjs "$page" > "$MOJULO_HOME/fnode.json"
node scripts/independent-module.mjs "$page" "$MOJULO_HOME/North-Reach-Clock.mjs"
node "$MOJULO_HOME/North-Reach-Clock.mjs" 300
node --test scripts/webgpu-geocube/*.test.mjs
npm run test:changed
```

From the unpacked study folder, run `node verify-clock.mjs`. With Playwright for Python and CHROMIUM_PATH set, run `python verifyF.py 300` and repeat with 0 and 102 in separate processes. The harness controls frame presentation for inspection. It compares the embedded solver against the Node hashes in fnode.json.
