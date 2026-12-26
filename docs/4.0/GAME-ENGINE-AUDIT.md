# Phase 23 · Game engine and Studio reconciliation

**Reuse the controllable engine already on Phase 22. Keep Prime responsible for lasting changes.** Both systems can use the harbour geometry. They disagree on contact and on who may move a crate. The first integration should give Studio a playable session that sends proposed movements and actions through the same checks as a saved turn.

## What changed since Phase 15

The [earlier audit](CORE-AUDIT.md) describes a historical baseline. Its missing recipe reference, Studio entry from the library and greybox rendering gaps have narrowed. Phases 16–22 added revision pins, editor and preview, spatial checks, resident views, handling, joint effort and a helper's decision. [The seven commits](https://github.com/zombico/mojulo/compare/e124e0b643257273b6b828588bbf9bae9f85e03d...cf6966c8f101eebbc55b3a1b73dfb6ad46e0f837) touch 68 paths. The playable game shell still opens a different kind of project.

| Source snapshot | Use |
| --- | --- |
| [main 33bfcca](https://github.com/zombico/mojulo/commit/33bfcca60649096c29784ab57d3e294a92470556) | 3.3.0 application source. No deployed installation was sampled. |
| [1224-consolidated 3b5bb47](https://github.com/zombico/mojulo/commit/3b5bb47c0289d0801961b697beaaa907b059bd83) | Application and research inherited before the runtime series |
| [Phase 22 cf6966c](https://github.com/zombico/mojulo/commit/cf6966c8f101eebbc55b3a1b73dfb6ad46e0f837) | Direct parent of this audit. 27 commits and 124 changed paths since 1224, 35 in control. Only greybox-scene.js changed under control/lib/graph in that interval. |

The [manifest](phase-23-baselines.json) lists the Phase 15 delta and Git blob IDs for 34 selected application paths. From main to 1224, 11 changed and live-pads.js was absent at its current path on main. From 1224 to Phase 22, only page.jsx, WorkshopHome.jsx and greybox-scene.js changed in that sample. The controller core, walk rules, channel, world resolver, Three emitter and game tools already had changes before Phase 01. Copying them from main would discard those changes. The sample measures file identity only.

## One crate, two answers

Run from the source root on Node 24 with the Prime Python prerequisites.

```sh
node world/game-audit.mjs
node world/game-audit.mjs --history
node world/verify.mjs
```

The [probe](../../world/game-audit.mjs) runs the live composition and evaluates the emitted engine in a Node VM with heave and clock enabled. History mode also loads the pinned main greybox, core, basic rules and heave blobs from Git. Use a checkout with those objects. These are trusted repository modules. The test constructs a walker from Iva's saved feet, radius and height. Its flat-deck fixture supplies forward input for 60 steps at 1/60 second and speed 2 m/s. It does not instantiate the page, a rig or a renderer.

| Probe | Observed result | Consequence for integration |
| --- | --- | --- |
| Load the reciprocal recipe | Main rejects extra block keys. Projecting at, size, turn and tone works. Phase 22 accepts paint, massKg and movable. | Preserve the full pinned recipe. A compatibility projection is lossy. |
| Approach block 8 at 15° | All three walkers stop at Y = −0.912 m. Prime accepts a straight move from −1 to −0.88 m and blocks the crossing. | A turned box's axis-aligned bounds and the [oriented swept body](../../world/spatial.mjs) differ. Use one authoritative sweep for committed movement and prediction. |
| Ask while Ren is on duty and then thirsty | Prime records duty then need and rejects a lone slide. When the audit explicitly maps the same bounds to a heave piece, all three engines lift it on one act edge. Prime's checkpoint is unchanged. | This is an unsafe **hypothetical mapping**. No such bypass was found in the Studio. Keep the [heave](../../control/lib/graph/worlds/controllable/heave.js) target and presentation separate from authorization. |
| Meet the need, ask again, push and reopen | Ren accepts. Block 8 moves to [0.85, 0, 0] and squares up. All walkers reach [0, 1, 0] from [0, −1, 0]. Prime reaches Tower after reopening. | Rebuild colliders from the saved placement overlay. Reloading the original recipe alone would close the crossing again. |
| Slow time to one quarter | Live and emitted tempo record 1 real second and 0.25 simulated seconds. | Neither clock defines a Prime turn. [Turn](../../world/turn.mjs) starts with 24 gas and gates ordinary actions by tick. Charging every frame would exhaust that budget in 0.4 seconds at 60 Hz. |

The mismatches are characterization tests. Revisit those assertions when a shared solver or authorization adapter replaces the explicit test mapping. The two successful walks prove only this path on a level deck.

## Application map

The table distinguishes executed checks from source traces. A source trace identifies a connection point without certifying its behavior in a running application.

| Area | Reuse and evidence | Remaining work |
| --- | --- | --- |
| Studio library and editor | Source trace through [creator](../../control/app/prime-world/creator.mjs), [editor](../../control/app/prime-world/creator-ui.mjs) and [recipes](../../world/recipes.mjs). Save to library, preview, then accept a revision. Focused tests exercise pins and history. | Keep draft, library version and accepted digest distinct. Exercise the full Next.js editor with concurrent edits and a live Play session. |
| Studio Play | [Workshop Home](../../control/components/WorkshopHome.jsx) opens the local [Prime route](../../control/app/prime-world/route.js). HTTP and DOM-adapter tests exercise actions and return. | The eyes route emits a fixed capture. Add Play, pause, exit and resume tied to the active save. Preserve operator, revision and tick checks. |
| Depiction and assets | [Resident scene](../../world/eyes.mjs) uses the 3.3 greybox faces and selected camera. Offline perspective and the Studio capture share scene data. [World resolver](../../control/lib/graph/worlds/world-scene.js) handles richer authored worlds. | Resident projection deliberately omits entities, scripts, figures and walk controls. Build a trusted projection for resolved models, material, sound, light and collision data. A previewable model alone supplies no footing. |
| Real-time engine | [Composition](../../control/lib/graph/worlds/controllable/compose.js) registers 20 base builders and 61 optional keys. Live and emitted walk and tempo exercised. | Add bounded stepping, pause, reconciliation and replay. A mutable entity graph belongs to one session. Avoid saving it as a second world. |
| Devices and cameras | [Controllable channel](../../control/lib/graph/scene/channels/controllable/index.js) polls inputs, passes them to stepWorld and updates camera and bodies. [Pad polling](../../control/lib/graph/controls/live-pads.js) considers the hosting shell. Source trace. | Send normalized intent, consume action edges once, clear held inputs on blur and disconnect. Verify keyboard, pointer and physical controller inside Studio. |
| Character | [Rig baking](../../control/lib/graph/figures/rig-bake.js), [motion](../../control/lib/graph/worlds/motion-vocabulary.js) and [gait](../../control/lib/graph/worlds/controllable/gait.js) are reusable candidates. [Stand](../../world/stand.mjs) already checks faculties. | Bind resident identity to rig, pose, contact and eye height. Ren's temporary deckhand geometry is a view aid. Verify a body change affects both animation and reach. |
| Physics, combat and AI | [Rupa](../../control/lib/graph/worlds/controllable/rupa.js), [mind](../../control/lib/graph/worlds/controllable/mind.js), platform, frame and combat builders exist in the composition. [Agency](../../world/agency.mjs) owns requests and gas. | Choose one writer for each effect. Test collision, drop, damage, resource costs and AI decisions separately. Builder registration alone establishes no connection to a resident. |
| Game Designer | [create_game](../../control/lib/mcp/tools/create-game.js) uses [resolveGame](../../control/lib/graph/game/game-resolve.js) and [promotion audit](../../control/lib/graph/game/game-audit.js). The [game route](../../control/app/api/sketches/%5Bref%5D/game/route.js) resolves a sketch into a shell. Source trace. | A Prime save name cannot satisfy the level contract. Bind a project and level reference to a versioned world and entry, then validate results against committed events. |
| Saves and distribution | [Level messages](../../control/lib/graph/game/level-contract.js) carry outcomes and numeric save variables. [export_game](../../control/lib/mcp/tools/export-game.js) materializes shell and levels. Prime [restore](../../world/restore.mjs) checks a portable checkpoint. Studio → offline → Studio tested on Prime. | Preserve project identity, asset revisions, checkpoint and progress together. Define conflict behavior on return. A portable Prime HTML does not exercise the full game export. |

## Recommended sequence and acceptance gates

1. **24 · Real-time session.** Open a saved Quay in Studio. Drive it with recorded input first. Sample fixed steps, coalesce movement into validated segments and keep frame time separate from Sun, Moon and gas. Pause, repeat at 30/60/120 display Hz and reopen. Require equal accepted history, position and cost. Reject stale writes after a recipe change. Prove the rotated-corner and refusal cases above.
2. **25 · Controls.** Play the same route with keyboard and mouse and a gamepad. Unplug, switch focus and resume without a stuck move or duplicate push.
3. **26 · Bodies.** Pilot rigged Iva with first-person and follow views. Exchange bodies and verify visible hands, eye position, gait and legal reach agree.
4. **27 · Authored environments.** Resolve a detailed harbour with models and lighting. Edit one obstruction in Studio and verify matching visibility, collision and return.
5. **28 · Gameplay and physics.** Require consent and effort on the joint push. Stress the same session with Mech Battle Kai boost and landing, then Grande Trash Panda fence traversal and carrying. Keep a side-view Galaxy Boy dash-jump as a camera and timing check. The [payload ledger](../../research/1223-game-payload/COVERAGE.md) separates rail evidence from complete games and identifies Panda as a separate target.
6. **29 · Game Designer.** Create a game that enters this save, completes a level once and resumes after editing. Replaying an outcome must never duplicate inventory or rewards.
7. **30 · Distribution.** Export, play offline, return the checkpoint to Studio and compare history, assets and project progress. Detect divergent revisions before accepting either copy.

**Verification boundary.** Phase 23 changes documentation and checks only. All 22 existing focused checks and the new comparison passed individually. Historical execution used the four pinned source blobs in a local Git object store. The partial checkout lacks the full control dependency tree and Git history. The creator and agent suites, changed and critical control tiers, live Next.js rendering, controller hardware and full game export remain unverified. No gameplay, package version or main branch changed.
