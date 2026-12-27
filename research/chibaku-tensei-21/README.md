# CHIBAKU TENSEI 21 × SPIN × Cessation × Reawakening

**All ten rules woke workers for every feasible shortage in their assigned world. Only five transferred unchanged across all five worlds.** The distinction was which changes could trigger reconsideration. All ten rules made the same delivery decision on the tested states when actually evaluated.

## What was removed

CT20's opening bell and authored work schedule are absent. North Reach starts at rest with reserves [5,5,5,6] for Iva, Bea, Ren and Ula. Each needs four. The reader leaves a single rule applied to each of 12 directed worker-recipient pairs and chooses which fields to observe. An external change or a delivery changes the local views. Only a change to a subscribed field can invoke the rule. No polling, initial delivery or automatic work chooser.

A check evaluates the rule. A wake requests work. Each delivery costs the worker one reserve and supplies one on first use, then two for subsequent uses during that disturbance. Capacity is six. Depletion can cause further shortages. Each event settles before the next. The supplied event engine and externally introduced changes remain necessary. The experiment tests conditional resumption, not creation of the observation mechanism or perpetual activity without inputs.

## Independent results

Each reader ran on the published scenario and a second ordering, both hidden during authorship. Counts are summed over both sequences per reader. A blocked shortage is allowed to wait only while no permitted sequence could resolve it.

| World | Readers | Checks | Wakes | Minimum watched fields for these traces |
|---|---|---:|---:|---|
| A · Demand returns | 3, 8 | 70, 70 | 12, 12 | Recipient stock |
| B · Fishing becomes available | 5, 6 | 44, 72 | 6, 6 | Stock, skill |
| C · Channel reopens | 1, 9 | 85, 85 | 6, 6 | Stock, route |
| D · Mandate ends | 4, 7 | 22, 22 | 1, 1 | Stock |
| E · Requested good changes | 2, 10 | 79, 79 | 6, 6 | Stock, need |

All spent five reads each. Across 124 event observations there were 628 rule checks, 62 wakes, zero wasted wakes, zero avoidable deficits and 18 observations of a genuinely blocked deficit. The latter count repeats some shortages across weather changes. No sequence reached the 24-wake limit. Every world missed feasible service on at least one event with all subscriptions removed.

The controller independently searches feasible deliveries from each event's actual starting state, up to the same 24-wake bound. The score is local to the disturbance and does not claim optimal resource preservation over an unlimited future. The replay also enumerates 256 subsets of the eight variable fields for the common delivery test in each world. The other two fields are fixed names.

## The distinction that mattered

In B, a draw reduced Ren to three. No compatible worker was available. A gust passed without waking anyone. Licensing Iva's gear then activated delivery even though Ren's stock had not changed. When licensing came first, it appropriately woke nobody until Ren drew stores.

In E, Ren changed from Fish to Heat while Iva's route was blocked. Bea could serve the same shortage immediately. Restoring the old crossing later required no work. Thus a change in the relationship itself can end a suspension.

The identical delivery test can have different reach. Four stock-only rules transferred to A and D. One stock-and-skill rule transferred to A, B and D. Five six-field rules transferred to all five. In a separate out-of-scope trial, a withdrawn mandate was reinstated after stores fell. Only those five broad rules resumed service. The original D brief explicitly promised permanent withdrawal, so this is not an error in the assigned task.

## Post hoc engineering control

I tested whether a dormant pair could retain a sufficient reason for inaction. While its mandate is absent, monitor the mandate. If the goods mismatch, monitor both the skill and requested good. Otherwise check satisfaction, route and labor in that order. Re-evaluate the entire delivery test when the selected reason can change. After firing, watch for the consequences of the delivery.

| Strategy, one pass through the ten traces | Initial pair checks | Later checks | Total |
|---|---:|---:|---:|
| Six fixed fields | 0 | 405 | 405 |
| Four fixed fields sufficient on these traces | 0 | 242 | 242 |
| One sufficient reason at a time | 120 | 97 | 217 |

The adaptive control reproduced the six-field delivery traces and ending states exactly. It used 46.4% fewer checks than six fixed fields and 10.3% fewer than four, including initialization. It also responded to the reinstated mandate. This was a separate investigator-authored control. The counts exclude event routing, view construction and dependency maintenance. The prototype compares all local views to detect changes. These figures are not runtime speedups.

The optimization relies on a conjunction. While one necessary condition is false, the whole predicate is false. A mismatch is a relationship and can be repaired by changing either operand. A rule with alternative ways of satisfying the ask needs a sufficient reason covering all alternatives.

## Protocol and replay

Ten fresh contexts of the same model received no trial feedback. The common brief exposed the subscription interface, a five-read budget and seven available records. Listing order was reversed for the second group. Isolation was by instruction and separate directories. The [script](check.mjs) includes all reader code, forecasts, read logs, frozen packets, hidden event sequences, controls and scoring. Run `node research/chibaku-tensei-21/check.mjs --detail` with Node 24. Use `--prepare` to create new packets. Replay does not regenerate model responses.

The harness uses Mojulo constitution, commons, contribution and work-history validation. External events, pair subscriptions, route restrictions, mandates, wake limits and per-disturbance practice resets belong to the study. Each disturbance starts a fresh accounting session with balances carried forward. No runtime changes.

## Next test

Change the sufficient reason for dormancy while an alternative provider becomes available. Compare one retained blocker, a reason covering every available alternative, and broad reevaluation. Measure missed service, unnecessary checks and whether a new provider outside the old dependency set can be discovered.
