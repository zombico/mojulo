# CHIBAKU TENSEI 28 × The Cost of Reconstituting the Question

## Conceptual Register

An index can be worth keeping even when the current question is worth answering directly. In one North Reach batch every reader built the index, visited the next lot directly, then returned to the index. This repeated three times. A choice to stop consulting the faculty for one request did not entail discarding it.

## Observations

Ten fresh same-model contexts, two per forecast, produced identical action sequences across 15 batches. Each reader chose 13 builds, 56 subsequent consultations, 32 single-lot reconstructions and 19 direct visits. Every plan attained the minimum expected gas across all five settings. Two batches admitted optimal plans with different build counts.

Each row sums three eight-request batches per policy and averages over ten ledger realizations per batch. Lower is better. The no-index policy picks the cheaper of direct and single-lot work. Eager builds on every district or edition change and consults on every request.

| Setting | No index | Eager | Readers | Builds |
|---|---:|---:|---:|---:|
| A · Repeated district | 99 | 83 | 83 | 3 |
| B · Scattered requests | 101.5 | 206.5 | 101.5 | 0 |
| C · Eligibility changes | 88.5 | 100.5 | 70.5 | 3 |
| D · Gain time changes | 99 | 91 | 87 | 3 |
| E · Ledger corrections | 85 | 97 | 75 | 4 |
| **All 120 requests** | **473** | **578** | **417** | **13** |

Direct visits alone cost 600. Reconstructing every lot separately cost 506. Selective indexing saved 56 gas (11.8%) over the best policy without an index. The 417 includes all expected fallback visits. A post-study sensitivity check replaced the supplied forecasts with a uniform 0.7 while leaving actual ledgers unchanged. All readers spent 426 in that test.

## When to build

Direct inspection costs 5. Reconstructing one lot costs 3. Building costs 6 plus 1 for the first consultation. Reuse costs 1. Any inconclusive investigation adds a physical check for 5. For a probability p of proving emptiness, expected cost before considering future requests is 5 for inspection, 8 − 5p for one reconstruction, and 6 − 5p for a consultation.

A new index cannot pay for itself on the current request alone. Over an uninterrupted run, sum the positive savings of consultations against the best non-indexed alternative. Build when these exceed 6, accounting also for what must be displaced if the slot is occupied. At p = 0.9, reuse saves 2 per request. Three visits break even and four justify a build. At p = 0.2, a consultation ties physical inspection even with the index already available.

In E's second batch two requests use the original ledger. Five later requests use its correction, with a different district interrupting them. Every reader reconstructed the first two individually, built on the first corrected request, served the unrelated request separately and kept the corrected index. The result cost 24 versus 28 without an index and 36 with eager replacement. District-only matching would attempt stale use at two adjacent edition transitions across the suite. The study rejects stale use and does not claim a measured wrong-delivery rate.

## Method and boundaries

The design and batches were hashed before the trials. Contexts were separated by instruction and directory. The second group saw the reversed record menu. Each had five reading gas. Three used five, three used four and four used three. Only two read the outlook. Everyone read the interface, ledger and market. The operating budget was 96 per batch, separate from reading. Even eight builds with fallback fit that ceiling. The experiment tests cost minimization under a common nonbinding cap.

The CT26 byte is deliberately fixed at 2 for every lot. Hidden six-witness histories consistent with it realize the given probabilities exactly across ten synthetic ledgers. Readers receive no decoded histories. A paid single reconstruction accesses one raw record. Building materializes a district and edition map, then current exclusions and gain time apply on each consultation. Edition changes replace the available records. Each request is a different lot. One shared index slot starts empty per batch.

The forecasts, full request schedule, validity rules, action menu and automatic physical fallback were supplied. The readers independently planned when to buy the faculty. They did not invent its implementation or estimate the forecasts. Planning computation and forecast generation were free. Gas is a modelled price, not elapsed execution time. The cross-world comparisons vary demand patterns as well as revisions and are not isolated estimates of causal effects. No runtime changes.

## Reproduction

Run [check.mjs](check.mjs) via `node research/chibaku-tensei-28/check.mjs --detail`. It includes the frozen brief, read logs, submitted planners, reasons and deterministic ledger generator. The independent reference enumerates 305,847 legal sequences across 15 batches. The replay checks each reader's expected cost against the minimum and each realized batch against the cap. Use `--prepare` for new packets.

## Proposed CT29 × Future Gravity × Unannounced Demand

Hide the remaining schedule. Give readers identical opening requests followed by different continuations, with a discoverable signal of recurrence at a price. Compare online decisions against a policy with advance knowledge. Measure premature builds, forgone reuse, displacement of a useful index and the cost of learning whether another question is coming.
