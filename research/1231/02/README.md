# 02 · The Inventory of Faculties

[Plan](../../../docs/4.0/1231.md) · [24 areas](routes.tsv) · [23 recovery decisions](recovery.tsv) · [Receipts](receipt.json)

The first thing to recover is the connection between an authored room and the camera a player uses. The world already remembers the room. The ordinary stage exporter already draws it. The two paths disagree on what the resident can see.

## The experiment

**Pixel hypothesis.** If the World Tree can store the exact room and its light, can the resident renderer show their consequence after a save and reopen?

**3D outcome.** A paired installation created and exported the gen-7 Lantern Chamber. The CLI returned a captured standalone page. The [pin test](pin.mjs) then bound that exported recipe and a simple two-block control to Quay in separate copies of the same Harbour world. Both restored the exact manifest and digest. The control generated an initial resident frame. The stage returned `A resident greybox view is required`.

| Boundary | Working behavior | Missing or limited behavior |
| --- | --- | --- |
| Creation | [CLI and package probes](trace.py) executed geometry construction and room lighting once on creation and again on export | No shared lighting binding in either workshop trace. These calls identify a cost to measure, without establishing the saving available. |
| Storage | [Recipe snapshots](../../../world/recipe-node.mjs) retain the content and identity of both small recipes | Snapshots have a size limit. Large geometry should not be copied into every turn. |
| Turn | [The turn](../../../world/turn.mjs) carries recipe metadata into the context | Its place branch adds placed blocks only for greybox pins. The stage gets no equivalent representation. |
| View | [Sky](../../../world/sky.mjs) can derive a resident camera from placed blocks and a spatial position | [View recording](../../../world/render/view.mjs) requires a frame. Removing the error alone would not create that frame. |
| Execution | [Packaged projection](draw.mjs) rendered a Shrine three times and reported initiate, preserve and view. The crossing uses a separate CCA binding. | A CCA world-position witness and CPU pixel traversal are different queries. A generic pixel-to-world inspector for arbitrary stages remains open. |
| Player | An offline Bellwater player learned signals and saved a new HTML file. It reopened on turn 1 with 23 turns left, one gem and the learned skill. | No general browser support for every type of imported geometry follows from this scene. |

### The cost of assuming that code is in use

The [E01 census](../../1228e/census/README.md) ran on the unmodified 5521a123 tree. This audit adds per-file consumers, source links for tools and COSMOS, and selected V8 call counts. The current snapshot covers 17,267 tracked files in 387 groups, 33,949 distinct local file links, 103 registered tools, 15 Prime World operations, 20 world templates and 23 action definitions. The restricted plugin profile exposed 91 tools. The packed core contained 5,432 files, the world runtime 239 and the browser bundle 112 modules. These sets overlap.

Of 907 COSMOS values, the registry describes 867 as built, 27 partial, seven local and six absent. 873 name a source in 160 different files. All named paths resolved. The other 34 include 28 built selections without an explicit lowering path and the six absent values. The registry describes available choices. It is not an execution coverage metric.

The static scan skipped zero JS files and identified 207 unresolved local references. Of these, 192 came from files outside the three measured builds. Of the 15 from included source files, five belong to optional Mobile Suit imports with fallbacks, five resolve in the runtime package layout, four refer to generated player files and one is a fixture import stripped before evaluation. None of these 15 establishes a missing mandatory dependency. Literal imports miss generated code, injected scripts, data loads and calculated paths. A named V8 function entry may be registration or initialization. Read the specific function and its assertions before inferring use.

### What deserves preservation

* The installed agent, Studio and world tests cover edits, stale revisions, retained character identity, transfer, actions and return. D and D1 verification included Kurotani, science, measurement and comparison replay. Some tests validate preserved evidence. No fresh user or model commission is counted.
* The [actual WebGPU player and controlled reference harness](../../pcb-manifestation-01/verify.cjs) passed in local Chromium with SwiftShader. Seven comparisons matched cold reconstruction. A deliberately stale cell changed zero sampled pixels and failed the internal check. Repair restored the data invariant. A correct image can conceal a broken future turn.
* The [shader study](../../pcb-manifestation-01/transfer.cjs) matched twelve reference views across Sunwell, Kurotani, Grass, Ember, Station and Harbour. The study injects shared functions into research pages. It does not demonstrate an automatic material policy on ordinary export. See the difference between the library exports, their direct readers and the workshop trace.
* The Game Studio C17 archive was examined separately. Its 2,351 bundled core files include 2,344 exact matches, six absent paths and one changed Groundfall file. Repacking with the existing compiled actors reproduced the HTML byte for byte. Of the 43 player source modules only 14 match a tracked blob at any path. Inspect the other 29 before porting. Distinct bytes can represent equivalent code. The compiled actor views are separate data.
* The C17 joint, bridge and cycle tests ran before its original suite stopped at Ira's hand translation assertion. [A controlled replay](hands.py) held the bridge on and toggled joint reconstruction. Without it, maximum coordinate residuals were below 0.0001 mm. With it, they reached 1.537 mm on Ira and 4.646 mm on Tavi across 142,856 and 145,684 sampled vertices respectively. The specified limit was 0.001 mm. This is a failed geometric invariant. Its visibility and whether the hand contract should instead cover a smaller rigid region need investigation. No change to the source archive or tolerance.
* The archived Magic Pixel, MAX × MODULO, Virtual VRAM and Autoregression work supplies hypotheses and controls. The branch has related runtime mechanisms. Names alone do not establish transfer. The [recovery list](recovery.tsv) flags these studies separately. A private study outside the repository is not automatically included in the public build.

## 03 acceptance test

Use the exact workshop recipe above. Preserve digest checks and existing greybox behavior. First produce a resident frame without fabricating a second world or discarding the material surfaces. Then repeat with an unchanged view, turn the camera, change one lamp and save and reopen. Verify the source surface and a pixel on a receiver, compare against full stage rendering at a fixed clock, and measure the complete cost of choosing and applying the update. Keep the full rebuild path for unknown changes. Separate the decision to preserve the kit's neutral lighting from the Phase 04 choice to give an authored lamp its own cast.

## Reproduction and scope

Run `python3 -B research/1231/02/check.py` for the compact receipt. See [the reproduction instructions](REPLAY.md) for the source and browser probes. The audit changes a DOM test double and adds an assertion for the existing accessible label. Rendering code, packages, game defaults and the six-call F07C score are unchanged. Software WebGPU on Linux cannot establish Mac timing. Neither the published package nor a native chat client was updated.
