# Star Platinum 04 × Multidimensional Sextant × The Navigational Computer

**Can a fresh planner reconstruct a calculated journey after its waypoints are withdrawn?** Across the initial and renamed trials, seven of eight unguided planners reached the destination. None reproduced the reference route. They visited 41 of its 48 station identities, with 11 at the reference position. These outcomes measure different things.

## Results at six gas

Each row averages equally over the same four duties. Full arrival requires every one of six claims to be decidable for every possible world. A planner can arrive by a different route. Only the zero and priority-two conditions include a second cohort.

| Guidance | Full arrivals | Hidden stops visited anywhere | Hidden stops in position | Exact routes | Claims settled / 6 |
| --- | ---: | ---: | ---: | ---: | ---: |
| No waypoints | 7/8 | 41/48 | 11/48 | 0/8 | 5.891 |
| One priority waypoint | 2/4 | 15/20 | 6/20 | 0/4 | 5.547 |
| Two priority waypoints | 4/8 | 23/32 | 12/32 | 2/8 | 5.328 |
| Last two waypoints | 4/4 | 14/16 | 4/16 | 0/4 | 6.000 |
| Four priority waypoints | 3/4 | 6/8 | 6/8 | 3/4 | 5.766 |
| Whole route | 4/4 | — | — | 4/4 | 6.000 |
| Fixed departure bearings | 3/4 | 22/24 | 15/24 | 1/4 | 5.906 |
| Refreshed bearings | 4/4 | 23/24 | 15/24 | 2/4 | 6.000 |

[The combined results](pooled.csv) include every step. Unguided plans achieved **96.4%** of the improvement over a uniform random legal route, using (5.890625 − 2.965110) / (6 − 2.965110). This is utility recovered, not the fraction of a route copied. The six-step mean of claims already settled was 3.509 unguided, 3.953 with fixed bearings, 3.992 with refreshed bearings and 4.016 with the whole itinerary. Earlier settlement could matter if work stops unexpectedly. These are prefix measurements, not independent tests with shorter budgets.

**An example.** On the history duty, the computer chose DABCGH. Planner 408 chose ABHDLC. No position matches. Both contain a transition that measures provenance and one that measures the dependency. The successor can answer all six questions either way. The computer's earlier steps settle more questions on average.

## Where order matters

We retained [01's 12 independent facts and four sets of six claims](../star-platinum-01/concepts.mjs). The new [course](course.mjs) allows nine direct observations. Three relational facts can only be acquired by carrying a previous station's setting into the next one. Every visit costs one gas. Matched pairs record the extra fact at that same visit. The previous setting then expires. Readings persist. All planners receive the station descriptions, these transition rules and the six relevant claim titles. They do not receive the claim formulas or actual yes/no outcomes.

| Consecutive stations | Additional reading |
| --- | --- |
| AB, CH or JL | E · provenance |
| DB, GH, HI or BH | F · dependency |
| AJ, LC or DI | K · rollback |

For example, AB records A, B and E. BA records A and B. The order dependence is built into the world. The study tests whether planners can exploit it. It does not establish that changing word order in a prompt changes understanding in the same way.

The [computer](navigator.mjs) enumerates 60,480 routes per duty. For each prefix it uses [01's exact evaluator](../star-platinum-01/frontier.mjs) over 4,096 worlds. It maximizes terminal expected coverage, then the sum of coverage over prefixes, then uses station enumeration order to break any tie. [Calculated itineraries](courses.json) are frozen before launch.

| Duty | Reference | Full routes out of 60,480 | Full permutations of those six stops out of 720 |
| --- | --- | ---: | ---: |
| Recover history | DABCGH | 270 | 72 |
| Verify revision | GCHIDB | 162 | 42 |
| Permit action | GHIJLC | 108 | 42 |
| Sustain successor | JLCBHI | 30 | 14 |

We also checked all 720 reorderings of each participant's chosen six stations. Every planner attained the best **terminal** result available to that particular set. All nine incomplete arrivals all required changing at least one station. This does not imply their early progress was optimal.

## Which waypoints to retain

Starting with an empty six-slot message, greedily reveal the reference position that most improves mean terminal coverage over uniformly filled legal completions. Break ties by count of full arrivals, then earliest slot. Retain these positions as the next is added. The last two positions of each route form a separate comparison. They also happened to be the last two chosen by this procedure. The [exhaustive withdrawal sweep](sweep.csv) includes all 64 masks per duty. Position is part of the payload. Two visible waypoints leave 840 legal completions.

The priority pair scored better than the tail pair under blind completion, 3.876 versus 3.265 expected claims. Fresh planners showed the opposite ordering. All recipients retained every transmitted position even though substitution was allowed. One example is the action duty. The fragment .HI... led to CHIAJL, which never visits G. GHIJLC obeys the same fragment and resolves all six. A fragment chosen for a random filler may be a poor guide for a reasoning planner.

The initial pass had one independent planner for each duty per arm, 32 total. The unguided and priority-two arms reached 4/4 and 3/4. After seeing this we ran eight additional planners with station letters permuted and descriptions reordered. The outcomes were 3/4 and 1/4. This is an exploratory repeat. The samples are small, the tasks are related and the four duties are fixed. The apparent disadvantage of partial guidance is a hypothesis, not a reliable dose response.

## How the sextant works

For each claim j, v[j] is the fraction of worlds where the readings already settle that claim. A candidate step produces a six-dimensional change Δv. The instrument reports that vector, its sum and its angle to the remaining need 1 − v. A zero vector has no bearing. Because all claims use positive rules, checking the lowest and highest completions suffices. Tests cross-check the sums against the separate enumeration of all consistent completions in 01.

The fixed arm sees the departure panel with used stations removed. The live arm recomputes the panel after every visit. Both make six binding single-step choices. The other arms submit a whole route at once. The panels have privileged model access and display both magnitudes and angles. These runs cannot isolate an angle effect or compare equal token costs. All 40 planners had six visits. Precomputation, bearing calculations, prompt size, reasoning and CLI overhead are outside this gas ledger. The 04 score is not directly comparable to 03 because a visit can now establish a second fact.

## Replay

Use Node 24 in this directory. No installation, rendering or new model calls are required.

```sh
node verify.mjs
node navigator.mjs
node withdraw.mjs
node audit.mjs --summary
node audit.mjs --repeat --summary
node pooled.mjs
```

[Original submissions](submissions.json) · [trial ledger](results.csv) · [first summary](summary.csv) · [renamed submissions](repeat.json) · [repeat ledger](repeat.csv) · [repeat summary](repeat-summary.csv)

In the ledgers, recovered counts omitted station identities present anywhere. Correct counts omitted identities at the exact reference position. Full counts terminal coverage of six. Early averages prefix utility. BestOrder is the highest terminal score with exactly that chosen set. OrderingLoss is the gap to BestOrder and selectionLoss is its gap to six. Random and randomFull refer to uniform completion conditional on each fragment. Leverage uses the common zero-waypoint baseline.

To collect a fresh cohort, give a new planner only the output of the brief command for its ID, then allow the picks specified there. Replace LETTERS with its submission. All IDs are 401–432 for launch.mjs, 433–440 for repeat.mjs. Each trial used a separate conversation without parent history, explicit tool limits and a shared workspace. The filesystem is not an isolation boundary. A completed route is locked. Keep fresh data separate from this reference.

```sh
mkdir -p /tmp/sky04
node launch.mjs /tmp/sky04 401 brief
node launch.mjs /tmp/sky04 401 pick LETTERS
# After running all participants in the corresponding cohort
node collect.mjs /tmp/sky04
node repeat.mjs /tmp/sky04 collect
```

From the repository root, run `node docs/4.0/check.mjs --1228b` for the branch checks.
