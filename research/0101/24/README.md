# 0101 × 24 · The Inheritance of Matter

A patch of soil remembers what happened to it. The experiment asks how much of that history an ordinary game page can show. It uses a local 4.2 m field, authored numerical controls and an ordered list of events. No original picture, external texture, named biome recipe, runtime model or native compiler participates in the page.

## Exercise it

Open the installed CLI or an MCP connection. Read get_game_vocab with id earth. Packed MCP takes the same tool and arguments through pack_game. A standalone inspection needs no book, sketch, saved game or level.

```sh
mojulo call get_game_vocab --json '{"id":"earth"}'
mojulo call design_game --json '{"rehearse":{"study":"matter","matter":{"seed":24,"history":["fall","colonize"]}}}'
```

The response points to a self-contained HTML page. Click on the ground, orbit or move closer. Compare with the same soil before the events. The comparison replays the same contacts on both beds. Reverse the light without changing the ground. Try adding rain to the fallen branch. To study a tide on its own, provide just retreat in history. A reload restores the authored conditions. The independent test walk in the report leaves the initial view untouched.

For an existing built platform level use get_game_vocab with id game-map and the level ref. Read current settings and merge intentional changes. Its example uses update_sketch to set /earthMatter to the conditions plus a one-based floor number. Use export_game on the game ref. This is a stored level edit. Rebuilding from a game book can replace it. A single horizontal rectangular floor at least 4.2 m across both ways is supported. The study copy of Beacon Run changes the follow camera to dist 4.7, height 4.6 and lead 0.8. The material operation itself leaves camera settings alone.

## What survived

* Earth owns height, hardness, colour, vegetation and wetness. A branch can catch leaves, a channel follows low ground and rock shelter changes sand deposition. Events compose in the given order. The six rules are authored C++ adaptations of [EARTH 08](../../1228b/earth-08/events.h). This is a bounded reconstruction.
* Digital Sand contributes the [EARTH 07 sole and rim](../../1228b/earth-07/patch.cpp) and [paired transfer](../../../world/render/material-contact.mjs) principle. The portable implementation exchanges integer film units with left and right soles in local coordinates. The balance covers contact on one established field. A new history can change the starting water. The boot model, frictionless pigment response and coefficients are illustrative.
* The Shrine principle used here is to derive a view from the same occupied forms and material conditions. Geometry, occlusion, growth and pigment are read from the bed. The port uses Mojulo's existing Three world renderer and Rūpa stride sampler. It does not run the harbour constructor or require its world save. The controls are exposed through the shared CLI/MCP opening, game vocabulary and rehearsal routes.
* The inspection mesh has 208 subdivisions per axis. The game uses 96, a feathered edge and compressed relief above the original collision plane. Contact runs after the pilot simulation. The game makes its first mark on grounded entry, then alternates soles at 64 cm intervals. A step re-shades the intersecting rows and their shadow reach. Mesh updates and texture uploads still cover the patch. Up to 256 contacts survive per visit. Grass and the fallen branch have no independent collision.

## Measurement

Run `node research/0101/24/check.mjs` on Node 24 from the repository root. The archived C++ measurements can be recomputed separately in scratch copies with earth-07/measure.sh and earth-08/audit.sh. Both archived CSV files matched byte for byte on the study host. The new checks exercise validation, event order, repeatability, different seeds, hard ground, no load, water balance, return transfer, grounded movement and airborne rejection. See [measurements](measurements.json). Each pair is archive first, portable runtime second.

The original grid is 2688 squared at 1.5625 mm. The port uses 768 squared at 5.46875 mm. That is 12.25 times fewer cells. Each EARTH 07 trial uses its original force coefficient and central position on a newly generated bed, with a straight heading. Mean absolute peak-depth difference was 0.407 mm across six contacts. This tests transfer of the mathematical response. It is neither physical calibration nor an independent validation of the original model.

| Event | Original area changed over 1 mm, m² | Runtime area, m² |
| --- | ---: | ---: |
| Fallen limb | 0.385 | 0.198 |
| Canyon rain | 0.783 | 1.045 |
| Wind | 14.502 | 14.293 |
| Retreating tide | 0.178 | 0.089 |
| Drying silt | 2.070 | 4.359 |
| Colonization | 0.823 | 2.372 |

Each event compares the same local starting field with and without that event. The two implementations have different initial soils, relief and stone placement. The figures measure footprint of effect. Matching area would still allow very different pictures. The port shows fewer small surface breaks, simpler plants and less convincing transitions around the branch. It gives up the original camera treatment and fine contact shadows. Study water shading is local. No production hardware frame-rate conclusion follows from the offline software browser tests.

## Two interfaces, one playable check

Using isolated copies of the phase 23 installation with the changed modules overlaid, the direct CLI and packed MCP returned identical reports and the same HTML. The inspection test ran offline, pressed the soil, reversed the light, undid the contact, replayed the history, applied rain and reset. The game test used a disposable copy of the earlier landing study. It compared the exported level with the prior export using a scripted W and jump route under a controlled frame clock. Both reached the same success state at the same position after 251 loop iterations. The route crossed the material field and registered seven contacts. The seventh returned 61,493 integer units of water and collected 1,085,056. The contact reservoir is a model count, with no conversion to litres. No requests to external hosts or audio starts were observed. This was operator verification through both interfaces. It did not test fresh-agent discovery.
