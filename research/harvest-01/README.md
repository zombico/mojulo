# Harvest 01 · What travels from the asteroid?

This is the original Harvest 01 record. The [1228b closing test](../1228b/WEBGPU.md) adds the second harvest, WebGPU for The Survey, and tide-responsive dock cranes for Low Water. Rebuilding here gives those newer pages. The earlier census below remains pinned to the original files.

**Keep the terrain measurement and the sunlight. Leave the mechs on Mars.** The second example is a mail launch crossing Wick Sound. A change of light changes the view. A change of tide changes the passage. The distinction is the first thing to check when bringing a tool into another game.

## Play the comparison

Use Node 24 from the checkout or the supplied source directory. Choose two unused destinations.

```sh
node research/1228b/studio.mjs new ../asteroid
node research/harvest-01/studio.mjs new ../coast
```

Open the HTML files in the two `rev-0001` directories in a WebGL 2 browser. Both builds work offline. No installation is required.

1. In **The Survey**, choose **Compare lighting** or press L during combat. An incoming mortar continues on the same trajectory. The old lighting, the three new looks, first-person view and boost gauge all remain available.
2. In **Low Water**, choose **Set course**. At 0.16 m the direct route grounds on a sandbar. Press L to move the sun. The launch stays put. Raise the tide to 1.30 m and it continues to the lighthouse. This moves the water plane immediately. It is a playable rule, with no fluid simulation.
3. Restart and tap the deep water around the bank to take the longer route at low tide. The gold circle marks the berth. Save a Visit in mid-passage, reopen the downloaded page and resume. The chart and light can be presented afresh without losing the course.

## Three different counts

The source comparison pins `1228b-consolidated` at `76fb3bece6ac57e834fc82dc23427ee694c076ff`. The working Sunlight build includes later local work on Footfall, Rock Hydra, piloting, boost and lighting. The branch and the local page were at different stages.

**Repository.** At the pinned revision, 142 of 15,921 tracked files are under `research/1228b`. Of these, 34 belong to the Survey project, assets, docs and checks, 104 to the six Star Platinum studies and four to Earth 09 and 10. Some studies call the mission as a test. They are outside the game’s runtime. File counts describe location only. Other parts of the repository also contain games, research, assets and old Studio code.

**Build.** The campaign and frame builders supply the Vanguard and Cole and the starting rig for the Rhino. The local builder prepares clips and geometry. Rock Hydra's shell and moving fittings are authored locally. The generated actor archive, 328,073 compressed bytes in Sunlight, is an output of both. Three.js is third-party. The offline packer and project history run on Node. None of these costs or contributions can be inferred from how many browser functions are shared.

**Browser.** The following numbers count UTF-8 source bytes in the Visit kit and the emitted game module, including shader strings, recipe, comments and launch code. The embedded DATA value, including Three.js, textures, sound and generated geometry, is excluded. Markup and CSS are excluded. The shared column counts exact copies of the four named module bodies below. The remainder includes the game's custom work, still-local reusable ideas and glue. This is a conservative code-sharing measurement. It says nothing about the share of creative effort or the completion of Mojulo 4.0.

| Fresh page | Counted bytes | Shared module bytes | Local and glue | Shared |
| --- | ---: | ---: | ---: | ---: |
| 1228b checkout | 69,119 | 6,021 | 63,098 | 8.71% |
| Sunlight before extraction | 167,530 | 6,021 | 161,509 | 3.59% |
| The Survey after extraction | 170,349 | 11,967 | 158,382 | 7.02% |
| Low Water | 29,022 | 11,967 | 17,055 | 41.23% |

The denominator grew while the original shared code stayed at 6,021 bytes. In the extraction the local portion shrank by 3,127 bytes, while the whole module plus Visit grew by 2,819 bytes. The new parameters, checks and lifecycle support cost space. The gain is that the coastal builder needs no Survey files. Do not optimize for a larger percentage.

[The census](census.mjs) accepts fresh pages from these builds. It checks exact source strings, so a minifier or different module revision needs a new attribution pass. [Measurements](measurements.json) include page hashes.

```sh
node research/harvest-01/census.mjs ../asteroid/rev-0001/The-Survey.html ../coast/rev-0001/Low-Water.html
```

## What became shared

| Responsibility | Shared code | What each creator supplies |
| --- | --- | --- |
| Player handoff, already available | [Visit](../../packages/visit/kit/visit.js) · 3,928 bytes | What time means, what to keep, how to pause and resume |
| Detail choices, already available | [Surface budget](../../world/render/surface-budget.mjs) · 2,093 bytes | Which surfaces need exact detail, the cost of omission and the allowance |
| Physical surface and mesh | [Height field](../../world/height-field.mjs) · 2,355 bytes | Samples, units, bounds, stride and which patches to draw |
| Sunlight across fixed geometry | [Static sun](../../world/render/static-sun.mjs) · 3,591 bytes | Casters, direction, projection sizes, colour, bounce, lamps and material response |
| Creator history | [Project](../../world/level/project.mjs) · Node | Recipe validation, format ID, page filename and build function |
| Offline page assembly | [Portable page](../../world/level/portable.mjs) · Node | Interface, assets and code. Each game registers its own Visit adapter |

The height field uses one triangle diagonal for queries and the fine mesh. The optional coarse mesh keeps every boundary vertex. In Survey, the route and the feet depend on the same field. In Low Water, the condition is `tide − draft − bed height ≥ 0` at the keel sample. A boat has a single physical probe in this small example. Its hull may overlap the bank at the limit.

The sun projects opaque static meshes at two scales. It borrows geometry without changing visible mesh selection. Change the unit light direction to recast shadows. Call `invalidate()` after a caster moves and `dispose()` when retiring a scene. The caller must cover the relevant depths and choose biases. Moving mechs, lamp pools, warm Mars bounce, the marine palette and wave reflections stay in their respective games. There is no assumption of combat in the shared tools.

## Change a rule and recover

```sh
node research/harvest-01/studio.mjs revise ../coast 1 '{"tide":1.3}'
node research/harvest-01/studio.mjs inspect ../coast
node research/harvest-01/studio.mjs restore ../coast 2 1
```

Revision two opens with the direct route available. Revision three republishes the original page bytes. This history belongs to the creator. A Visit carries the player's current passage. A change to the creator's next build does not rewrite a player's existing download.

## Evidence and remaining work

- An isolated rebuild used the four new shared source files, the budget, Visit, Three.js, notices and the five coastal files. Its output was byte-identical without the Survey tree, campaign library or npm dependencies.
- At 60 steps per second, the direct route grounded after 167 movement steps. The high route arrived at step 359. The low detour arrived at step 393. The clock in this example advances on movement. Waiting at the bank costs no movement steps.
- An offline browser changed sun and detail allowance while the launch was under way. The Visit stayed equal. The downloaded passage in a new browser reached the same shoal. Raising the tide let it finish.
- All 24 sampled Survey frames at 800 × 450 matched the previous Sunlight page in software WebGL. The samples cover orbit, the ridge, the Rhino, two chase positions and a cockpit attack across four lighting setups. The two combat Visits still resumed to victory. This does not measure frame rates on hardware or human readability.
- The source can inspect and revise projects from both prior Survey versions, then restore their original bytes. The work is local research. Public 3.3 commands and the native project format are unchanged.

```sh
node research/harvest-01/verify.mjs
node research/1228b/verify.mjs
node research/1228b/footing-check.mjs
CHROMIUM=/path/to/chromium python3 -B research/harvest-01/browser.py
CHROMIUM=/path/to/chromium python3 -B research/1228b/browser.py
BROWSER=/path/to/chromium python3 -B research/1228b/compare-lights.py The-Survey-Sunlight.html ../asteroid/rev-0001/The-Survey.html
```

Browser tests use Playwright. The optional old-page comparison also uses Pillow and the previous Sunlight HTML. Run `node docs/4.0/check.mjs --1228b` for the full checkout checks.

**Next candidate.** Test the relation between a changing resource and a decision the player can still make. In one world a reserve determines whether a boost can clear a mortar. In the other, draft and tide determine whether the keel can cross. Try handing the next creator a way to query that margin. Keep the gauge, warnings, units and controls local until the second use shows which details actually travel.
