# 0101 × AR07 · The Inheritance of Freedom

## Wings of Lagoona

The Crown light has gone dark. From the headland Artesia can see its arch across the water, the slope down to a skiff and the stone flank of Gullwatch. The player decides what to try first. Lighting the beacon requires standing within 3.75 metres and using it. The beacon never queries which route you chose.

Open Artesia-07b.html offline in a WebGL 2 browser. Choose **Set out** to play, **Watch a crossing** for the tower and wing, or **Field chart** for all four recordings. During a recording, pause, orbit the camera, skip to another route or take control. The most revealing test is to take over the sail route in deep water and leave the boat. You can swim on or turn back and reboard.

| Input | Action |
| --- | --- |
| WASD or arrow keys, Shift | Move relative to the camera, run or exert extra effort. Keep moving into steep rock to climb. |
| Drag, Q or R, C | Look around, turn, face the beacon. |
| Space, then Space again | Jump and open the wing. In flight, Space folds the wing. Jumping while climbing kicks away from the rock. |
| X | Release a grip or fold the wing. |
| E | Board, leave the skiff, or light the beacon on foot. |
| M or Escape | Toggle the chart. It shows the trail, the skiff and your position. |
| Space during replay | Pause or resume. Take control resumes immediately from the current position. |

The chart pauses the crossing. Restart replaces the local Lagoona run. A recording has no effect on your save until you take control. Saves depend on browser storage, with an in-memory fallback. Use **Storm Reef & Ceres** on the title to enter the previous adventure and **Lagoona** on its title to return. The two save slots are independent. The new field is a separate playable study and does not modify campaign progress.

## Golden Hour

AR07b is a visual edition of the same crossing. The field and routes are unchanged. The previous presentation remains available at commit 494e81fa. The standalone editions use the same save key. Browsers can isolate local files from one another, so a prior local save may stay with its original file.

Choose **Watch a crossing**. Press **H** or the viewfinder button to hide the interface. Drag to orbit. Press **H** or tap the landscape to restore it. Pause first to study a still moment. A route ending or a menu opening brings back the interface automatically.

| View | What to look for |
| --- | --- |
| South headland | The gap in the ridges frames Crown light. The windmill breaks up the roofline to its right. |
| Gullwatch | Blue pennons hang between the climbing staples. Ivy follows the bronze courses. |
| Channel | The water turns jade above the sand. Foam follows the shore as the current moves the boat. |
| Old road | The rope connects actual posts. Paving gives way to a steep climb between ivy trails. |
| Crown light | The last stretch runs through the orchard. The halo expands at ignition. |

The fixed sun uses one reusable shadow map for the static landscape. A sampled seabed supplies depth to the water shader. Skiff, swimmer and wing use the original controls. Loose petals sample the same wind function as the wing, using a separate decorative animation. The mill turns at an art-directed speed. The character retains a simple ground shadow. Cloud banks and mountain ridges are distant scenery. The new artwork is generated with geometry, materials and shaders in the standalone file.

### Comparison with AR07

The four recordings together have SHA-256 f6a79a1227501fcfdb1e1c6b0aac984da335546d2ba8a122a25d763b597280ae in runs.json for both editions. The fixed-step arrival counts are 973 for Wing, 1048 for Water, 965 for Sail and 1401 for Ridge. The browser checks include both ways to restore the interface. These checks establish input compatibility. Rendering speed depends on the device.

## What travels

1. **Give the destination a physical condition.** Test the same beacon with four ordinary input histories. Branch away from the recordings to prove that a change of plan can still succeed.
2. **Let the player read a force before using it.** The pennants, sail and wing query the wind at their own positions. Flow affects both the skiff and a swimmer who leaves it. A crossing into the wind has a different cost. The sea’s highlights are visual.
3. **Keep the body and its immediate choices through a handoff.** Save in motion, reload, then try something the original pilot did not do. A valid crossing preserves grip, stamina, velocity, the skiff and the nearest recorded safe point.

## Implementation

- crossing.mjs advances one step at 60 Hz. The height function supports walking, grip and water entry. A nearby lip supplies the climbing target. Sailing and gliding use directional velocity, wind and drag approximations. Stamina limits sustained effort. An exhausted swimmer returns to dry ground.
- headland.js uses the existing road figure and its animation player, poses limbs for new actions and places the wing, skiff and lookout in a continuous 3D scene. The camera samples uphill terrain along its boom. The ground mesh and chart sample the same elevation function as movement.
- routes.mjs drives the rules with directional input and button presses, checks the outcomes and writes runs.json. No route is selected by the simulation. The replay uses the same tick function as the controls. Only the observer steers the camera automatically.
- way.html and controls.js provide the two-way title link, live view, chart, controls, local save and replays. build.mjs embeds the additions in the previous standalone game, sharing its renderer, assets and sound effects.

The field is roughly 110 by 126 metres. Movement is simplified. The wall grip has no lateral shimmy, limb contact is approximate, and scenery such as village houses and trees has no solid collision. A skiff left behind stays put. This study covers crossing and landing. Combat and dungeon puzzles still live in Storm Reef.

## Reproduce

The study archive includes the previous standalone build in base/Artesia-06.html. For a source checkout, put the AR06 release there first. Its SHA-256 is 3fb7908556ab539272ef641f31510c1c581ab9923ba6eed0e7100950cb99ad88. Use Node 24 for the first two commands. For the optional offline checks use Python Playwright and a Chromium binary. The last command also requires FFmpeg.

```sh
node routes.mjs
node build.mjs
CHROMIUM=/path/to/chromium python3 browser.py
CHROMIUM=/path/to/chromium python3 live.py
CHROMIUM=/path/to/chromium python3 film.py
```

browser.py uses a controlled frame clock. Add --shots for stills. live.py runs the normal animation loop and checks the transition into the older game. film.py samples selected intervals of the browser's actual WebGL canvas at 15 fps and makes a silent edit. The recorded inputs know the terrain. Timing in simulation steps demonstrates reachability and does not establish that a first-time player will find these routes.
