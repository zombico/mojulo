# CHIBAKU TENSEI 23 × Shared INDRA × Cessation

## Conceptual Register

When Ren and Fen are both waiting for Fish, Ren can leave without taking Fen's opportunity with him. When Fen leaves too, the village can stop listening for Fish. If fish arrive in the meantime, the next order has to check what is already there.

One reader went further. While Fen is waiting, his order itself can tell Ren something about the world. Under immediate service and equal access, Fen could not still be waiting if any fish were available.

## Observations

Ten independent fresh contexts of the same model. Two per forecast, five record reads available to each. Eight used five, one used four and one used three. The latter two skipped the outlook. The second group saw the reversed menu. Isolation used separate directories and instructions. All ten returned the same binding, one subscription per distinct good with pending demand. The interface supplied pending orders, automatic reconciliation and free edits. The readers chose the binding and dispatch rules within those constraints.

| Forecast | Deliveries per policy | Supply callbacks | Readers passing locally |
|---|---:|---:|---:|
| A · One claimant withdraws | 2 | 2 | 2/2 |
| B · Partial fulfilment | 5 | 5 | 2/2 |
| C · Orders diverge | 5 | 5 | 2/2 |
| D · Everyone cancels | 0 | 0 | 2/2 |
| E · Demand returns | 4 | 1 | 2/2 |
| Six additional mixed traces | 17 | 8 | 10/10 |

Each policy faced all 16 traces independently. All succeeded on every trace. Across 115 event boundaries, 48 had no pending orders and zero retained subscriptions. Twelve requests reopened demand after prior activity and an empty interval. Nine took stored stock immediately. Empty periods before the very first order are excluded from that restart count.

## Controls

| Policy | Served | Boundaries with unmet feasible demand | Subscription sum | Supply callbacks | Order checks | Channel adds or drops |
|---|---:|---:|---:|---:|---:|---:|
| Private per household | 33 | 0 | 104 | 32 | 87 | 86 |
| Permanent per good | 33 | 0 | 345 | 43 | 76 | 48 |
| Nine readers | 33 | 0 | 75 | 21 | 76 | 46 |
| Reader 9 | 33 | 0 | 75 | 21 | 56 | 46 |
| First claimant owns channel | 26 | 10 | 58 | 14 | 69 | 48 |
| Skip stock check on return | 27 | 11 | 86 | 21 | 68 | 52 |
| Disable intake on return | 21 | 14 | 72 | 19 | 61 | 40 |

Each row is one replay. The subscription sum counts retained channels after each event. All successful runs processed 43 publications and 72 edits with 86 changes in household-to-good memberships at event boundaries. Failed policies diverge in later state. Miss counts can include repeated exposure to the same shortage. First-owner drops the channel if its founder leaves while others remain. Disabled intake keeps an external record for scoring but stops dispatch and rebinding at the first return in each trace.

## Where the saving came from

Reader 9 checked a live edit only when no other pending household requested that good. In a settled market, positive inventory and pending demand cannot coexist for the same good. An edit changes demand alone. Any other household still waiting therefore witnesses zero inventory. Each supply event contributes one unit, so a single matching check suffices. This saved 20 of 76 checks. The reader still examines the order map, which can itself be expensive.

An additional bounded verification checked each of five submitted function variants on 4,950 one-event transitions from settled states with three households, three goods and zero to two stored units per good before the event. All preserved immediate service and avoided invalid checks. These are functional counts. They do not measure wall time, memory or total computation.

## Limits and reproduction

The harness uses INDRA's reader map, reconstructs the index at each boundary and counts logical binding differences. Each accepted delivery is validated in a separate Mojulo constitution and commons work ledger. The study owns the persistent inventory, pending orders, publisher, enrolment and event sequence. The order intake path and inventory survive complete subscription retirement. No runtime changes. No route restrictions, reservations, unequal access or concurrent events.

Run [check.mjs](check.mjs) with Node 24 via `node research/chibaku-tensei-23/check.mjs --detail`. The script includes the hashed design, traces, record choices, answers, controls and bounded verification. Identical function bodies share references. Use `--prepare` to create fresh packets. Replay does not regenerate responses.

## Proposed CT24 × INDRA × Fungibility of Evidence

Can one neighbour's unanswered request establish what another can obtain? Keep the goods identical. Vary shared access, divided routes, reservations, delayed dispatch and a route that changes while an order is pending. Let fresh readers determine when a neighbour's wait warrants skipping a check. Count avoidable checks and missed opportunities separately.
