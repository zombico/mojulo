# CHIBAKU TENSEI 24 × INDRA × Fungibility of Evidence

## Conceptual Register

Fen is waiting. What does that establish for Ren? Only a dispatch that would have succeeded had fish been available establishes absence. Its reach is confined to the lots Fen could use then. Its conclusion about a lot lasts until that lot could have been replenished.

Two failures can combine. Fen tried the west landing, Lua tried the east, and neither could obtain a fish. If both failures are current and Ren has no third source, Ren can skip the search. A possible arrival in the west reopens only the western question.

## Observations

Ten separate contexts of the same model returned the identical predicate. Each had five record reads available. Nine used five and one used four. Two readers were assigned per forecast, with the record menu reversed for the second group. Only the first five read the forecast. All ten read the same four operational records. This is convergence on a common, explicitly supplied data model. The study does not establish that the forecasts caused the decisions or that readers would invent the fields unaided.

| Setting | Visible cases | Searches required | Compatible inventories | Feasible deliveries |
|---|---:|---:|---:|---:|
| A · Shared access | 5 | 2 | 12 | 5 |
| B · Divided roads | 5 | 2 | 8 | 2 |
| C · Reserved lots | 5 | 2 | 8 | 2 |
| D · Delayed dispatch | 5 | 3 | 12 | 7 |
| E · Changing roads | 5 | 2 | 8 | 2 |
| X · Mixed transfer | 6 | 3 | 12 | 3 |
| Total | 31 | 14 | 60 | 21 |

Each reader passed every local and transfer case. A search is necessary if any compatible inventory permits service. A necessary search may find nothing. Searches count visible decisions once each. Misses count hidden inventories in which a delivery was possible. No probability weighting is assumed.

| Decision rule | Searches | Unnecessary searches | Missed deliveries |
|---|---:|---:|---:|
| Always investigate | 31 | 17 | 0 |
| Trust any outstanding request | 4 | 1 | 13 |
| Use neighbours' present roads | 16 | 4 | 2 |
| Ignore their rights | 11 | 0 | 3 |
| Ignore timing | 9 | 0 | 7 |
| Require a single witness to cover all sources | 19 | 5 | 0 |
| Each reader | 14 | 0 | 0 |

## Why this works

For each currently permitted and reachable lot, find the latest failed dispatch with both access and rights to that lot at dispatch. If it is at least as recent as the last possible gain, the lot is empty. Otherwise it could hold a unit. To see why, place the unit at its latest possible gain, keep all other lots empty and allow no subsequent loss. Every reported failure remains possible. Search if any eligible lot survives this test.

In a separate investigator check, INDRA indexed applicable dispatches by lot. Keeping just the latest qualifying tick per lot for the decision agreed with the full predicate and forward inventory enumeration on 6,912 additional two-lot snapshots. This implementation rebuilds the index from each snapshot. It does not test maintaining it through departures, corrections or restarts.

## Reproduction and scope

Run [check.mjs](check.mjs) with Node 24 via `node research/chibaku-tensei-24/check.mjs --detail`. The replay contains the hashed packet design, cases, read logs, shared predicate and individual reasons. Use `--prepare` for new packet directories. Isolation was by fresh context, separate directory and instruction. Replay does not regenerate model responses.

The study enumerates independent binary lot inventories, with optional gains, arbitrary losses, stable permits, reliable dispatch, no simultaneous gain and dispatch, and immediate independent service for Ren. The harness supplies these laws and validates successful deliveries separately through Mojulo constitution, commons and work history. No runtime changes or speed claims.

## Proposed CT25 × Cessation × Evidence after departure

Remove the original waiting request. Can the evidence outlive its witness? Test withdrawal, fulfilment from a different source, possible replenishment, a correction to historical rights and a restart with limited retained state. Measure retained information, avoidable searches and missed service. The correction case distinguishes a record adequate for answering today from one adequate for revising tomorrow.
