# Gravity 14 · The night ferry

**Three fresh builders independently used the proof book, the current print and the desired composition. All three corrected a failed order. None demonstrated a change in the sequencing of the same set of edits in the known-fault sweep.** Their common strategy was to start independent work together and revisit the remainder after delivery. That is a limited form of adaptation. The strongest version of the Appetite hypothesis remains open.

[Commission](brief.md) · [Evaluator plan](protocol.md) · [Host](host.mjs) · [Paired tests](run.mjs) · [Results](results.json) · [Follow-up](insurance.json) · [Gravity 13](../gravity-13/README.md)

## What they knew

Three separate same-model contexts received an identical miniature commission. Each was instructed to read only the brief and its own directory, work independently and deliver a synchronous policy and note. The workspace was shared. Isolation was by instruction. No mention of Appetite, Three Times, Gravity, JIT or preferred schedule. The interface explicitly supplied past proof slips, the present print, future card, available edits and a receipt loop. The builders discovered how to exploit these inputs. They did not invent the interface. Their code ran without further model calls. The evaluator plan was recorded while they worked, before reading the submissions. The scoring implementation was completed after reading them. No builder received evaluator feedback. Submission digests are in results.json.

| Builder | Decision | Evidence |
| --- | --- | --- |
| Ash | Price the cheapest successful composition and test whether a miss leaves enough to recover. | [Note](ash/note.md) · [Policy](ash/policy.mjs) · [Traces](ash/traces.json) |
| Bay | Compare success probability then expected spend. Assume a 50% independent hit rate on the faulty press. | [Note](bay/note.md) · [Policy](bay/policy.mjs) · [Traces](bay/traces.json) |
| Elm | Use the longest chain of dependent edits to price delivery. Insure a lift when a retry cannot share the remaining rounds. | [Note](elm/note.md) · [Policy](elm/policy.mjs) · [Traces](elm/traces.json) |

## Matched interventions

For each builder the harness crossed two leads, two moods, two fault identities and three budgets. Some contrasts repeat identical inputs, especially when the book hides the fault. The 24 rows are checks, not independent agents.

| Change | Observed for each builder |
| --- | --- |
| Exchange which workshop missed in the book | Selected the other supplier on all 24 first dispatches. |
| Exchange which lantern part is absent | Replaced the requested part on all 24. |
| Switch the desired lead on an asymmetric print | Changed the first order set and satisfied both cards on all 24. |
| Hold the first order fixed and return a hit or miss | All 24 stopped after a hit and switched supplier after a miss. |

A concrete trace starts with the ferry, tower and quay each at four, a missing rig and a warm print. The gallery wants a warm ferry lead. After an inconclusive book, the builders all request the rig and Reed. On success they stop. On failure they order Kite alone. The rig is already installed. This exhibits selective correction across deliveries. In contrast, on a symmetric print a change of lead can leave the order code unchanged because the workshop automatically targets the card's lead.

For the stricter order test, group successful multi-delivery known-fault runs by lead, fault identity, credit, wash and lantern bits and the complete multiset of purchased codes. Look for any group with a different allocation of those edits to deliveries as brightness changes. There was no witness for any policy. Array order inside a simultaneous dispatch has no significance here. Different edits commute and independent fields can all progress at once, so the fixture gives little incentive to hold one back.

## What feedback bought

For each fault-information condition we crossed 4 ferry levels, 4 tower levels, 3 quay levels, 2 leads, 2 fault identities, 4 budgets and 8 combinations of wash and lantern parts. Of 6,144 sheets, 468 exceeded budget even with a known reliable supplier. The filter enumerates lift counts and prices the least dimming plus the longest chain of deliveries. This is also the approach taken by the builders. All comparisons below use the other 5,676. The faulty press cycles miss, miss, hit on its own purchases. The two conditions either expose past misses or supply four successful slips. Future results are evaluator interventions, not statistical forecasts.

| Ambiguous book, completed sheets | Ash | Bay | Elm |
| --- | ---: | ---: | ---: |
| Preorder the policy's all-hit plan | 3,984 | 3,984 | 3,984 |
| Native feedback | 5,512 | 5,512 | 5,512 |
| At most two orders per delivery | 5,031 | 5,102 | 5,031 |
| At most one order per delivery | 4,356 | 4,446 | 4,356 |
| Two, waive delivery on truncation | 5,532 | 5,512 | 5,532 |
| One, waive delivery on truncation | 5,532 | 5,512 | 5,532 |

Live feedback rescued 1,528 sheets per builder with zero reverse losses against optimistic preordering. It also spent more credit. With known faults both methods completed all 5,676. This isolates recovery from unexpected results under the supplied rules. A precomputed contingency plan could also recover. The comparison cannot establish that every step needs a fresh deliberation.

The prefix intervention delivers only the first one or two orders and requests another decision. It favours whatever a policy happens to list first. Waiving a truncated delivery can overcompensate. These are sensitivity checks, not a clean measure of cognitive load. Prices count studio work only. Host assertions check unchanged world time, revision and print and charge review work through the existing clocks. No rendering or LLM token cost was measured.

## An apparent duplicate can buy recovery

All three sometimes commissioned the same lift twice. Both workshops writing from the same print can only lift it once. A second workshop nevertheless protects a scarce delivery when one press may fail.

In the [exploratory ablation](insurance.mjs), suppress the second workshop on paired orders, keep the credit and let the same policy replan. On the miss-first path, pairing saved 194 of 388 exposed Ash and Elm sheets each and 182 of 364 Bay sheets. No losses. With the faulty press instead starting hit, miss, miss, pairing saved zero and spent one extra credit per exposed sheet. The all-hit control agreed. These are counterfactual outcomes under different press schedules. The builder could not know the future result. Two suppliers with distinct faults are a poor proxy for two model samples with correlated errors.

## Reproduce

Use Node 24 from this directory in a disposable checkout. Review the trusted policies first. Running rewrites the recorded JSON.

```sh
node run.mjs
node insurance.mjs
git diff --exit-code -- results.json insurance.json ash/traces.json bay/traces.json elm/traces.json
```

## Next test

Give builders a commission with the same required edits in every world, one shared drying rack and a changing interval in which each edit can safely land. Let an earlier slip or the current surface reveal the drying rate. Hold the desired picture fixed. Test whether a successor reverses the first two purchases, waits with credit available and later revives the deferred contribution. Include a condition where the two suppliers share a failure. This would separate timing from shopping-list revision and useful redundancy from repetition.
