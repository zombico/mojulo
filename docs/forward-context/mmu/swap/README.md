# Context MMU 02 · Replacing the operator

All six replacements correctly identified which inherited settings needed repair before making a change. Each resumed the drying run, read back the target settings and tick, and matched its own reference world exactly. Each case had one fresh start. This is evidence for a small, explicitly specified task.

## What crossed the boundary

MMU 01 operator D supplied this 89-byte note from memory after finishing its run.

> tick 40, roof (6,-12), coast rain off, inland sand softness 0.35, stone (0,-5) transfer 1

The host reproduced D from its checked transcript, loaded the 862,332-byte JSON snapshot into six independent paused worlds, and applied one hidden condition per world. Each replacement began without the earlier chat or the other operators' results. Its interface started with an empty cache and a local revision of zero. The operator had the note embedded in a shared task and API brief. The old transfer count was deliberately outside the repair goal.

The task explicitly required a diagnosis before editing. The host recorded it without indicating correctness. Every operator observed an exposed coastal location and inland sand and obtained both roof coordinates before diagnosis. Exposed status could be inferred from the roof geometry. No operator received a free global change flag.

| Trial | Intervention at tick 40 | Operator diagnosis | Commands | Reply bytes | Cells differing after late repair | Late excess water (L) |
|---|---|---|---:|---:|---:|---:|
| K | Pavilion moved to (5,3) | Roof | 6 | 163 | 0 | 0 |
| L | None | None | 7 | 166 | 0 | 0 |
| M | Inland softness 0.72 | Softness | 6 | 149 | 0 | 0 |
| N | Roof, rain and inland softness | All three | 7 | 147 | 5,376 | 3,366 |
| P | Coastal softness 0.57 | No target change | 6 | 149 | 0 | 0 |
| Q | Coastal rain on | Rain | 6 | 148 | 5,399 | 3,456 |

P kept the unrelated softness edit. N had active coastal rain and a roof over the former observation point (5,3). Sampling only there would have shown no direct rain. The replacement measured (12,10) instead.

## What the timing comparison measures

The reference repairs only the changed targets and advances 20 ticks. The counterfactual waits 20 ticks first and then makes precisely those repairs. Both finish at tick 60. This second comparison uses scripted replay, separate from the six live operators. A cell counts if absolute depth in metres or wetness differs by more than 1e-9. Excess volume is the signed sum of depth differences times 0.25 m² per cell, converted to litres. The map shows depth alone, with decreases in pink. These are model outputs under the study's accelerated rain rate. The 90 L difference between N and Q is consistent with sheltering 30 m² for a 3 mm rain pulse.

## Limits

180 cumulative UTF-8 JSON payload bytes and 14 commands per replacement. The note had a separate 96-byte allowance. The fixed brief, requests, remaining balance, diagnosis receipt, shell overhead, reasoning and final reply were outside the meter. This simulates context loss by swapping operators. It does not enforce a physical token limit, implement automatic eviction, or test spontaneous suspicion of stale data. These were cooperative sessions with shared filesystem access and instructions to use only the interface. There was no no-handoff arm. One case per condition cannot estimate reliability or the minimum viable handoff.

## Replay

From docs/forward-context/mmu/swap in the portable archive with Node 24.24.0, run

~~~sh
node score.mjs > observed.txt
diff -u results.txt observed.txt
node map.mjs
~~~

The scorer checks the predecessor, snapshot round trip, actual returned evidence, diagnosis, exact edits, budgets, post-run observations and entire final saved state. The map command regenerates Delay.svg. Preserve the original transcripts. To repeat a live case, work in a disposable archive copy with that case's JSONL file removed, and share only SHIFT.md and the case ID. The cumulative patch includes MMU 01 and 02 for the original forward-context base. See the parent README for the frozen HTML location.
