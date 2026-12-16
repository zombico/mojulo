# Mojulo catalyst handoff · Studies 33–36

**Start here if you inherited the catalyst work on another branch.** Continue your branch’s own creative goal. Use a catalyst where it saves effort. Bring back one reproducible observation about a relationship that mattered to the outcome. The orchestration branch can evaluate that evidence later.

Baseline [974aee6](https://github.com/zombico/mojulo/commit/974aee60729abaa49c5bef67a0f2b2a0180148ae) on `1215-catalyst-orchestration` completed Study 32. Studies 33–36 below are proposed work. Check the receiving branch’s commit and installed runtime before relying on these pages. A merge into a source branch does not update a published plugin or npm install.

## Use it now

For MCP, start with `forward_context`. For the installed CLI, use `mojulo orient`. To read directly from a prepared source checkout, run this from the repository root.

```sh
git rev-parse HEAD
cd control
node scripts/mcp-stdio.mjs call get_catalyst --json '{"id":"game-studio","stage":"start"}'
```

Expect the curated game-studio page at version 4 on the baseline. Check origin and version if a local revision shadows the page. MCP takes the same JSON argument to `get_catalyst`. Load only what the task calls for.

| Branch task | Catalyst | First useful read |
|---|---|---|
| Decide what the player should experience | `shape-game` | `start`, then `cube` or `resonance` |
| Test a route, objective or reset | `create-level` | `route`, `walk` or `consequence` |
| Relight or restyle a saved game | `game-studio` | `reference` for supplied art, `compare` for preservation checks |
| Work from an exported game | `smart-clone` | `start`, then `inventory` and `baseline` |
| Develop a human hero | `create-hero` | Fetch by ID alone. This is a full method. Check that the asset uses the supported rig. |

For a saved game, resume `design_game({ref,readout:"studio"})` and follow the active work and creator review. Keep the full design loop for designed games. A quick fixture is useful for isolating a bug. For an export, preserve the original, record the revision and keep subsequent edits independent. Historical reasons may be unknown. Ordinary Git rules apply to later merges.

For a temporary CLI workspace, carry out the relevant recipes, edits and evidence before the session ends. A ref is useful only with its backing store. Check that a persistent MCP workspace can actually reopen it. Keep experiments local to our projects. No user activity collection.

## What to send back

Put a short note beside the branch’s own test or example. A failure with a clean reproducer is valuable. If the catalyst added no value, say where it got in the way. Avoid changing shared routing just to make one branch’s experiment succeed.

```text
Branch and SHA / fixture or file / runtime
Creator's intended experience and what must stay fixed
Catalyst ID, version and stages actually read
Baseline → one changed condition → expected result → observed result
Evidence path and kind (recipe, event replay, rendered view, traversal, human review)
Where the behaviour lives (engine, project adapter, hand edit, unknown)
Smallest repair tried / regression check / what is still uncertain
```

For example, a WebGPU branch could hold geometry, camera and route fixed while changing dusk lighting. Can the player still read the next landmark from the fork? A figure branch could hold the rig, pose and camera fixed while changing hair construction. Does the silhouette survive motion and does export preserve it? These are suggested experiments. A useful visual check may belong in a creative method even if it never earns a Cube row.

## Research sequence for the orchestration branch

### 33 · Recover relationships from demonstrated play

Start with [Studies 28 and 31](catalyst-orchestration.md). Reproduce the recorded failures at a pinned revision, then compare with the receiving branch. Keep a passing control and one case that could falsify each claim.

| Prior observation | Reproduction and control | Evidence required before generalizing |
|---|---|---|
| Sunset Post had two playable bodies but delivery credit depended on who moved. | Use [the round fixture](../control/scripts/fixtures/studio-round.json) and the Study 28 two-seat setup. Deliver all three as lead, second, then alternating lead/second/lead in fresh rounds. The earlier generic replay yielded 3, 0, 2. | For shared credit, expect 3, 3, 3 with no duplicate reward. Test a project adapter separately. Verify reload and actual traversal independently. |
| Warlords guidance could outlive the scan it explained. | Use [the snapshot indexer](../control/scripts/studio-smart-clone-study.mjs) on an authorized export. Compare the original 10-second scan with a 6-second edit at one site. Try early completion, interruption and late entry. | Suppress obsolete guidance after success, retain useful late hints and preserve the other two sites. Check the gauge, dialogue and next objective. Record missing inputs if the export is unavailable. |

**Return** a small fixture or pinned reproduction, an evidence table and a decision for each relationship. Distinguish an existing engine rule, a project-specific repair, a reusable review question and a candidate Cube resonance. Promote a candidate only when the combined settings imply a distinct player outcome, the implementation location is known, and a check can distinguish success from failure. Prefer a second independent example before making it a default.

### 34 · Measure what rail detection misses

Trace [producerSteps](../control/lib/graph/gameworld/goalposts.js), [nearestRails and railSheet](../control/lib/graph/gameworld/rails.js), [readGenre and cubeOfWorld](../control/lib/graph/gameworld/intent.js) and [pitchStart](../control/lib/graph/gameworld/pitch-start.js). Rail suggestions and genre selection have separate paths. Record the suggested rail, its preferred genre, its playable starter and the actual book intent separately.

Build paired prompts that keep a genre constant while changing one relationship. Compare “two couriers share a screen” with “either courier can deliver from the shared bag”. Include a solo version, ambiguous wording and a saved book with an explicit exception. Record missed relationships and unwanted suggestions. Test a small advisory step after the existing match first. Change ranking only if the baseline chose the wrong template and a regression test shows the improvement.

**Return** a prompt matrix and before/after tests for the producer and composer. Preserve explicit choices, ambiguity, pitch review and existing projects. A nearby combination is a question to inspect, never permission to rewrite intent.

### 35 · Expose the smallest useful guidance

Follow [the Cube inventory](cosmos-inventory.md) and [Study 32](cosmos-resonances.md). Only three rows are registered at baseline. The JRPG already compiled followers before escort intent activated a check. Inspect actual entities before adding anything.

Prototype one optional recommendation through [design_game](../control/lib/mcp/tools/design-game.js). Give the reason, a catalyst ID and stage, and a check the agent can perform. Reuse `intent.latent`, form requests and build diagnostics when relevant. A missing warning proves little on a partial run. Keep `readout:"studio"` small. Do not load entire methods on every call or silently start a job.

**Return** one CLI example and the equivalent MCP handler result, a no-match example and compatibility tests. Measure serialized bytes separately from metered tokens. Retain the current 512-byte budget for individual staged game pages. Check that local catalyst revisions, saved books and creator review still work.

### 36 · Evaluate fresh sessions without coaching

Use fresh Astra sessions first to establish quality. Compare the Study 32 baseline with the proposed guidance on identical copies, tools, references and budgets. Keep the evaluator’s failure cases out of the creative prompt. Run a familiar courier control, an unfamiliar mixed-genre task and an existing-project revision. Reserve at least one unseen prompt. Repeat promising comparisons with Sol under a stated context limit.

Grade the promised interaction, unaffected behaviour, restart and persistence, ability to revise, and the creator’s assessment of expressiveness. Record interventions, tools called, retries and measured usage when available. Keep generated text size separate from token usage. Report what was actually played. A screenshot cannot establish an interaction.

**Return** paired artifacts, scores, failures and a recommendation to keep, revise or drop each suggestion. Fewer reads are useful only if the game still delivers the intended experience. Leave creative acceptance with the creator.

## First action for a fresh research session

Read the Study 28 delivery replay and reproduce the three actor orders before editing detection. If current results differ, pin the first divergent layer. That difference is the first finding of Study 33.
