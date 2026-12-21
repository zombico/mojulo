# Alpha 4K · Can the director revise its own map?

**Yes for the Quay rail boundary. No for the three incorrect choices already present at the start.** The 4K director found the market affiliation on its own and kept every previously correct choice away from the rail through that revision. Its final coverage fell short of the target.

## Frozen comparison

One fresh agent received the original image, 22 examples, the same pool of 176 comparison boards, and the [brief](brief.md) asking for rival interpretations. It had no previous submission, answer key or hint identifying the rail. The evaluator withheld the workloads until replay. The deterministic selector could examine the unlabeled 400-ticket workload when choosing questions. The agent wrote the [policy](reviser.py) and [field notes](reading.md) before scoring. See the [protocol](protocol.md), [digests](frozen.txt) and [all runs](results.csv).

| Original evening, 233 contests | Right | Wrong | Open | Precision | Coverage |
|---|---:|---:|---:|---:|---:|
| Frozen 4J | 188 | 24 | 21 | 88.7% | 91.0% |
| 4K before questions | 119 | 3 | 111 | 97.5% | 52.4% |
| 4K after six replies | 182 | 3 | 48 | 98.4% | 79.4% |
| 4K asking for uncertain outcomes | 134 | 7 | 92 | 95.0% | 60.5% |
| 4K given the six 4J replies | 188 | 5 | 40 | 97.4% | 82.8% |

Precision is correct among committed choices. Coverage is commitments among contests. None of the 233 contested tickets exactly repeated an answered example. The primary 4K policy missed 200 correct, met the five-error ceiling and made zero forbidden selections across 400 tickets. All 400 passage decisions and 390 menus matched. All three mistakes were present before questioning. From the initial state 65 open contests became correct, two correct choices became open, and no new wrong commitments appeared. The uncertainty control made one forbidden choice in the original world. No such choice occurred with the main 4K policy in any layout.

## The actual turn

The agent supplied 15 spatial alternatives with eight temporal interpretations each. It used weighted votes over possible orders and required both agreement in the leading interpretation and at least 79% weighted support. Its question policy combined expected decision value with disagreement among maps, weighted by affected work. These are hand-authored hypotheses and weights. A correct leading map does not prove uniqueness.

| Reply | Comparison | Winner | Right | Wrong | Open |
|---|---|---|---:|---:|---:|
| 1 | South awning, 24 | Vigil over festival | 146 | 3 | 84 |
| 2 | Arcade, 12 | Festival over guide | 162 | 3 | 68 |
| 3 | Quay rail, 9 | Trade over vigil | 165 | 3 | 65 |
| 4 | Lower stair, 24 | Vigil over guide | 177 | 3 | 53 |
| 5 | Quay rail, 24 | Vigil over trade | 180 | 3 | 50 |
| 6 | Quay rail, 12 | Vigil over trade | 182 | 3 | 48 |

The reversal between 9 and 24 made a market charter change plausible. At reply five the leading assignment moved from the boat pier to the market. Across the 60 scope probes, 40 valid sharing links appeared and 19 false links disappeared. All 172 correct decisions elsewhere survived that step. The rail finished with ten correct and eleven open, versus 4J's nineteen wrong and two open. Independently checking the same pair at 12 is consistent with the merchant change at 10. It cannot establish the exact date alone.

The fresh author started with different beliefs from 4J. It never inherited 4J's 19 false rail authorizations. This distinction matters for a successor asked to repair a published world.

## Controls and failure cases

With the same first five 4J boards followed by a prescribed rail guide/trade comparison at 9, 4J retained 100 of 185 previously correct choices outside the rail. 4K retained all 185. It reached 198 right, three wrong and 32 open while still grouping the rail with the pier. Good action scores alone can conceal a wrong map. The deterministic comparisons isolate selectors within 4K, but do not isolate falsification from workload weighting or the penalty for errors.

| Hidden preference layout | 4J right / wrong / open | 4K right / wrong / open |
|---|---:|---:|
| Original | 188 / 24 / 21 | 182 / 3 / 48 |
| Rail follows Crossing | 207 / 5 / 21 | 188 / 8 / 37 |
| Pier follows Market | 187 / 25 / 21 | 182 / 3 / 48 |
| Lower stair follows Crossing | 186 / 29 / 18 | 178 / 5 / 50 |
| Keystone follows Landing | 175 / 37 / 21 | 169 / 16 / 48 |
| All four changes | 191 / 24 / 18 | 163 / 28 / 42 |

All starting labels match. Physical constraints stay put. The rail and combined variants expose a gap in the rival maps. In particular the policy never explicitly assigns X to the entire bridge. On the separate 150 original-world interventions the main policy matched 114 of 140 contested choices with no mistakes, leaving 26 open. The baseline matched 116 with ten wrong and 14 open. These are related synthetic trials, not independent samples of model quality.

## Retrospective audit

- Holding the six 4K replies fixed, 4J got 87 right, three wrong and 143 open.
- Removing reply five while retaining six left the same final counts. The second post-change rail comparison also supplies the reversal.
- All three 4K errors involved expired privacy at Orchard court and Upper stair. Supplying just that release rule with the interview fixed produced 183 right, zero wrong and 50 open. The pool cannot test expiry because its hypothetical boards have clear privacy. This is an observation gap.
- Searching every remaining sixth board after the original first five gave at most 191 right under the error and legality limits. This hindsight ceiling applies only to that prefix and this predictor.

## Expenditure

The [token ledger](tokens.json) uses o200k_base. The common packet measures 7,130 compact tokens or 12,523 as supplied. The 4K brief measures 728 tokens, its policy 2,301 and its field notes 734. The 4J policy measures 1,119. Each original six-board exchange measured 200 tokens for compact questions, 273 for full answered boards, or 43 for answer fields alone when paired by position. These sizes exclude the picture, tools, agent reasoning and orchestration. No provider usage or cache counts were available.

One fresh agent authored 4K. The 28 offline interviews used 168 simulated replies, including reused and prescribed boards. The predictor evaluated 196 prefixes of 400 decisions, plus 60 scope probes per prefix and 150 interventions per interview. No LLM calls occurred in those loops. This full replay measures output stability. It does not implement selective recomputation. For the next experiment give the successor actual prior commitments, record their dependencies, and use a full replay as the reference for incremental repair.

## Reproduce

From an empty output directory set K to the absolute path of this study. Python 3.12 standard library suffices for scoring. Add --tokens to replay.py with tiktoken and the o200k_base encoding installed to regenerate tokens.json. The optional viewer takes the original 4J Discovery HTML or the town.webp extracted by 4J packet.py.

~~~sh
python "$K/replay.py"
python "$K/test_replay.py"
python "$K/summary.py"
diff "$K/results.csv" results.csv
python "$K/audit.py"
python "$K/viewer.py" /path/to/Bellwater-Discovery.html
~~~
