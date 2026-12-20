# Study 25 · Conceptual gravity

**Aligned relationships reduced external edits by 77.7% in a bounded shelter search.** The first layer saved 0.94 edits per shock. The fifth saved 1.01. This is evidence of steady gains from better guidance in this model. Sustained acceleration, spontaneous formation of relationships and a general law of conceptual attraction remain open questions.

## Operational question

Ten displaced households need ten distinct suitable shelters among 48 candidates. After a local search, how many household assignments must an external coordinator add or change to make the entire settlement coherent? A cost of zero means the local procedure solved the case unattended. A move and a new placement each cost one. The coordinator is an exact assignment solver, so the edit count is a lower bound for a person or agent. It measures neither reasoning time nor number of conversations. This is a synthetic allocation model with explicit constraints. No LLM, Rupa physics solver or real settlement data participates.

## Results at five layers

| Condition | External edits per shock | Change vs A | Solved locally | Local probes per shock |
|---|---:|---:|---:|---:|
| A · Independent objects | 6.73 | Baseline | 0 / 553 | 26.21 |
| B · Semantic tags | 4.73 | 29.8% fewer | 2 / 553 | 23.09 |
| C · Physical conditions | 3.76 | 44.2% fewer | 10 / 553 | 20.68 |
| D · Combined | 1.50 | 77.7% fewer | 202 / 553 | 15.74 |
| R · Randomized combined links | 7.37 | 9.4% more | 0 / 553 | 26.88 |

A needed 3,723 edits and D needed 829. Of D's edits, 541 filled empty assignments and 288 moved already placed households to resolve competition. All feasible outcomes satisfied every constraint after repair. D still needed an external coordinator in 351 of 553 feasible cases. Across all 640 shocks it solved 31.6% unaided.

The 95% percentile interval for the relative edit reduction was 74.7–80.7%, resampling 128 seeds as paired clusters 10,000 times. This describes simulation variability under these generation rules. It does not establish generalizability to other worlds.

## How relationships accumulated

| Layers | A | B | C | D | R | Extra edits saved by D's newest layer |
|---:|---:|---:|---:|---:|---:|---:|
| 0 | 6.73 | 6.73 | 6.73 | 6.73 | 6.73 | — |
| 1 | 6.73 | 6.37 | 6.20 | 5.79 | 6.79 | 0.94 |
| 2 | 6.73 | 5.97 | 5.58 | 4.73 | 6.88 | 1.07 |
| 3 | 6.73 | 5.57 | 4.94 | 3.64 | 7.02 | 1.09 |
| 4 | 6.73 | 5.15 | 4.32 | 2.51 | 7.18 | 1.13 |
| 5 | 6.73 | 4.73 | 3.76 | 1.50 | 7.37 | 1.01 |

Each depth averages every subset of that size. Across all ways to add the last layer, 61.9% improved, 37.3% tied and 0.8% worsened. D saved about 0.25 more edits than adding the separate improvements from B and C would predict (paired interval 0.01–0.49). This small interaction is compatible with complementarity. D also sees twice as many predicates at each depth. Compare D at two layers (four predicates, 4.73 edits) with C at four (four predicates, 4.32 edits). A semantic and physical mix is not intrinsically superior at a fixed predicate count.

## Method and safeguards

Each of 128 seeded layouts undergoes five independent disturbances from the same starting state. Rain raises the waterline, support loss weakens a region, terrain raises approach grades, blockage lengthens cross-town journeys, and arrivals reduce shelter availability. These are separate counterfactual snapshots. No repair carries into the next disturbance.

One layer pairs a household requirement and a physical test, in order of mask bits from most to least significant.

| Layer | Requirement matched to shelter tag | Physical test |
|---|---|---|
| 1 | Group capacity | Above waterline |
| 2 | Accessible facilities | Load within strength |
| 3 | Pets accepted | Slope within ability |
| 4 | Charging available | Route within distance limit |
| 5 | Shared kitchen | Open to new arrivals |

The pairing is experimental. No inherent causal link within each pair is assumed. Tags are Boolean compatibility checks. Physical tests are simple numerical predicates. A household ranks candidates by number of known tests passed with shared random tie breaks. A uses tie breaks alone. R applies one shared permutation to D's shelter columns, preserving the score distributions, link counts and correlations while breaking identity alignment. Every arm follows the same household order and probes at most three candidates per household. The door check always applies all ten constraints, an unadvertised occupancy condition and exclusive possession. A failed probe consumes one attempt. More relationships do not change the set of legal solutions, which averaged 71.61 eligible household–shelter pairs before competition. This counts options, not distinct complete settlements.

A separate direct eligibility calculation checks all pairs. Minimum-cost matching keeps as many local decisions as possible. An independent maximum matching check verified all 640 feasibility classifications. Of the 87 impossible cases, 60 had at least one household with no legal shelter. In 27 every household had an option, but no simultaneous assignment existed. All five arms share these 87 failures. They are excluded from edit means because no finite number of assignment changes suffices.

All 32 subsets × five arms × 553 feasible cases yield 88,480 paired rows. These are repeated comparisons on shared worlds, not independent replications. A is repeated across masks for pairing.

## Where the work went

At full depth D scores 4,800 pairwise predicates per disturbance before visiting doors. B and C score 2,400 each. A scores none. These are logical counts, not CPU timings. The vectorized harness builds shared truth tables. No claim of lower total computation follows.

Two additional controls distinguish guidance from other mechanisms.

- Using pre-shock physical relationships in D raised repairs from 1.50 to 2.16 and reduced unattended recovery from 36.5% to 16.1%. Present conditions matter.
- Allowing A to search up to all 48 candidates per household achieved 0.96 edits and 65.1% unattended recovery, at 120.98 probes per shock versus D's 15.74. If checks at the door are cheap, wider search may be preferable.

The strongest test left is to let relationships form from prior successful interactions, then freeze them before introducing unseen disturbances. Compare their predictive benefit against a matched search budget and shuffled history. That would test whether structure arises and transfers without being supplied by the experimenter.

## Replay

Use Python 3.12 with the versions in requirements.txt and run sh verify.sh in this directory. The runner regenerates trials, summaries and the figure, checks the matching fixtures and verifies numerical file hashes. The archive includes the raw interventions, feasibility exceptions, sample assignments and bootstrap summary. The raster figure is excluded from hash checks to allow for platform font differences.
