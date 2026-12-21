# Authority 03 · Ask only when the answer changes the decision

[Authority 02](../authority-02/README.md) found 49 overlaps whose feasibility changed when a guide's preferred slot became binding. Can the producer recognize those cases without seeing the director's private intent?

Yes, within this bounded family. Given the exact guide count and the existing festival contract, the producer could execute 226 pairs safely and report 25 conflicts regardless of the missing permission. For each remaining pair, one question sufficed.

> May the guide use the other nominated slot if the festival needs this one?

This is one binary answer after identifying the alternative. Sending the question, referencing the slots and sharing the contract all have costs. No model tokens or human response times were measured.

## Decision rule

Generate the acceptable outcomes under every still-possible interpretation. In each weather state, look for a single outcome all interpretations accept. Execute that common plan if it exists. Report conflict if every interpretation fails on at least one required board. Otherwise ask for the smallest distinction that separates the outcomes. Never treat an empty intersection by itself as proof of conflict.

The producer knows the two directions, legal menus, three boards, First Light acceptance conditions and guide-count requirement. It does not know whether changing site or beat is allowed. These two independent permissions define four profiles. The producer tests candidate questions before receiving a simulated answer. An outcome is a plan for all boards or a correct report of infeasibility. Different acceptable plans are equally good for this experiment.

## Results with exact count known

| Test | Execute without asking | Conflict without asking | One binary answer | Two answers in worst case |
|---|---:|---:|---:|---:|
| Original 300 pairs | 226 | 25 | 49 | 0 |
| Same pairs, reverse guide preference | 197 | 25 | 78 | 0 |
| All 2,300 triples | 1,524 | 119 | 643 | 14 |

Of the 49 original questions, 15 change site only, seven change beat only and 27 change both. A site-only declaration leaves 82 of 1,200 pair/profile combinations unresolved. A beat-only declaration leaves 114. Asking about the actual substitution resolves all 1,200 because each pair has only one alternative. Assuming both permissions always hold yields 125 false acceptances. Assuming neither yields 71 false conflicts. These are exhaustive counts with equal weighting, not estimates of production frequency.

Checking the recorded evening alone would ask 41 times. It misses ten necessary questions and raises two unnecessary ones relative to the three-board contract. A producer with no forecast cannot assume these results apply live.

### Why two answers can be necessary

Consider the first arch at 19, the east arch at 19 and the first arch at 20. The festival owns the first arch at 19. The guide also prefers it.

| Permission | A valid outcome on all three boards |
|---|---|
| Neither | Conflict |
| Change site only | Guide at the east arch at 19 |
| Change beat only | Guide at the first arch at 20 |
| Both | Either alternative |

The first three rows require mutually exclusive responses. One yes/no answer has only two outcomes. The harness tests all seven nontrivial binary partitions of four profiles for each ambiguous group. For every case resolvable with one answer, a question about changing site, beat or both also suffices. Two answers can be supplied together in one turn.

### Remove exact count too

Suppose “one guide” might mean “at least one guide” when service is available. The site and beat permissions then apply to every guide. With permissions known, five of the 1,200 pair/profile cases need the count clarified. With both count and permissions hidden, 52 pairs require clarification, 226 can execute and 22 are definite conflicts. The single-answer result above assumes exact count is shared.

## Scope and replay

This is an offline deterministic study of acceptance conditions. It does not infer natural language intent, judge aesthetic quality, change the PCB or write to the ledger. It uses the same revision 12 seed, clear board and fog board as Authority 02. A triple extends the guide's first-available preference to three slots. Each group is an independent commission with one permission profile across all boards. Repeated commissions sharing a standing grant could amortize the question cost. Search time and model-turn savings are distinct.

Run with Python 3.12 and assertions enabled from the repository root.

```sh
python docs/authority-03/intent.py
git diff --exit-code -- docs/authority-03/counts.json docs/authority-03/decisions.csv
```

[Harness](intent.py) · [Counts](counts.json) · [Pair decisions](decisions.csv)

Every candidate is checked against First Light's inspector. Pair outcomes for fixed and flexible grants are cross-checked against Authority 02's enumerator, and classifications against the archived CSV where available. The archive supplies test assertions only. In decisions.csv, changed axes 1, 2 and 3 mean site, beat and both. Each plan lists recorded, clear and fog choices in pair order. F is festival, G guide, T amber, V shade and - offline. The plan is a deterministic witness to feasibility. A director may prefer a different legal choice.
