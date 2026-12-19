# 02G · What draws what?

Graphics contract after 02F. The seven responsibilities are adopted in Engine-4-PCB.json. The existing renderer remains in charge of drawing. The study adds an inspector and controlled observations. It makes no change to the 02F export.

## The missing input

A physical revision alone cannot specify a picture. North Reach's standalone clock deliberately omits the mesh, lamps, pigments, view, rig binding and optical presets. The rendering package must supply those separately. A generated reference can suggest an artistic choice. Record an accepted choice explicitly before compiling.

1. Compile a versioned drawing plan from construction, named bindings, accepted art settings and renderer capabilities. Resolve defaults and missing capabilities here. Keep it outside simulation memory.
2. Bind a particular world revision to that plan. Address records by stable entity, material and field identity. Bake static geometry, decals and contact only while their dependencies are valid. Publish poses, depth and time-varying marks separately.
3. Select a view, form LOD and light treatment. Schedule only the required passes in dependency order. A reflected view may depend on shadows. Changing the camera must leave the wet soles alone.
4. Emit an explanation of the actual choices. Include writer version, scene and asset hashes, world tick and input digest, explicit view and settings, resolved defaults, passes, active fallbacks, limits and omitted data. Verify with a locked camera, a repeat capture and a one-variable intervention.

The same explicit inputs should choose the same bindings, passes and exclusions. Exact RGB equality across adapters is a separate test. This study does not establish it.

## Connect descending interpretation to forward drawing

Keep the Island ladder's region, cue, alternative explanation, source revision, decision, owner, proposed input, test and status. A cue may have several causes. A control may affect several cues. Link a proposed edit to a graphics route only when its backend and inputs match. The ladder's light.reference interpretation was probed by varying manifest.hour. That measures a broad change in lighting, not an isolated sun-direction adjustment.

Each route needs an authoring control, producer, coordinate frame and units, packed representation, live reads, consumer, enabling conditions, fallback, dependent passes, protected facts and evidence. Distinguish available, packed, bound, executed and measured. Do not infer the later stages from the earlier ones. A black pixel cannot tell an agent which light is missing.

| Visible question | Authoritative input | Encapsulation | Consumer and consequence |
|---|---|---|---|
| Where is water? | Rupa depth in metres and grid transform | Grid geometry plus per-revision depth | tray-viewer.js lifts vertices, culls below 1 mm and computes normals |
| Why is water dark? | Liquid identity, optical preset, scene illumination | Packed look plus live material ID | streamDepth directly reads tint and roughness. Other look fields are unused by that upload |
| Why does dry concrete look damp? | Authored aggregate finish | Named material and procedural shader | participant-viewer.js changes colour, normal and roughness. Its film is visual |
| Why is there a footprint? | Contact memory and age | Live marks, last 32 sent | steps shader draws and attenuates the sole. Visual truncation cannot erase memory |
| Why is the pump worn? | Contact bake, part origin, role, frequency and pixel width | Vertex normal W, material parameters, ink texture | inspection-finish.wgsl uses cavity in paint wear and damage masks |
| Why is the aisle lit? | Lamp positions, power and blockers | Lights plus caster geometry | Local shadow maps modulate illumination. Disabling shadows retains the lights |
| Why is the floor bright? | Surface response, camera and scene | Conditional reflected view | geocube.html gates reflection on material mode, FX, receiver, camera and capabilities |
| Why did the whole frame change? | Tone and glow policy | Postprocessing shader | The tone switch also alters default glow weight |

## Measurement

Chromium software WebGPU, 640 × 368, offline, held frame. The metric is the share of a fixed sample with any 8-bit RGB channel difference greater than eight. The North Reach capture used Tray at tick 300. Every run checked all 300 serialized physical observations against the standalone sequence. Unit03A used the inspection camera with reflection disabled. Repeat runs compare independent page loads.

| Changed input | Frame | Selected region |
|---|---:|---|
| North Reach repeat | 0.003% | Tray 0% |
| reflect=0 | 4.083% | Apron 20.275% |
| localShadows=0 | 29.986% | Tray 13.025% |
| tone=0 | 3.591% | Tray 0% above threshold |
| materials=0 | 88.983% | Tray 100% |
| Unit03A repeat | 0% | Pump 0% |
| contact=0 | 22.036% | Pump 50.916% |

The regions are rectangles, not object masks. These differences overlap and cannot be added. The Island control used Three.js at revision 3b688c9. Its ten archived PNG pair measurements were recomputed. A sand tint changed 0.006% of the cliff sample, a 27 → 14 m beach edit changed 56.753%, and a 27 → 15 m edit changed 0.327%. Grid alignment is a hypothesis, not a demonstrated general rule.

## Inspector

From control, run `node scripts/graphics-trace.mjs export.html '?materials=0'` and `node --test scripts/graphics-trace.test.mjs`. This reads one standard embedded scene without executing its scripts. Source hooks are a temporary diagnostic for these two export families. A matched token alone cannot demonstrate visibility. Unknown hooks remain unresolved. The dependency list covers only the mapped routes. It is not a complete inventory of shaders.

Next, emit these records from the writer at binding time. Capture actual pass decisions at frame time. Start with one discriminating test. Change only water roughness at a fixed liquid ID, frame, illumination and view. Preserve the depth field, collision, silhouettes, contact history and other material parameters. Then change only illumination and compare both images against the same control. Reuse this contract on the next environment before generalizing it.
