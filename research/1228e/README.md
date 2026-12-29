# 1228e · Engineering and Exports

A creator should be able to close a project while something is still in motion, give it to somebody else and trust what happens next. Start with [Westward Harbour](#export-westward-harbour). Offer duty to the West keeper. Save **before** they accept.

The [1228e thesis](../../docs/4.0/1228e.md) asks which parts of a studio a creator can leave behind. These checks start from the 1228d1 preservation merge at `16ac878e7cb12fa65fefeb0c7186e7ed12a9dbe4`. They bring Engineering 01–04 into the checkout alongside the [D1 crossing](#the-last-crossing). They do not publish a package or deploy a site.

## System consolidation

Start with [E01 · The Whole of Mojulo](census/README.md). The census traces the installed tools and build contents back to source, records the character handoff from C and identifies the first runtime decisions for E02.

## E02 · One World, One Runtime

The [resolver](../../control/lib/prime-world/runtime.mjs) checks the actual runtime package at dashboard launch and in the isolated worker. [Named save handling](../../control/lib/world/named.mjs) is shared by the agent, Studio and the CLI. Each writer checks both clocks. The store still checks the transaction at commit. Previewing a turn or an attachment changes neither clock.

Read the [operator guide](../../world/README.md#discover-the-runtime) for the meaning of a listing. In the checkout, use Node 24 with the control dependencies installed. Run each command from the repository root.

```sh
node world/audit.mjs
node world/agents.test.mjs
node world/studio.test.mjs
node world/recipes.test.mjs
node packages/world-runtime/test.mjs
node packages/world-runtime/cli.test.mjs
```

Use [the installed check](../../packages/recovery-candidate/world.test.mjs) with the directory produced by the [recovery installer](../../packages/recovery-candidate/README.md). It runs the actual dashboard and both CLIs in a new home. The checkout audit separately tests missing, mismatched and broken installations.

## E03A · Character Creator

[One persistent inhabitant](../../world/CHARACTERS.md) takes the resident role in a named world. The shared runtime imports a selected C project resident, tracks edits independently of play, and carries identity, appearance, practice and equipment through checkpoint JSON, playable HTML and private saves. The existing hero library owns the source recipe. A world adopts its name only on an explicit request.

Run `node world/character.test.mjs` for a complete offline return trip. [CLOSE 01–04](character/README.md) preserves the source and replay checks. Detailed character rendering and timed performance remain separate from the map display.

## E03B · One Character, Many Performances

[Approve and recut a take](../../world/PERFORMANCES.md) from the existing resident. The film clock, 2D rig and acting tracks drive the same C performance. Run `node world/performance.test.mjs` to compare every sample against the 2D compositor, recut a held pose in a playable HTML copy and reopen it after the resident changes.

To check a multi-take screening and import its checkpoint, run `node world/performance.test.mjs /path/to/The-Right-to-Inhabit.html` with the original CLOSE 05 handoff.

## E03C · One Object, Many Forms

[Mount and revise the Tide Bench](../../world/OBJECTS.md) on an ordinary harbour deck. The existing tooling parts index, print-bed planner, greybox geometry and STL writer work in the installed library and offline. Run `node world/object.test.mjs` to verify placement against collision, compare revisions, check the emitted triangles and resume from playable HTML. The product and drawing studies remain available for designs beyond the box assemblies supported here.

## E03D · One Game, Many Entrances

[Publish a release and return a Visit](../../world/GAMES.md). Live play and export resolve a stored game's levels together with their maps. Survey uses its verified project archive. Each Kurotani release keeps its own decisions and clock. Run `node research/1228e/games.test.mjs` for the transfer checks.

## E03E · One Instrument, Many Observations

[Build the field notebook](../../world/INSTRUMENTS.md) with `node world/cli.mjs --instrument notebook Notebook.html`. Use **Save record** to export a pair and `node world/cli.mjs --instrument replay FILE.json` to recompute it. The original D1 comparisons remain readable. The runtime supports nine instruments, including the independent Willowmere evaluator. The [checks](../../world/instruments.test.mjs) match 36 archived runs and reject a load change disguised as a support comparison.

## E04 · One World, Many Manifestations

[Save and verify a resident view](../../world/MANIFESTATIONS.md) across the installed command and offline player. Run `node world/render/view.test.mjs` for the Ember Pass budget and stale view checks.

## E05 · Stand, Star Platinum and MAHORAGA

[Plan a crossing and recheck an earlier note](../../world/GUIDANCE.md). Run `node world/guidance.test.mjs` for action costs, body limits, observation, clocks and stale permissions. A route note never commits a turn on import.

## E06 · Verification and Inheritance

[Choose checks and read the evidence](VERIFICATION.md). Use `node research/1228e/verify.mjs --changed --plan` to preview the route from the checkout.

## E07 · Exports and Recovery

[Choose a recipient and a continuation](../../world/EXPORTS.md). The CLI, installed library and Westward Harbour share the target writer. Native and browser saves use one public field list. Run `node world/handoff.test.mjs` to check fresh credentials, backup isolation, independent returns and changed files.

## E08 · Preservation and Removal

[Check what crosses into the runtime](PRESERVATION.md). The installed guide, Studio and offline player explain the decisions in ordinary language. Run `node packages/world-runtime/preservation.test.mjs` to trace the archived inputs and exercise the guide against an extracted package.

## E09 · Installed Candidate and Adapters

[Review installed capabilities and the release handoff](INSTALLED.md). The matching core, UI and runtime kit includes a local connection description and disposable checks for the Studio, agent and private recovery. See [installation and recovery](../../packages/recovery-candidate/README.md).

## Run the checks

From the repository root with Node 24 and Python 3, no package install required.

```sh
node docs/4.0/check.mjs --1228e
node docs/4.0/check.mjs --1228d1
```

The first command runs fresh model comparisons, the crossing in a clean folder, Survey calibration and input timing, both Harbour builds and an offline player under Node VM modules. It also checks saved Adapt sessions and historical renderer observations. Those records do not constitute new participant or GPU runs. Temporary builds and saves are removed.

## Export Westward Harbour

Choose a new destination. The builder uses the current browser runtime, Harbour constitution, standalone serializer and desktop shell generator. It substitutes the study's illustrated client. The desk rules now travel in the normal checkpoint module. No source rewriting or generated table is needed.

```sh
node research/1228e/harbour/build.mjs ../westward
```

To carry a live watch, add `--from SAVE` after the output directory. The illustrated client requires the Harbour definition. For other worlds use `node world/cli.mjs SAVE export --handoff NEW_DIRECTORY`. Run `node world/cli.mjs --handoff inspect ../westward` before installing desktop dependencies.

- Open `../westward/web/estuary/index.html` directly. For GitHub Pages, put the contents of the estuary directory at the intended site path, including the dotfile, notices and recipe.
- The Electron source is in `../westward/desktop`. Run `npm install` there, then `npm start` on a graphical desktop. The manifest targets Electron 44. The source output requires a runtime, and provides no signed installer.
- The two targets carry byte-identical HTML in a single build. A new build starts a new save identity. Local autosave depends on browser storage, profile and origin. Take a playable copy or a JSON checkpoint to move between machines.

Walk to the Tower before training and check that the refusal costs nothing. Learn signals from Ren, walk to the Tower, learn dispatch from Bea and go to the Desk. Offer the watch to West. Save both formats. Reopen and accept, record Ren's report, send water west, then walk to the Tower and return.

| Moment | Turn | Gas left | Duty | Pending | Water | Ren's report |
| --- | ---: | ---: | --- | --- | --- | --- |
| Offer and reopen | 5 | 19 | East | West | East | Clear |
| Accept | 6 | 18 | West | None | East | Clear |
| Report | 7 | 17 | West | None | East | Filed |
| Change flow | 8 | 16 | West | None | West | Clear |
| Return | 10 | 14 | West | None | West | Clear |

### Engineering 03 · Which histories can travel?

The old portable reader admitted a completed transfer on river revision 1. An offer and acceptance take two actions. Native import already rejected that save. [The shared reader](../../world/checkpoint.mjs) now derives possible public desk states from the actual river transitions, lazily through the requested revision. It caches only the reachable projections. Native and newly exported players check the same rule.

[The test](harbour/check.mjs) independently enumerates turn, offer, accept and report effects. Across the six-revision model, 260 of 504 candidate desk states can occur. This establishes reachability of the desk fields at that revision. It cannot reconstruct the full history of an individual player. Already distributed HTML retains its old code.

```sh
node --experimental-vm-modules research/1228e/harbour/check.mjs --sqlite
node world/browser/test.mjs
node world/browser/standalone.test.mjs
```

The slower SQLite option materializes every accepted example. The [optional live check](harbour/browser.mjs) uses Playwright and Chromium. Set CHROME to the executable if required, then run `node research/1228e/harbour/browser.mjs`. It exercises a local subpath, real downloads, reload, an edited save and a narrow offline window without storage. Running the Electron window and checking a deployed host remain separate. This builder supplies the illustrated client to the shared world exporter. The general export_game command is unchanged.

## Engineering 01 and 02 · What may change?

[Controls](controls.mjs) checks hydro views, the limit on inferring current from glow, a rim preview and the planted feet of Ren in Groundfall. At the passing pose the hip midpoint moves 97.03 mm while the tracked feet agree. The contour example pays in polygon sides.

[Adapt](adapt/check.mjs) checks the earlier recorded encounters against an action budget. A new import can retain the last fit while the permission to use it has expired. In the matched handoff, the three successors with a spent grant consulted, and the six with renewed or standing permission acted. The [candidate guard](adapt/guard.mjs) checks the current reading, scope, usage, verification cost and reserve. The caller still owns the grant ledger. This research does not install a permission service.

## Engineering 04 · What does a change of machine cost?

[The Survey](survey/calibrate.mjs) replays the live mission to a heavy shell in flight. Delaying boost by 28 steps preserves 100 hull. At 29 steps the pilot has 47 left. The recorded WebGPU and WebGL 2 comparison covers 24 configurations and 72 trajectories on software rendering. The verifier checks the saved readings against a new calibration. It makes no hardware timing claim.

[The timing comparison](survey/clock.mjs) reruns 456 synthetic schedules. With the same press 29.5 steps after launch, sampling once per frame gives 100 hull at 30 Hz and 47 at 60 Hz. Applying the press at the first step starting at or after the event gives 47 on both. Across the tested offsets, three hull decisions diverge with frame sampling and zero with timestamped steps. The comparison now uses the same input clock as new player builds.

[Check the player in Chromium](VERIFICATION.md#the-survey) for a paused return with a shell in flight, the one-step boundary, uneven frames, a short tap and late delivery. Hardware latency and pilot judgement remain open.

## The last crossing

```sh
node research/1228e/crossing/pack.mjs ../crossing
```

Give only the new folder to a fresh investigator. Start with Brief.md and an eight-call budget including replays. Record the choices, calls and any additional help separately. The isolated command shares the bridge instrument with Science Studio. It checks that Lock and Shore use the same mass and position. A pair of individually reproducible observations can otherwise describe two different loads. The model is an idealized game inspection. The automated check leaves blind successor performance open.
