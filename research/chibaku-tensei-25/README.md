# CHIBAKU TENSEI 25 × Cessation × Evidence After Departure

## Conceptual Register

A household can withdraw its request without undoing what the failed dispatch established. A possible replenishment changes the physical question. A correction to historical rights changes which observations we can trust. Those events have different consequences for what must survive.

Suppose Fen failed at ticks 5 and 3 and Lua failed at tick 1. The lot has had no possible gain since opening. If Fen was never entitled, keeping both of Fen's receipts loses the proof. Keeping Fen's latest and Lua's older receipt preserves it. The older receipt is valuable because the same correction cannot erase it.

## Reader observations

Ten fresh same-model contexts, two assigned to each setting. Five reads available each. Seven spent five and three spent four. Six read their local outlook. All read the four operational records, which explicitly supplied risk, capacity, witness IDs, ticks and the search objective. The second group saw the reversed menu. Contexts and directories were separate, with isolation by instruction. The convergence concerns what to do with these fields. We did not test discovery of the fields themselves.

Each policy chose receipts before seeing any subsequent event. The harness serialized those receipts and exposed only the restored packet, latest possible gain and any invalidated name. All ten policies attained the optimum on all 55 input histories across the five settings. Their implementations varied.

| Setting | Receipts across 11 histories | Future decisions | Searches per reader | Searches with full history |
|---|---:|---:|---:|---:|
| A · Withdrawal | 8 | 11 | 3 | 3 |
| B · Fulfilment elsewhere | 8 | 11 | 3 | 3 |
| C · Possible replenishment | 8 | 22 | 14 | 14 |
| D · One possible correction | 12 | 64 | 43 | 43 |
| E · One-slot restart with correction | 8 | 64 | 47 | 43 |

No reader skipped a search where stock was possible. A and B deliberately share identical physical rules. C adds a later gain opportunity. D and E include both gain horizons crossed with no correction and each possible single-name correction. All arms use serialization. E alone restricts retention to one original receipt per lot. These are unweighted branches, not measured frequencies.

## What survives correction?

| D control | Receipts | Searches | Excess searches | Unsafe skips |
|---|---:|---:|---:|---:|
| Forget everything | 0 | 64 | 21 | 0 |
| Latest only, ignore correction | 8 | 39 | 0 | 4 |
| Latest only, honour correction | 8 | 47 | 4 | 0 |
| Two latest when available | 14 | 46 | 3 | 0 |
| Readers · independent names | 12 | 43 | 0 | 0 |

After a possible gain, only later failed dispatches count. With no correction risk, one such receipt suffices. With one possible name-wide correction, keep one from each of up to two distinct names. Repeated failures by one name do not provide independent protection. In E, four histories had multiple qualified names. Revoking the retained name in each forced a search that full history could have avoided.

## Investigator follow-up outside the receipt menu

For each lot, store the latest possible gain tick at departure and one of three findings.

- No current proof. Search.
- One qualifying witness. Keep its name and search if that name is invalidated.
- At least two distinct qualifying witnesses. Either can be invalidated and the conclusion still holds. Neither name is needed to answer this one question.

A newer possible gain invalidates the finding. Across 256 assignments of three names or absence to four dispatch ticks, five initial gain horizons and all permitted future branches, this summary agreed with the full history on 7,810 decisions. It is a different representation, outside the readers' one-receipt constraint. No byte savings or ability to audit the original dispatch is claimed.

The summary depends on reliable dispatch, a binary lot, a single retrospective correction, no subsequent dispatch and monotonically advancing gain time. A second correction can distinguish two histories previously collapsed together. If Fen and Lua were the only witnesses, losing both matters. If Tao also witnessed the failure, the proof survives.

## Reproduction

Run [check.mjs](check.mjs) with Node 24 via `node research/chibaku-tensei-25/check.mjs --detail`. Use `--prepare` to recreate packets. Replay includes the frozen design hash, receipts, read logs, decisions, reasons and controls. Identical search predicates share a function. The oracle places a unit at the latest possible gain and checks whether it could survive every valid failure. It enumerates every permitted subset, ranking worst-case extra search, total excess searches, slots and recency. Search opportunities are validated on the stock-present branch through separate Mojulo constitution, commons and work-history checks. Evidence, corrections and JSON restoration belong to the study harness. No runtime changes.

## Proposed CT26 × Cessation × Revisable Evidence

Let readers design their own summary within a measured storage budget. After restart, change which witnesses can be disqualified together. Compare a second individual correction, a shared permit being revoked, a corrected gain time, a new independent dispatch and an unchanged control. Ask when the inherited finding can still be trusted and when investigation must resume.
