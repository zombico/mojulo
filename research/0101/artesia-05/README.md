# 0101 × AR05 · The Drowned Road

A playable Fable of Artesia study. On the beach you can see the palace, a winged waystone, a stranded patrol skiff and the remains of a road. The painted survey in the field book dates from before the flood. The Roads page shows the ground Artesia can see today.

## Play

Open Artesia-05.html in a current WebGL 2 browser. The art, meshes, clips, program and rendering library are in that file. No server, model or network connection is required during play. A hardware accelerated desktop browser is recommended.

| Input | Action |
| --- | --- |
| WASD or arrows | Move on the north-up map |
| J | Hold for sword combinations, strike a bell or sever an exposed tether |
| Space | Roll along your heading |
| K | Guard after Ramba joins. Raise the ward just before a sword lands to parry. |
| E or Enter | Examine, speak, operate or continue |
| C | Cycle through the view toward the palace, the uniform and the adventure camera. Movement returns to play. |
| M | Compare your position with the roads and the painted survey |
| P or Escape | Pause, see the controls, export a save or load a journey |

Touch controls appear on coarse pointers. The browser can store one journey locally. Export a JSON copy before moving browsers or renaming the file. Saving records place, health, refuge, discoveries, completed rescues, foe health and individual seals. Positions of living enemies, guard timing and other transient motion restart on load. Finish conversations before leaving.

## A first walk

Try it once without reading ahead. See whether the broken road and copper socket stay in your memory as you leave the beach. A useful observation is whether someone returns with the vane before opening the book.

### Route notes with spoilers

Head north to Carys or take the narrow ford northeast. In the ruins cut the sail loose to pin the escorts, or fight the group together. Let Ramba finish speaking. The ward can now catch a blade, turn the wheel in Lagoon Town and ground a chain at Storm Reef. At the reef, hold the ward at each bright post in turn. Cut the knot in the centre.

After Storm, the high roads open and Carys runs a two-way crossing between Lagoon Town and the red flag at Salt Gull Quay. Follow either high road around the island.

| Region | Local challenge | Another gift can help | Return to the coast |
| --- | --- | --- | --- |
| Athlan | Turn the east, west and north sluices | Echo answers the second sluice | Read the ruined watch arch with the lamp to strengthen a parry |
| Letzo | Strike low, middle and high bells | The vane clears the second bell | Answer the sea bell with Amara to heal through a guarded hit |
| Khabar | Catch gusts at north, east and west vanes | The lamp reveals the second vent | Rig the skiff for the palace mail stair. Use the dispatch to sail back. |

An earlier gift satisfies the second seal automatically. The first and final actions stay in the player's hands. At the hydra, use the lamp, echo and vane in sequence. Cut the tether, then follow the raised causeway south. Revisit the winged stone. The world stays open.

## What was inherited

The saved AR04 paintings and ceres.mjs supply the survey, character reference, progression and optional shortcuts. The field book distinguishes the playable routes from the painting. AR03 supplies the bodies, costumes, motions, original rescue events and the quest machinery. The wardrobe uses the C17-derived cel figure, a head-bound layer of hair and a winged compass and mended hem shaded on the moving cape. The compass appears on the waystone and restored bridge. The same palace mesh anchors both ends of the walk.

kingdom.mjs owns terrain, legal ground, combat, escorts, transfers and shrine rules. coast.js draws it in Three.js. performance.js plays the rig. game.js handles controls, storage and the field book. The bridge changes collision, body elevation and chart together. The game uses local study code and leaves the shared runtime unchanged.

This is a compressed overworld with outdoor encounters. It has no multi-room dungeon interiors, town economy, free sailing or soundtrack. Carys and Morwen share a figure. The dragons are animated encounter pieces with timed attacks. Casval speaks through dialogue. The skiff and ferry move between fixed landings. The pilot tests check reachability and recorded outcomes. They do not measure enjoyment, unaided discovery, touch usability or frame rate.

## Reproduce

The portable AR05 study zip already contains all required inputs. For a checkout of the small branch sources alone, place Artesia-03-Study.zip and Artesia-04-Study.zip together and run `python3 prepare.py /path/to/packs` from the AR05 source directory. This only reads named inputs and rejects a conflicting local copy.

From the source directory with Node 24, run the following.

```sh
node build.mjs
node verify.mjs
CHROMIUM=/path/to/chromium python3 browser.py
```

The last step uses Python Playwright. Omit CHROMIUM to use its installed Chromium. Add --capture to create local review frames. The Node test walks from the beach through all six orders, uses both ferry directions and all three optional returns, then walks back on the bridge and reads the waystone. The only transfers are in-game boat actions. Each run checks a save on the raised road. Separate fixtures cover illegal saves, a wrong seal, an incorrect bell action and defeat. The browser test runs the first recorded input sequence with automatic animation frames held, compares the whole final save with Node, and exercises the live input handler and file controls separately.
