# Paint 2D

Use [the browser-safe drawing API](../control/lib/graph/paint-2d/index.js) for a sketch pad,
a fixed illustration, a game texture or an offline bake. It imports no publication
code. The vector sketch renderer and the brush share rBrush envelope geometry.
Normal vector sketches retain their existing rendering. Use the paint API when
pigment needs to persist.

## From a recipe

Save this as drawing.json and run the following commands from control.

```json
{
  "brush": { "seed": 38, "count": 28, "capacity": 24000 },
  "paper": { "stock": "laid", "wear": 0.25, "seed": 38 },
  "ink": { "medium": "carbon", "exposure": 0.1 },
  "commands": [
    { "points": [[25,40],[100,33],[210,45],[333,34],[420,40]], "width": 26, "pressure": 0.8 },
    { "points": [[25,100],[100,93],[210,105],[333,94],[420,100]] },
    { "dip": 0.5 },
    { "points": [[100,180],[120,240],[168,260]], "profile": "calligraphy" }
  ]
}
```

```sh
node scripts/paint-2d.mjs drawing.json drawing.png brush.json
node scripts/brush-study/build.mjs Brush-Reservoir.html
```

The CLI writes a PNG and optionally a final brush checkpoint. The second command
builds an offline comparison and drawing pad. The pad uses carbon on laid rag.
Save a session to capture the starting brush, paper, medium and ordered commands.
Open the session to replay it. Load landscape opens the North Reach example.
The recipe renderer supports all six stocks and eight media in
[materials.js](../control/lib/graph/paint-2d/materials.js).

## From a host

- `newBrush({ seed, count, capacity })` starts charged. Each of 1–128 tips gets
  a deterministic share of total capacity (default 32000 pigment units).
- `dragBrush(brush, surface, stroke)` returns a new JSON-safe state, a Float64
  deposit and the amount spent. A surface takes w, h and optional relief and
  pore capacity arrays. Provide `{target}` as a fourth argument to accumulate
  into an existing Float64Array. This is the only caller-owned buffer mutated.
- `dipBrush(state, fraction)` fills that fraction of the empty space in each
  tip. A full dip restores the original charge. `brushLevel(state)` reports
  remaining mass, capacity and the number of charged tips.
- `paint2D(recipe)` returns the final brush state, accumulated deposit, dimensions
  and RGB pixels. `finishPainting(surface, deposit, ink)` applies wet transport,
  absorption and exposure once, without consuming any pigment from the brush.
  Keep the original state plus commands for undo or exact replay. A checkpoint
  alone continues the brush onto a fresh sheet. A full session also restores
  existing marks.
- Node hosts can import `bakePainting` from `paint-2d/bake.js`. Lore Book calls
  this same adapter for a block `{ painting: recipe, caption: 'The crossing' }`.
  The PNG is embedded intact and carries its own paper. Keep authoring data in
  the original recipe.

The pen follows paired edges sampled from the rBrush envelope. The lateral
position of each tip is fixed along the ribbon. Travel, width, pressure and
local relief and capacity determine the requested transfer. The tip can only
release what remains. Leaving the sheet costs nothing. No stroke counter,
dryness preset or opacity ramp governs exhaustion. The shared-pigment control
redistributes the same amount at each step across contacting tips and preserves
the debit history. It isolates where the pigment lands.

## Scope

The recipe represents one 448 × 608 wet layer and up to 256 commands. Positions
use sample coordinates. Width is in samples and pressure ranges from 0 to 1.
Capacity and consumption depend on this scale. Each stroke accepts a seed and
one of ink-pen, brush-pen, dry-brush, marker or calligraphy. Only the ordinary
brush-pen profile is used for the depletion experiment. The study uses the
same translated gesture over successive rows, so each row touches different
paper. Compare across columns on the same row. Coverage counts cells above
0.05 deposited units before transport relative to the fresh column.
These are artistic transfer rules. The model has no solvent evaporation while
idle, exchange between tips, mixed-colour reservoirs or physical bristle bending.
