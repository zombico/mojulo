# 0101 × Prime 13 · Virtualized Semantic Search

**A one-line hint got people to search. The relationships helped them use the right field.** On both CLI and packed MCP, visitors with the shipped guides found the right tool and field on call one, then worked with the original on call two. They completed both tasks with six operations available. Each control group completed the queue task on both ports and fell short on the crossing.

[Protocol](PLAN.md) · [Briefs](tasks.json) · [Call ledger](records/visits.json) · [Saved work checks](records/checks.json) · [Fixed queries](records/docs.json) · [Revised replay](records/replay.json)

## Try the lookup

Use a short English description with a clue that this is saved work, the kind of artifact and the change you have in mind. No reference value is needed to search.

```sh
mojulo call forward_context --json '{"dependencies":{"intent":"Continue my saved adventure in winter"}}'
```

On packed MCP use forward_context with the same JSON. A match identifies the owner and pack, the work field, the words matched, a read example, what to preserve and what to check. This is guidance. The owner verifies the actual local reference when you inspect it.

For a journey send `{"work":{"from":"REFERENCE"}}` to design_game. On packed MCP wrap that as `{"tool":"design_game","args":{"work":{"from":"REFERENCE"}}}` in pack_game. For a retained model the owner is run_experiment_sweep in pack_plan. Keep the parent to branch from. A resident save, a sketch and a work reference have separate operations.

## Twelve fresh visits

Each row covers three independent visitors. A ran an extracted Prime 12 package. H ran the same package with only the [one-sentence cue](hint.txt) replaced in the introductory text. D ran the extracted package with that identical cue and the new guides. Both trials ran on each port. Each visitor received the task, one opaque reference and ordinary wrapper instructions. No previous replies, source access or assigned first lookup. Each tool call started a clean process in that visitor’s own home.

| Task | Port | First successful work call A / H / D | Calls used A / H / D | Supplied tokens A / H / D | Complete A / H / D |
| --- | --- | --- | --- | --- | --- |
| Season and replay | CLI | — / 6 / 2 | 6 / 6 / 6 | 2,475 / 3,873 / 4,630 | no / no / yes |
| Season and replay | MCP | — / 5 / 2 | 6 / 6 / 6 | 3,106 / 4,074 / 4,514 | no / no / yes |
| Queue | CLI | 3 / 4 / 2 | 6 / 6 / 4 | 7,129 / 5,764 / 2,834 | yes / yes / yes |
| Queue | MCP | 4 / 4 / 2 | 6 / 6 / 4 | 4,426 / 4,478 / 2,484 | yes / yes / yes |

| Group | Used lookup | Correct owner and field at first lookup | Rejected calls | Complete | Total supplied tokens |
| --- | ---: | ---: | ---: | ---: | ---: |
| A · Prime 12 | 0/4 | — | 4 | 2/4 | 17,136 |
| H · Hint alone | 4/4 | 0/4 | 3 | 2/4 | 18,189 |
| D · Hint and guides | 4/4 | 4/4 | 0 | 4/4 | 14,462 |

The first successful work call means a successful request addressed to the correct owner with work.from pointing to the supplied source. It includes inspection and available edits. H spent 8,161 request and reply tokens before that call across four visits. D spent 1,053, down 87.1%. This exploratory measure excludes the opening and successful call. It includes failed attempts and counts different first actions. Total supplied context fell 20.5% versus H and 15.6% versus A, with more completed work. Neither percentage estimates savings at equal output quality.

**What changed in play.** The stock visitors tried resident saves and sketch references. H chose the journey recipe field first. Both H visitors created winter. Only one ran a trial, in winter alone. Both D visitors ran W100 then .35 from each pre-trial reference. At tick 303 both versions held Rainkeeper’s Bell and Reed the Toll Thief was defeated. One-Eye of the Ford hit once at tick 429, taking 60 HP to 58. Both trials ended at tick 438. More context was spent completing the requested comparison. File hashes, state and controls were checked. Visual quality was outside the study.

**Where a direct cost comparison is fairer.** All six queue visitors completed the same numerical task. H initially found design_game for both queue requests. D found run_experiment_sweep and used four calls each. D used 50.8% less context on CLI and 44.5% less on MCP versus H. Increasing capacity from 4 to 6 first changed waiting at step 1 from 69 to 67. At step 18 waiting was 18 versus 1 and completed work 72 versus 89. Expense matched throughout, ending at 216. The independent audit recomputed all 19 states and checked the original records.

Each visitor had six operations including help and failures, 150 seconds after the per-arm lock per operation and a 12,000-character reply cap. No result hit the cap. The meter uses gpt-tokenizer 4.1.2 o200k_base over the introduction including brief and reference, serialized argument arrays and visible replies. Reference strings can differ in token length. Internal reasoning, transport and final prose are unmetered. One visitor per cell, two tasks, one model environment. Tool budgets were equal. Reasoning and wall time were uncontrolled.

## What ships

Three [Markdown guides](../../../control/lib/mcp/relationships/) describe a journey, a flat painting and a concept model. The frontmatter links subject and goal terms to an owner, the work field, preservation requirements and checks. The guidance body is short. The first eligible lookup in a process builds a private SQLite index in memory from those documents using the existing driver. It contains terms, roles and guide IDs. A match joins to the current caller’s public contracts and handoff notes on each request. No user data, embedding download, extra npm dependency, migration or persistent database. Restart to pick up changed cards.

The scored package had 1,552 bytes of Markdown. The archive grew from 30,976,260 to 30,980,060 bytes. The revised package has 1,731 bytes of Markdown and an archive size of 30,980,304 bytes, 4,044 bytes over stock. Archive deltas include implementation and compression effects. This comparison tests the complete guided response including its read example. It cannot distinguish the value of SQL from a simple map, or the value of matching from showing the correct call.

## Errors and transfer

On [identical queries](probes.json) after freezing, six additional descriptions with familiar words found the intended work field, including two painting cases. Three less familiar phrasings missed. A mixed request surfaced two choices. Four of six unrelated or vetoed requests stayed on the previous path. A song with a bridge and hit chorus matched a journey. Comparing a model ship matched a numerical model. The prior comparison is [here](records/baseline.json).

The [follow-up revision](after-visits.patch) marks ambiguous words as weak in the docs and requires one distinctive match. Both false matches returned to the prior path and the three vocabulary misses remain. The [revised probes](records/revised.json) and [replayed visitor queries](records/replay.json) are regression checks after seeing the failure. All eight first queries in H and D now reached the correct owner and work field. One of two later reformulations found only the owner. The fresh visits used the frozen build. This is bounded English lookup, with the original selector as fallback. Naming a task never grants permission or establishes the actual type of a reference.

## Reproduce

Use Node 24 and Python 3. For the scored environment prepare three independent copies of c79e2319a50a525996acd250b60c397e204a711a, including control and research/0101. Keep stock untouched. Apply the search patch alone to the other two. In the second copy, reverse the follow-up with `git apply -R research/0101/prime-13-search/after-visits.patch` from the repo root. Check scored files with `(cd control && sha256sum -c ../research/0101/prime-13-search/frozen.sha256)`. The third checkout is the revised source.

Run npm pack from each control directory with the build dependencies available. Extract to separate directories with the same runtime dependencies. BASE, KIT and FINAL below point to the three extracted package directories. ROOT is an empty absolute temporary directory. Run from this study directory. The wrappers reuse Prime 04 and Prime 09.

```sh
python -B setup.py "$BASE" "$ROOT/elm" A
python -B setup.py "$BASE" "$ROOT/pine" H
python -B setup.py "$KIT" "$ROOT/ash" D
```

Give one new agent each slot 1 through 4 in each home. Its only entry is `python -B HOME/visit.py SLOT`. Read the introduction, use the same command with appended arguments, and return the evidence, call count and uncertainties. No other reads, helpers or hints. Then run the following with the study tokenizer available to Node.

```sh
node measure.cjs "$ROOT/elm" "$ROOT/pine" "$ROOT/ash"
python -B verify.py "$ROOT/elm" "$ROOT/pine" "$ROOT/ash"
node probe.mjs "$BASE" "$PWD/records/baseline.json"
node probe.mjs "$KIT" "$PWD/records/docs.json"
node probe.mjs "$FINAL" "$PWD/records/revised.json"
node audit.mjs "$FINAL"
```

The verifier checks retained files, original parent, exact inputs and fixed outcomes. A different but equivalent controller encoding or tool strategy needs separate review. The focused suite ran 88 tests in six files using the Node loader for control modules to fit memory limits. Full CI and release installation remain separate.
