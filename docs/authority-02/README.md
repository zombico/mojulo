# Authority 02 · Which part of the direction can move?

A director wants a festival lantern at the west gate at step 18 and shade at the first arch. A second director wants a guide glow at that gate and the same shade at the arch. Both have authority over both sites.

| Step 18 | West gate | First arch |
|---|---|---|
| First Light | Festival | Shade |
| Guide | Guide | Shade |
| Only joint answer if the guide can move | Festival | Guide |

Neither submission chose a guide at the arch. Choosing a winner at each site cannot recover it. A machine given the condition “one guide anywhere in this pair” can find it. If the gate is mandatory, that same repair violates the commission. **Both versions of the guide brief produce identical submitted choices.**

## Experiment

This is a deterministic stress test with one archived direction and one synthetic commission. No fresh model calls. The PCB, permissions and production writer are unchanged.

* **A** uses the [clarified First Light direction](../world-alpha5/direction.json). The [independent contract](../world-alpha5/contract.md) requires the festival lantern at each appointed station when legal, no competing bridge lanterns and silence on a missed beat. Supporting accents may change.
* **B** requests exactly one guide glow across two nominated station-times if either offers it, otherwise none. The director chooses the first available by time, breaking ties west to east. At the other slot the director prefers shade, then amber, then festival. These background choices are preferences. In the mandatory variant the selected guide position becomes binding. A separate sensitivity test reverses preference order while keeping the original flexible contract.
* Both may direct optional accents in the overlap. Passage, menus and off-bridge decisions stay fixed. The guide is an optional accent, independent of passage obligations. No clock edits, new sites or extra lights are allowed.

Five stations at five times give 25 slots and 300 unordered pairs, including pairs at different times. Each runs on the recorded revision 12 evening, clear supply and fog with an active signal. Success requires a solution on every board, with state-dependent choices allowed. The two alternate boards use the same constructed tickets as First Light.

## Least intervention that worked across all three boards

| Method | Flexible | Mandatory | Reversed preference |
|---|---:|---:|---:|
| Same director wins both slots on all boards | 225 | 200 | 212 |
| Same split of the two directors on all boards | 16 | 16 | 10 |
| Select from submitted choices differently by board | 16 | 10 | 13 |
| Choose a legal accent absent from both final choices at that slot | 18 | 0 | 40 |
| No joint solution on at least one board | 25 | 74 | 25 |

These are exhaustive counts for the constructed pairs. They do not estimate frequencies in real commissions. A selection is over realized choices, not every dormant fallback in the direction. “Same director” refers to priority inside the overlap only.

**49 pairs change from feasible to impossible with no change to either submission.** This is an information limit for a producer that can see only the outputs and grants. It cannot infer which of those two briefs it was given. Reversing the preference alone changes how often the machine needs a new choice, but leaves the set of feasible solutions unchanged.

## Where to stop

1. **H18 H19** needs the guide at the first arch at 18 and the festival light there at 19. Split the decisions once.
2. **H18 L20** needs a different split as the signal changes. On the recorded board, the keystone can guide at 20. In clear weather it must carry the festival, so the guide must be at the arch at 18. A producer choosing at 18 needs information about step 20. The replay sees the whole board. It does not prove a live observer can predict it.
3. **W18 H18** is the opening example. Search only when relocation is permitted. If flexibility is missing from the handoff, ask whether the guide can move.
4. **W18 H19** requires both festival beats and one guide in two single-accent slots. Even perfect knowledge cannot satisfy that. Someone authorized must change a requirement or expand the available slots.

Of the 25 conflicts, 15 fail only on the recorded board, four only in clear weather, and six everywhere. W18 L20 is one of the four. Restoring the keystone festival cue consumes the slot that had carried the guide. Testing only the recorded evening would miss this.

A producer can try priority, splitting and then a bounded search when acceptance conditions are known. If a condition is unknown, request that specific decision. If the feasible set is empty, return the conflicting obligations. An additional model call alone cannot make an impossible commission feasible.

## Reproduce

Run with Python 3.12 and assertions enabled from the repository root.

```sh
python docs/authority-02/overlap.py
git diff --exit-code -- docs/authority-02/pairs.csv
```

[Full results](pairs.csv) · [Harness](overlap.py) · [Authority 01](../authority-01/README.md)

The harness enumerates every legal pair using the existing First Light evaluator. Holding the other 23 slots fixed is complete for these contracts because A already satisfies them independently and B reads only the two nominated slots. This argument would fail for shared power budgets or other coupled resources. On the recorded board the harness also exercises every distinct combination of submitted choices and every legal repair through the incremental writer in private SQLite copies. It checks the chosen pair, protected state and restoration of all 400 decisions after expiry. The two alternate boards use direct evaluation.

In the CSV, W H L C R run west to east and the number is the evening step. F means festival, G guide, T amber, V shade and - offline. A and B are the two submitted choice strings. Each mask names the director selected at each slot in pair order. Legal lists all jointly acceptable strings. Empty masks with a nonempty legal field indicate a repair beyond selection. Board details describe the flexible case. The mandatory and reversed columns report their classifications across boards.
