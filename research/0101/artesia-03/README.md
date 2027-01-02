# 0101 × AR03 · The Inheritance of Form

AR02 recovered the adventure but lost the cast. The first thing to check in this study is whether the woman leaning into a sword cut is recognizably the one who came up the quay to talk to Carys. Open Cast to rotate the five speaking or fighting figures, switch Artesia's clothes, then close Cast and follow the same journey.

## What the old game actually did

The [published Lagoona demo](https://github.com/zombico/fable-of-artesia-mojulo-demo/tree/4841c11c670a9ed33045e381451ae9e1744f3589) credits 3.2 and the Artesia v3 work at 45361dec8. The later 3.3 rail carries the authoring knowledge. These are separate sources of evidence.

- The [hero row](../../../control/lib/graph/gameworld/hero-rows.js) defines an anime swordswoman with a blonde bob, red and gold tunic, dark leggings, boots and cape. The [look compiler](../../../control/lib/graph/gameworld/hero-looks.js) turns that direction into figure orders. Travel and battle have separate records for the same person.
- The [world](../../../control/lib/graph/gameworld/artesia.js) supplies the stakes and Ramba's two appearances. His travel light is blue. The close view is an old soldier with wings and a white moustache. The rescue changes what the player sees and what Artesia can do.
- The [figure channel](../../../control/lib/graph/scene/channels/controllable/index.js) packs bone heads, rotations, weighted corners and per-clip position scales. Use the harbour pool for Carys and the ruins pool for the other shipped figures. The two escorts and the road sentry share a design and have independent poses and combat state.

## How the 4.0 work participates

1. **Body.** inherit.mjs measures corresponding arm and leg rings on both compiled appearances of Athletic Ira in Game Studio C17. bind.py applies the radius ratios with the existing joint weights to all six equipped and travelling skins. The effect fades toward the hand, shoulder, boot and hip. This preserves Artesia's own face and equipment. Her equipped guard mesh has 77 joints and 40,034 triangles. The first fit moved 36,088 triangle corners, including duplicates.
2. **Performance.** At the coast's regular speed of 5.52 m/s the sample spans 31 simulation ticks. It uses the posed cel knee surface and the hip, ankle and toe landmarks. performance.js aims the original leg segments through those directions and adjusts height for the supporting foot. Sword actions, dodges, upper-body movement and conversation poses come from the cast's clips. Alternate costumes inherit missing actions by joint name. This transfers selected anatomy and one running cycle. It does not replace the entire rig or solve foot placement on arbitrary terrain.
3. **Story.** The AR02 controller still owns combat, inventory and the rescue. A hand carries the light while the captain lives. After the rescue trigger Ramba speaks in person, then travels as light. The journal reads the same events. The guard returns when he finishes speaking. The painted plate stays in the book.
4. **Camera.** The opening, dialogue, chase, fight, overhead view and cast inspection all draw the same live rigs. Inspection pauses the expedition. Walk or choose Watch route to start. Use Play from here to take over. WASD moves, J cuts, Space rolls, K guards, E interacts and P pauses. See [the route study](../artesia-02/README.md) for the sentry test.

## Rebuild from the portable archive

In the AR03 directory of Artesia-03-Study.zip, run these commands with Node 24.

```sh
node test.mjs
node build.mjs
```

Open Artesia-03.html in a WebGL 2 browser. The compact cast, motion, story, painting and Three.js files are included. These two commands run offline without either earlier archive. The original route notes sit beside their JSON layouts. The browser checks require Python Playwright and CHROMIUM set to a Chromium executable.

## Regenerate the fitted characters from source

Use Node 24, Python 3.10 or newer, Git and the checkout's installed control dependencies. Put the original Artesia-02-Study.zip and Game-Studio-C17.zip beside your working directory or supply absolute paths. From the root of this branch run

```sh
python3 research/0101/artesia-03/rebuild.py Artesia-02-Study.zip Game-Studio-C17.zip
```

The script works in a temporary directory, fetches only the required demo figure paths at the pinned revision, runs the AR02 tests, compares all twelve results and writes Artesia-03.html. Use --demo with an existing demo checkout at that revision to avoid fetching. Set BOARD_CONTROL for an alternate control directory. With Playwright installed, set CHROMIUM to the executable and add --browser to check the cast, wardrobe, journal, takeover, route logs and sentry. The output requires WebGL 2 and DecompressionStream. The shape compiler and demo checkout are build inputs only.

## Evidence and limits

Two builds were compared byte for byte. One used the packed cast and the other regenerated the figures from the pinned demo, the two earlier archives and the project source. All twelve route records matched AR02 with the original quest code. The Node suite checked sixteen sentry interventions. Chromium ran the standalone page offline and confirmed each route’s final HP and event log, keyboard takeover, guard, journal states and the narrow layout. The tests also opened the cast during dialogue, checked that the story stayed still, and changed apparel during travel before drawing the sword in combat.

The nine exported records passed geometry and clip length checks. Sampling 350 idle and action poses across those rigs produced finite bone transforms. Visual inspection covered the shore, run, quay, sword fight, rescue, guard and all five cast views. These are functional checks with selected frames. They do not establish frame rate or continuous foot contact on other terrain.

This is a research adaptation of the coast expedition using the project’s own cast. It leaves the published demo, the main game, Prime and the shared engine unchanged.
