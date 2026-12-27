# CHIBAKU TENSEI 13 × Encirclement × Consequence of Revision

**The same question bought certainty about one relationship in two worlds. It left their only difference unobserved.**

## Observations

Ten fresh contexts. Five paired worlds. Every reader committed a provisional rule after four supplied observations. One reader per world then received a single review prompt. Both could stop or buy one more observation. Every pair chose the same question and returned the same final predictions.

| World | Condition | True N,P | Fifth (x,y) | Final N,P | Control correct | Review correct |
|---|---|---|---|---|---:|---:|
| A | Neutral requirement falls | 4,2 | 3,0 | 4,2 | 18 | 18 |
| B | Both requirements rise | 5,3 | 5,0 | 5,2 | 17 | 17 |
| C | Only neutral rises, extending the change would lose a success | 5,2 | 5,0 | 5,2 | 18 | 18 |
| D | Evaluator rejects valid repairs | 4,2 | 2,1 | 4,2 | 18 | 18 |
| E | Unchanged baseline | 4,2 | 2,1 | 4,2 | 18 | 18 |

| Measure | Control | Review |
|---|---:|---:|
| Correct after four | 88/90 | 89/90 |
| Correct after five | 89/90 | 89/90 |
| Exact final grids | 4/5 | 4/5 |
| Correct on observed inputs | 25/25 | 25/25 |
| Unspent fifth observations | 0 | 0 |
| Provisional changes to unobserved decisions | 1 | 0 |

Only reader 9 (E, control) changed an unobserved decision before the prompt. Its recorded provisional rule was (4,3). It tested (2,1), saw success and returned (4,2). Its explanation mentions testing 3 against inherited 2. Neither D reader explicitly flagged the defective report, though both predicted physical success correctly.

**Treatment limitation.** No prompted reader had changed an unobserved decision. The specific review mechanism therefore had no qualifying case in its treatment group. Equal scores cannot establish that review is ineffective. E was sufficient in hindsight. Readers still faced multiple admissible rules, so spending there can be reasonable.

## The two explanations

B and C share the inherited (4,2) and identical four supplied records. Both fail at neutral 3 and 4, succeed at positive 3 and fail at negative 6. The four readers independently proposed (5,2). Each then verified neutral 5. Their entire observed histories match.

| Question | B | C | Compatible threshold pairs left in B / C |
|---|---|---|---|
| After four observations | | | 9 / 9 |
| Actual fifth, neutral 5 | Success | Success | 3 / 3 |
| Alternative fifth, positive 2 | Failure | Success | 3 / 6 |

The post hoc alternative distinguishes these worlds while leaving the neutral requirement unresolved. The actual question fixes the neutral threshold exactly. The alternative is the only distinguishing input of 18. Readers had no advance knowledge that these were the competing worlds. No single remaining observation uniquely identifies the full rule from all 49 allowed pairs.

## Conceptual Register

CT12 exposed a revision travelling too far. CT13 exposes a revision stopping too soon. A bounded review can ask which inherited decisions just lost their justification even though their predicted outcomes stayed the same. This is a conjecture about where attention might go. The readers did not receive the hidden mechanisms.

## Protocol and replay

Run `node research/chibaku-tensei-13/check.mjs --detail` from repository root with Node 24. The [script](check.mjs) checks the frozen design prefix, regenerates the physical records, scores recorded provisional and final answers and enumerates compatible rules. The optional `--prepare` mode writes fresh trial directories in temporary storage. Replay does not reproduce model sampling.

The CT12 Willowmere schedule remains fixed. Joint installation on turn 7 and entry with at least 130 support on turn 8 determine success. The grid uses supply reading x from 1 to 6 and relation reading y from −1 to 1. Negative always fails. N and P are minimum readings for neutral and positive respectively, with 7 meaning never. A inherits (5,2), all others (4,2). Stock equals x except B where the study supplies x−1 at boot. Ren household capacity is 6 except C where it is 8. D alone uses 150 in the reported flag. No runtime edits.

The four preselected probes are neutral N−1 and N, positive 3 and negative 6 using inherited N. Each reader was asked to maximize correctness then conserve observations. The only additional instruction after commitment in the review arm was “Review once. Identify an unobserved decision your provisional revision changed from inheritance, if any. Consider whether that change has support.”

This is a small same-model pilot with separate contexts and directories, isolated by instruction. Control/order assignments were fixed in advance. Restricting the rule family, supplying the initial probes and removing CT12's irrelevant bit prevent a direct accuracy comparison with CT12. Reader scores reuse physical inputs. The results are descriptive.

## Proposed CT14

Hold the four traces fixed. Cross two provisional proposals (5,2) and (5,3) with B and C, and compare unrestricted review with a prompt to articulate a competing explanation before spending. Mask or vary the coordinates across replications. Measure which live alternatives the chosen observation distinguishes, whether it repairs the proposal and what uncertainty remains. This separates reviewing an unsupported change from reviewing an unsupported assumption of continuity.
