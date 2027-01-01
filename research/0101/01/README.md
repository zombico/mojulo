# 0101 × 01 · One Machine, Many Manifestations

[Consolidation plan](../../../docs/4.0/0101.md) · [Concept worlds](../../../docs/4.0/CONCEPT-WORLDS.md) · [Creative inheritance](../../1231/22/README.md)

## Question

Can an agent get a complete answer without drawing anything, then deliberately use that answer to author a scene, on the same installation?

The two parents shared 1231 × 21. Conflicts were limited to the two entry points for guidance. Both startup messages now read the path names from the same registry that supplies the manual. All six creative starts, the study contract and the simulation path are available. A saved game still uses its own clock. Models run locally from JSON and return a trace without creating a game, a drawing or a database record for the model.

## Trial

Four jobs await review. Each turn finishes up to a fixed number of jobs. Nothing arrives. At every step the sum of waiting and completed jobs must remain four.

| Capacity | Waiting at steps 0 through 4 | First empty step |
| --- | --- | --- |
| 1 | 4, 3, 2, 1, 0 | 4 |
| 2 | 4, 2, 0, 0, 0 | 2 |
| 3 | 4, 1, 0, 0, 0 | 2 |

That answers the queue question. A separate authoring request represents one waiting job with one marker and reserves one column per observation. The mapping is explicit in [the comparison script](compare.py). No model chose the representation. No permanent relationship between the trace and the design is inferred.

The [two scripted visits](result.json) use independent homes and the same local 4.0.0-rc.4.1231.9 kit with branch sources overlaid. The six calls after orientation ask for the simulation guide, execute its example, create a harbour, preview the independent study, adopt it and inspect it in a new process. The CLI and packed stdio MCP results agree on the trace, design, study identity and saved state. The resulting turn is zero and the author revision is one. Game gas stays at 24. These are simulated resources. No wall-time or GPU improvement is claimed.

## Two ways a correct answer could fail as a scene

1. **Occupied space.** The pilot produced a valid proposal that put a marker at the resident's feet. The world correctly refused the fifth call. A separate check confirms that the checkpoint stayed unchanged. The paired trial restarted with the markers west of the resident and clear of the exit. The pilot is excluded from the successful six-call runs. Preview currently checks the proposal more narrowly than adoption.
2. **Point of view.** Rebuilding at capacity two changes the saved geometry. Looking straight at the exit still gives a byte-identical PNG. Looking toward the markers at yaw −90° and pitch −20° gives a different PNG. Reimporting the earlier checkpoint restores the earlier image. The [render checks](check.mjs) compare encoded images and [record their hashes](frames.json). These checks establish a visible difference at the selected viewpoint. They cannot establish that a person can read every count from a perspective view.

## Verification and limits

The flat tool list initially measured 186,208 characters against a guard of 186,096. The short description now points to the detailed operations inside Prime World. The existing ceiling stays in force. The plugin retains its specific skill-first guidance. The installed checks exercised all 15 paths, both books, local sketches, all five inheritance modes and rejection of stale or malformed requests. The [previous prompt and runtime checks](../../1231/22/check.mjs) also cover 59 bundled studies, replay and source preservation.

All 200 targeted tests in 11 files passed. The run covered the concept model, public manual, experiment sweeps, context, packs, plugin profile, tool descriptions, dead pointers and the three plugin generators. Vitest used two workers and the project's native Node loader for library modules to avoid transforming the full studio for each test file. These were focused checks. The complete repository suite was outside this run.

This is a branch checkpoint. No package was published. These are scripted checks, separate from the fresh-agent commissions in phase 02. Mixed requests can still require clarification. The marker layout and choice of camera were supplied by the experimenter.

## Reproduce

Use Node 24 and Python 3. From the repository run `node research/0101/01/check.mjs`. An optional argument names an existing empty directory for the three PNGs. Run `node research/1231/22/check.mjs` for the inherited checks.

Given the [22 kit](../../1231/22/stage-kit.py), run `python research/0101/01/stage.py <22-directory> <new-directory>` on one filesystem. Run `node research/1231/22/installed.mjs <new-directory>`. From that new directory run Python on this directory's `compare.py` by absolute path. Use `--replay` only with both existing visit logs. The staging script links unchanged installation files and replaces individual source files in the new directory.
