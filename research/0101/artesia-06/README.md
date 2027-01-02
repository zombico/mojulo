# 0101 × AR06 · Storm Reef

The tide keepers chained a dragon to their weather station. Her lightning still runs their machinery. A player who can turn that lightning back through a plate can open the entrance, stun both bell keepers, crack the gaoler’s glass armour and finally break the chains.

## Play offline

Open Artesia-06.html in a hardware-accelerated browser with WebGL 2. The file contains the kingdom, the dungeon, the playable cast, the field book, the replay and the renderer.

| Start | What happens |
| --- | --- |
| Enter the reef | Start on the Salt Stair with Ramba, the base sword and the ward. The exit south leads to the playable coast. |
| Watch a run | A recorded player takes the west wing first, visits the archive, then clears the foundry and frees the drake. The run includes the whetstone and sea gate from the coast. Skip to another room, pause or take over. |
| From the coast | Start at the first waystone in Ceres. Rescue Ramba, cross Lagoon Town and enter the brass arch at Storm Reef. |
| Continue | Return to your local AR06 save. Export a copy from Journey before switching browsers. |

Move with WASD or the arrows. Hold J to chain sword cuts. Space rolls. Hold K to guard. Press E to speak, operate or examine. C changes the camera, M opens your chart and P pauses. The field book includes room-specific hints. During a replay use Space to pause, Enter to take control or Escape to exit. Sound effects begin with a user gesture.

AR06 uses its own local storage key. Watching, pausing and skipping preserve an existing save. Starting over or taking control asks before replacing it. Closing a conversation commits the result. The save carries the position, health, enemy health, discoveries, mirrors, shell count, gates, pearl and chains. Attack timing, enemy positions and lightning clocks restart. AR05 saves import through Journey. A completed Storm stays complete. Partial progress on the old outdoor fight restarts at the dungeon entrance when you enter the new reef.

## The seven rooms

The following notes contain solutions.

| Room | Action and consequence |
| --- | --- |
| Salt Stair | Stand on the brass sun and hold the ward until lightning reaches it. The grille opens. |
| Court of Two Tides | Follow either cable. Read the tablet and drink at the font. The northern gate needs both light and sound. |
| Heliograph | Turn the south mirror to send the west beam north. Turn the north mirror toward the shell on the east side. A stair to the archive opens. |
| Bell Foundry | Guard on the sun plate to stun both keepers, or fight them directly. Their chains vanish on defeat. Ring the freed bell with the sword. |
| Pearl Archive | Walk onto the shell mosaics in order of increasing pearl count. Open the brass chest. The pearl restores two health per successful lightning catch. The bell and pearl together open a short passage to the gaoler. |
| Gaoler’s Walk | Draw the gaoler close to the plate. Catch the bolt, release guard and strike during the opening. Ordinary sword attacks cannot break intact glass. |
| Eye of the Storm | Ward or roll through the expanding wave. Stand on the lit plate and guard the bolt. Repeat at the other chains, cut the knot and ride the current south of it back to the coast. |

After Storm the ferry and high roads open. All six orders of the three outer countries lead to the palace. The sea bell remains on the shore for Amara. The other regional encounters are still the shorter AR05 designs.

## How it is put together

The AR05 rescue events, C17-derived cel figure and existing movement and melee code remain in use. The new rules live in reef.mjs. The chamber footprints drive movement, the in-game chart and the stonework in vault.js. The dungeon shares a Three.js renderer, rig playback, input and save flow with the overworld. Within the dungeon you can walk between rooms without a menu or loading screen. The coast and the interior use separate scenes connected by the stair and the return current.

survey.js draws the chart and prompts. theatre.js replays recorded input through the normal simulation. A chapter skip runs the intervening inputs without drawing every frame. Takeover retains the current game object. The browser uses no AI or external assets during play. The dragon’s wave, collar and three strikes are authored encounter rules. The bell and impact cues are local synthesized effects.

This is a small, complete first dungeon. Its route is compact, the two mirrors have two positions each and the fights are built around one familiar defensive action. The pilot knows the solutions. The tests measure reachability, transitions and control handoff. New-player comprehension, touch play and performance across hardware are still unmeasured.

## Reproduce

The portable source zip includes all inherited assets. From a small branch checkout, first run `python3 prepare.py /path/to/Artesia-05-Study.zip`. The helper checks existing inputs before copying the named dependencies.

Use Node 24. Run the simulation check first because it generates the input recording used in the build.

```sh
node verify.mjs
node build.mjs
CHROMIUM=/path/to/chromium python3 browser.py
CHROMIUM=/path/to/chromium python3 live.py
```

The browser checks use Python Playwright. The first uses controlled frame timing and compares the whole final save with Node. The second uses the running animation clock. With FFmpeg installed, `CHROMIUM=/path/to/chromium python3 film.py` captures the WebGL canvas at selected parts of the run and encodes a silent montage. It exposes a clock in a temporary HTML copy to step the animation while the original game receives the recorded inputs. No dialogue or HUD is baked into the frames.

The tests cover both wing orders with the basic kit, six complete campaigns, successful and failed guard actions, armour, refusal of inconsistent progression, defeat, reopening and the walk home. The browser checks also cover isolated replay, takeover, exported saves and a narrow chart.
