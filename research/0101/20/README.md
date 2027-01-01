# 0101 × 20 · The Witness of Play

Mojulo now tests an intended jump by leaving it out and observing the consequence. Both saved [phase 19](../19/README.md) games passed without a change to their level, game, figure or exported files.

## Run the check

On an island course use `design_game` with `{"ref":"<gameworld-ref>","run":true,"check":true}` through CLI or packed MCP. A local Chromium with WebGL is needed. Inspect `audits.proved`, `audits.witness` and the reachability concern under `intent`. A pass is evidence for this route, at running speed, in the saved build. A skipped or failed check gives no such assurance. Export remains available for prototyping.

The earlier walk aimed at the exit, fell and respawned. The [new check](../../../control/lib/graph/game/jump-witness.js) reads the saved floor faces, pilot and exit. It drives the real level at 60 simulation steps per second without drawing intermediate frames. It presses forward and jumps just before each edge, allowing for speed and wind-up. On successive attempts it omits one jump at a time. Each prior jump must leave the ground and land on the next island. The omission must lead to a fall and a return to spawn. The next attempt starts from the game's own reset. Finally, the check must land on every island and receive the game's success outcome inside the exit radius. It does not teleport the pilot or set an outcome.

## Observations

| Saved authoring path | Length | Individual omissions causing a reset | Landings on winning run | Position at success | Independent phase 19 position |
| --- | ---: | ---: | ---: | ---: | ---: |
| CLI | 36 m | 4 of 4 | 4 | 31.953 m | 31.933 m |
| Packed MCP | 40 m | 4 of 4 | 4 | 35.553 m | 35.533 m |

The positions differ by 2 cm, less than a simulation step at 4 m/s. Both runs entered the 0.8 m goal radius. Each original game took one paid check and one paid recheck in a separate copy of the saved home. The first CLI check replaced the old walk. The MCP game had no previous valid audit. Both repeat calls kept the stored evidence. This was an operator replay, separate from the fresh-agent creation trials. Timing in [results.json](results.json) includes host load and is unsuitable for ranking interfaces.

## Tests that should fail

| Independent change on a CLI copy | Observed result |
| --- | --- |
| Add walkable ground across gap two | Detected a crossing without a jump after one valid reset |
| Reduce jump speed from 6.5 to 1 m/s | Attempted jump failed at gap one |
| Disable the fall catch | More than 30 m of falling without returning to spawn |

A separate edit to the saved level withdrew the previous pass on a read, before replay. Running again found the weak jump. The audit order identifies the check version and the stored evidence depends on the level and game. A pass is never a guarantee about all paths. This first implementation supports straight, flat island courses, a single platform pilot and a spatial exit. It assumes the normal forward direction and one takeoff policy. Failure means the tested policy did not establish the requirement. The check does not judge visuals, enjoyment, human timing, performance, sound or offline delivery.

## Reproduce

The study archive includes the two exported level recipes, matching hero recipes, reference observations, full traces, visitor transport replies and [verify.mjs](verify.mjs). On Node 24 with control dependencies and local Chromium, run the verifier with the package or control directory followed by the two level recipe paths. A sibling NAME-hero.json supplies the figure for NAME-level.json. The portable replay matched all five original diagnostic traces byte for byte. The seven phase 19 checks also passed.

The trace rows contain longitudinal position in millimetres, height in millimetres, jump press and grounded state. The verification script wraps the capture hook to record the resulting coordinates. Normal checks save only a short verdict with resets, landings and final position.
