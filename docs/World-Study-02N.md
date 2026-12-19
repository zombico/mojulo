# Earth 02N · When the floor remembers

North Reach, after 02M. Open North-Reach-Retention.html in a WebGPU browser. Choose Gauge to look down at three 7.5 m² test strips. From north to south they represent sand, concrete and steel under a common dry finish. A one-cell margin on either side of the three strips has no storage. The slider replays from tick zero at 60 Hz. Use North-Reach-Retention-Study.html for offline recorded comparisons.

## Physical assumptions

02M lost all slab wetness at drainage. This study adds a store. The three capacities are explicit recipe assumptions, not measured material data or predictions from density. They include the thin film that can sit on a nonporous surface. Each cell holds an equivalent water depth H. The following rules operate after each free-water step.

- If there is free depth D, move min(D, 0.8 mm/s × dt, capacity − H) from free water into storage.
- If exposed, remove min(H, 0.04 mm/s × dt) into the evaporation ledger. This accelerated rate is shared across the bed. There is no lateral wicking or simulated air humidity.
- A step on at least 0.05 mm retained depth refreshes the existing five-second sole timer. It counts as damp contact without disturbing a pool. A later dry step can leave a nine-second mark. Contact transfers a wet state only. Neither soles nor prints carry measured water volume.
- The 02M drain withdraws all free water in one step. It leaves stored water, tipped panels and participant history intact.

For every tick the audit checks input against free + withdrawn + stored + evaporated volume. Maximum absolute discrepancy across 5,640 steps was below 2e-13 m³. The small amount evaporated before drainage comes from cells already exposed during the flood.

## Results

The four-second trial begins with 826.8 L. At tick 241 it has 0 L free, 815.860 L drained, 10.928 L retained and 0.012 L evaporated (rounded).

| Strip | Capacity | At 10 s | At 18 s | At 46 s |
|---|---:|---:|---:|---:|
| Sand | 1.60 mm | 6.501 L | 4.799 L | 0 |
| Concrete | 0.48 mm | 1.290 L | 0 | 0 |
| Steel | 0.08 mm | 0 | 0 | 0 |

After six seconds of drying the one-second flood leaves 2.116 L compared with 7.792 L after the four-second flood. The difference combines residence time and reach. Under equal supply unit tests swap strip locations to isolate capacity.

Start the walk at 7 s. By 12 s the participant made four damp contacts and seven prints with zero free-water steps. The same walk with storage off has the same final pose and zero marks. Storage changes flow during the flood. This control compares whole runs, not a cosmetic switch on a frozen state.

## Graphics boundary

The clock publishes retained depth separately from free depth. WebGPU samples the cell in world coordinates and uses H / (H + 0.15 mm) for a shared optical response with the shoreline darkening coefficient and a roughness reduction of up to 0.25. No strip IDs enter this mapping. No per-trial art direction changes. This is a new optical mapping. The cell grid, rectangular strip boundaries and common dry floor are visible. The test addresses retention and transfer, leaving granular deformation, calibrated optical differences and material-specific dry appearances for separate work.

## Rebuild from control

```sh
export MOJULO_HOME="$(mktemp -d)" MOJULO_SEMANTIC_INDEX_DISABLED=1
export SQLITE_PATH="$MOJULO_HOME/data/engine.db"
export MOJULO_OUTCOMES_DIR="$MOJULO_HOME/outcomes"
mkdir -p "$MOJULO_HOME/recipes" "$MOJULO_HOME/data"
node scripts/north-reach-retention.mjs "$MOJULO_HOME/recipes/retention02.json"
node scripts/recipes.mjs --in "$MOJULO_HOME/recipes"
node scripts/mcp-stdio.mjs call export_model --json '{"ref":"retention02","format":"webgpu","write":true}'
node scripts/check-retention.mjs "$MOJULO_OUTCOMES_DIR/retention02/world.webgpu.html" > "$MOJULO_HOME/nchecks.json"
```

The audit hashes the first 720 revisions for each trial and samples longer recovery through tick 2760. The capture harness checks browser prefixes against Node and compares retained litres and mark counts at capture time. Chromium used software WebGPU.
