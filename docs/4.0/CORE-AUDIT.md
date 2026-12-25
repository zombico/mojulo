# Phase 15 · Mojulo core integration audit

**Decision.** Keep Prime World as the authority for play and the 3.3 recipe library as the authority for authored assets. Connect them next through a small, versioned reference. A second world engine or another economy experiment would leave the principal application gap open.

The shared piece today is the **save**. A Studio operator and a local MCP agent can work on the same native save. The CLI can open that directory. Browser and standalone players can continue a copy and return a checkpoint. The 3.3 scene, game and export tools still resolve a different kind of reference. A raw Prime save name does not identify a 3.3 game or scene.

## Evidence and scope

| Snapshot | Role |
| --- | --- |
| [33bfcca](https://github.com/zombico/mojulo/commit/33bfcca60649096c29784ab57d3e294a92470556) | Main at audit time. Its control package declares mojulo 3.3.0. This is a source baseline, not a claim about a deployed npm installation. |
| [3b5bb47](https://github.com/zombico/mojulo/commit/3b5bb47c0289d0801961b697beaaa907b059bd83) | 1224-consolidated, including changes to the application since main |
| [bf7d8fa](https://github.com/zombico/mojulo/commit/bf7d8fa5cf0abeb99cd6e6dccd87b8f6213b6cfa) | Phase 14 and the direct base for Phase 15 |

[1224 to Phase 14](https://github.com/zombico/mojulo/compare/3b5bb47c0289d0801961b697beaaa907b059bd83...bf7d8fa5cf0abeb99cd6e6dccd87b8f6213b6cfa) spans 19 commits and 86 files. There were 73 additions and 13 modifications. The footprint is 61 files in world, 16 in control, six in packages, two in docs and river.mjs. The control edits concern entry, routing, workers, permissions and tool discovery. No file in control/lib/graph changed in that range.

The [baseline manifest](phase-15-baselines.json) records the complete 86-path delta and 32 selected paths with blob IDs in table order. Null means the path was unavailable at that revision. The broader main comparison spans 794 commits and its connector listing stopped at 300 paths. The audit uses targeted comparisons for that range. It does not infer a percentage of the whole repository from that listing.

Of the 17 sampled creative data, graph and tool files outside the shell and MCP registry, all 17 were identical from 1224 to Phase 14. Ten had changed between main and 1224. For example, the world resolver and GLB emitter had evolved before Phase 01. The 3.3 version string alone cannot identify their implementation. See the [3.3 architecture map](../architecture-map.md) and [1224 inventory](../../research/1224-consolidated/README.md).

## What executes

“Shared” means a real call or common persisted state. “Bounded” means the runtime implements a narrower version. “Separate” means no adapter was found in the examined runtime, worker, packaged player or listed authoring entry points. Research tests alone establish no runtime connection.

| Area | Status and evidence | Remaining boundary |
| --- | --- | --- |
| Constitution, actions and return | Shared. [turn](../../world/turn.mjs) owns transitions. [store](../../world/store.mjs) and [browser runtime](../../world/browser/runtime.mjs) use it. [restore](../../world/restore.mjs) validates checkpoints. | Transfer is a fork. There is no live synchronization or merge of divergent saves. |
| INDRA and Bifrost | Shared. [INDRA](../../world/indra.mjs) indexes law readers. [Bifrost](../../world/bifrost.mjs) refreshes affected gates. | The projection is session-local. Opening a worker rebuilds it. Economic replay and rendering are not covered by an incremental gate count. |
| Bellwater | Bounded. [resident.py](../../world/resident.py) calls the Python runtime and Stand. The browser uses [bell.mjs](../../world/browser/bell.mjs) and built geometry. | A regional adapter and selected behavior, not all Bellwater studies or arbitrary project imports. |
| CASCADE, PCB and Violet | Bounded. The turn uses the PCB 04 machine, PCB 01 site evaluator, CASCADE start settlement and Violet rules. | The site and trace are bundled and tide is fixed at 3 for the channel. PCB 02 escape installation, the editor and arbitrary saved settlements do not become resident commands. |
| RIVER | Shared. [Rules](../../world/river-rules.mjs) use control/lib/world/contracts.js. Native [RIVER](../../river.mjs) uses session-memory.js. Browser state carries public desk values. | A bounded desk protocol. The native store is separate from the 3.3 sketch database. |
| Other control world modules | Separate. Clocks, contact, compute, concurrent, partitions and workgroups exist in the consolidation. Neither the installed runtime allowlist nor the embedded graph includes these six modules. | The runtime has its own time and execution paths. The presence of WGSL helpers does not establish GPU execution. |
| Earth, Sky and depiction | Bounded. [Earth](../../world/earth.mjs) projects local facts and gated exits. [Sky](../../world/sky.mjs) selects a view. The scene feeds CPU pixels, native SVG and browser canvas. | An inventory object has no automatic 3.3 mesh, transform, contact shape or GLB export. Economic history appears in the inspector. |
| Time, evidence and attention | Shared. [Time](../../world/time.mjs), [SATI](../../world/sati.mjs) and [attention](../../world/attention.mjs) govern availability, observed distinctions, handoffs and priced choices. | One-step proposals and authored priors. An inhabitant perspective is not a security boundary. |
| Humanji, Rupa and Stand | Bounded. [Humanji](../../world/humanji.mjs) projects reach and strike. [Stand](../../world/stand.mjs) checks hands, skill and distance. | No general transfer of 3.3 character rigs, locomotion controllers, garments or motion timelines. |
| COSMOS, TAO, SPIN and products | Bounded. [Commons](../../world/cosmos.mjs) and [production](../../world/production.mjs) replay work, training and finite ancestry. | One local commons, fixed laws and finite turns. The research vocabulary does not imply every experimental host is installed. |
| Research replays | Separate. [Research checks](check.mjs) also run authority, clock, gravity, graphics and game-payload evidence. | Passing a replay does not expose that planner, renderer or game rail to a save. |

## Where 3.3 meets the runtime

| Path | What works | Missing connection |
| --- | --- | --- |
| [Workshop Home](../../control/components/WorkshopHome.jsx) → [Prime route](../../control/app/prime-world/route.js) | Source checkout with Node 24, local operator checks, inspection, edits and play | The installed world library alone does not deploy the Next.js page. Source availability depends on the checkout and control working directory. |
| [prime_world](../../control/lib/mcp/tools/prime-world.js) → [worker](../../control/lib/prime-world/agent.mjs) | Direct and game-pack calls, source or installed library. Studio and MCP share a root when SQLITE_PATH resolves identically. | Restricted local operator. Other game tools do not automatically accept Prime save names. |
| [Sketch repository](../../control/lib/db/repositories/sketches.js) → [compose_world](../../control/lib/mcp/tools/compose-world.js) | 3.3 resolves stored manifest_json and recipe references. | Prime constitution has no typed recipe revision reference. |
| [World registry](../../control/lib/graph/worlds/world-kinds.js), [scene](../../control/lib/graph/worlds/world-scene.js), [Three](../../control/lib/graph/scene/scene-three.js) and [GLB](../../control/lib/graph/scene/scene-gltf.js) | Existing geometry and export dispatch are available on the creative side. | No general Earth-to-scene binding or portable dependency closure for recipe assets. |
| [Game creation](../../control/lib/mcp/tools/create-game.js), [controllers](../../control/lib/graph/worlds/controllable/compose.js), [game export](../../control/lib/mcp/tools/export-game.js) | 3.3 game manifests, gameplay builders and game exports | No common action clock, imported level, collision result or bidirectional progress contract. |
| [Motion](../../control/lib/mcp/tools/motion.js), [voice](../../control/lib/mcp/tools/voice.js), music and film | Existing creative disciplines are still available to 3.3 authors. | No event binding from a Prime turn to those timelines was identified. |

### Count the representations by purpose

1. A 3.3 **recipe** is a sketches row keyed by ref with a manifest kind and parameters. It regenerates a creative artifact.
2. A **research settlement** is an editor project with a revision and external extensions. A bundled example supplies Violet inputs.
3. A **constitution** declares regions, inhabitants, laws and optional systems. A definition-only export omits play history.
4. A **native save** stores authored revision and ongoing play in delta.sqlite and regional stores. The operator bridge uses SQLITE_PATH plus the .prime-world suffix and save name.
5. A **portable checkpoint** carries the public state as mojulo-local-1. HTML wraps it with trusted runtime code. The browser persists a local copy. Import creates a new native save and checks replay consistency.

The last two encode one logical play state. Earth, Sky, SVG, pixels and cached dependency indexes are derived views. They should never become extra authorities.

## What Phase 15 changed

The [catalogue](../../control/lib/world/catalogue.mjs) owns ten template names and sixteen public action signatures. The [factories](../../world/templates.mjs) always return independent definitions. Studio and the browser build use the same options. The CLI and both native and browser action validators use the same fields. MCP exposes the same names. Internal work and instruction remain private transitions. Existing factory exports remain available. Studio now includes Prime, labels the create operation accurately and rejects unknown templates instead of silently creating Harbour.

The public library and CLI default to Prime. Studio, the browser picker and MCP default to Harbour. These defaults remain intentional. Prime starts as visitor. Inheritance starts as Bea. The other eight start as Iva. A common catalogue does not imply all features are enabled in each template.

[Core replay](../../world/core.test.mjs) combines clock, evidence, attention, embodiment and finite production in one save. Bea first lacks a second hand. Iva leaves a batch and departs through an author edit. Bea observes Dawn, changes body, refines the batch and supplies Ren. Day arrives. Her acquired distinction still authorizes the crossing after browser-to-SQLite return. The test uses a persistent belief law, not an assertion that the current phase is Dawn.

## Reproduce and interpret the checks

Run from the repository root with Node 24, npm and Python 3.12.

- `node world/audit.mjs` emits JSON. It packs and installs offline, validates every template and MCP action field, builds the browser module graph and opens all ten agent-created saves with the CLI and Studio worker. The installed-agent probe copies the actual worker and catalogue into an isolated package layout. It does not install the full control app.
- `node world/audit.mjs --history` also verifies the pinned blob IDs, ancestry and complete Phase 14 delta. Fetch all three commits first in a Git checkout.
- `node world/verify.mjs --pcb` runs the runtime, host, distribution, handoff and catalogue checks plus both PCB studies. Add `--control` for the real MCP suite with control dependencies installed. The consolidated research entry point calls this expanded tier.
- The 3.3 checkout also has `npm run test:changed` and `npm run test:critical` under control. Keep these release checks separate from runtime verification.

The audit used GitHub comparisons and a focused source reconstruction. 164 local files were matched to the Phase 14 blob IDs before editing. The generated browser graph contained 39 modules. The earlier After-Iva HTML imported in the new offline package and produced Bea's second-generation batch. PCB 01 passed 180 route checks. PCB 02 reproduced 104 decisions with 46 leaving, 31 staying and 27 without escape. Both are research controls.

The full Git history was unavailable locally. The Git-only mode remains unrun. Browser tests exercised the actual player code under DOM and VM adapters. The MCP dispatch test isolated Prime and pack registration with unrelated service stubs. The partial checkout lacks the changed-test script and Vitest. Neither the full control test tiers, whole research suite, live Next build nor a human visual review is certified here.

## Priorities for the next integration

1. **Phase 16, reference contract.** Attach one existing 3.3 recipe to one place by ref, kind and pinned content digest. Let the recipe own geometry and the save own state. Resolve through the existing repository. Reject missing or changed content explicitly. Preserve unknown optional fields and accept existing unbound worlds. Never write play history into the recipe.
2. **Phase 17, Studio.** Select the recipe in the existing editor, inspect its revision and preview the bound place. Keep role checks and save conflict checks. Start with a read-only preview.
3. **Spatial and rendering work.** Define coordinates, units, collision ownership and camera mapping. Compare a single path through the same place in both views. Current limits include 24 turns, one instance per specialist region, discrete links and CPU depiction.
4. **Portability and gameplay.** Export only the required permitted assets, disconnect the source library, play and return. Verify unchanged recipe bytes, stable asset identity and identical consequences. Then expand to controllers, animation, sound and game rails.

The first acceptance test is a harbour recipe bound to a Prime place. A creator should be able to move a lamp through the existing recipe editor, explicitly accept the new revision, and return to the same resident, evidence and turn. The original recipe and an older portable save must remain reproducible.
