# World Study 00 · What is one person in a world?

19 December 2026 · Engine track · Source baseline [e02173a](https://github.com/zombico/mojulo/tree/e02173af2cda458c40059b57ea824e2a9b7fd5b4) · [Engine plan](Engine-4.md)

**Finding.** Mojulo already knows how to make a figure, place it, put light on it, test support, leave wet tracks and disturb its surroundings. Those operations do not consistently agree about *which individual* is present. The first architectural change should be to preserve the individual across these operations. Start at the point where a body definition becomes a participant.

## The smallest counterexample

Give two people the same low-poly body definition. Put A at 1 m and B at 4 m. Both have a walk rule. Export through the same webgpuPage function used by export_model. The study reads the handoff markers, decodes the real scene.bin instance rows for the body meshes and compares the complete standalone page bytes. It does not infer visible actors from a mesh count.

| Change from baseline | Entity positions in handoff, m | Packed body x, m | Spawn x, m | Page changed? |
| --- | --- | --- | --- | --- |
| A controls, B present | A 1, B 4 | 1 | 1 | baseline |
| Rename A, keep control | C 1, B 4 | 1 | 1 | no |
| Move A one metre | A 2, B 4 | 2 | 2 | yes |
| Move B two metres | A 1, B 6 | 1 | 1 | no |
| Give B control | A 1, B 4 | 1 | 4 | yes |
| Reverse entity order, A still controls | B 4, A 1 | 4 | 1 | yes |
| Identical designs under separate figure keys | A 1, B 4 | 1 and 4 | 1 | yes |

The baseline reports **zero skipped meshes**. The second body is already absent as a drawable instance by the time that statistic is computed. Counting missed *relationships* would have caught this. A seat, an entity, a definition and a rendered body are distinct.

[scene-gltf-level.js](../control/lib/graph/scene/scene-gltf-level.js) emits both entity definitions. [scene-gltf.js](../control/lib/graph/scene/scene-gltf.js) lets the first entity claim the rig wrapper and leaves the other as an empty transform. That is meaningful for an interchange file. [pack.mjs](../control/scripts/webgpu-geocube/pack.mjs) consumes meshes, cameras and spawn. It does not reconstruct both bodies from the entity markers. [webgpu-cast.js](../control/lib/graph/scene/webgpu-cast.js) indexes mesh performance choices by figure. Missing names in a visual page alone would be harmless. Moving B without changing the output is the decisive observation.

This result is scoped to the tested controllable → level → WebGPU path. The saved recipe still contains the two people. Other runtimes can retain them.

## Candidate core primitives

Use a primitive when independent domains must agree on the same answer. The seven authoring layers describe questions. The following smaller pieces do the work inside several layers. These are proposed responsibilities, not new data types to introduce all at once.

| Primitive | Irreducible question | Example |
| --- | --- | --- |
| Definition | What may be reused? | Body design, floor assembly, material preset |
| Participant | Which individual exists through change? | Worker B, gate leaf, dropped lamp |
| Frame | Where and relative to what? | Hand socket, parent transform, world metres, Z up |
| Extent and boundary | What occupies space, supports or separates? | Sole patch, collision hull, opening, waterline |
| Matter | What physical response is available? | Stone support, porous timber, yielding clay |
| State and field | What varies with owner, position and time? | Sole moisture, joint angle, wind, depth, light |
| Relationship | Which parties constrain or affect each other? | Holds, supports, occludes, fits through, flows into |
| Event and rule | What changed and what must follow? | A grounded step transfers moisture at a particular point and time |
| Observation | Which aspects must be expressed here? | Controller, lens, sound listener, representation, light capture and budget |

Three savings follow. A lamp is a participant with an emission rule. A footprint is a contact consequence with a receiver and lifetime. A camera is an observer that may be attached to a participant. None needs a separate version of the world. A figure is present across the entire table, including before a mesh exists.

### Where the facts belong

Proposed ownership for one crossing. The camera can watch either person. Reusing a design saves geometry without giving the walkers the same feet or wetness.

```mermaid
flowchart TD
    D[Body design] --> A[Worker A]
    D --> B[Worker B]
    A --> PA[Pose A]
    B --> PB[Pose B]
    B --> C[Step by B]
    F[Floor and water] --> C
    C --> S[Moisture on B]
    C --> M[Mark on floor]
    C --> R[Sound and ripple]
    S --> N[Next step by B]
    M --> V[Visible surfaces]
    PA --> V
    PB --> V
    L[Light sources] --> V
    O[Observer] --> V
```

## What is already connected?

This is a deliberately selected sample of relationships needed for an occupied, wet, lit threshold. The rows are equally counted for inspection, not weighted by difficulty. They are neither an inventory of every module nor a percentage of Engine completion.

- **Packed** means the named link reaches the inspected WebGPU pack or its viewer code. It does not certify pixels or full gameplay.
- **Local** means a working relationship is demonstrated in a solver, controller or specialist path. General delivery through that pack remains unproven.
- **Gap** means the stated requirement fails a probe or the inspected path lacks the link. A gap may be intentional under an earlier contract.

| Relationship under inspection | Result | Evidence and limit |
| --- | --- | --- |
| Land → dressed ground classes and river | Packed | Field probe and webgpu-terrain tests. The field carries rock, scree, soil, sand, path, undergrowth and clay. |
| Body definition → selected skin and opening pose | Packed | webgpu-skin and webgpu-cast tests, hero:idle in the two-person probe. |
| First rig owner → body placement | Packed | Moving A changes the binary instance translation. |
| Chosen pilot → spawn | Packed | Control passes to B and spawn follows B even when the body does not. |
| Terrain and explicit guest → same pack | Packed | Internal extraFigures and cast route. This is an explicit placement, with no automatic grounding claim. |
| Pose → main, sun depth and reflection passes | Packed | geocube.html makeCast, refreshShadows and reflection callbacks. Passes depend on viewer settings. |
| Material maps → surface inputs | Packed | material.mjs and the material and surface tests. Map carriage does not establish physical matter. |
| Walking observer → terrain marks | Packed | geocube.html samples grounded eye motion through soil.walk. The soil tests exercise the solver. |
| Appearance role → default matter with explicit override | Local | geocube-matter tests and the stone to concrete probe. |
| Support and bonds → structural failure | Local | shell-blocks and tree-blocks tests at physical destruction settings. |
| Adjacent upright bodies → lateral separation | Local | controllable ground-contact tests use body dimensions. |
| Wall or rack → climb, swing and clearance | Local | controllable indoor tests. |
| Support height → sole and knee response | Local | Rupa ground-contact and controllable foot-plant tests exercise the two ends separately. |
| Actor movement → persistent marks and wet transfer | Local | actors and material-memory tests, plus the crossing probe below. |
| Accepted motion → environmental wake | Local | scenery-wake tests cover real travel, landing and bounded activity. |
| Wind → plants and physical air | Local | one-wind tests and speed round trip at two heights. |
| Porosity and barrier height → shelter and water flow | Local | Rupa blocking tests cover leakage, overflow and wind. |
| Equipment or cue → action and physical consequence | Local | controllable carry and trigger tests, including a breach followed by a reaction. |
| Cube hour and palette → figure lighting | Local | cube-light and cast-light tests include ground bounce, rim and moon. |
| Hit → temporary light and feedback | Local | contact, effect-light and event-light tests. No assertion of universal WebGPU reception. |
| Shared design → independent body per person | Gap | Moving B has no effect. List order selects the visible placement. |
| Cast motion → material memory independent of observer | Gap | The traced WebGPU terrain update reads the eye. The direct actor feed below is a study intervention. |
| Relevance change → preserved physical wetness | Gap | One missed selection drops that actor's wet state in material-memory. |
| Moving figure → occlusion of static inspection lamps | Gap | webgpu-local-shadows builds static indexed depth. webgpu-page rejects cast additions to mesh-assembly. Sun shadow participation alone does not answer this. |

In this sample **8 links reach the pack or viewer, 12 work in a narrower context and 4 require a connection or policy change**. Several rows share code. The largest uncertainty is how many narrower implementations can be composed without duplicating authority.

## A walk that isolates the missing connection

A walks three metres in one second across a shallow pool and onto hard dry ground. B follows the same motion two metres to the side on dry ground. Both share the body design. Reverse their array order every step. A stationary observer stays outside the simulation. Repeat at 10 and 60 sampling intervals, then mark A airborne.

| Probe | Result |
| --- | --- |
| Rupa material memory | Four transferred wet prints at x = 1.14, 1.71, 2.28 and 2.85 m, alternating by 0.105 m either side |
| GeoCube soil given the same feet directly | Identical centres at both sampling rates |
| Dry companion, airborne run, stationary observer | Zero transferred prints in each control |

Both paths use mountStride. Matching centres tell us the sampler is already reusable. They do not independently validate a gait or prove that contact strengths, drying or actual animated soles agree. The diagnostic supplies a separate soil instance per trajectory. It does not implement the desired shared field. Production should retain a single receiving surface and separate traveller state.

A second probe moves only the controlling participant's focus, briefly, while the other walker keeps the same path. At 23 m the walker stays selected and leaves four wet prints. At 25 m it drops from the nearby set for one sample and leaves one. [actors.js](../control/lib/graph/rupa/actors.js) limits nearby contributors. [material-memory.js](../control/lib/graph/rupa/material-memory.js) deletes unselected states. This is legitimate for a cosmetic budget. If wet soles affect play, keep wetness and its expiry on the participant. Cull visible prints separately.

## Physical and rendering controls

- The same landing probe displaced the heel by about 6 mm on earth, 30 mm on sand and 71 mm on clay. Water retained a rigid bed. All four local simulations passed their own conservation checks after 60 steps. These are model outputs, not material measurements.
- A gothic stone wall inferred stone from appearance. A declared concrete override won. Repainting a previously accepted physical material should not silently change that decision.
- A 5 m/s plant wind at 2 m became about 7.18 m/s at 10 m and resolved back to 5 m/s. This is a good model for sharing one physical cause through different representations.
- A separate valley path probe packed a 233 × 246 field, one river, the existing dummy and an explicitly added low-poly visitor at [1, 2, 3] m. Both tracks arrived. The coordinate is intentionally artificial. Placement proves no support or navigation. A diagnostic trace identified the one skipped mesh as form:grass:tuft:0, a grass template. Both body draws survived. No entity table was present in scene.json.

## First implementation decision

Preserve the entity-to-definition association **before** the wrapper is claimed. Carry a stable participant ID with each placement, plus its parent frame and the source of its pose. Keep one copy of reusable geometry. Share pose samples only while the individuals really agree. Preserve separate control, contact state, equipment, timing and placement. A rig, Sand representation, graybox and culled body must be interchangeable views of that participant.

Add a report at export that reconciles expected participants with body placements or an explicit reason for absence. Invisible triggers, intentionally hidden bodies and spectators are valid. A second person disappearing without a reason is not. Verify by swapping array order, moving only B and switching control without moving the camera.

Then connect accepted movement to existing contact solvers. Give the observable event an actor, contact region, time, receiver and local point. Let the receiving surface own the impression. Retain a camera-driven fallback only when the camera intentionally represents the walker. Test a stationary camera watching a moving actor and a moving camera watching stationary actors.

Delay new lighting and doodad APIs until those tests survive a real export. Compare a moving occluder under sun and local lamps before deciding which shadow work needs to be dynamic.

## Reproduce

With dependencies installed, run from control/ on the study checkout.

```sh
node scripts/world-study-00.mjs > /tmp/world-study-00.json
node --test scripts/webgpu-geocube/*.test.mjs
# Bash, with the local Vitest installation
export SQLITE_PATH=:memory: MOJULO_SEMANTIC_INDEX_DISABLED=1
npx vitest run --maxWorkers=2 \
  lib/graph/rupa/{actors,material-memory,one-wind,ground-contact,shell-blocks,water-field,terrain-impact,contact,tree-blocks,blocking}.test.js \
  lib/graph/scene/{webgpu-cast,webgpu-skin,webgpu-local-shadows,webgpu-assembly,effect-light,event-light}.test.js \
  lib/graph/scene/channels/{scenery-wake,controllable/foot-plant}.test.js \
  lib/graph/era/{geocube-matter,geocube-laws,cube-light,wetness}.test.js
npx vitest run --maxWorkers=2 lib/graph/worlds/controllable/{indoor,trigger,ground-contact,carry}.test.js \
  lib/graph/scene/{live-light,webgpu-terrain}.test.js lib/graph/era/cast-light.test.js
```

[Study script](../control/scripts/world-study-00.mjs) · [Raw observations](world-study-00.json) · [Engine plan](Engine-4.md)

The targeted run passed 229 Vitest checks across 29 files and 34 GeoCube Node tests. The change selector found no automatic coverage for the new diagnostic. The standalone probes are therefore run separately.

The script uses in-memory SQLite, seven controllable exports and one field export. It asserts positive controls and reports current failures as observations so that fixing a failure is not itself a regression. The caller invokes the production page builder directly. No game was authored from an image, no frame rate was measured and no visual acceptance was performed in this study.
