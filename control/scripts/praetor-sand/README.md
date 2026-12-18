# Svothrir • Jigsaw Sand attack study

Build the First Praetor from one nine-cell reference sheet, a fitted mail body and a set of joint-local armor pieces. The two attacks follow the phase-one move descriptions in `lib/graph/gameworld/praetors.js`. This standalone player has no gameplay hit windows, damage, AI or arena changes.

## Rebuild from control

Use the repository's Node environment with sharp installed. From control run

    mkdir -p /tmp/praetor
    cp scripts/praetor-sand/armor.png /tmp/praetor/
    node scripts/praetor-sand/first.mjs /tmp/praetor
    node scripts/sand-build.mjs /tmp/praetor/first.json /tmp/praetor/Svothrir.html
    node --test scripts/praetor-sand/fit.test.mjs scripts/sand-fit/sheets.test.mjs

Open the exported HTML locally. It embeds the rig and grain buffers. The WebGPU path has a simpler CPU fallback, selectable with `#software`. Use the action menu and Play motion, scrub the five-second clock, or drag to inspect from another angle.

## Phase one

- **Gravefall** loads the hips, raises the weapon, holds the tell, then strikes down. Inspect the overhead silhouette at 1.70 s and ground contact around 2.43 s.
- **Iron Crescent** draws the weapon behind the hip and rotates through a low lateral sweep. Compare the wind-up at 1.53 s and follow-through at 2.50 s.

Each attack ends at guard and stops. The loose chain can settle differently from the starting pose. Replay restarts the solve. The five-second timeline is for inspection. Combat timing remains under the game director.

## What is reusable

- `lib/graph/jigsaw-sand` validates a recipe and compiles fitted silhouettes and packed surfaces into a player. The sheet command (`node scripts/sand-build.mjs sheet /tmp/praetor/first.json`) prints the cell contract for art revisions. The included atlas is a generated reference for this study. Original glove and boot slots remain for sheet compatibility. No image service runs during compilation.
- `harness.mjs` defines joint lengths and swept mail, collar, waist and thigh sections. Plate sizes in `first.mjs` are still authored. The assembly slider separates mounts for review.
- `extremities.mjs` uses hero finger rings and foot profiles. Both glove and steel layers carry three segments per digit. The free-hand curl slider overrides the performance without changing the weapon hand.
- `performance.mjs` owns the stance and attack keys. Each attack interpolates through load, release and recovery with planted ankle targets. The viewer uses a two-link leg solve and a fixed-step chain with coarse body clearance, floor drag and cosmetic sparks. The cloak is rigidly attached. Armor collision, grip contacts and transitions into live combat remain open.
- Select Stick figure or Joint overlay to compare the transforms against the armor. Cyan follows the free side and gold follows the flail. Use Free hand to inspect the taunt.

Keep game-specific pose data with the recipe. For another character, start with its joints, silhouettes and weapon side. The extra inspection controls assume the Svothrir mount names and left-hand weapon. The fitted surfaces are intended for visual review.

## Rebind a mint

Run the first build above with `--packed` to also save Svothrir.html.actor.json.
This file includes the base64 grain blocks. Keep the original plan and use the
unmodified blocks for each new fit. A fitted wardrobe can split a source block,
so do not repeatedly feed the fitted output into the solver.

    node scripts/praetor-sand/eclipse.mjs /tmp/praetor/Svothrir.html.actor.json /tmp/praetor
    node scripts/sand-build.mjs /tmp/praetor/eclipse.json /tmp/praetor/Eclipse.html

The Eclipse recipe adds the belt buckle, skirt and wool cape. It also accepts
the earlier Svothrir HTML export. Other actors can bypass the example entirely.

```js
import {bindAssembly, renderAssembly} from './lib/graph/jigsaw-sand/compile.js';

const {payload, bindings} = bindAssembly(plan, mint.assets);
const html = renderAssembly(payload);
```

Specify equipment and optional Vajra bindings on the plan. The equipment fit
returns diagnostics in bindings. Body contacts follow role and side. A carrier
can override its flail collision proxies with contactSpheres, an array of
[local height, radius] pairs in millimetres. An empty array disables them.

For a rig with paired hem tabs and a separate cape carrier, set plan.garments
to an array like this one. Dimensions and attachment centres are actor-specific.

```json
[
  {"kind":"fringe","material":"leather","continuous":true},
  {"kind":"sheet","id":"mantle","material":"wool","length":1950,
   "center":[0,235,-329],"side":-1,"air":7.2,"crosswind":6}
]
```

Use at most one fringe ring plus independent, unrotated leaf sheets. Crosswind
applies to rear sheets only. Both solvers sample the same authored performance
and share playback timing. They do not solve mutual sheet-to-fringe collisions.
Existing mugenFringe and drapeSheets plans still work. Use one schema per plan.

Run the fitting and sheet checks from control with
`node --test scripts/praetor-sand/*.test.mjs scripts/sand-fit/sheets.test.mjs`.

## Volgoth equipment example

The Volgoth recipe needs three external images. Place `Volgoth-Print.png`,
`Volgoth-Profile.png` and `Volgoth-Sheet.png` in /tmp/volgoth. The crop
coordinates in `volgoth.json` depend on the original layouts. From control run

    node scripts/praetor-sand/first.mjs /tmp/volgoth scripts/praetor-sand/volgoth.json
    node scripts/praetor-sand/bind.mjs /tmp/volgoth/first.json
    node scripts/sand-build.mjs /tmp/volgoth/drill.json /tmp/volgoth/Volgoth.html --packed

Select Brace and thrust to inspect the spear and shield. For a complete
build with only the assets in this repository, use Svothrir above.

## Solstice Guard without a reference image

From control, build the procedural plates over the same Praetor harness.

```sh
mkdir -p /tmp/solstice
node scripts/praetor-sand/first.mjs /tmp/solstice scripts/praetor-sand/solstice.json
node scripts/sand-build.mjs sheet /tmp/solstice/first.json
node scripts/sand-build.mjs /tmp/solstice/first.json /tmp/solstice/guard.html --packed
```

The sheet request list is empty. The actor file holds the finished blocks for
rebinding. The default Svothrir recipe still uses its original sheet.

In a copy of the recipe, set `regalia.sheetParts` to `["bell"]` and copy
`scripts/praetor-sand/armor.png` into the build directory to replace both
shoulder shells with the single illustrated part. The slot names are
`breast`, `bell`, `sleeve`, `guard`, `fangs`, `greave` and `hood`.
Use the original sheet layout so the other slots keep their addresses.
The kit option has its own plate layout and does not take regalia.

Each entry in `regalia.motifs` chooses a sun, band or chevron for a fitted
plate. Use `regalia.stylize` from 0 to 1 to scale the design. In a Sand plan,
put `"adorn":{"motif":"sun","stylize":0.32}` and a fitted `size` in mm on a
part to mark front-facing steel. The pass runs after the base hull cache and
before the global finish. It leaves the back, emission, joints and normals
alone. Changing the finish requires recompiling from the base part. Rebinding
a finished block uses the existing finish once.
