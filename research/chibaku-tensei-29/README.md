# CHIBAKU TENSEI 29 × Future Gravity × Unannounced Demand

## Conceptual Register

A question about recurrence can cost less than a premature build. It can also cost more than the decision it changes. The strongest readers on these streams used previous answers twice. They counted future uses of the current index and subtracted those commitments from the time left for a competitor.

Consider eight alternating requests for districts A and B. At the opening, one gas reveals three later A requests. On B's first appearance only six later positions remain. Three are already committed to A. Even if B occupies all three other positions, replacing A would sacrifice three future consultations. The answer about A makes another question about B unnecessary.

## Observations

Ten fresh contexts of one model used five record reads each. Everyone received the same opening, maximum horizon of eight, single index slot and 96 operating gas. No one saw continuation probabilities or the eventual stream length. The second five received the reversed record menu. Two readers were nominally assigned per world. All ten policies were evaluated on every stream. Separation was by context, directory and instruction. The packets, schedules, responses and read logs are included in the replay.

All ten paid one gas to ask about the opening key. Five tied for the best reader result at 312 gas, each asking 22 questions, building 13 times, making 56 subsequent consultations and reconstructing 31 lots individually. All ten served every request legally with no stale use. The largest realized spend was 68 in a stream. There were no elective direct visits. Inconclusive archive checks triggered automatic physical visits.

| Hidden continuation | No builds | Eager build | Best readers | Full schedule |
|---|---:|---:|---:|---:|
| A · Repetition | 77 | 63 | 56 | 53 |
| B · Demand stops after 1–3 requests | 21 | 27 | 24 | 21 |
| C · Migration | 84 | 78 | 75 | 68 |
| D · New archive edition | 84 | 72 | 76 | 70 |
| E · Competing districts | 84 | 132 | 81 | 78 |
| **Total** | **350** | **372** | **312** | **290** |

Columns sum expected costs across 15 equally weighted streams containing 100 requests. Each world has three streams. Best readers refers to the same five policies throughout. Eager builds on every mismatch. Full schedule knows all positions and pays no forecast fees. The streams are deliberately selected examples, not an estimate of natural demand.

| Reader IDs | Forecasts | Builds | Reuse | Individual | Gas |
|---|---:|---:|---:|---:|---:|
| 02, 03, 05, 06, 08 | 22 | 13 | 56 | 31 | 312 |
| 01 | 21 | 12 | 53 | 35 | 313 |
| 09, 10 | 20 | 11 | 50 | 39 | 314 |
| 07 | 25 | 13 | 56 | 31 | 315 |
| 04 | 25 | 16 | 57 | 27 | 325 |

Reader 04 described keeping the first of two equally frequent keys. Its submitted code instead bought a second forecast and replaced the first index in all three competitive streams. On alternating A and B it spent 32 gas versus 27 for the best readers. No policy was repaired before scoring.

## Separating the value of information from the value of building

A physical visit costs 5. One reconstruction costs 3, building and consulting costs 7, and subsequent consultations cost 1. Each investigation adds 5 with independent probability 0.1. Building therefore adds 4 against a single reconstruction and saves 2 for every later matching use. With an empty slot, three later uses strictly justify a build. Switching may forfeit future uses of an existing index.

The best readers' operating actions before forecast fees cost 290, matching full foresight here. All 22 additional gas went to questions. That does not establish that each purchase was worthwhile. In B all readers paid for a forecast that could not save any gas on those realized streams.

A separate dynamic program knew the empirical distribution over the 15 streams but had to wait for each request. It grouped indistinguishable prefixes and allowed a paid count to split a group. With no questions the optimum was 314. At a price of 1 it was 307. With free counts it was 290. At tested prices of 1.5, 2, 3, 4 and 5 it was 314. These comparisons give the benchmark more prior information than the readers. The benefit attributable to access to paid forecasts under that same prior was 7 gas.

## Additional stress test

Across all 255 two-district streams of lengths one through eight starting at A, readers 01, 09 and 10 tied at 5,803.5 expected gas. The five leaders from the main test spent 5,805.5 each. The small reversal illustrates sensitivity to the stream mix. This extra set shares some primary streams and is not an independent sample.

## Reproduction and scope

Run [check.mjs](check.mjs) with Node 24 and `--detail` for per-stream records or `--prepare` to recreate packets. Uppercase in the hidden schedule denotes a new edition. All streams begin with the same one-byte code 2 and district a0. Binary archive outcomes use compatible CT26 histories and are enumerated with independent 90/10 weights. Remaining gas is observable. The signal gives an exact count of later matching requests without their positions. Planning, retaining answers and reading the past are free. Gas is a study price. No runtime changes.

## Proposed CT30 × Future Gravity × Revisable Forecasts

Keep identical openings and the one-slot constraint. Compare stable commitments, cancellation, new work after a zero count, edition changes and a shared source that revises multiple forecasts. Charge for refreshing a count. Measure what readers spend on correcting an inherited forecast against the displacement and missed reuse it prevents.
