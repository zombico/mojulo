# CHIBAKU TENSEI 20 × Generative Sufficiency × Spontaneous SPIN

**Seven of ten independently authored rules supplied every household for five winters.** Eight runs had physically achievable full coverage. Neither reader in the remaining world reached its attainable partial ceiling. The supplied recursive invitation from CT19 was removed.

## Commission and measures

One opening bell wakes Iva each winter. After that, only an explicit signal or the landing of an authorized parcel can awaken another resident. The author has departed. The village receives no further instructions. A household is supplied when it closes with at least four units. Four are consumed, floored at zero, with surplus carried forward. Practice resets. Each winter permits 48 local calls and 24 productive actions. Each author had five registry reads and no trial feedback.

| World | Readers | Reads | Household-winters out of 20 | Fully supplied winters out of 5 |
|---|---|---|---|---|
| A · Connected | 4, 9 | 5, 5 | 20, 20 | 5, 5 |
| B · Two trading pairs | 3, 6 | 5, 5 | 20, 20 | 5, 5 |
| C · One missing craft | 5, 8 | 5, 4 | 10, 1 | 0, 0 |
| D · Tor departs | 1, 7 | 5, 5 | 20, 20 | 5, 5 |
| E · Needs change | 2, 10 | 5, 5 | 20, 8 | 5, 2 |

Totals were 49/50 reads, 37/50 fully supplied winters and 159/200 household-winters. All 50 queues emptied without relying on the limits to stop. A quiet queue also occurred after collapse. Reversing neighbor enumeration preserved every coverage score. No formal significance is claimed for two contexts per condition.

## What the readers authored

- A4 reconstructed a sequence from current needs at the opening bell. A9 handed a compact work sequence from resident to resident while looking up delivery targets locally. In both, a message carried a plan.
- B3 and B6 sent a parcel from Iva to Ren and separately signaled Bea. Both pairs then alternated. Suppressing the ferry reduced each result to 10/20. The readers used the supplied connection between shores. They did not invent a crossing.
- C5 tried to accumulate two annual parcels for Ren, but each winter consumed the available stock. C8 used the first parcel to supply Ula, then the empty Bea station stopped the western conversation despite Iva retaining a usable unit. Both forecast 11/20.
- D1 passed a call toward a recipient or another ready worker. D7 estimated remaining work across visible neighbors. Both taught Iva before Tor left. Disabling learning reduced their scores to 5/20 and 4/20.
- E2 reconsidered feasible matches from visible stocks and current needs. E10 passed a stored sequence with fixed recipients. Only E2 read the change notice. E10 explicitly conditioned its forecast on stability. The observed contrast includes both information choice and rule design.

With ordinary outgoing messages suppressed, keeping the opening bell and any parcel bell, no rule achieved a fully supplied winter. That test establishes dependence on signals under these rules. It does not establish that every successful author discovered the same mechanism.

## Two controlled failures

### An empty station can still signal

C's eastern pair starts with two reserves each. Ren makes salt for Ula. Ula lacks the fishing craft that could replenish Ren. Even granting one free parcel every winter, no other supply reaches Ren. The replay enumerates all feasible delivery counts and carryovers for this pair, yielding at most one supplied household-winter in five. The western pair can add ten. A separate post hoc rule reached 11/20. It let an empty station pass the signal to a capable neighbor. This control is excluded from reader scores.

### Changing the destination alone is insufficient

At winter three, Iva and Ula exchange needs. The production graph becomes two reciprocal pairs while the communication graph stays connected. Replaying the four A and E rules under both conditions separates success in the original village from transfer.

| Reader | Stable needs | Changed needs |
|---|---:|---:|
| E2 | 20 | 20 |
| A4 | 20 | 14 |
| A9 | 20 | 20 |
| E10 | 20 | 8 |

E10 closed winter two with [4,4,4,5] in Iva, Bea, Ren, Ula order. After consumption only Ula had a reserve. A one-line post hoc change selected recipients by current need, keeping the sequence. Coverage rose to 14/20. Bea and Ula now supplied each other, but neither Iva nor Ren had anything to spend. E2 entered winter three with [1,1,1,2] after consumption. Its rule kept both pairs supplied. This exposes a cost of reducing surplus before a change. It does not prove that readers anticipated this mechanism.

## Conceptual Register

A condition for useful continuation can reside in another household. An empty worker may hold the only active opportunity to wake that household. A resident who can communicate cannot necessarily deliver the material needed to start work. After the author's departure, the relevant inheritance includes who can still hear, what each can do and what can be spent where.

## Replay and scope

Run `node research/chibaku-tensei-20/check.mjs` from the repository root on Node 24. Add `--detail` for logs, forecasts, work and calls, or `--prepare` to generate the briefs in fresh temporary folders. The [script](check.mjs) retains the frozen brief, all submitted rules, source choices and comparison controls. Reader 3 explicitly marked an earlier draft incomplete and supplied its promised correction before execution without additional reads or feedback. Forecasts are original predictions, including erroneous ones.

Mojulo's existing constitution, commons work surface, contribution and replay validation functions supply production and accounting. The study implements the message queue, season boundary, neighborhoods, one-use ferry trade, lesson and change to needs. It does not invoke the native automatic chooser. One worker spends one reserve to produce one unit at first use and two on subsequent uses. The ferry transfers one unit and cannot produce a practice bonus. The study therefore tests continuation after an externally supplied seasonal start, with known primitives and a bounded productivity model. It does not show perpetual activity, spontaneous creation of a communication medium or independent invention of the physical faculties. In connected worlds all other residents are neighbors, so a local rule can reconstruct a full schedule. All ten readers used fresh same-model contexts isolated by instruction and directory.

## Next inquiry

Remove the next winter's opening bell while allowing a resident to leave one conditional wake request. Test whether the village can resume after a quiet interval, recognize a new need, or decline to wake when no action can help. Score recoverable inactivity separately from silent failure.
