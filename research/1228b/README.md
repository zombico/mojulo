# 1228b · The Survey

**[Final 1228b test · Warlords on WebGPU](WEBGPU.md)**. The page tries WebGPU first, with WebGL 2 as its fallback. The title screen identifies the active renderer. The same combat Visit can move between them.

[Virtual GPU and terrain](TERRAIN.md) covers the common detail budget and the separate ground, watershed and rendering tests.

See [Light on the ridge](LIGHTING.md) for the lighting study. Select **Compare lighting** on the menu or press L to cycle the light in flight. The default is Copper Rim.

See [Inside the Vanguard](PILOT.md) for the central boost gauge, camera controls, radar and cockpit instruments. Press V or tap the view button to switch at any point during play.

See [Rock Hydra](ROCK-HYDRA.md) for the Claim Authority machines, the inspection camera and the firing cues.

See [Footfall](FOOTFALL.md) for the terrain-aware frames, contact measurements and matching camera takes.

Start with one real-time level. Pilot a Vanguard over a ridge, clear the patrol, stop over the platinum deposit and find the moment the Rhino opens its armour. Return to cover to see the change in course. An 80-second directed version visits the same places.

**1228e timing update.** New builds use [fixed 60 Hz mission steps](../1228e/VERIFICATION.md#the-survey). Keyboard and pointer events carry timestamps. A Visit reopens paused with no held controls. Previously exported HTML keeps its original controller.

## Start here

From the repository root with Node 24, choose a fresh directory.

```sh
node research/1228b/studio.mjs new ../my-survey
```

Open **../my-survey/rev-0001/The-Survey.html** locally in a current browser with WebGPU or WebGL 2. The page carries its own scripts, models, textures, music and effects. No npm install or server is needed. On a keyboard, W A S D or the arrows move, Shift boosts, Space fires the cutter and Esc pauses. Press P during the film to begin piloting at the landing. The controls assist steering and lock onto a visible target.

Stop in the blue marker for a scan. When the Rhino braces, boost sideways out of the impact circle and keep firing. Press forward after the camera turns to retreat.

## A creator revises the level

The first project uses [survey.json](survey.json). Use a partial JSON object on creation or revision. Each operation prints the new page path, recipe and hashes. Keep the project directory between sessions. These examples add two seconds to the core reading, then restore the opening version.

```sh
node research/1228b/studio.mjs inspect ../my-survey
node research/1228b/studio.mjs revise ../my-survey 1 '{"coreSeconds":4.36,"closingLine":"She can sleep."}'
node research/1228b/studio.mjs restore ../my-survey 2 1
```

The first number names the current revision. A stale writer fails. Restore takes a second number for the source revision. It appends a third revision with the original page bytes. All three versions stay playable. Each contains level.json, a receipt and an offline HTML file. Use the commands to edit. Manual changes to an archived recipe or page invalidate its receipt. Keep the whole folder to preserve history. Receipts detect accidental changes and provide no authentication.

| Field | Accepted values | Scope |
| --- | --- | --- |
| title, brief, closingLine | 1–16, 1–140, 1–52 characters | Menu, title and final radio caption |
| coreSeconds | 0.5–12 | Second scan |
| boostSpeed | 16–60 | Boost travel speed in metres per second |
| droneHull, rhinoArmour, mortarDamage | 1–48, 10–160, 1–100 | Live combat only |
| pages | 0–72 | Optional corridor detail for both views |

Only coreSeconds allows fractions. These are authoring ranges. A particular combination can be too hard or too easy. Changing combat numbers affects live play. The recorded camera paths and timed action still belong to the director.

## A player continues a moment

Pause during the mission and choose **Save visit**. Open the downloaded HTML and press Resume. It contains this version of the level and the pilot's state, including a shell in flight, the warning, heat, radio notice, scan progress, positions and armour. It starts paused. The score restarts at the current section and held buttons reset. Open only trusted HTML. A Visit is a running copy, separate from the project history and the native Studio backup.

## Where to work

| Change | Code |
| --- | --- |
| Create, edit, inspect, restore or package a level | [studio.mjs](studio.mjs) |
| Generate the two pilots and Rhino from the [Studio campaign](../../control/lib/graph/gameworld/warlords-campaign.js) | [prepare.mjs](src/prepare.mjs) |
| Rules, clock, ground, sightlines and Visit data | [mission.mjs](src/mission.mjs) |
| Directed cameras and radio, player display and controls | [flight.js](src/flight.js), [play.js](src/play.js), [main.js](src/main.js) |
| Rig, lighting, rock and surface detail | [render.js](src/render.js), [terrain-view.js](src/terrain-view.js), [planner](../../world/render/surface-budget.mjs) |
| Edit the planet, crater and relief fields | [rock.cpp](src/rock.cpp), [detail.cpp](src/detail.cpp) |

The 1228a authoring study asks what the player can learn and act on. Here the warning, the brace, the impact circle and the firing window matter. The [Visit kit](../../packages/visit/kit) keeps a successor in that same moment. The closing forecast uses a simple lateral displacement estimate of 0.01 m/s over eleven days. Orbital motion is authored.

## What the Virtual GPU controls

The [Earth 05](../virtual-gpu-1228/earth-05) allocator accepts three losses per patch. The live Survey estimates the two potential benefits from projected rock height variation and visible grain. It has no full-detail image oracle. Coarse triangles retain the border vertices of finer neighbours. The same one-metre field always controls movement, ballistics targets and sightlines. Patches near the camera and visible pilots keep their full contact geometry. The remaining in-view patches may keep the base surface for zero extra pages, add shading for one, or draw fine geometry with shading for two. Hidden patches and mandatory work are reported separately. Only optional work draws from the cap. This changes drawing detail, with assets already in memory.

At one 800 × 420 patrol frame, raising the cap from 0 to 26 to 72 selected 32,512, 88,320 and 172,032 corridor triangles. The mission snapshot stayed identical. This is a draw-count check. Hardware timing and human experience remain open. [Earth 06](../virtual-gpu-1228/earth-06) tests pricing past estimates separately.

## How much intent to send

[Star Platinum 01](star-platinum-01/README.md) prices a Catapult clarification against reading one more fact. Try the text-only planner with `node research/1228b/star-platinum-01/guide.mjs RVPS 6 1`. The companion Rhino test replays 12 independent pilots from the same core scan. Neither study changes the playable mission.

[Star Platinum 02](star-platinum-02/README.md) hides the relationships and asks 28 fresh planners which evidence to acquire. Run `node research/1228b/star-platinum-02/verify.mjs` to replay the written maps, direct control and survey costs in concept space.

[Star Platinum 03](star-platinum-03/README.md) tests whether 32 independent planners can select useful evidence from an unnamed workshop and carry exact measurements into a later revision. Run `node research/1228b/star-platinum-03/verify.mjs` or try `node research/1228b/star-platinum-03/ruler.mjs -2.133cm 13.025mm`.

[Star Platinum 04](star-platinum-04/README.md) calculates a six-stop route, withdraws waypoints and checks which alternative orders still bring the successor to the same destination. Run `node research/1228b/star-platinum-04/verify.mjs` to replay the study.

[Star Platinum 05](star-platinum-05/README.md) withholds every waypoint and updates bearings from observed evidence. Run `node research/1228b/star-platinum-05/verify.mjs` to compare eight submitted rules and eight live journeys with the fixed courses.

[Star Platinum 06](star-platinum-06/README.md) lets an independent planner choose one side of a Gauntlet comparison at a time. Run `node research/1228b/star-platinum-06/live.mjs Slate-0.6 0 a 0125` and repeat with Slate-1.2 to see the same brief go from two valid seeds to one.

[Star Platinum 07](star-platinum-07/README.md) puts a fresh local author in an inherited world. Test whether the author chooses to inspect, edit or ship without receiving a persona. Run `node research/1228b/star-platinum-07/verify.mjs` to check the paired saves, exhaustive replays and direct sessions.

## Recheck

```sh
node docs/4.0/check.mjs --1228b
CHROMIUM=/path/to/chromium python3 research/1228b/browser.py
bash research/virtual-gpu-1228/earth-05/check.sh
bash research/virtual-gpu-1228/earth-06/check.sh
```

The first command uses the checkout alone. It exercises the keeper, Gauntlet, material and observer controls, recorded budgets, eight interruption points, a moving pilot, three losses, an edited scan and byte-exact rollback. The second requires Python Playwright and Chromium. It downloads and reopens two visits in separate offline browser processes and verifies the mission with several view budgets. The Earth checks cover native parity on 12 poses and the separately recorded SATI audit. See the [consolidation notes](../../docs/4.0/1228b.md) for dependencies and scope.

To regenerate terrain, copy this folder to scratch, run `bash src/terrain.sh` there, then `python3 check_ground.py`. Linux, GCC C++17 with OpenMP, FFmpeg and ImageMagick convert are needed. Inputs are little-endian. Compare the eight outputs in data before adopting them. To record, work in a fresh scratch copy, set FILM to the absolute generated HTML path and BROWSER to a Chromium executable, then run `python3 record.py` followed by `bash mux.sh`. This uses Playwright, NumPy, FFmpeg with libx264 and AAC, and ffprobe. It reuses completed reels. Start a fresh output for a different revision.

The Three.js license and repository notices travel in the offline page. The directed flight, original audio, effects and terrain come from the 28 December Survey study. This checkout is a first-level authoring experiment for Warlords. Public npm, plugin and native Studio commands keep their existing behaviour.
