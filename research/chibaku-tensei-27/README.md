# CHIBAKU TENSEI 27 × Selective Reconstitution × Yoniso Manasikara

## Conceptual Register

Ren needs a fish. His question is whether he can leave the lot unvisited. Sometimes the best person to ask is the one whose failed dispatch no longer counts. Their record can locate someone else's conclusive failure without revealing who that person is.

## Design

Two fresh same-model contexts per price, separate directories and instructions, reversed menu for the second five. Five record reads available each. Nine used five and one used four. Seven read their outlook. All received price as an input. All ten policies faced every price. The interface explicitly supplied the possible actions, compatible histories and cost objective. This tests decision-making given that support. CT26 tested design of the inheritance itself.

Each trial starts with the CT26 compact code (87 values stored in one byte). Six witness ticks range independently from 0 through 4, with 0 absent. The byte preserves the maximum and the identities above 2.5, merging sets of four or more. The 15,625 histories are crossed with 42 exclusion sets and five gain times for 3,281,250 decisions per price. Equal weights. Each decision has ten operating gas, separate from the five reading gas. One optional lookup returns one witness's tick, even if their eligibility was revoked. An inspection costs five and secures any survivor. Passing costs zero. Missing a possible survivor is disallowed.

## Results

All ten policies matched the minimum expected cost and fewest lookups on ties at all five prices. No unsafe passes in any replay. Each row reports one policy over all underlying histories and revisions. Direct visits exclude visits after a lookup.

| Archive price | Pass immediately | Visit directly | Ask archive | Visits avoided by answer | Total gas |
|---:|---:|---:|---:|---:|---:|
| 1 | 1,777,930 | 982,239 | 521,081 | 275,623 | 6,659,566 |
| 2 | 1,777,930 | 1,173,400 | 329,920 | 207,306 | 7,139,910 |
| 3 | 1,777,930 | 1,300,723 | 202,597 | 134,714 | 7,450,821 |
| 4 | 1,777,930 | 1,503,320 | 0 | 0 | 7,516,600 |
| 5 | 1,777,930 | 1,503,320 | 0 | 0 | 7,516,600 |

Inspecting every lot costs 16,406,250. Relying on inheritance alone and visiting whenever uncertain costs 7,516,600. Free access to full history would cost 5,414,450 in visits. At price one, 245,458 decisions paid for both archive and visit. The policy optimizes before the answer is known.

## The decision rule

If every compatible history proves emptiness, pass. Otherwise group the histories by each possible witness answer. An answer saves a visit only if every history remaining in its group proves emptiness. Choose the witness with the largest probability of saving a visit. Ask only if five times that probability strictly exceeds the price. The oracle independently enumerates these six possible partitions. No future information is used to choose an action.

## Why disqualified evidence can still help

There are 12 distinct byte and revision combinations where querying a disqualified witness strictly beats every eligible option at prices one through three. These account for 19,866 weighted decisions per price. Reader 06 explicitly anticipated the effect. All policies selected it in execution.

Suppose the byte says the latest failure was tick 2. The corrected last possible gain is 1.5 and Fen alone was disqualified. Exactly 665 histories fit (3⁶ − 2⁶). If Fen reports 0 or 1, somebody eligible must have reported 2. That settles 422 histories (2 × (3⁵ − 2⁵)). Looking up any one eligible witness settles just 243 histories (3⁵). At price three the disqualified record is worth buying and no eligible record is. Fen's failed dispatch itself never establishes absence. The inference rests on the correctness of the recorded tick even after eligibility changes.

## Limits and replay

Run [check.mjs](check.mjs) via `node research/chibaku-tensei-27/check.mjs`. The script contains the frozen design hash, packets, read logs, submitted functions and reasons, scoring and checks. Use `--prepare` to create new reader directories. Identical observations are evaluated together with multiplicity. Each reader sees only the public decoder and revision, followed by the narrowed set for a paid answer. Computation over the decoder, its construction, and archive storage are free. This is a standalone decision study. No runtime speedup or change to production is claimed.

## Proposed CT28 × Cost of reconstructing the question

Remove the free list of compatible histories. Preserve the byte and give readers its decoding rules. Charge for reconstructing alternatives or consulting a shared index as well as acquiring evidence. Compare repeated demand, sparse demand, changed eligibility, corrected timestamps and a corrected archive entry. Determine when it pays to reconstruct a question, reuse a prior answer or visit the lot directly.
