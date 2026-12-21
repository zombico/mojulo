# Alpha 4M · After the handoff

Three fresh directors inherited the same Bellwater evening in sequence. One repaired privacy at the pier, another established a temporary welcome across the bridge, and the third narrowed the welcome at the gates during an escort. When the escort expired, the gates recovered the earlier welcome while the fog duty stayed active.

All 12 publications matched the menus, passage duties and accents from full recomputation. The last ledger had 366 correct choices, 34 open and zero wrong. The four inherited permission errors were gone after the first revision.

## What the machine saved

| Execution after the cold start | Rows skipped by scope | Reused stored results | New decision evaluations |
|---|---:|---:|---:|
| Re-evaluate every revision | 0 | 0 | 4,800 |
| Persistent index, result cache cleared before each edit | 4,415 | 0 | 385 |
| Persistent index and decision cache | 4,415 | 255 | 130 |

Scope alone avoided 92.0% of row evaluations. Of the 385 candidates, 66.2% had a reusable value. Together they avoided 97.3% of row evaluations. These percentages do not estimate wall time, LLM inference or provider prompt savings. A cold start still constructs the inherited 400-row state and its index. Verification separately executes full replays. Skipping all updates would have left 312 stale outputs summed over adjacent revision pairs.

| Revision | Change | Hits | Evaluations | Changed outputs |
|---|---|---:|---:|---:|
| 1 | Pier privacy repair | 0 | 13 | 4 |
| 2 | Temporary privacy release | 0 | 4 | 4 |
| 3 | Welcome on Crossing | 0 | 80 | 66 |
| 4 | Fog | 4 | 6 | 6 |
| 5 | Escort at the gates | 0 | 12 | 12 |
| 6 | Privacy restored | 4 | 0 | 4 |
| 7 | Escort expires | 12 | 0 | 12 |
| 8 | Welcome expires under fog | 65 | 15 | 66 |
| 9 | Visibility restored | 10 | 0 | 6 |
| 10 | New welcome, same effect | 80 | 0 | 66 |
| 11 | Second welcome expires | 80 | 0 | 66 |
| 12 | No changes | 0 | 0 | 0 |

At revision 8, fifteen affected rows had never been evaluated with the old preference under those conditions. Restoring an old snapshot unconditionally would have ignored the fog. At 10 the same effective preferences under a new authority all hit the cache. The issued rule has a new identity and its own expiry. Only the decision value is reused.

## Human and model boundary

The [protocol](protocol.md) fixes the simulated creator's intentions. The operator supplied hand-written summaries of the current state, the periods, legal operations and release schedule. Each agent only saw [common instructions](common.txt), its own brief and two comparisons it selected. The first received an explicit pier audit. The next two saw a seed approval each. The agents inferred the restriction states and artistic scope. They did not autonomously discover the need for a review. Each agent returned one scoped instruction. No subsequent model calls were made to carry it out or retire it.

| Handoff | Brief tokens | Comparison transcript | Rule tokens |
|---|---:|---:|---:|
| [Pier](one.txt) · [questions](q1.txt) · [rule](r1.json) | 351 | 24 | 50 |
| [Crossing](two.txt) · [questions](q2.txt) · [rule](r2.json) | 427 | 25 | 60 |
| [Escort](three.txt) · [questions](q3.txt) · [rule](r3.json) | 424 | 24 | 57 |

The [ledger](tokens.json) measures the stored handoff texts with o200k_base. It excludes orchestration, hidden reasoning, prior construction and tool wrappers. The three rules total 167 tokens. The known-intent control compiles explicit fixture labels without agents and matches the submitted run at every revision. As in Study 74, assigning a rule to its members needs no LLM. The control already knows the intended answers. It does not establish a model advantage in interpreting the initial briefs.

## Persistence and verification

[store.py](store.py) freezes the 4K ranking history and 4L patch in SQLite. Each immutable leaf is one site at one evening step. Indexed postings map a scope, requested accent or weather dependency and time interval to candidate leaves. They remain valid because this edit language cannot change the repertoire, online state, geometry or route plaques. Expiring and arriving rules both supply candidates. Current gates always take precedence. Later eligible temporary preferences override earlier ones. Active readings and preferences determine the per-leaf memo key. Time alone does not confer authority.

Each process opens the same database and commits the expected revision, rule records, changed leaves, memo entries and receipt in one transaction. The journal includes the old and new triples. A stamp on a leaf indicates the last output change. Authority comes from the active rule records. The implementation rejects obsolete writers and changed provider versions. It retains expired rules for audit and has no eviction or migration policy. Cache entries grew from 400 to 530. Extending the language to changing membership or topology will require additional dependency maintenance.

[Full replay and the creator](oracle.py) are checked separately. The reference reconstructs current facts from the original evening and reapplies the inherited 4L evaluator without using the cache. Its evaluator shares 4L ranking code with the incremental path. The creator uses 4I truth and the prescribed overlay. Each publication matched full computation. After the pier repair there were no menu, passage or committed accent errors. Across revision transitions six formerly correct choices that would still have been correct went open, two each at revisions 2, 8 and 11. Exact execution does not imply complete coverage. Results concern this synthetic workload and three one-off handoffs.

## Reproduce

Use Python 3.12 from an empty output directory. Set M to this study's absolute directory. No dependency installation is required for replay. Add --tokens with tiktoken and its o200k_base encoding available to regenerate the optional ledger.

~~~sh
python "$M/replay_m.py"
python "$M/test_store.py"
diff "$M/results.json" results.json
python "$M/viewer.py"
~~~

The viewer accepts an optional original 4J Discovery HTML or town.webp for the map background. Without it the marker coordinates remain interactive. For a retained SQLite session run the following once on a fresh path.

~~~sh
for revision in $(seq 0 12)
do
  python "$M/step.py" bellwater.db "$revision"
done
~~~

[Recorded results](results.json) · [Replay](replay_m.py) · [Failure and eviction controls](test_store.py)
