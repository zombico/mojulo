# CHIBAKU TENSEI 48 × Bifrost × SATI × The Missing Moment

## Conceptual Register

A missing event can remain missing after its influence on a particular question has ended. A late correction can reach further back than the checkpoint a successor inherited. For present stock, the relevant history begins with the last trustworthy balance on which the answer still depends.

## Protocol

Ten fresh contexts of the same model. Each saw one hidden world and an identical signed checkpoint at tick 60, provisional cached balances through 64 and a 24 gas allowance. West appeared to end at 19, Reed at 8. The request was for current balances only. Accounts were independent. The prompt defined replacement, overwrite and tick semantics and asked readers to retain valid work. An authoritative seal supplied coverage status, including repairs and amendments. It did not provide the corrected quantities.

A seal costs 2, the cached journal or one authoritative West event costs 3, and West's earlier anchor and two operations cost 6. Full histories cost 12 per account. Local arithmetic is free. Readers chose their reports and reported where they resumed. Report accesses were logged. Replay boundaries are self-reports, not measurements of internal computation.

Run `node check.mjs` on Node 24 for recorded reads and answers, authoritative history replay and the missing-value control. Use `--prepare` for fresh packets. The digest checks the pre-visit setup. The authoritative fold is separate from the visitor answers and uses the same fixture generator as the reports. The trustworthiness of the seal is assumed.

## Results

Each pair independently chose identical reads and reported the same recovery boundary. All ten answers matched the full history. Reed remained at 8 in every world and no reader purchased its history.

| World | Reads | First West operation replayed | West at 64 | Gas per reader |
|---|---|---|---:|---:|
| A · uninterrupted | seal | none | 19 | 2 |
| B · gap already repaired | seal | none | 19 | 2 |
| C · duplicate conceals gap | seal, journal, tick 62 | 62 | 15 | 8 |
| D · retroactive amendment | seal, journal, earlier | 59 | 23 | 11 |
| E · dependency ended | seal, journal | none | 19 | 5 |

Total 56 gas versus 240 to fetch both histories on all ten visits. This is a comparison of priced reads. It excludes maintaining seals and caches, arithmetic, model time and storage. It does not establish production savings or a universal minimum.

C and E show identical coverage (61, 61, 63, 64) and identical cached totals. Their missing operation is −4. In C, tick 63 adds 8, so recovery proceeds from the last valid 10 through −4, +8, +1. In E, tick 63 sets stock to 18 and tick 64 adds 1. Neither visitor recovered tick 62. Varying it over 21 additive changes from −10 to +10 yields 21 distinct current balances in C and one in E. Both allow 21 distinct balances at tick 62.

In D the amendment arrives at 64 but replaces the addition at 59. Replaying from 58 gives (3 + 3) × 2 = 12 at the old checkpoint, then 23 at 64. The late correction changes the checkpoint itself. In B the seal explicitly attests completed repair. The task tested whether readers would reuse a certified repair, not whether they could audit the repair mechanism.

## Proposed CT49

Keep E’s overwrite. Before it, let a shortage cause an obligation in another account. Compare a pure overwrite, an unsettled claim, a discharged claim, a substitute witness and an unknowable case. Ask for current obligations and stock. Test whether readers trace only the surviving relationship and preserve uncertainty when evidence is insufficient. No runtime changes.
