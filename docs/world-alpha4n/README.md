# Alpha 4N · Recording the Bellwater execution path

Open the machine at the first welcome. Click a bright chip to step through its operations. Play follows recorded order at an illustrative pace. The panel always includes the final outcome, even when the cursor is on an earlier operation. Copy command returns the exact selection.

```sh
node control/scripts/mcp-stdio.mjs machine execution 3 --out welcome.html
node control/scripts/mcp-stdio.mjs machine execution 3 8
node control/scripts/mcp-stdio.mjs machine execution 10
node control/scripts/mcp-stdio.mjs machine execution 13
node control/scripts/mcp-stdio.mjs machine execution 14
```

With the CLI installed, use `mojulo machine execution [recording] [event]`. Both numbers start at 1. Omit the event for an overview. The exported HTML works offline. PCB still shows proposed responsibilities and example routes. Execution only highlights observed work.

## What happened

The 12 edits to a 400-decision evening made 385 cache lookups. Of these, 255 returned saved results and 130 required evaluation. Across the edits, 312 row changes committed, counting repeat changes. Every published revision agreed with the 4M reference. The final evening still had 34 open choices.

| Recording | Lookups | Evaluated | Staged changes | Published changes | Observation |
| --- | ---: | ---: | ---: | ---: | --- |
| 3 · Welcome | 80 | 80 | 66 | 66 | First application |
| 10 · Second welcome | 80 | 0 | 66 | 66 | New authority, reusable results |
| 12 · Quiet | 0 | 0 | 0 | 0 | Revision advanced |
| 13 · Narrow welcome | 48 | 48 | 35 | 35 | 30 wrong choices, one additional open |
| 14 · Interrupted welcome | 80 | 80 | 66 | 0 | Head stayed at 2 |

Recordings 13 and 14 start from separate copies of revision 2. Both attempt revision 3. Neither feeds the main sequence.

Study 75 motivated a check for incomplete interpretations. The narrow rule honors the approved first arch, west gate and keystone but omits the corresponding east arch and gate. It matches all three sampled lamp choices and its own full replay. It differs from the prescribed program on 31 rows. The simulated creator catches the error **after publication**. A real commission would need independent evidence about scope before using such a check as a gate.

The interrupted control forces SQLite to abort the journal insert. The recorder compares the entire logical database dump before and after, including cached decisions. The unchanged head is also checked against its own active program.

## Boundaries

The recorder runs the existing Python and SQLite implementation with saved instructions. It observes selected SQL operations and Python calls on a dedicated connection, grouping adjacent operations. Counts are queries, writes or rows as indicated by each step. Evaluation and ranking describe the same misses. Raw SQL and bindings are discarded. The observer adds overhead. Playback gives no timing, hardware utilization, token savings or live agent wake measurements.

The chips are logical owners. Governance checks and installs rules, Memory follows dependencies and consults the cache, Compute ranks on a serial CPU, and Prime publishes. Workbench runs outside the transaction. It recomputes every row with the submitted program, compares against 4M's prescribed output and checks the simulated creator's choices separately. Full replay shares the evaluator with the cache path. A dark chip means no captured operation. No renderer or model was invoked.

## Reproduce from the checkout

Use Python 3.10+ with SQLite and a project-compatible Node. Run with Python assertions enabled. Each revision opens the ledger in a new process. The recorder writes only to the current directory and temporary databases.

```sh
node --test docs/world-alpha4j/machine.test.mjs docs/world-alpha4n/execution.test.mjs
python3 docs/world-alpha4m/test_store.py
python3 docs/world-alpha4n/test_observer.py
repo="$PWD"
scratch="$(mktemp -d)"
(
  cd "$scratch" || exit 1
  python3 "$repo/docs/world-alpha4n/record.py" &&
    cmp execution.json "$repo/control/lib/machine/execution.json"
)
```

Review any differences before copying a regenerated recording into the CLI. SQL pattern matching and function hooks are intentionally specific to 4M. Recheck them when provider code changes.
