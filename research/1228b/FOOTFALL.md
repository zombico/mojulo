# The Survey · Footfall

A visual study on 1228b-consolidated at fa68a917a4cde0d52e587a3904fe392e9e478292. Both the directed film and the playable mission use the same revised campaign rigs. Try the motion from the first relay, then watch the Rhino's feet at 00:47. In play, watch the squat, the dust and the lights on its toes as its armour opens.

## What to carry forward

Give the ground and the machine a common unit of scale, a direction of light and a reason to react. Keep the author in charge of the silhouette. The observer can then choose which small details get drawn. This pass keeps the original mission, camera controls, aim targets, contact field, actor mounts, audio library and Visit format. The two survey chassis use reversed knees and the Rhino uses forward knees.

- [Hardware](src/hardware.js) fits equipment to the existing bones and mount points in metres. Cleats repeat at 267 mm. The load-bearing outer plates and skids survive at the lowest detail. Access plates, cooling vanes, stencils and fasteners can drop out. Vanguard and Cole keep their respective campaign colours. The plate layouts and identifiers are artistic choices.
- [Surface budget](src/terrain-view.js) submits the visible machines and the optional terrain tiles to the same Earth 05 planner. With one page a machine can acquire local abrasion. With two it can also show fine hardware. This is allocation by projected size and estimated loss. A page is a choice in the model. It does not represent equal GPU time or bytes. The base frame, required terrain, contact, near gravel and shadow pass have fixed work outside this budget. Detail meshes are prepared on load.
- [Lighting](src/light.js) uses a three-cell directional depth atlas for the machines and the relief underneath. Dust comes from the local ground colour. Wear follows a part as it turns. Recess shading comes from a coarse rest-pose occupancy grid. A blended body-level soil sample and a few short shadow taps approximate bounce and penumbra.
- [Stance](src/footing.mjs) fits a plane to each foot on the mission's metre field, lowers the pelvis within reach and resolves each leg. The walk takes its phase from distance. A boost unloads the soles. The Rhino plants and fires on the original encounter clock. The [motion](src/action.js) and [film](src/flight.js) show pressure, grit and recoil. An obstructing relay is screened for the camera. Pilot collision with the mast is unchanged.
- [Footprints](src/prints.js) borrow the raised edge and broken tread idea from Earth 07. The 28-mark view cache fades in eleven seconds. A new visit or a large time jump clears it. There is no permanent edit to the ground and no mass transport calculation. This is an authored adaptation of an observation from the Earth studies.

## Verification

From the repository root with Node 24, run these commands with a new output directory.

```sh
node research/1228b/studio.mjs new ../my-footfall
node docs/4.0/check.mjs --1228b
CHROMIUM=/path/to/chromium python3 -B research/1228b/browser.py
```

The last command needs Python Playwright and WebGL 2 Chromium. It tests budgets 0, 1, 2, 8, 26 and 72 without changing the player snapshot and reopens two combat visits in independent browser processes. In the tested 800 × 420 drone encounter, the first and second optional pages went to the pilot. Hardware frame times remain unmeasured.

The [contact check](footing-check.mjs) places all three machines at the same 96 grid sites and headings. It measures the absolute vertical gap to the height field at nine points on each sole. The reference applies the campaign idle pose at the normal live root height. The treatment also changes the stance width and angle. A gap below the ground counts just as much as a gap above it. These are 5,184 geometric samples from 288 resting poses, all from the same mission.

| Absolute gap | Campaign idle | Fitted stance |
| --- | ---: | ---: |
| Mean | 210 mm | 37 mm |
| 95th percentile | 652 mm | 96 mm |
| Maximum | 1,259 mm | 287 mm |

A rigid skid can still bridge a sharp ridge. This check describes static fit. Walking slip and perceived weight require separate evaluation. The motion checks verify leg lengths, linkage continuity, airborne unloading and fixed support points during a sampled aiming and recoil sequence.

## Recreate the short films

Build a second page from the original 1228b checkout for the control. Use fresh frame directories. The two cameras and clocks are matched. The initial portraits use a staged part of the same world, then the cameras sample the existing flight. This is a visual comparison of the whole treatment. Both the ground and actors change. The paired export displays each stream at 1024 × 480. The full take is captured at 1408 × 660, the reference at 1024 × 480. These dimensions also affect the planner.

```sh
cd research/1228b
export BROWSER=/path/to/chromium
python3 -B footfall.py /path/to/original/The-Survey.html /tmp/control-take 1024
python3 -B footfall.py /path/to/revised/The-Survey.html /tmp/footfall-take 1408
bash footfall-export.sh /tmp/control-take /tmp/footfall-take /tmp/films
```

Python Playwright, NumPy, FFmpeg with libx264 and drawtext, ffprobe and DejaVu Sans Bold are needed for the exports. The score and effects are taken from the project's existing original audio. The comparison does not change the 80-second cut in the playable page.
