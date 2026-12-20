# North Reach 02E · What puts the first wet print on the apron?

Base 47029ff, branch `1219-challenger-webgpu`. Load North-Reach-Matter.html in a WebGPU browser. Click **Walk test** and alternate **Fresh · loose** and **Sea · loose**. Scrub to see the front cross the lane before Ash arrives. Compare **Sea · bonded** and **Sea · reinforced**. Try **Fresh · loose** with **+20 mm**. Presets and depth edits restart the trial. Resume for WASD. C changes the participant.

## Matched six-second walk

A flat, closed 6 × 4 m tray has 48 × 32 cells. A 36 mm thick, 220 mm high divider occupies one column. Start with 822.25 L on one side at 126.5 mm, dry on the other. Ash starts forward at 2.5 s. The probe at (0, −2) registers at 1 mm. Times are simulated, sampled at 60 Hz.

| Liquid and divider | Cells tipped | Arrival | Litres downstream at 6 s | Wet steps | Prints |
|---|---:|---:|---:|---:|---:|
| Fresh, loose | 0 | — | 0 | 0 | 0 |
| Sea, loose | 32 | 1.70 s | 584.79 | 7 | 7 |
| Sea, bonded at 3 MPa | 0 | — | 0 | 0 | 0 |
| Sea, loose reinforced | 0 | — | 0 | 0 | 0 |
| Fresh, loose at 146.5 mm (952.25 L) | 32 | 1.57 s | 686.25 | 7 | 7 |
| Sea, loose without walking | 32 | 1.70 s | 585.74 | 0 | 0 |

## What was already there

A control script using only the original Rupa barrier and flow APIs reproduces the stationary result. The solver compares water moment ρg h³/6 against Wt/2 + bt²/6, where W = ρ_panel g t H per unit width, t is thickness, H is panel height and b is bond. For a loose divider with a dry downstream face, tipping begins above (3 ρ_panel t² H / ρ_water)^(1/3) when sliding has not occurred first.

We deliberately chose a head between the loose concrete thresholds of 126.05 mm for seawater and 127.09 mm for fresh water. At 120 mm both hold. At 128 mm both fail. Changing only density from 1000 to 1025 kg/m³ flips this test. Changing viscosity from 0.001 to 0.00108 Pa·s alone leaves the divider standing. The loose reinforced preset gains weight (2500 versus 2400 kg/m³). Doubling compressive strength in isolation does nothing here. The solver has no rebar bending or fracture model. A bonded control with 10% openings passes 209.86 L in six seconds without failure. Openings represent passages through the barrier, not absorption.

## What we connected

The saved participant world optionally supplies this tray. The stock exporter embeds the existing liquid stepper. Each failed cell removes its visual panel and collision. The same depths feed the WebGPU surface and foot queries. Wet steps invoke existing displacement. They cumulatively redistribute 3.70 L within the tray. Volume stays constant to within 1e−9 m³. An elevated participant above the tray adds no prints.

The material choice determines whether Ash ever touches water. Stride timing, sole wetness, mark geometry and expiry remain explicit rules. Marks do not remove fluid from the grid. The 1 mm contact cutoff and the rectangular boundary are study choices. All loaded cells have identical conditions and fail on the first step when overloaded. There is no collapse animation, debris, drainage, concrete wicking or structural validation. The camera shows a rendered simulation. Browser checks used software WebGPU and controlled frame advancement, so they establish no hardware frame rate.

## Reproduce

Apply North-Reach-Matter.patch at the base commit. From control with dependencies installed, use an isolated home and the standard exporter.

```sh
export MOJULO_HOME="$(mktemp -d)" MOJULO_SEMANTIC_INDEX_DISABLED=1
export SQLITE_PATH="$MOJULO_HOME/data/engine.db"
export MOJULO_OUTCOMES_DIR="$MOJULO_HOME/outcomes"
mkdir -p "$MOJULO_HOME/recipes" "$MOJULO_HOME/data"
node scripts/north-reach-matter.mjs "$MOJULO_HOME/recipes/matter02.json"
node scripts/recipes.mjs --in "$MOJULO_HOME/recipes"
node scripts/mcp-stdio.mjs call export_model --json '{"ref":"matter02","format":"webgpu","write":true}'
node scripts/check-apron.mjs "$MOJULO_OUTCOMES_DIR/matter02/world.webgpu.html"
node scripts/apron-control.mjs
node --test scripts/webgpu-geocube/*.test.mjs
npm run test:changed
```

For the original control, copy only apron-control.mjs into control/scripts at 47029ff and run it there. The supplied finalreport.json uses the exported scene pack with the runtime modules. untouched.json records the original solver. The separate browser harness exercises the embedded code from the directory containing the HTML with Python Playwright and CHROMIUM_PATH set to a suitable Chromium executable.
