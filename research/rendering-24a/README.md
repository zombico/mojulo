# Phase 24A · From Shrine to a resident frame

Base [Phase 23](https://github.com/zombico/mojulo/commit/28ddfdb50766b73da93a1416d7d5363f69c4c790). The [game audit](../../docs/4.0/GAME-ENGINE-AUDIT.md) still applies to the controller. Before connecting Studio Play, give the renderer a data boundary that works without a scene library.

## Replay

From this directory on Node 24.24 and Python 3.12, using a fresh output path and an LF checkout, run

```sh
NODE_OPTIONS="--import=$PWD/guard.mjs" node replay.mjs frames
node compare.mjs frames
node bellwater.mjs
python3 -B illumination.py
```

The first command also works without an output path. It bakes five fields in a temporary directory and removes the test save afterwards. The second writes **Shrine-Harbour-24A.html** with recorded PNGs and a comparison slider. Use a new folder for another run. The third runs a separate legacy geometry check. The fourth needs NumPy 2 and SciPy. No original archives, browser, GPU or npm install are needed for these replays in the source checkout.

The guard rejects Three and scene-three module resolution, including in Node child processes inheriting NODE_OPTIONS. The resident replay passes. As a negative control, running bellwater.mjs under the same guard fails at three.core.min.js. This is a module check, not a sandbox.

## What was recovered

The [source map](sources.json) records SHA-256 for eight source archives and 21 selected member mappings. Eight files are exact copies, ten mappings reuse existing code including a shared engine and three are adaptations. Existing matches allow trailing whitespace. Original archives stay outside Git. To verify against local originals, run `python3 verify.py /path/to/archives`. For the merit study, supply the outer research handoff. The script reads the nested archive directly. No viewing pages, minified Three bundles, reference imagery, private links or generated binaries were copied into this branch.

| Lineage | Landed work and evidence | Boundary |
| --- | --- | --- |
| Benevolent Shrine 39–41 | Existing [screen geometry](../../docs/4.0/world-engine/geometry) matches all three recovered instruments. The independent full mesh test reproduces [91,103,117] → [117,117,117] sheltered paths, 1320 → 1080 open rays and 12 → 160 blocked speech paths. | Intersection proxies. The [fixture generator](../../docs/4.0/world-engine/geometry/fixtures/engine.mjs) uses Three core. [Browser build](../../world/browser/build.mjs) imports it too. |
| Shrine × Virtual GPU 05 | Reuse [palette solver](../../control/lib/graph/color-theorist/light.js). Preserve [material function](reference/depth.glsl) with original slope, cavity and face controls. | GLSL needs the original texture and shader context. No WGSL compilation or visual equivalence claimed. |
| Stillwater 06 | [Decision reader](kit/engine.mjs), [surface addresses](kit/contracts.mjs), [field bake](bake.mjs) with imports redirected to the existing control graph. The original [fitSand](../../control/lib/graph/paint-2d/sand.js) reproduces the archived fit JSON byte for byte at 0, 4096, 12288, 24576 and 49152. | The selected 24576 budget laid 22581 grains. This is offline material preparation. Retain only Prime as save owner. The recovered createWorld experiment is never started. |
| Digital Sand 01 | [Rill](kit/rill.mjs) rebuilds the [47-pour season](reference/season.json) exactly from seed and events. 579447 cut = 555097 retained + 24350 outflow. | Grid parcels have no kg conversion. One shared demonstration field modulates colour. No changes to collision, strength, time or the save. |
| Catapult GPU 23A | [Band coverage](reference/band23.glsl) extracted from the candidate surface and translated to CPU for the harbour joint filter. | The full Sunwell material, reflection, camera and sky still require their host. GPU 21 and GPU 22 variants remain separate. |
| Virtual Illumination 03 | Original [sample retention](reference/visit.py) passes a synthetic occlusion and zero-budget probe. Nine visits reach the 6000-record cap and retain earlier evidence. | Separate Python reference. No illumination cache in the live renderer and no device timing inference. |
| GPU Merit Field 06 | [Policy A](kit/merit06.mjs) with named exports requests different coverage at the same last two camera positions after different histories. | A bounded 1D example. No automatic culling of off-screen contributors. |
| Catapult GPU 28 | [Original replay](reference/gpu28.mjs) reproduces 19736 decisive comparisons for each of three policies. | Utility ranges are supplied. This is a decision study, not GPU performance. |

## The crossing

[projector](harbour.mjs) reads Earth, Sky and the placed blocks of an open reciprocal world. It uses the resident's camera, including pitch, and carries helper geometry from the resident scene. It produces a JSON-compatible packet of faces, fill, surface IDs, camera, background and viewport. A surface address is local to the session and accepted recipe. Recreate the projector on world change. A moved block keeps its material identity. Never key a shared cache solely by block number.

The recovered reader distinguishes shape, palette and lens inputs. Only the light solve is cached. Geometry is rebuilt and pixels are redrawn on every call. The test turns the camera, relights it, returns to the first frame and checks the checkpoint and Rill bytes are unchanged. It then replays duty, need, water, consent and a joint slide. The before and after push use the same camera. Opening the save in a new projector reproduces the final PNG exactly.

The [CPU rasterizer](../../world/eyes.mjs) accepts an optional trusted function on a transient mesh. After depth testing it reconstructs the point in metres and passes the face, X, Y, Z, approximate footprint and packed RGB to the sampler. The default path keeps the original flat fills. The packet itself carries no code. [materialize](harbour.mjs) builds face-local coordinates, applies the fitted field, Rill and joint filter, and returns a temporary CPU mesh. The palette, chart mapping and modulation are new integration choices. The angle-independent footprint approximation needs refinement for grazing surfaces.

## Next implementation boundary

1. Freeze a versioned packet for buffers, local coordinates, material handles, lighting and view data. Keep authoring, movement and persistence outside the backend. Check clipped surfaces, moved props and occlusion at the same saved tick.
2. Implement native WebGPU submission and WGSL sampling alongside the CPU reference. Exercise adapter absence and device loss. Compare depth, silhouettes and surface identity before evaluating colour and timing. The archived research did not establish hardware performance.
3. Move the [Studio resident route](../../control/app/prime-world/route.js) from emitThreeWorld to that backend after parity. Keep the original 3.3 authoring preview isolated during migration. Replace the Bellwater mesh generator before claiming a Three-free build.
4. Reconnect continuous execution and controllers only after rendering can repeat a frame without advancing a turn. A full game export, animation, device tests and native rendering remain open.

This is a selected recovery of executable primitives and references. The original artistic scenes, every intermediate study, the full merit suite and the later illumination experiments have not been ported.
