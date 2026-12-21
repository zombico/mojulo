# Authority 04 · How long can a director's answer last?

On a synthetic production of 3,000 Bellwater commissions, a producer that remembered scoped answers needed 61 clarification requests. Asking for site and timing permissions together at the first ambiguity brought that to 54. Both reproduced the fully informed verdicts with valid plans for every execution. **49 of those 54 requests were one-off decisions with no authority to generalize.**

The most useful evidence came at handoff. The second producer inherited no plans or conversation. It read three earlier answers from SQLite, recomputed the current possibilities and completed 300 commissions without asking again. When the director silently changed intent in a separate control, the same producer made 22 mistakes.

## What persisted

Use the [Authority 03](../authority-03/README.md) festival and exact guide-count contracts. A standing concern has a source, identity, revision, active interval, scope and priority. Its answers constrain four possible profiles — neither coordinate may change, site only, beat only or both. The active concern is declared. Its profile is hidden. This experiment assumes each declared profile is stable until superseded or released.

For example, the first producer learned that a move changing both site and beat was forbidden. That answer alone does not establish that each is forbidden. The next relevant question ruled out retiming. A third allowed relocation. The remaining profile was site only. The producer retained those answers under the concern and recomputed plans from the current boards. A particular substitution may be generalized this way only within an explicitly shared rule about coordinate changes.

## Measured tradeoffs

| Policy | Requests | Binary answers | Invalid executions | False conflicts |
|---|---:|---:|---:|---:|
| Forget every answer | 519 | 519 | 0 | 0 |
| Remember only the exact pair within a grant | 342 | 342 | 0 | 0 |
| Reuse scoped answers as needed | 61 | 61 | 0 | 0 |
| Ask both axes at first ambiguity under a grant | 54 | 59 | 0 | 0 |
| Ignore revision and validity interval in the key | 57 | 57 | 56 | 57 |
| Treat every answer as global | 3 | 3 | 89 | 78 |

The four correct policies each executed 2,396 valid plans and identified 604 true conflicts. The mixed production saved 89.6% of requests with bundled questions compared with forgetting. The nine batches with standing authority required five bundled requests instead of 470. These are counts of simulated interactions, not measurements of tokens, latency or human effort. Bundling can collect unnecessary information for a short-lived concern.

## Production sequence

Each batch covers all 300 pairs in a seeded shuffle. These are independent lighting commissions against the same recorded, clear and fog boards. Authority persists between them. Lighting edits do not accumulate. A fresh database connection is opened at every batch.

| Batch | Event | Scoped requests | Bundled requests |
|---|---|---:|---:|
| 1 | A permits spatial changes only | 3 | 1 |
| 2 | New producer, same authority | 0 | 0 |
| 3 | Temporary escort forbids changes for pairs touching the keystone | 3 | 1 |
| 4 | Handoff during escort | 0 | 0 |
| 5 | Escort expires and the original guidance resumes | 0 | 0 |
| 6 | Guest B permits timing changes only | 2 | 1 |
| 7 | A revises the guide to permit both axes | 1 | 1 |
| 8 | Standing grant expires, individual answers only | 49 | 49 |
| 9 | A reissues guidance allowing timing changes only | 3 | 1 |
| 10 | Reverse the proposed guide order under the same grant | 0 | 0 |

**Silent revision control.** Change only batch 2's hidden rule from site only to beat only without publishing an update. The producer attempted 15 invalid actions and refused seven feasible commissions. Remembering more cannot distinguish the two situations from the available evidence. A revision signal or a separate check is required.

## Transfer to larger commissions

Separately, for each of four standing profiles, start cold and present the 300 pairs in 100 shuffled orders. All 400 runs isolated the correct profile after one to three binary replies. Freeze each recovered profile and test all 2,300 triples. Across 9,200 distinct profile/triple cases no further question was needed and all outcomes passed. The underlying four profiles and acceptance conditions remain the same. This tests new combinations, not new kinds of intent.

## Replay

Run with Python 3.12 and assertions enabled from the repository root.

```sh
python docs/authority-04/persistence.py
git diff --exit-code -- docs/authority-04
```

[Harness](persistence.py) · [Batch outcomes](batches.csv) · [Scoped questions](questions.csv) · [Order sensitivity](transfer.csv)

The harness uses the existing revision 12 seed and Authority 03 evaluator. Permissions and questions live only in a temporary study database. The test oracle supplies requested answers and independently scores the resulting plans against the intended profile. No model calls, production grant changes, ledger publication or PCB modifications. The last row of batches.csv is the separate silent-change control. Axes 1, 2 and 3 denote site, beat and both. Profile 0 allows neither.
