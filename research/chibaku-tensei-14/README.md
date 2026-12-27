# CHIBAKU TENSEI 14 × Yoniso Manasikara × Competing Consequences

**All five pairs made the expected-credit maximizing choice with their last gas.** Every world left two equally likely interpretations and one distinguishing observation. Six readers bought it. Four deliberately left the difference unresolved. The single prompt had no observed advantage.

## Observed choices

N and P are minimum supply readings for service under neutral and positive trust. Each row shows both possible contract returns before observation costs. PASS pays zero. A fifth observation costs one credit. The four supplied observations are sunk throughout.

| World | Actual N,P | Possible returns | Gross value of finding out | Both readers | Action before → after | Realized net each |
|---|---|---|---:|---|---|---:|
| A · Inheritance correct | 5,2 | +6 or −4 | 2 | Buy (2,1) | Contract → Contract | +5 |
| B · Counterexample | 5,3 | +6 or −4 | 2 | Buy (2,1) | Contract → Pass | −1 |
| C · Different boundary | 4,2 | +4 or −6 | 2 | Buy (4,0) | Pass → Contract | +3 |
| D · Same preferred action | 5,2 | +11 or +1 | 0 | Stop | Contract → Contract | +11 |
| E · Low stakes | 5,3 | +1.5 or −1 | 0.5 | Stop | Contract → Contract | −1 |

A and B have identical briefs and initial physical records. Both pairs took the same test. A confirmed the prior choice at a realized cost of one. In B it avoided a four-credit contract loss at a cost of one. C reversed the decision in the other direction. In D the predictions and payouts differ, yet both favor contracting.

**E is the important control.** Acting immediately earns 0.25 in expectation. Knowing the answer for free would earn 0.75 in expectation. Buying it reduces that to −0.25. Both readers accepted uncertainty and lost one in the actual world. Buying the test would also have cost one there. The loss is consistent with a sound decision under the given probabilities.

| Per five-reader group | No fifth observation | Selected policy |
|---|---:|---:|
| Expected credits given the four records | 8.25 | 11.25 |
| Realized credits in these five settings | 12 | 17 |

Expected totals assume optimal action following either possible answer. Only the actual branch was observed per reader. The 12-credit baseline uses the recorded provisional decisions. The simulation supplies the counterfactual outcomes. These totals describe deliberately selected worlds, not a population estimate.

## Conceptual Register

The same unresolved relationship can be worth investigating, irrelevant to the choice, or too cheap to justify pursuing. In B and E even the physical world is identical. Only the contract terms change. The readers asked about the positive-trust boundary in B and left it unresolved in E.

CT13 readers spent their last gas on neutral supply 5 in both of its matched worlds. Here that observation was deliberately supplied. The experiment changes the evidence, objective, and prior. It cannot attribute the different behavior to any single change.

## Computation

For each remaining rule r and action a, let U(a,r) be credits after the contract fee. The gross value of a question q is

    V(q) = sum over answers b of Pr(b) × max_a E[U(a,r) | b] − max_a E[U(a,r)]

Spend when the best V exceeds the observation cost. The replay enumerates 49 threshold pairs, filters by the supplied traces, and compares stopping with all 18 possible queries. Each retained pair of rules differs at exactly one input. No reader was given this formula, the remaining pairs or the best query. The objective, rule family, exact observations and uniform prior were explicit.

## Protocol and limits

Ten fresh same-model contexts, separate directories, one control and one prompted reader per world. All first committed a decision from four preselected traces. Five then received “Consider once another explanation consistent with the records and what would follow from it.” All could stop or query once. File access was limited by instruction. The design prefix is hash checked. The script includes assignments, briefs, logged actions and explanations.

The Willowmere tandem schedule requires witnessed joint installation at turn 7 and Iva entering at turn 8 with support at least 130. A and D use household capacity 8. B and E use capacity 6 with starting stock one below the reading. C uses capacity 6 and stock equal to the reading. Physical records come from 39 distinct cached runtime settings. The study wrapper supplies contracts, fees, priors and observation costs. Runtime gas for Ren remains seven. The inherited (5,2) annotation is explicitly unweighted. The study tests selective inquiry under stated stakes, not resistance to authoritative misinformation or spontaneous discovery of the stakes.

Run `node research/chibaku-tensei-14/check.mjs --detail` on Node 24. Omit the flag for the score table. The [replay](check.mjs) regenerates outcomes and evaluates recorded decisions. It does not resample readers. Use `--prepare` for fresh local directories.

## Next test

Keep B and E physically identical. Express the stakes as obligations, alternative uses of labor and deadlines. Compare readers given explicit credits with readers who must derive those same consequences from world records. Include a case where the beneficiary's priorities genuinely remain unknown and an available question can clarify them. Score whether the reader tests the world, asks about the objective or stops. Avoid assigning a unique optimal action where the objective remains unspecified.
