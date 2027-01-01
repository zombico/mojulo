# 0101 × 23 · The Exercisable Map

## What a successor can do

Begin with design_game on the book ref and readout "changed". Its workingEdits.map points to a level-specific get_game_vocab call and a read-only design_game rehearsal. The map reads the saved pilot and floor coordinates. It shows current event sources, cues and weather, what operates on each and which connections are absent. A sample patch is an option. The creator decides whether a partial result is worth keeping.

The course owns geometry and movement. A separate level edit can combine an existing spatial source with a timed silent message, or select an existing weather treatment. Use the map's levelRef with update_sketch in pack_diagram, preserve other entries, then export_game on the game ref. The book ref stays the address for design_game. Check the resulting level before rebuilding.

## The fixed experiment

[Protocol](plan.md) · [Map and bus checks](check.mjs) · [Previous trial](../22/README.md)

The four authors started with the same pre-request saves used for phase 22 turns one and three. The later pair inherited the glide already obtained in turn two. These are independent snapshots. A wind edition does not contain the new warnings. Source and runtime were unavailable to the authors. Both CLI and packed MCP offered the same guidance. The game, its controls and the physics implementation were frozen. The change affects author orientation, live examples and observation.

| Question | Observation |
| --- | --- |
| Did they discover a path? | All four opened the book first and requested the map for the correct live level second. |
| Could they exercise it? | All four used update_sketch on the level. In the earlier matched visits all four changed no play. |
| Could they compose it? | The two landing authors connected spatial sensors to separate messages on several islands. The two weather authors used falling leaves. Neither request was fully realized. |
| Could they verify it? | The rehearsal compares held and released jumps on fresh pages with no steering, then idles five seconds on the first landing. Visible feedback, drift and ground support have separate readings. |
| Did the work survive? | All four changes belong to the level. They can be read back and exported. Preserving the edited level and revising the book together remains unresolved. |

The CLI author used three messages on islands 2–4. The MCP author used four on islands 2–5. The first messages appeared on approaching the surface and expired. The independent eight-second wait showed no loss of support. A deliberate missed jump triggered the original return to spawn. Each straight route reached the light. The small blue message on a light surface can be difficult to read.

With leaves active, holding jump carried both pilots 2.3133 m forward from a running input on the first platform. Releasing during descent gave 2.0333 m. The maximum sideways displacement was zero to 0.1 mm resolution. These measurements agree with the pre-existing glider. The weather is visible even on foot.

## What still needs a connection

* The bus reads an entity's position. A 3 cm half-height sensor can fire while the pilot is airborne. The isolated check demonstrated entry at 2 cm with grounded false. A landing fact needs the contact edge and the identity of the supporting surface.
* A warning's lifetime ends its text. Triggered breaks operate on named breakable blocks. Here a mesh provides footing and a separate box blocks lateral travel. A true collapse needs support, side collision and drawing to change together, then reset on retry.
* Weather moves particles. The platform rule's held glide limits downward velocity. A generic bus impulse addressed to this controllable pilot produced one recorded no-op. A test for lateral force must hold steering fixed and distinguish gliding from release, ascent and being on foot.
* The game book and its generated level have separate edit ownership. On a disposable CLI copy with three warnings, a requested speed of 4.1 m/s left the built speed at 4 and all three warnings intact. Forcing the rebuild gave 4.1 and removed all three. A useful successor should be able to replay a selected hand edit against the new surfaces and check both changes.

These are limits of the tested route. A catalog of all engines, a test of independent discovery without examples, and a comparison of model quality are outside this sample. The map names limitations explicitly. The study measures whether authors can use that guidance. Phase 22B was also present, so attribution to one prompt or one change would require a controlled ablation.

## Reproduction

Run `node research/0101/23/check.mjs /path/to/installed/mojulo /path/to/level.json` on a clean phase 20 island level. For the observed crossing use the caller's own book and `{"ref":"BOOK","rehearse":{"study":"observe"}}`. Its report uses native 60 Hz input on a capture page. It samples screen text and has no save side effects. It cannot certify visual clarity, every landing or either requested mechanic. The independent review switched on the capture clock in memory on the raw web exports and separately exercised the packaged offline keyboard path. The latter uses paced frame callbacks for software rendering. No frame-rate claim follows.
