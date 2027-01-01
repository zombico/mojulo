# 0101 × 14 · What players expect

**The library can already support a third-person sword game. The request can still miss the library.** A player might reasonably ask for a sword and a dodge roll without knowing what Mojulo calls the genre. Start there for the next pass.

We compared the [3.3.0 release](https://github.com/zombico/mojulo/commit/33bfcca60649096c29784ab57d3e294a92470556) with the consolidated 4.0 checkout. Both returned the same identifiers in every group below. The [inventory](inventory.json) lists them and records each route, example request and test result. These groups overlap.

| What a creator can draw on | 3.3 | Consolidated | What we checked |
| --- | ---: | ---: | --- |
| Game types (rails) | 35 | 35 | Enumerated level descriptions, sizes and links to movement presets and quick goals |
| Quick goals | 25 | 25 | Constructed game books with fixed identity and seed. 23 accepted the goal alone. Two also needed a board game or sport. Chess and tennis worked. |
| Movement and combat presets | 14 | 14 | Resolved the presets named by the rails |
| Input schemes | 13 | 13 | Listed schemes and exercised the pilot jump bindings |
| Action families | 5 | 5 | Enumerated named combinations in [actions.js](../../../control/lib/graph/gameworld/actions.js) |
| Level mechanics | 63 | 63 | Checked each identifier has a vocabulary card |
| Starter kits | 4 | 4 | Checked the cards for dungeon crawler, collectathon, platformer and survival arena |
| Event idioms | 14 | 14 | Generated each card from its executable example |
| Optional controller modules | 61 | 61 | Listed the modules the page compiler can include |

The names survived. Some behavior and descriptions have changed. For example the city route now puts phone jobs ahead of optional missions. The separate [level kinds](../../../control/lib/graph/gameworld/level-kinds.js) table marks three built, one experimental and three proposed. Its scope is narrower than the game library. Counts alone cannot certify a playable game.

## What actually ran

[Player checks](play.mjs) produced matching results in both trees. These are separate small scenes assembled by hand from existing functions. The sheet distinguishes controls a player can exercise from work still needed to deliver a game.

| Player expectation | Evidence from the two builds | Still needs checking in a complete game |
| --- | --- | --- |
| Walk, run and sprint | With the Artesia preset and `takes:true`, measured 1.8, 5.5 and 7.5 m/s. Without that option the same sprint input stayed at 5.5 m/s. | Choose the right sprint or stamina binding and show the actual controls. |
| Jump and land | Space and a simulated standard gamepad south button both produced a 1.2 m jump and landing. No input kept the hero grounded. | Real controllers, focus and reconnect |
| Collision and spawn | A 0.3 m radius body stopped at 1.7 m against a wall at 2 m from spawn. | Slopes, stairs, safe spawn placement and camera obstruction |
| Follow and orbit | A quarter turn of the follow camera changed the direction of forward travel by the same angle. | Verify that obstacles keep the hero visible. |
| Attack, defend and recover | Reused the [training duel](../10/duel/README.md). A parry and counter cost no health. Taking the first hit and recovering cost 10. Doing nothing ended in defeat. | Dodge, hit feedback, equipment fit and timing under live input |
| Enemies | A melee opponent closed from 4 m to 1.65 m and defeated an idle player. | Patrol, losing sight, returning home and enemy death |
| Collect and interact | Walking over a key granted it once. The restored inventory opened a separate gate. Moving the key off the path left the gate closed. | Bind that gate to the intended door or exit. Test use prompts. |
| Objectives and retry | The exit reported success with 80 HP. A lethal hazard reported failure. Starting a fresh copy reproduced the original success. | In-game restart, checkpoint restoration and what should persist |
| Feedback | The kit supplied HP and key counters. Combat emitted timing and hit evidence. | Inspect the actual HUD, effects, sound and pause menu in the export. |

**The key is the useful failure.** The dungeon kit can finish without collecting the key. The inventory check works, and the exit works. The designer still has to say which exit requires which key. A bonus collectible should stay optional. For a locked exit, test both walking past the key and picking it up.

The fixture supplies ground, colliders, pilot, camera, enemy and layout. It forwards successful loot to the existing store and checks a save round trip. The retry creates another instance. It does not operate a shell button. The [play shell](../../../control/lib/graph/game/play-shell.js) already contains restart handling. The [game studio](../../../control/lib/mcp/catalysts/game-studio.md) describes event feedback and export. Both need an end-to-end check on the chosen scene.

## Can a creator find it?

We passed eight everyday requests to the [rail matcher](../../../control/lib/graph/gameworld/rails.js) in both trees and the [Cube orientation](../../../control/lib/mcp/virtual-cube.js) in the consolidated tree. The latter offers a study for conceptual rehearsal. Neither helper executes a game. The full host, agent and manual search may find other routes.

| Request | First rail in both | Optional Cube study |
| --- | --- | --- |
| Third-person action game with a sword and a dodge roll | None | None |
| Action RPG with a sword and a dodge roll | Fable of Artesia | Action RPG |
| Jump over pits and collect coins in a platformer | Jumping Giuseppe | Collectathon |
| Sneak past guards to an exit | Steel Serpents | Stealth |
| Race three laps with checkpoints | Racing | Racing |
| Grow and sell crops | Farming | Farming |
| Tap to the beat | Rhythm | Rhythm |
| Fight waves in an arena and restart after dying | Tower defense | Arena brawler |

A creator can look up a specific mechanic, kit or event with `get_game_vocab`, for example `collect`, `dungeon-crawler` or `idiom-pickup`. The existing [game guide](../../../control/lib/mcp/machine-guide.js) points to Game Studio. The audit checks source functions and vocabulary loaders, without claiming a fresh agent would discover these routes unaided.

## Next test

Start with the plain third-person request. Give the creator a short set of control, camera, combat and retry defaults with the relevant existing tools. Allow each to be changed or declined. Keep the request free of house titles. Check that a player can move, orbit, dodge, strike, take damage, defeat an enemy, lose and restart before adding another genre. Keep the deeper [decision audit](../13/README.md) optional.

## Reproduce

From the repository root run `node research/0101/14/check.mjs` with Node 24, Git, tar and the pinned release commit available locally. The temporary directory needs about 110 MB free. The runner extracts the old control library there, runs the [same scanner](scan.mjs) in separate processes and checks both against the recorded evidence. Use `--write` to refresh the inventory after reviewing differences. No package installation, network, graphics device, author visit or model call is needed. These checks measure behavior, not frame rate.
