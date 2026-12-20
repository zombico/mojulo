# World Study 01 · Two people, one threshold

19 December 2026 · [Engine plan](Engine-4.md) · [Baseline](World-Study-00.md) · [Scene input](../control/scripts/world-study-01.mjs)

**A participant is the individual whose state survives a change of representation, observer or controller.** Ash and Reed can look identical. They cannot share a position, a collision envelope in space or a wet sole history. Either can be observed while the other acts. The gate is a world object. It should answer the same clearance question for either of them.

## What owns what

| Owner | Persistent value | What may change independently |
| --- | --- | --- |
| Figure key | Shared design, skin and standing pose | Number of placements |
| Participant ID | Initial placement, current transform, heading, body contact and stride state | Visible draw rows and controller |
| Controller | One selected ID at a time | Which participant accepts input |
| Observer | Camera pose and lens | Who is moving and what remains visible |
| Place | Floor, walls, wet region, shutter geometry, lights and deposited marks | Gate height, occupation, mark age and shadows |

The saved entity ID is the join key. The compiler reads it **before** GLB places the first wrapper. Each primitive of a shared skin receives a contiguous instance range, one row per individual. The participant table points back to its rows. The same table drives the optional proxy. A row index is local to a pack. Never persist it as the identity. Missing or intentionally omitted rigs are reported in export stats. This change covers the standard level WebGPU path. The standalone GLB path remains separate.

The interactive profile lives in `manifest.participantWorld` version 1. Its inputs are data. It opts a controllable into the shared viewer. It requires one initial pilot, 1–12 placed figures, a flat floor group, a shared proxy group, one shutter, one wet rectangle, bounded space, blockers, named cameras and 1–4 lamps. The scene script supplies only a saved recipe. The same exporter bundles the simulation, shaders and controls.

## Relationships under test

1. **Support and obstruction.** Units are metres, Z up. A participant occupies a disk of radius 0.32 with height 1.85. The bounded walk area must fit the packed floor extent at z = 0. During each substep of at most 1/60 s, accept horizontal movement only inside that area, outside solid rectangles and at least two radii from the other centre. Resolve X then Y for sliding.
2. **One shutter.** Compute its footprint from the packed mesh group. Below body height, reject a centre closer than one radius to that footprint. Use the same lift for the instance rows, clearance and lighting. Refuse closure over either occupant, including a person without control.
3. **Contact.** Feed accepted transforms to the existing Rupa scenery actor, stride and material memory functions. Keep each body present independent of camera and control. Both the shader and sole test read the same wet rectangle. Foot contacts in water disturb silt. On exit the sole can transfer moisture for five seconds. Wet marks last nine seconds. The material memory holds up to 96 marks and the viewer shows the most recent 32.
4. **Light and form.** One standing rig and one block alternative serve both people. Only the selected representation participates in colour, sun depth and local light depth. Reuse the local shadow resources and refresh on a moving body, shutter or LOD change. Two lights require twelve cube faces plus the sun pass. Changing camera or pilot alone does not require those passes.

## Evidence

| Change | Study 00 | Study 01 |
| --- | --- | --- |
| Shared design, A at x = 1 and B at x = 4 | Only 1 packed | 1 and 4 |
| Move B to x = 6 | Page identical | 1 and 6 |
| Reverse entity order | Only 4 packed | 4 and 1, pilot A |
| Change pilot to B | Spawn moved, only A drawn | Both retained |
| Change form or camera in play | No common test | Positions and four deposited marks retained |

In the exported Sluice House, Ash started at y = −3.65 and stopped at y = 0.311 against the closed gate. The front of the packed gate was at y = 0.655. Switching control moved Reed from −3.05 to −1.58 while Ash stayed put. The shutter refused closure at Ash's y = 0.801. It closed after Ash reached 3.006 inside, with Reed outside. The camera was then inside. Nine marks remained in memory at the end of this timed run.

At fixed camera and body poses, opening the gate changed the mean RGB of a 12 × 9 apron patch at pixel (250, 172) in the 512 × 288 capture from (66, 89, 113) to (104, 117, 131). Closing returned it to (66, 89, 113). This tests a visible response in addition to depth-pass counts. It does not measure radiometric accuracy.

## Repeat

Apply the accompanying patch at the repository root on `8713dae` if using the Study 00 checkout. From `control/` with dependencies installed, use an empty scratch directory and a fresh database.

```sh
work=$(mktemp -d)
export MOJULO_HOME="$work" SQLITE_PATH="$work/engine.db" MOJULO_OUTCOMES_DIR="$work/out"
export MOJULO_SEMANTIC_INDEX_DISABLED=1
mkdir "$work/recipes"
node scripts/world-study-01.mjs "$work/recipes/threshold01.json"
node scripts/recipes.mjs --in "$work/recipes"
node scripts/mcp-stdio.mjs call export_model --json '{"ref":"threshold01","format":"webgpu","write":true}'
node scripts/world-study-00.mjs > "$work/replay.json"
npm run test:changed
node --test scripts/webgpu-geocube/*.test.mjs
```

Open the exported HTML in a WebGPU browser. W moves toward the interior regardless of view. A and D move sideways and S returns outside. C switches pilot, Space operates the shutter and L swaps both representations. Drag to look or select a named view. Try closing the gate on the person you are **not** controlling.

## Boundaries

This is a flat-floor interaction study. Support is a declared continuous plane checked against the group's overall extent. No holes, slopes, stairs, stacked floors, jumping, independent gait clips, buoyancy or flowing water are solved. The two bodies translate and rotate in one shared standing pose. The pilot ring and wet response are viewer features. Blocks are authored with the walls. Detail switching is manual. The independent state lasts within the running page. Saving a live session, autonomous NPCs, multiple simultaneous controllers and distance-based streaming remain open.

The result justifies keeping the participant table across future engine studies. It does not justify making this threshold profile mandatory for every world. The next test is an unseen reference with a held-out reverse angle under the same export path. Challenger fidelity, authoring speed and hardware frame rate remain separate measurements.
