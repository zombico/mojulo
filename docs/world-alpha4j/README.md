# Alpha 4J · Who governs the quay?

A fresh steward recovered much of Bellwater's decision structure. It learned to ask useful questions inside its proposed districts. Its questions left the most damaging boundary assumption untouched.

## What was hidden

One fresh agent worked from a map, physical plaques and names, an evening ledger with change dates, 22 approved boards and 176 candidate comparison boards. It had no 4I implementation, jurisdiction assignments, rankings or test labels. The brief explicitly distinguished eligibility from artistic choice and requested scope and uncertainty. This tests inference with those concepts supplied. The agent authored the scope hypotheses in code. Its deterministic policy sees the unlabeled evening workload when selecting questions. No model call occurs per tick.

The reference is 4I's simulated creator. The 400 decisions reuse 15 familiar sites over 31 steps. All 233 contests had multiple legal options and none was an identical answered ticket. Repeated situations are correlated. These counts describe one run, not independent trials or a new town.

## Results

| Contested choices | Match | Wrong | Open |
|---|---:|---:|---:|
| Examples alone | 117 | 22 | 94 |
| Six random replies, mean of 50 seeds | 105.1 | 16.7 | 111.2 |
| Six selected replies | 188 | 24 | 21 |
| Changed conditions, same six replies, 140 contests | 116 | 10 | 14 |

None of the 50 random interviews beat the selected interview by count of matches. A contradictory answer can empty a district's set of possible rankings and increase abstention. The selected interview improved coverage but added two wrong commitments. Across all 400 decisions, the final steward matched 353 accents, 390 menus, 400 passage requirements and 352 complete decisions. It never selected a forbidden accent. In the 150 separately generated full-offer cases it matched 121 complete decisions and all passage requirements. These vary fog, signal, privacy and the quiet notice independently on the same map.

## How much structure did it recover?

Read the steward's original reading.md before looking at groups.json. The market changed at 10 and the crossing stayed stable. The steward put Quay rail with the crossing, separated Boat pier from the landing and reused earlier preferences when relief returned at 21. The two relief orders actually coincide, so correct choices can hide the lost revision. Across all pairs of 60 site and time probes, 306 of 423 predicted links were genuine and 306 of 370 genuine links were recovered. This measures sharing of preference evidence, not similarity of outcomes.

Of 188 matched contests, 49 followed from evidence at that specific site and revision. Another 128 follow if we grant the true 4I sharing boundaries. The remaining 11 admit other winners even with those boundaries. Both checks grant true menus and enumerate strict orders. Neither proves the inferred map is unique.

The 10 menu mistakes are instructive. Four missed pending privacy at the pier. Six kept withholding festival after privacy expired at Orchard court and Upper stair. A release condition has to govern the correct places and stop at the right time.

## Post-run diagnosis

At step 3 the rail offered trade and guide. The crossing prefers guide, the market prefers trade. This one assignment accounts for 19 of 24 wrong contests and all 10 wrong intervention contests. The steward had already flagged the uncertainty in writing.

| Replay with evaluator intervention | Match | Wrong | Open |
|---|---:|---:|---:|
| Replace reply six with a rail comparison at 9 | 100 | 3 | 130 |
| Correct only the rail assignment, original replies | 198 | 5 | 30 |
| Correct rail and replace reply six | 201 | 3 | 29 |
| Supply true boundaries, original replies | 188 | 5 | 40 |
| Supply true boundaries, reselect six questions | 211 | 5 | 17 |

These are diagnostics, outside the frozen score. The rail comparison contradicts the crossing order. The steward suspends the entire group because it can update rankings but cannot revise membership. Correct boundaries also split previously pooled evidence, which explains why question allocation matters.

For the next run, let the steward maintain alternative boundaries, seek a comparison where they disagree and withdraw only the transfers that depend on the disputed link. Keep the same six-reply budget and score unaffected decisions retained alongside mistakes and abstentions.

## Replay

Use Python 3.10+ from an empty output directory. Set study to this directory's absolute path. The first three commands use only the repository and standard library. The last two accept either the original 4I Council HTML or the standalone 4J Discovery HTML as the picture source. Keep that file outside the output directory.

```sh
python "$study/judge.py"
python "$study/test_discovery.py"
python "$study/diagnosis.py"
python "$study/packet.py" packet "$picture"
python "$study/viewer.py" "$picture"
```

The judge checks the steward digest, reproduces results.json and groups.json beside the source, and writes details.json locally. Give a fresh participant only the generated packet directory. The full viewer contains the answers.
