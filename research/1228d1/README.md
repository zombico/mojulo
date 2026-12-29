# 1228d1 · Science, lighting and characters

This catch-up branches from 1228d at `42384ed5` and brings in the full 1228c tree at `8ec1c5b3`. It keeps the published studio and website unchanged. The entries below distinguish runnable code, recorded evidence and work awaiting source.

Run `node research/1228d1/verify.mjs` from the repository root on Node 24. The existing 1228d replay remains `node docs/4.0/check.mjs --1228d`.

## Science Studio

[The 3.3 inventory](Mojulo-Science-Inventory.json) records 64 recipes across 58 kinds, including nine WebGPU studies. Its 22 unique source paths resolve under `control/`. The HTML, frame and evidence paths refer to the separate display archive. The saved browser measurements are historical. The local check reads the inventory and exercises the hydro planners directly.

**Try the dam first.** At 60 m head and 20 m³/s flow, the [plant model](../../control/lib/graph/physics/hydro.js) gives 9.561807 MW of electrical power. Double either input alone. Both changes give 19.123614 MW at the same fixed efficiencies. Which change raises jet speed? Only the extra head. Switch between the [six views](../../control/lib/graph/views/science/hydro-view.js), including the spillway. A larger drawing leaves the computed measurements unchanged. The displayed rotation is slowed. Use the reported shaft speed for comparisons.

The separate 4.0 commission asks for five investigations under equal budgets. Its results are pending here.

| Investigation | Starting point | What to check on arrival |
| --- | --- | --- |
| Hydroelectric plant | The two equal-power cases above | Which causal differences survive a change of view and a subsequent edit? Record assumptions added beyond the existing steady-state chain. |
| Black-hole observer | `science/relativistic` and `science/eht-shadow` | Keep the solved ray result separate from the illustrated disk. Compare the same observer and pixel. |
| Respiration across scales | [Energy cycle](../../control/lib/graph/views/bio/energy-cycle.js) | Identify exactly what travels between scales. The existing timed animation alone supplies no measured rate. |
| Thunderstorm | `earth/lightning-storm` | Keep generated channel geometry distinct from glow. The recorded route from brightness to amperage is unsupported. |
| Independent question | Leave the choice to the investigator | Keep the question, fixed conditions, intervention, result, limits and cost alongside the replay. |

## Light and form

[The law of curvature](curvature.md) records the West & Pine postbox comparison. [The contour calculation](curvature.mjs) implements the projected circle estimate for a smooth span. Pass a shadow or reflection radius when that projection governs the error. A 30 px radius at 0.5 px tolerance requires 18 sides. Smooth normals can fix a striped highlight without moving the silhouette. Preserve authored flats and creases.

The helper is isolated from the renderer. The original Town mesh generator, lighting allocator and measured images still need to be imported and replayed. Keep the existing [Moonseed lighting](../1228d/coalescence-03/README.md) and [Survey lighting](../1228b/LIGHTING.md) as independent comparisons.

## Characters

[Modern Anime 01](../1228c/README.md) and [02](../1228c/02/README.md) include their builders, shaders, motion, lighting and browser checks. The focused check parses both assembled JavaScript bodies. For visual review, build 02 with the control dependencies installed, lock the smile and camera, move the sun and toggle Fringe. Check the projected hair shadow separately from the face shading. Return to the same pose and light.

## Outstanding source imports

These filenames identify saved sources outside Git. Keep this list until the corresponding builders and checks work in a clean checkout.

- **Science** — the 4.0 investigation report, source and replay when delivered. `Mojulo-Science-Display.zip` is the earlier inventory companion.
- **Lighting** — start with `Town-Harvest-01.zip` and `Roundness-Source.zip`. Compare their coverage with Virtual GPU 06–13, Urban 01–03 and West & Pine through Town 01E before carrying forward earlier material.
- **Characters** — check `Iris-Vesper-18B-Source.zip` against the earlier Iris studies and `Character-14-Source.zip` against Anika and Realistic through 13. Recover any missing dependencies. In The First Step, inspect Ren, Erik and Anika at toe-off, passing and weight reception. Check foot contact and pelvis travel from both sides.
