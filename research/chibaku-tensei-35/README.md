# CHIBAKU TENSEI 35 × INDRA × Semantic Inheritance × Selective Communication

## Conceptual Register

The shipment still goes west. Two witnesses now turn out to depend on the same source. Dispatch needs no message. The reserve desk must turn off its resilience lamp. The auditor must revise the witness directory. Whether an event matters depends on what the recipient must still be able to do.

## Observations

Ten fresh contexts of the same model received the same protocol, three subscriber jobs, five available record reads and no feedback. All used four reads and skipped the local outlook. Two readers were nominally assigned to each world, with the second group's menu reversed. The exercise therefore tests ten independently written policies against common jobs. It does not establish that different forecasts produced convergence or that readers would discover the jobs unaided.

| Setting | Minimum messages | Example |
|---|---:|---|
| A · Redundant support lost | 7 | Three independent roots become two. Only audit needs the change. |
| B · Final witness disappears | 9 | Dispatch switches to HOLD. Reserve was already dark. |
| C · Corroboration arrives | 7 | Another copy changes audit. A distinct root also changes reserve. |
| D · Shared cause discovered | 8 | Audit and reserve change while dispatch stays fixed. |
| E · Dormant beneficiaries | 6 | One catch-up per changed job, none for a reversal before waking. |

Every policy achieved all five minima with zero missed changes, redundant sends or attempts to contact sleeping subscribers. Totals include three initializations per setting. The main E trace sleeps all three roles. Further tests sleep each separately and include a mixed trace with a destination-only edit, reordered entries and changed source assignments. Each reader also passed 17,172 comparisons across 53 current snapshots, 54 remembered states including no prior delivery, three jobs and two wake states.

## Controls

| Policy | Messages | Stale active subscriber observations |
|---|---:|---:|
| Every active invocation | 63 | 0 |
| Any raw snapshot difference since last delivery | 60 | 0 |
| Only destination changes | 27 | 16 |
| Correct job compared with previous world snapshot | 34 | 6 |
| Each reader | 37 | 0 |

Counts are per policy across the five main traces. Stale observations can count the same missed update on successive events. A complete snapshot is sent on every notification. The readers sent 63 witness rows against 108 for broadcast. This is neither byte accounting nor a timing benchmark.

## What must persist

For active subscriber i, send if there is no previous delivery or if the current job result differs from the result at the last successful delivery. The job result is the destination or HOLD, the ability to survive any one root loss, or the unordered mapping from witness ID to root. For these current-state jobs each changed result requires a message because no other channel is available. One message suffices. The lower bound follows directly.

A separate investigator implementation uses the existing INDRA prerequisite reader map to route destination changes, directory changes and wake events. It performs 48 candidate comparisons and sends the same 37 messages. Detecting and comparing upstream changes is additional work. No production runtime change was made.

While asleep, a subscriber can miss a change and its reversal. If only present state matters, that history can be discarded. A compliance role required to report every interval of lost resilience would need a different inheritance. That role was not tested.

## Reproduction and next inquiry

Run [check.mjs](check.mjs) in the repository with Node 24. Use `--prepare` to recreate the packets. Replay checks the frozen design, recorded JS policies and read logs against an independent reference that simulates each possible root loss. The protocol supplies full remembered snapshots and reliable delivery. It assumes unique witness IDs and agreement on the destination.

CT36 could give three beneficiaries the same start and end states but different obligations. One needs current resilience, one needs to know whether it ever failed, and one needs the duration of failure. Limit retained state and measure how little must survive for each to recover its answer.
