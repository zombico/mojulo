# Bellwater Cut · Sky S18

Open Sky-S18.html in a desktop WebGL2 browser. Tour walks the trail to the bell. Lower trail starts at the east landing and descends to the ledge beneath the arch. Drag during a tour to take over. WASD or arrows walk, Shift speeds up, F switches flight, Q and E change flight height and R resets. Orbit supports right-drag pan and wheel zoom. Plan shows both routes. Clay reference toggles the original S17 B image, separate from the 3D scene.

## What survived the descent

The market runs along the west bank, the bridge spans 11.875 m, and the planter directs movement around the maple. The market roof and limestone lip are separate masses. The camera can cross behind the scene. The river remains open upstream following A. The two stair flights follow A and B despite the single flight in C. Clay shading uses an inspection light, shadow and ambient occlusion. There are no painted scene textures, weather or Sand passes.

The S17 scale of 32 plan pixels per metre is assumed. The 30 risers climb 5.40 m. The final tower approach turns around the upper stair opening to stay on supported ground. That changes the projected route from 65.22 to 67.07 m. S17 provided no dry path under the arch. Sky added 25 steps down to a ledge at −4.50 m, 0.43 m above the static water. This branch measures 32.16 m from the east landing. Both are projected lengths.

The 5,690 movement checks cover both directions on the two paths at ≤35 mm intervals. The walk solver checks the centre and four footprint samples against support and clearance, nearby props against simple footprints, and adjacent elevations against a step limit. Maximum measured step was 0.18 m. This is a sampled navigation model. It does not guarantee full body collision against every rail or decorative rock. The gross support sums in Plan include occupied space and overlaps. They cannot be read as net walkable area. The cliff strata, foliage, waterfall and masonry remain coarser than B. The clay water and cascade are fixed shapes.

## Earth handoff

Use Sky-S18-Rain.json for vertical rainfall, Sky-S18-Audit.json for exact addresses, and Earth-check.json for one tick of the unmodified D09 headless owner. Start dry. At tick 1 the market under both rock and roof recorded 0 mm, the open plaza 1 mm and the lower ledge under the bridge 0 mm. The market probe moved into the clear aisle to avoid the stall. The plaza probe is outside the canopy. These are three observations, not prescribed material states.

The full sky.physical/1 file has 103,072 patches. It exceeded a 3,900 MiB JS heap in the D09 spatial binning pass. The 10,974-patch vertical subset keeps all 117 receiving quads and prunes non-intersecting occluders using projected bounds, height and vertical-ray degeneracy. A separate per-receiver comparison of full versus reduced geometry found identical exposure at all 1,023,615 local cell centres, including 447,766 exposed. D09 agreed on the totals. This equivalence applies only to vertical access on these receivers. Do not use the reduced file for horizontal contact, angled sunlight or scene reconstruction.

The full export omits decorative relief. Triangular fringes occlude without storing water. Numbered keys are scoped to this frozen snapshot. Rebuilding after changing authoring order needs a new revision and explicit correspondence. This study supplies no edits to the S16 identity contract.

## Reproduction

Run python3 build.py and node verify.mjs, then node rain.mjs, node compare.mjs and node earth.mjs. Tested with Node 24. Optional browser smoke test uses Python Playwright and a Chromium executable set by CHROMIUM_PATH. The S17 plan, reference, Three.js licence and D09 runtime subset are included. The archive builds the viewer from source. The separately supplied HTML works standalone.
