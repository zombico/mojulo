# Earth 02M · What survives the flood?

Start at 02L (b781324). Open North-Reach-Memory.html in a WebGPU browser and scrub the selected trial. The slider replays the commands from the beginning. Within a replay the drain never resets the scene. The offline North-Reach-Memory-Study.html compares recorded frames. White dots indicate the captured instant on the first 16 seconds of each trace.

## Intervention

At 60 Hz, start with 127.2 mm freshwater over 6.5 m² (826.8 L) except in the dry control. Use the same loose concrete divider throughout. Ash walks from 2.5 to 6 seconds. In the pause trial, interrupt the same stride commands for six seconds at 4 s and finish at 12 s. All final body transforms match at 12 s.

The clock applies drainTray after N completed ticks, before integration of tick N+1. The apron withdraws the entire free volume through the proportional withdrawal operation shared with Rupa fluid sinks and clears flux. This idealized instantaneous drain isolates memory. It models neither drainage rate nor evaporation. No wetness, print, failure or rendering rule was added. The 02L packed assets, drawing shader and postprocessing source match byte for byte. Each pair holds the view fixed. The Tray camera and the closer view show different parts of the same world.

| Drain | Downstream area ever ≥1 mm | Wet plants | Peak active prints | Panels down at 22 s |
|---|---:|---:|---:|---:|
| Never flooded | 0 m² | 0 | 0 | 0 |
| After one tick | 0 m² | 0 | 0 | 32 |
| 2.5 s | 7 m² | 0 | 0 | 32 |
| 4 s | 11 m² | 5 | 9 | 32 |
| 6 s | 16 m² | 7 | 7 | 32 |
| 4 s then pause | 11 m² | 5 | 0 | 32 |

Area is a union of downstream cells over time. Wet plants count footfalls in water. Print counts include marks outside the frame.

- Structural memory persists through 22 s. Comparing directly to never flooded would confound slab changes with the loss of the divider.
- The one-tick and 2.5 s drains isolate downstream exposure with the same tipped divider and dry walk. Their 640 × 368 frames at 7 s are identical. This apron has no separate slab absorption or retained moisture field.
- Contact memory is explicit in Rupa material-memory.js. Pool contact refreshes five seconds of carry. A dry landing within that window deposits a mark with strength proportional to remaining time. Each lasts nine seconds. No water mass moves with this timer.
- The timing effect follows from those existing rules. After the 4 s drain, all nine marks are new, first recorded at tick 248. With the 6 s drain the next two landings are still in water, leaving only seven marks, all present before withdrawal. Waiting six seconds suppresses every deposit despite the same five wet footfalls.
- At tick 899 one mark remains in the 4 s trial. By tick 900 none remain and the Tray frame matches the 2.5 s trial exactly. Pixel equality here describes these matched captures. The different histories remain distinguishable in the audit.

## Reproduce from control with dependencies installed

```sh
export MOJULO_HOME="$(mktemp -d)" MOJULO_SEMANTIC_INDEX_DISABLED=1
export SQLITE_PATH="$MOJULO_HOME/data/engine.db"
export MOJULO_OUTCOMES_DIR="$MOJULO_HOME/outcomes"
mkdir -p "$MOJULO_HOME/recipes" "$MOJULO_HOME/data"
node scripts/north-reach-memory.mjs "$MOJULO_HOME/recipes/memory02.json"
node scripts/recipes.mjs --in "$MOJULO_HOME/recipes"
node scripts/mcp-stdio.mjs call export_model --json '{"ref":"memory02","format":"webgpu","write":true}'
node scripts/check-memory.mjs "$MOJULO_OUTCOMES_DIR/memory02/world.webgpu.html" > "$MOJULO_HOME/mchecks.json"
```

The audit compares common histories before intervention, checks liquid and flux after withdrawal and records all 7,920 revision digests. Peak absolute error in free plus removed volume against input was below 6e-15 m³. The bundled browser harness checks recorded prefixes against Node in Chromium with SwiftShader. No hardware performance inference follows.
