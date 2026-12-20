# How much of Earth already exists?

19 December 2026 · [Engine plan](Engine-4.md) · [PCB revision 02](Engine-4-PCB.json) · Code baseline f1a48a5

**Keep the solvers. Make the same physical change legible to every affected system.** The strongest existing evidence is a steel post in [ground-grid.test.js](../control/lib/graph/rupa/ground-grid.test.js). An impact digs the soil beside the post. The footing drops and the post comes down to its new support. There is already a relationship from terrain to construction. The question for 4.0 is whether an arbitrary sculpted bank can supply the same change in support without being rebuilt as a special case.

## Authority

| Decision | Sky | Earth · world coprocessor | Graphics |
|---|---|---|---|
| Gorge | Starting form, material regions, bedding hypotheses, route intent | Water, loss, mass transfer, changed collision, violations | Shape at visual LOD, wetness and turbidity on screen |
| Bridge | Span, supports, construction, authored damage | Loads, bond failure, falling pieces, remaining support | Surface wear, visible gaps, dust and detail |
| Person | Body design, placement and intended action | Identity, occupancy, contact, carried state, effects on surroundings | Pose representation, clothing detail and shadows |
| Lamp | Placement, physical source specification and intended look | Energy supplied to matter if a model is bound | Radiance, shadows and exposure |

Sky supplies initial conditions or an explicit edit. The same shape may originate as sculpture or as a physical consequence. Preserve the cause. An immutable observation can feed a renderer or a preservation check. Report violations with object ID, location and tick before anyone decides to repair them. This is the accepted ownership contract. The three paths below implement different subsets.

## Three paths through today's code

1. **Controllable worlds.** Opting into physical destruction brings together ground, water, blocks, tools, heat and wind. [Rupa](../control/lib/graph/rupa/index.js) exposes physics built from [the controllable runtime](../control/lib/graph/worlds/controllable/rupa.js). A headless audit and a running world can therefore use the same block law.
2. **Standard WebGPU participant path.** [Packing](../control/lib/graph/scene/participant-world.js) derives constraints from named groups. The [clock](../control/lib/graph/scene/world-clock.js) strips drawing addresses and liquid looks. Each step updates the tray and panels, clearance, motion and contact memory. The [viewer](../control/lib/graph/scene/participant-viewer.js) binds a revision. The tray uses selected Rupa functions. A working tray does not imply that every controllable-world behaviour is in this export.
3. **Sky gorge.** [G01](Earth-G01.md) and [G02](Earth-G02.md) replay a separate Y-up mesh. [The river experiment](../control/scripts/earth-g02/river.mjs) extracts advanceLiquid from source and adds local work, suspended transport and settling rules. [The viewer builder](../control/scripts/earth-g02/build.mjs) applies results to the geometry and triangle index. This demonstrates transfer of a kernel across environments. It is an offline study with a standalone WebGPU translation.

## Relationship inventory

Paths below are relative to control/lib/graph. Each row states the strongest observed scope. A tested function, a runtime connection and an exported behaviour are different claims.

| Relationship | Evidence and scope | Missing connection or limit |
|---|---|---|
| Material → response | rupa/matter.js supplies 36 material records including five soils and eight liquids. Block mass, fracture, thermal and flow properties have consumers. | No calibrated limestone entry. A material name alone cannot specify layer thickness, joints or contact history. |
| Appearance → initial material | rupa/look-matter.js can infer matter from a role, tile or architectural word. | Record the resolved choice, assumptions and overrides at authoring. A later style edit must leave physical assignments intact. |
| Force → changed shape | worlds/controllable/rupa.test.js exercises body impacts, damage, retained dents, cutting and felling. | A cut in a block has a representation there. A general change to an arbitrary authored triangle surface needs explicit mapping. |
| Support → collapse | rupa/shell-blocks.js builds courses and footings. loadAudit and loadPass check loose, crushed and spanning blocks. rupa/ground-grid.test.js exercises the moving footing. | A facet that has receded does not yet identify its remaining load-bearing section or fracture planes. |
| Excavation → terrain → water | rupa/ground.js, ground-grid.js and water.test.js cover craters, slumping, digging, swell, flooded excavations, river boundaries and breached levees. | One height per location cannot encode a shelf over a cavity. Ground volume accounting and G02 sediment accounting are separate. |
| Liquid → motion and pressure | rupa/fluid.js handles ground flow, barriers, vessels, pipes and jets. rupa/media.test.js covers buoyancy and drag. | A tank, a grid and a sculpted channel require an explicit transfer of volume and momentum to share a boundary. |
| Wind → several recipients | rupa/one-wind.test.js and tree-blocks.test.js link plant profiles, weather, wind loads and tree failure. | Sharing wind parameters establishes common forcing. It does not establish that every moving obstacle changes downstream airflow. |
| Heat → material change | worlds/controllable/rupa.test.js covers melting, weakening, ignition and combustion. | North Reach 02O is separate uncommitted work. The pushed clock through 02N has no common thermal store with the gorge. |
| Participant ↔ world | scene/participants.test.js and world-clock.test.js cover identity, other bodies, supports, pilot changes, gates, failed panels and wet tracks. | packWalk expects prescribed floor, gate, pool and body envelopes. It cannot ingest an arbitrary Sky surface as support directly. |
| Water → floor → sole → next contact | rupa/apron.js, retention.js and material-memory.js carry wetness after draining. Footfalls disturb liquid. | Storage capacities are supplied. A timed wet sole and a mark are evidence of memory, not a conserved transfer of water between every surface. |
| Physical event → depiction | rupa/contact-feedback.js and loose-debris.js produce sensory responses. scene/webgpu-depiction.test.js covers the seven drawing responsibilities. | A visible chip is not automatically persistent mass, collision or sediment. Count it once if it enters the world. |
| History → observer | scene/world-clock.js can run without graphics, and read() detaches an observation. The new earth-pcb.test.js compares three checkpoints after changing only liquid appearance, then removes the load. | A detached observation omits internal state for continuation. Restoring an arbitrary revision or migrating state through remeshing needs a separate contract. |

## What the gorge changed

G02 made the distinction between an available law and a working relationship measurable. Static wetting and flow without the new work rule removed zero rock. Reversing the current moved the loss centroid from 7.57 to 60.28 m. Shifting the grid half a cell changed the primary estimated volume by about 84%. The bank footprint stays fixed during flow, while the bed rises. Bank collision changes in the endpoint viewer. Four local slope reversals do not establish structural fracture. Preserve the direction result and treat failure sites as hypotheses.

## Recommended next proof · one support, two causes

Start from the existing footing test. Give a Sky-authored ledge a stable material region, an explicit support patch and a participant on top. Use the same units, basis and support query for both trials. First remove support by excavation. Then supply an equivalent loss of bearing area through a controlled surface edit. Hold residual strength and load constant. Verify that the same remaining support gives the same load decision regardless of the event name. Include an intact control and a changed-strength control.

Check support, participant clearance, collision and material inventory at the same tick with graphics absent, attached late and at two levels of detail. Repainting alone must leave the observations equal. If the representation cannot express a loss of support, report the missing binding. Only after that comparison should a grid-converged river drive the same interface. This avoids calibrating structural failure against a numerical artifact.

The minimum shared facts are stable region and participant IDs, coordinates with units and basis, initial and current geometry, substance and section, contact or support links, persistent stores with units, and ticked changes with cause and destination. Begin with these facts for one support. Defer a general framework until a second environment needs it.

## Verification

The standard Vitest tier passed 336 tests across 43 files in an isolated checkout of the published runtime. The two new PCB checks passed separately. Scope includes the Rupa directory, both controllable Rupa suites and the seven scene suites listed below. The separate city-ring end-to-end tier and unrelated repository suites were outside this review. G02 also regenerated all 14 expected data files and matched its supplied WebGPU viewer byte for byte. This measures tested behaviours, not a percentage of the future engine.

Reproduce from control with Bash and installed dependencies.

```sh
npx vitest run lib/graph/rupa/*.test.js lib/graph/worlds/controllable/rupa*.test.js lib/graph/scene/{participants,world-clock,earth-study,webgpu-depiction,webgpu-adaptive,webgpu-axes,webgpu-roles,earth-pcb}.test.js --maxWorkers=1
```
