# 0101 × 16 · The First Manifestation

**The Last Maple** takes the 21 HP close duel saved in [15C](../15c/README.md) into a courtyard. Timing, movement, targeting, roll immunity, stagger and damage come from the existing game controller. The arena, interface, poses and effects were authored for this test. A single offline HTML file runs both the close duel and the original 20 HP encounter. It needs WebGL 2 and a current browser with import maps. No AI, server, network fetches or account are required in play.

## Play

Open The-Last-Maple.html and press Enter. Hold F to repeat strikes. To practice defense instead, let the opponent raise his blade and press R before the blow lands. The ground circle and health bars help you judge the result. Practice advances the same simulation at 40% speed. Full speed keeps the original clock. Long browser stalls slow the clock instead of skipping inputs.

| Input | Action |
| --- | --- |
| WASD | Move |
| F or hold Strike | Strike, repeating at the rehearsal's six-frame input interval |
| R / J | Roll / jump |
| Q | Release or acquire a target |
| Drag or left and right arrows | Orbit the camera |
| Esc or P | Pause or resume |
| N | Restart |
| Enter | Start, resume or rematch |

Touch controls include a motion stick, Lock, Jump, Roll and Strike. Tap the crest to pause. A separate camera angle frames the pair while locked. The courtyard limits both fighters to a clear radius of 4.8 m. The camera rises and stays inside the scenery line at the rim.

## The six calls

One operator with development history used a fresh metered directory, one free opening and six calls. The creation of the exporter and artwork, early debugging and independent regression checks are outside that count. This tests a working export path for this game. It does not demonstrate general game generation or independent discovery by a fresh agent.

| Call | Observed |
| --- | --- |
| 1. Rehearse the inherited close duel | Six trials. Early roll kept 21 HP, late roll 11. Repeated strike won on frame 53. Waiting lost on 124. |
| 2. Rehearse the original | Four trials. Waiting lost on 102. Approach and attack won on 65. |
| 3. Build both encounters | 1,674,295 bytes in a single HTML page. |
| 4. Desktop | Checked movement, release of lock and orbit, jump, hit, both roll timings, court limit, victory, defeat, restart and pause. |
| 5. Touch | A touch strike took the guard from 6 HP to 4. Pause and resume worked. |
| 6. Finish | Both browser results matched the same file identity. |

[Visit log](visit.json) records all requests, response sizes and process measurements. The 15C selector returned 2,178 bytes at opening, including instructions. It kept the saved revision and the comparable close duel visible. The original was retrieved by its h1 address. Total replies were 4,354 bytes excluding the game. The desk checks the inherited source revision before proceeding. It still opens small local history files.

[15B](../15b/README.md) admitted the two rehearsals and the build with the same 160 MiB soft ceiling. Linux wait4 recorded peaks of 102.3, 93.8 and 88.1 MiB respectively. A separate check at 96 MiB deferred a build before graphics imports. Both rehearsal calls retained the prior ceilings of 12 trials, 24 inputs per trial and 6 updates per input. Rendering required separate resources. The two browser jobs used a provisional 1,536 MiB admission estimate against live headroom. The meter does not measure aggregate browser RAM, graphics memory, frame rate or model tokens. Total command time was 30.59 seconds including startup, orientation and both browsers.

## What the move to a screen uncovered

The first browser build won on frame 47. The live controller had a short freeze at each impact. Its export needed the optional hitstop builder to reproduce frame 53. We kept the existing engine's emission order and enabled that builder. Both encounters now match their source controller through 1,741 updates across 26 trials, including observations between input boundaries. The arena limit is a separate presentation rule outside that engine comparison.

The offline browser tests used Chromium 158 with software WebGL on Linux. Desktop reads state in an instrumented temporary copy and drives real input events with controlled ticks. Touch emulation uses the unmodified file with scheduled animation callbacks. A separate run of the saved file with its normal animation clock and full speed reached victory at 21 HP with Enter and held F. These checks leave hardware performance and player experience open. The duel remains short. Holding strike can win without using the roll.

## Reproduce

Run from the repository root with Node 24. For the complete visit use Linux, Python 3 and Playwright with Chromium. Set CHROMIUM to a local executable when needed. The brief and interface live in [desk.mjs](desk.mjs). Each session writes to its own new output directory.

```sh
out=$(mktemp -d)
python3 research/0101/16/meter.py "$out"
python3 research/0101/16/meter.py "$out" '{"run":"saved","trials":["...........","..R........",".....R.....","FFFFFFFFFFFFFFFFFFFFFFFF","........................","..R........FFFFFFFFFFFFF"]}'
python3 research/0101/16/meter.py "$out" '{"run":"h1","trials":["........................","WWF..F..F..F..F..F..F..F","FFFFFFFFFFFFFFFFFFFFFFFF","..R........"]}'
python3 research/0101/16/meter.py "$out" '{"bake":"saved","pace":0.4}'
python3 research/0101/16/meter.py "$out" '{"check":"desktop"}'
python3 research/0101/16/meter.py "$out" '{"check":"touch"}'
python3 research/0101/16/meter.py "$out" '{"finish":true}'
node research/0101/16/check.mjs "$out/The-Last-Maple.html"
```

For a controller-only comparison run `node research/0101/16/check.mjs`. The [exporter](../../../control/lib/world/duel/export.mjs) uses the repository's Three.js files and includes their license. The meter's revision hashes use the JSON representation of the HTML string. The delivered file's byte SHA-256 is `daf4583f19618ceb10ea5507cbc322ca874c85362dd807dbebddeb8176d915af`.
