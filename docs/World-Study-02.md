# World Study 02 A/B · North Reach, Unit 02

19 December 2026 · Engine · [Method for the author](World-Study-02-method.md) · [Read-only probes](../control/scripts/world-study-02.mjs)

**The first design decision is where the worker can go.** A wet service lane passes under a moving shutter and continues beside a turbine. A second route climbs to an upper door above the same ground. At one horizontal position a person may be on the apron or on the landing. This is the smallest part of the reference that the previous study cannot express.

**Update.** [North Reach](World-Study-02C.md) continues with rule development. The comparison below is historical. The probe table applies to b70f62d. On the new working tree the same diagnostic reports initial gate displacement following the edited initialGap. Use the separate paired-page test for the stair and deck.

## 02A · Reading the references

The images are generated targets. The approach was conditioned on the exterior. A further reverse angle was generated from both and is reserved for a fresh evaluator. These are independent projections with artistic inconsistencies. Judge relationships and view-dependent appearance. Do not score them as surveyed geometry.

| Observable in the two input views | Inference or chosen working value | How to challenge it |
| --- | --- | --- |
| Worker in the doorway, yellow barrier at waist level | 1.75 m worker, 1.85 m clearance envelope, 0.32 m radius from Study 01 | Compare headroom while crossing |
| Looking inward, turbine and sea on left, stair and pipe pair on right | Set sill centre at (0,0,0), +Y inward, +Z up, +X towards pipes | Keep the same coordinates for every view |
| In the 1672 × 941 approach image the clear opening spans approximately x 310–1360 and y 230–765 | Width to clear height about 1.96. With 1.60 m eye and horizon around y 495, estimated height is 1.60 × 535 / (765 − 495) ≈ 3.17 m. Choose 6.3 m wide with 3.2 m gap | Assumes near-level camera and rectilinear projection. Vary horizon ±25 pixels for roughly 2.9–3.5 m |
| Shutter covers about 30% of the frame opening outside and 21% near | Choose a 4.2 m full opening and one 3.2 m initial gap. Centre the upper landing near z 5 m | A single movable bottom edge must control clearance, visible slats and shadow |
| Apron gloss continues into the hall. Long light streaks cross slab joints | Distinguish damp finish from the shallow contact strip. Choose a thin crossing spanning the lane | Move only the strip. Wet sole transfer must move with it. General gloss may stay |
| Two red lines disappear into elbows, with bolted joints and supports | Sweep two paths from shared anchors. Space supports and flanges along them | Moving the wall must carry the brackets and elbows |
| The blue-green volute and crane are visible through the door | Keep an offset curved housing, raised foundation, guard and overhead hook. Use repeated structure for hall depth | Check the turbine still reads without bolts, grime or bloom |

The worker is deeper than the sill in the near image. Dividing the width directly by the worker's pixel height overestimates the span. The preliminary dimensions are hypotheses for review, withheld from both authors.

## 02B · What the engine can carry

Run `node scripts/world-study-02.mjs` from control at the Study 01 base with the new script. It perturbs a clone of the Sluice House manifest, invokes webgpuPage, reads the actual pack and exercises its participant runtime in memory. It neither draws North Reach nor changes the engine. The test selector had no automatic coverage of this diagnostic. The direct run supplies the evidence.

| Demand | Observation on b70f62d | Consequence |
| --- | --- | --- |
| Walking and wet contact | The same trajectory yielded two silt and two wet records, then zero when the pool moved aside. Closed stop y 0.311, open crossing y 2.761 in both trials | Reuse Rupa material memory. Stride and stamp rules are explicit. This does not demonstrate spontaneous footprint formation |
| Shutter ajar at spawn | An exploratory initialGap input was ignored. Raising the closed mesh by 3 m was rejected | Keep the closed bind position. Expose initial displacement through the existing motion owner if this persists |
| Vertical support | A plane at z 5 over the path exports. Crossing still ends at z 0. A z 5 participant is rejected | Preserve lower and upper support independently. Neither a painted stair nor a single highest-surface sample can do this |
| Water height | An exploratory waterLevel input produced the same pool and marks. participant-world.js fixes the pool top at 0.035 m | Raising a coloured plane alone would leave contact wrong. Measure this separately from dampness |
| Wet highlights | No material in this pack meets the viewer's stage:floor: and version predicate for a reflected floor. The participant shader changes colour, normal and roughness | Real reflected fixture bands remain an open issue. This does not rule out other renderer routes |
| Many practical lights | Four lamps packed. Five rejected. Dynamic point shadows require six depth faces per source | Prioritise sources whose occlusion the worker can change. Record which remaining fixtures are appearance only |
| 03A machinery with a live worker | The page guard rejects participantWorld on mesh-assembly before geometry validation. The exporter branches between bakeAssembly and bakeLevel | The standard writer is shared. The two input paths do not yet compose directly. Test procedural shell and machine parts in the controllable path before considering a bridge |

Source anchors under control include lib/graph/scene/{webgpu-page,webgpu-assembly,participant-world,participant-viewer,webgpu-local-shadows}.js, lib/graph/rupa/material-memory.js and scripts/webgpu-geocube/geocube.html. Scope is this version of the participant export. Other Mojulo solvers have different capabilities.

## Original comparison plan · deferred

Freeze Study 01 for the comparison. Give both authors the same brief, reference pair, code, hardware, time and tool budget. Only B gets the method. Keep this audit, suggested measurements, reverse frame and later edit away from both. Score the first playable results before changing any shared code. A common export failure identifies an engine limitation. A difference in the two builds is a lead for replication, with a single pair insufficient for a general speed claim.

The next engineering candidate is a support reference on the participant, retained until a reachable transition. Require a walk beneath the landing, ascent to the same XY above it, descent and an uninterrupted wet contact history under camera and form swaps. Keep any future change independent of how the treads are drawn.
