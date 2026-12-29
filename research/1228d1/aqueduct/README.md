# 1228d1 × Rūpa · The Weight of What Remains

The Hanging Aqueduct is a game experiment. A moving bronze carriage changes the weight carried by each bearing. A failed seat changes the allowed motion. A falling span discovers a new seat. Each new resting condition has to carry the weight again.

## Visit

Open Hanging-Aqueduct.html in a WebGL 2 browser. Select Flood and watch at half speed. Select Show loads before release to see the distribution. Drag to orbit, scroll to zoom or double-click for the gallery view. The gold tick marks the 1.25 second release. Green ticks mark contacts. Use 1–7 to run a preset, space to pause, comma or period for 1/60 second steps, L for the load display and H to hide controls. Focus the canvas for shortcuts.

Try Lock and Shore. Each spends two units. Enter Work orders and add 200 kg in Test the landing. The locked span loses its last margin while the shored span still holds. This extra load is an inspection query. It leaves the replay unchanged.

Try Flood, select At rest, then switch Clear broken masonry on and off. The main pier breaks above its basal courses. The retained courses catch the deck at 0.92 m. Clearing them exposes the 0.39 m low bed. Clearing selects an alternative replay starting before the event. Loose fragments are visual and do not individually carry load.

## What each pass owns

1. **The support that prevents a fall.** The new optional Rupa function bearing(loads, seats, g) accepts positive masses, horizontal coordinates and disjoint seats with centres, half-widths and vertical limits. Gravity acts down. The previous area-based loadPass remains available for existing games. The new function handles one vertical cross section.
2. **Redistribution.** The solver sums weight and first moment, then finds nonnegative reactions. Two point seats have unique reactions. More seats use an equal-stiffness spring approximation and remove tensile reactions. At the outside edge a single patch can move its resultant to the rim. A centre of mass beyond the available footprint gives a pivot. No contact gives free fall. An overloaded seat retires and the solver repeats.
3. **Geometry at failure.** The build invokes the existing playscape Voronoi cleaver with seed 1228. The structural shaft core is partitioned into 38 pieces. Exposed internal faces carry a different material. The normal pier has separate decorative mouldings. Decorative detail is omitted from the fractured core.
4. **Motion.** The first tip integrates gravity torque about the contact edge at 480 Hz. Impact time comes from intersecting the deck with the first reachable bed. The carriage stays secured at its final location. The lower end of a tipped deck can become its next pivot. Subsequent rotations interpolate with constant angular acceleration calibrated to the potential loss. The brief 0.19 s pause before a second failure is authored. The released supports in salvage and lowering scenarios are abstract removals.
5. **Light.** The same mesh poses enter the camera, reflected view and directional shadow map. Static scenery keeps a separate shadow map. Moving the camera at a frozen instant keeps the uploaded geometry. The water uses a lower-resolution mirrored pass. Contact cues add dust, spray and ripples. Dust and spray are depth-tested sprites. The flooded basin is a backdrop and the flood is a scripted reduction in bearing capacity.
6. **A new foundation.** The landing query transforms the load centres and recomputes reactions at the new contacts. Overloaded remaining seats can fail again. The final query can accept extra ballast. This is a bounded rigid-body model for gameplay. It excludes lateral slip, impact strength, elastic waves, fluid pressure and interacting loose fragments. Values and capacities are illustrative. No real-world engineering conclusions follow.

## Equal-budget trials

Five fresh agents received the same simulator, command menu and starting state. Each had up to eight valid observations and five work units per plan. The budget constrained observations and in-world actions. It did not equalize inference tokens or wall time. These are five individual investigations, one per objective. The agents saw the pre-landing endpoint tool. The landing and force checks were performed separately afterwards.

| Objective | Selected orders | Cost | Observations | Result in the release model |
|---|---|---:|---:|---|
| Preserve both original supports at least cost, then maximize minimum reserve | shore | 2 | 3 | East retains 13.805 kN of capacity |
| Recover the east pier with the carriage aboard and deck level | east, shore, lock | 5 | 6 | Timber carries 58.860 of 62 kN |
| Complete traversal with both piers at least cost | shore | 2 | 4 | Carriage finishes at +2.4 m |
| Repair without temporary works while completing travel | sleeve | 3 | 7 | East retains 19.570 kN |
| Lower the span onto both low beds with no tip or crushing | east, west | 3 | 8 | Deck drops level. Removing the carriage too costs six |

The saved brief and 28 observations are in trials. Run the trial harness with a new name in a writable directory. Each invocation below represents a fresh plan.

```sh
node research/1228d1/aqueduct/lab.mjs visitor
node research/1228d1/aqueduct/lab.mjs visitor east shore
node research/1228d1/aqueduct/lab.mjs visitor east shore lock
```

## Build and check

Use Node 24 in the source root. No installation is needed for these two commands.

```sh
node research/1228d1/aqueduct/build.mjs Hanging-Aqueduct.html
node research/1228d1/aqueduct/check.mjs
```

The check covers all 22 valid order sets, 97 sampled travel settings and two bed states. Some combinations lead to identical states. It checks force and moment balance, contact positions, continuity, energy loss, fracture volume and the saved trial records. Angular energy is checked against gravitational potential, an independent calculation using the same model. A complete checkout includes this test under node docs/4.0/check.mjs --1228d1.

For optional browser checks, enter research/1228d1/aqueduct, run node build.mjs, then python3 test.py with Playwright and Chromium. plate.py uses ImageMagick. film.py uses FFmpeg. The silent reel samples three time windows with moving cameras. Its capture preceded a small numerical integration correction. The interactive study and tests use the corrected solver.
