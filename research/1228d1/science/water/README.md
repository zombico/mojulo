# The Water That Went Around · Six 3D views

A spillway can look exactly the same while electrical output doubles. Where did the extra water come from?

## Run the experiment

From the repository root, use Node 24 to build a single offline HTML file. Open the output in a current WebGL 2 browser with import maps enabled. The build embeds the checkout's Three.js distribution and license. No package install or network request is required.

```sh
node research/1228d1/science/water/build.mjs Water-Lab.html
node docs/4.0/check.mjs --1228d1
```

1. Start with **Flood**. Pause the spillway. Select **Ordinary river**. The gates dry out. At the generator, compare the two readings. Both trials send 40 m³/s through the turbine.
2. Select **Divert 20** and **Pin current**. Keep the spillway at its default camera. Select **Draw down**. Toggle **View reference**. Which measurement explains the extra 9.562 MW?
3. Switch to **Plant** and watch the right-hand tailwater outlets. The gates still pass 80 m³/s. The turbine now passes 40 instead of 20 m³/s. The difference comes from the reservoir. Over 60 s, 1,200 m³ leaves storage.
4. Try **Shutdown**. The spillway remains active while the nozzle, buckets, rotor and electrical output stop. Try **Lower head** against **Flood** to separate changes in jet speed from changes in discharge.
5. Use **Edit inputs** to design a new intervention. A trial that would empty storage before the minute ends is rejected. **Save comparison** writes a versioned pair. Replay it from the repository root with the command below.

```sh
node research/1228d1/science/compare.mjs replay Hydro-comparison.json
```

The saved pair records the scientific inputs and outputs. Camera, playback, lighting and detail are local viewing choices. The film and plate scripts specify their own camera and time. For controlled screenshots, pause before changing a trial. Drag to orbit and scroll to zoom.

## What each view observes

[The binding](binding.mjs) reads all six existing scenario designs at the same nominal operating point. It keeps selected dimensions, pivots and seven spillway profiles. [The renderer](scene.mjs) rebuilds the exterior as one installation observed by three cameras and gives the machinery three enlarged cutaways. Changing a trial preserves the viewing angle and the shape of the installation. Existing 3.3 recipes still use their original single flow.

| View | Measured reading | Visible response |
|---|---|---|
| Dam | Base pressure from prescribed head | Two routes and a separate storage gauge. No inferred elevation curve. |
| Penstock | Jet speed from effective head | Flow tracers and jet width. A filled pipe can be stationary. |
| Turbine | Shaft torque | At fixed head, reducing flow reduces torque while operating speed stays constant. |
| Generator | Electrical MW | Shared shaft speed. The green segments round the fraction of Flood output to 18 steps and saturate at Flood. |
| Plant | Turbine discharge plus spill | Turbine return at the powerhouse and bypass at the gates. |
| Spillway | Spill divided equally over seven gates | Gate lift, sheets, impact ripples and mist vanish at zero spill. Ambient water motion continues. |

Every view references one [hydro-split/1](../hydro.mjs) result. Nonzero discharge uses the existing [hydro energy chain](../../../../control/lib/graph/physics/hydro.js). At zero discharge the machine is stopped explicitly. The UI narrows the numeric range for display and accepts whole numbers. The one-minute balance uses prescribed head, fixed efficiencies and an initial 6,000 m³. Neither storage capacity nor gate hydraulics, start-up, inertia or grid control is simulated. Architecture, pole count, lights, foam, surface waves and spray are illustrative. The two machine cutaways use different orientations. Shaft motion is slowed eightfold at normal playback.

## Virtual GPU and rendering

The [construction budget](../../../../world/render/construction-budget.mjs) selects one of three grid resolutions per surface using authored view priorities and zoom. The cost is two triangles per grid cell. Exterior views reserve grids for both water bodies and seven sheets even when gates are dry. Interior estimates count a representative curved profile for each of three families. Counts exclude repeated instances, static structures, shadow maps, particle work and shading. They are useful for comparing detail decisions within a view. They cannot predict device frame rate.

| Default camera | Low grid triangles | High grid triangles |
|---|---:|---:|
| Dam | 11,936 | 49,776 |
| Penstock | 2,272 | 10,944 |
| Turbine | 2,272 | 10,944 |
| Generator | 1,888 | 13,312 |
| Plant | 11,952 | 50,464 |
| Spillway | 8,472 | 41,920 |

The renderer uses instanced geometry, a seeded landscape, material grain, direct lighting, shadows and [procedural water shaders](optics.mjs). Stationary shadow maps are reused while the water animates. The browser backend is WebGL 2. The Virtual GPU makes allocation decisions in JavaScript. No native WebGPU performance claim follows from these captures.

## Reproduce the observations

The branch check runs [the model tests](check.mjs), covering six views over 428 input combinations including 68 stopped machines, budget limits, offline packaging and module syntax. The optional browser checks use Python Playwright, Chromium and software WebGL. The film also requires FFmpeg with H.264 support. Set CHROMIUM to the browser executable path. Run from this directory with the HTML built above.

```sh
python browser.py ../../../../Water-Lab.html "$CHROMIUM"
python plate.py ../../../../Water-Lab.html "$CHROMIUM" Water-Six-Views.jpg
python film.py ../../../../Water-Lab.html "$CHROMIUM" Water-Circuit.mp4
```

The browser test compares raw canvas exports at a fixed 544 × 340 viewport and time within one browser session. It checks identical spillway frames for Divert 20 and Draw down, different plant frames for that pair, and identical generator frames for Ordinary river and Flood. It also checks motion at two times, shutdown, viewing controls, rejected storage, mobile width and a downloaded comparison replay. Exact pixels can vary between devices. An orbit that reveals the turbine outlets can legitimately distinguish two equal spills.
