# Study 00 · Can a new author continue the work?

**Result — partial.** A fresh editor preserved every field except the requested hour and correctly identified that the two sketches lack a shared project override. The author communicated no private instructions. The evidence covers a portable source edit. Neither participant minted or rendered a level. This experiment does not establish that two spaces occupy one world.

[4.0 thesis](../cosmos-composition.md) · [Snapshots in order](signal-point.json) · [Replay](study-00.mjs)

## What the two agents saw

Both worked against [068f7a8](https://github.com/zombico/mojulo/tree/068f7a889741d042fe5455b7d701cd0589bb2a59) with read-only GitHub access and a two-minute target each. They used separate fresh contexts of the same model family, with instructions limiting file access in a shared workspace. No provider switch or process isolation was tested. This was a pilot. The editor prompt was set after the first task began, not preregistered. Use the exact prompts below for replication.

**A, no project**

> Give me a rainy coastal approach at dawn and a dry inspection room in the same style. I want to keep editing both.

The author was asked for existing Mojulo data without custom implementation or handoff notes. A found the world, weather and scene routing cards, the GeoCube manual and implementation. The result grouped two create_sketch inputs into a JSON array. The array is a transport envelope for this experiment. Submit each input separately if testing minting. No native batch project format is implied. The approach uses seed 27. The inspection room is an unfurnished research-lab shell. No authored weather indoors does not establish shelter.

**B, only A's JSON plus public repository**

> Move the outdoor scene to dusk. Keep the rain and leave the room exactly as it was. Can I change both spaces together in one place later?

B found the hour mapping in `era/geocube-hours.js` (dawn 6, dusk 19). A byte comparison of the original files showed one changed line. The archived pair preserves their parsed values with normalized formatting. B recognized that editing two entries together differs from a shared binding. Both refer to the theatre-grey preset and explicitly select gen-7. The source has no shared project override, stable room-to-path edge, common coordinates or project revision. The titles are the only indication of a common site beyond appearance. This is a limitation of the submitted result. The request did not require a connected site.

## What to keep and what to distill

Paths below are relative to [control](../../control/). Rows describe source inspection unless marked run. The author did not execute this entire pipeline.

| Responsibility | Existing owner and evidence | Decision |
| --- | --- | --- |
| Find a capability | [Scene](../../control/lib/mcp/routing-cards/scene.md) describes a place, [GeoCube](../../control/lib/mcp/routing-cards/geocube.md) a style and [weather](../../control/lib/mcp/routing-cards/weather.md) a climate. A needed more than one source. | Retain outcome-based entry points. Test one short catalyst for coordinating spaces. Derive examples from working fixtures before adding another tool. |
| Read intent | [scene-words.js](../../control/lib/graph/gameworld/scene-words.js) reuses the game vocabulary and reports unread words. Weather appears in SCENE_GIVES_WAY. | Keep the read/unread explanation as a baseline. Put creative decisions about shelter, mood and emphasis in a concept. Do not silently drop unmatched intent. |
| Decide feasibility | [cosmos.js](../../control/lib/graph/cosmos/cosmos.js) checks known facets and capability depth. [goalposts.js](../../control/lib/graph/gameworld/goalposts.js) reads progress. | Keep diagnostics, prior approvals and gaps. Try skipping unrelated game chapters for a scene edit. Neither was required for this source-only change. |
| Preserve authorship | [sketch-mint.js](../../control/lib/mcp/tools/sketch-mint.js) preserves explicit seeds. [sketches.js](../../control/lib/mcp/tools/sketches.js) describes same-ref revisions. [geocube.js](../../control/lib/graph/era/geocube.js) expands looks and domains. | Separate workflow advice from reproducible manifests. Keep IDs, seeds, overrides and versions. Derive repeated settings from a project owner where one exists. Check existing game and stage storage first. |
| Express physical intent | [environment.js](../../control/lib/graph/era/environment.js) guards local water and deformation. [weather.js](../../control/lib/graph/weather/weather.js) resolves seeded states. Both run. | Keep validation and time-dependent functions executable. A catalyst may request softer ground. It cannot decide whether the material actually changed. |
| Render and observe | [soil.mjs](../../control/scripts/webgpu-geocube/soil.mjs) samples footsteps and serializes the kit. [GeoCube viewer](../../control/scripts/webgpu-geocube/geocube.html) sends explicit rain and stop controls. Soil run without viewer. | Derive preview commands from resolved conditions. Preserve inspection of the final values. Check existing adapters before adding translation. |
| Export | [pack.mjs](../../control/scripts/webgpu-geocube/pack.mjs) prepares a viewer and assets. | Keep packaging and runtime functions. Retire any assumption that a page proves gameplay. Test that separately in Study 06. |

**Removal decision.** No production code qualifies for deletion from this pilot. The best first candidate for simplification is duplicate authoring of shared settings. The first candidate for Markdown is how to judge consistency across a threshold. The signed-off result must survive without rereading that advice.

### Candidate catalyst for the next run

> Follow a visitor from the exposed approach to the shelter. Find what the two spaces inherit and what changes at the threshold. Keep the opening, floor height and route continuous. Ask which surfaces receive rain, which receive tracked water and which must stay dry. Inspect both sides after one shared edit and one local edit. If the spaces have no connection, report it before claiming a walkable route.

Withhold this paragraph from the control group. Compare the same tasks with and without it.

## Independent replay

From the repository root run `node docs/cosmos-composition/study-00.mjs`. To check a repeat of this exact fixture, append two JSON file paths, author first. The replay expects this two-item order and is not a general semantic grader.

Ran under Node 24.24.0 against the branch modules, once on the original pair and once on the archive. No GPU or dependencies installed. The probe validates the entire parsed delta, rejects deformation without local simulation and checks cohesion with it. It manually passes a weather state to the preview and injects synthetic clay and softness through the ground callback. There is no evidence yet of natural-language tuning reaching that callback.

| Sample after one preview second | Wetness | Mark strength |
| --- | ---: | ---: |
| Rain, softness 0.5, dawn or dusk input | 0.48 | 0.24 |
| Rain, softness 1 | 0.48 | 0.48 |
| Rain, softness 0 | 0.48 | No mark |
| Downpour passed directly to soil | 0 | Not sampled |

The weather sampler starts at time zero in both snapshots. The soil probe does not simulate solar time. After 24 clear preview seconds the marks and wetness reset. These are internal values, not physical units. The preview recognizes the literal rain command. A direct downpour string bypasses that condition. The viewer has its own controls, so this negative control establishes a vocabulary mismatch at the direct call boundary, not a demonstrated renderer defect.

## Handoff to Study 01

Freeze a connected-site request and withheld edits before routing. Use one existing saved level if possible. Require the editor to discover the connection from the saved artifact alone. Change one common finish, retain one authored local exception, soften exposed ground only, switch rain to downpour, then stop it. Sample exposed soil, stone, sheltered floor and a tracked wet sole separately. Preserve a fixed route and record time units. Reject invented clock conversions. Undo, restart and replay. Confirm both the rendered views and a traversable threshold from the same saved revision.

Record tool calls, bytes of guidance, elapsed time, interventions and failed operations for both guided and Freestyle runs. This pilot did not collect comparable cost traces. Keep the existing scene-words, GeoCube, weather, material-memory and routing tests as controls. Repeat with independent providers before concluding agent parity.
