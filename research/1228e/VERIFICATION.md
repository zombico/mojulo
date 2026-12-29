# E06 · Verification and Inheritance

A successor should be able to tell what ran on this tree, what an earlier observer recorded and what still needs a device or a person. Use a clean checkout for a handoff. Keep reports outside the checkout.

The combined distribution has a separate [installed verification pass](INSTALLED.md). Run `bash packages/recovery-candidate/verify.sh /path/to/kit` against an uninstalled Linux kit. The source suite alone cannot exercise the dashboard from an installed tarball.

## Choose a check

Run from the repository root with Node 24 and Python 3. The first command keeps the existing dependency-free engineering path.

```sh
node docs/4.0/check.mjs --1228e
node research/1228e/verify.mjs --changed --plan
node research/1228e/verify.mjs --since HEAD^ --report ../changes.json
node research/1228e/verify.mjs --full --chromium --report ../handoff.json
```

| Option | Scope |
| --- | --- |
| Default | Engineering, guidance, resident views, instruments, games, Survey timing, Harbour exports and the runtime package boundary. |
| `--changed` | Working tree against HEAD, including untracked files. The [selection rules](checks.mjs) narrow Survey, Visit, Harbour, Adapt and crossing changes. Shared and unfamiliar sources take the wider route. |
| `--since REF` | Includes working changes and branch work since the merge base with REF. Requires Git history. |
| `--full` | Adds the [Prime World suite](../../world/suites.mjs) including package, CLI, Node player, rendering protocols, Studio and agent checks. Install control dependencies first. Combine with `--since` or `--changed` for product selection. |
| `--chromium` | Adds the [offline Survey check](survey/browser.py) and [Harbour download and return](harbour/browser.mjs). Requires Python and Node Playwright with Chromium. Set CHROME to an executable if needed. |
| `--plan` | List selected scripts without running them. |
| `--report FILE` | Write a new JSON file. Existing paths are refused. |

When control files change, the [product graph](../../control/scripts/test-changed.mjs) selects its own tests. An empty selection earns no pass. End-to-end CI, PCB, history, installed recovery candidate, hardware and human checks have separate entry points. Full here means the E handoff suite. It does not certify every release target.

## Read a receipt

Compare `source.tree` with `git rev-parse 'HEAD^{tree}'`. Require a clean source and a matching tree before citing the receipt for a release. A dirty run identifies only its base tree. An unpacked source without Git has no tree identity. The runner compares the tree and dirty flag before and after. It cannot detect every edit within an already dirty tree.

Read the selected rows and their evidence even on success. A row counts one script, regardless of its assertion count.

| Evidence | What a pass establishes |
| --- | --- |
| current | The named check ran against current code. Node player checks use a VM. Rendering protocol checks do not measure a GPU. |
| archive | Stored records agree internally. The original encounter was not repeated. |
| mixed | Current code checked or replayed saved observations. Survey render and transfer records remain historical. |
| software | Chromium opened the actual player and exercised a scheduled input sequence with software rendering. |

Failed checks set a nonzero exit. A missing prerequisite blocks its consumers while independent checks continue. Each run builds calibration, clock data and Visits in a fresh temporary directory. Plans, excluded checks, empty product selections and outstanding device, human and deployment decisions never count as passes. Reports omit raw logs and save paths. Inspect the console for failure details.

## The Survey

The [input clock](../1228b/src/input.mjs) records changes per control. Simulation steps are 1/60 second. A change first applies at a step starting at or after its timestamp. A tap crossing one sample lasts one step even if both edges arrive between draws. A shorter tap that crosses no sample can have no effect. A late event affects the next available step unless superseded by newer input on that control. No rollback occurs. Gamepad changes start at the poll. Physical transitions between polls are unknown.

Each draw pays up to nine steps and carries the remainder. Pause, blur, restart and Visit return discard pending input and elapsed debt. Resume establishes a fresh origin. With `?verify`, compare `probe.timing()` (origin, last event and frame in milliseconds, ticks, late count, pending changes and backlog) with `probe.run().time` (mission seconds). Camera and film timing stay independent. Existing HTML exports retain their embedded code.

The [comparison](survey/clock.mjs) pairs 57 press offsets and four draw rates under two policies. The historical frame model diverges at 29.5, 30.5 and 31.5 steps. The production clock agrees across all four schedules. The optional browser check downloads a paused Visit after 20 steps and reopens it with a heavy shell still in flight. Starting boost at step 28 leaves 100 hull. Step 29 leaves 47. This is a controlled boundary in one mission. Actual end-to-end input latency, sustained frame pacing and pilot preference remain open for [1228f](../../docs/4.0/1228f.md).
