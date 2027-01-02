# 0101 × Prime 18 · The Inheritance of Consequence

**Can the PCB find an edit when the creator specifies the outcome and what must stay unchanged?** On the retained print-shop model, raising revenue from 336 to 384 by changing batch size also changed shipments and paper costs. When both were protected, the PCB suggested changing the model's unit price from 7 to 8. It replayed every step to verify the result. Restricting the same question to batch size yielded no proposal.

[Reproduction script](check.mjs) · [Recorded trials](results.json) · [Shared search](../../../control/lib/machine/consequence.mjs) · [Simulation](../../../control/lib/machine/model-work.mjs) · [Painting and play](../../../control/lib/machine/edition-outcomes.mjs)

## Ask the owner

For local operator work, use the original studio reference. A saved painting or journey belongs to `design_game`. A saved model belongs to `run_experiment_sweep`. The existing dependency lookup still describes the owner and the full guide. Ask for available outcomes on that reference.

```json
{"work":{"from":"REFERENCE","seek":{}}}
```

For the [print shop](../prime-14/press.json), send this to `run_experiment_sweep`.

```json
{"work":{"from":"REFERENCE","seek":{"target":"revenue","eq":384,"keep":["paperCost","shipped"]}}}
```

Use exactly one condition. The numeric choices are `eq`, `atLeast` and `atMost`. Booleans and strings use `eq`. Use `keep` for up to eight other measured values and `limit` for one to eight trials. In a model, `using` can narrow the adjustable constants, for example `["batch"]`. It cannot make a rule target editable.

A search returns `already met`, `found` or `no match found`. Only a match returns a proposal. Review it before sending that object to the same tool as an authorized change. Reopen the new receipt to check the outcome. Keep the original reference. A miss says only that none of the tested changes met all conditions. A short budget or a limited candidate generator can miss a valid solution.

The full guide, changes, preview, recipe, full result and priced evidence reads remain available. The work guide and owner handoff now advertise the optional question. No new tool, global search table or extra fields on ordinary saved-work receipts are required.

## What each trial proves

| Desired outcome | Protected observations | Tested proposal | Reopened result | Trials | Reply bytes |
| --- | --- | --- | --- | ---: | ---: |
| Print 152 units | Rent | Batch 6 → 8 | 114 → 152 | 2 | 802 |
| Reach 384 revenue | Paper cost and shipments | Price 7 → 8 | 336 → 384 | 1 | 668 |
| Print 152 units | Paper cost | No match | No new reference | 4 | — |
| Reveal at least 300 lamp pixels | Visible wall and tree pixel counts | Move lamp 20 pixels right | 0 → 400, zero changes outside the two crops | 1 | 675 |
| Discover the left shrine | HP and cleared guards | Walk forward, then left | Discovery recorded | 1 | 603 |
| Discover the right shrine | HP and cleared guards | Walk forward, then right | Discovery recorded | 1 | 603 |
| Win from a checkpoint | HP and discovery status | Replay movement and attacks at the actual guard spacing | Three guards cleared, 24 HP, 599 additional ticks | 1 | 639 |

Bytes measure compact UTF-8 JSON replies including proposals. They exclude request, tool transport, creator reasoning and subsequent verification. The six successful cases used one target request each after the source existed. The internal trials consumed local compute. The study measures neither fresh-agent performance nor total token savings.

### How far this generalizes

- **Simulation.** Derive constants that can reach the target within the horizon. Prefer those with fewer paths to protected variables, then shorter paths to the target. Try a neighbouring number, estimate a second value from the response, or toggle a boolean. Replay the original and candidate at every step, including skipped display intervals. A transient change to a protected signal vetoes a proposal even if the final values agree. The model defines the arithmetic. Check real-world feasibility separately, including integer units, lawful prices and allowable ranges.
- **Painting.** Try placement changes from actual layer bounds on an unfinished flat painting. Render into memory with the edition renderer and compare the PNG to the retained image. Check visibility counts and refuse changes outside the two crops. A preserved count alone does not establish identical colours or artistic quality.
- **Journey.** Generate controller runs from the checkpoint, shrine side, route and station positions. Compile and replay against the original world and rules. Preserve selected final state values. The study also checks actual losses on the winning replay. These are a few controller strategies, so a miss cannot establish unwinnability.

The shared search owns the budget and comparison. Each studio supplies its measurements and candidate generator. This is explicit support for three retained work types. [Prime 17](../prime-17/README.md) still handles numeric trials on inherited world bindings. Arbitrary package outputs, subjective goals and multi-edit planning remain outside this operation.

## Reproduce

Use Node 24, the checkout or a trusted extracted control package, and the existing Prime 14 fixture. The script runs the owner functions directly with isolated local outcomes. It hashes the saved files before and after each successful search, applies each proposal separately, verifies the result on reopening, and checks the source again. It also tests budget exhaustion, mixed commands, invalid selections, restricted callers, and a protected pulse that a sparse display misses.

```sh
node research/0101/prime-18/check.mjs > /tmp/prime18.json
diff -u research/0101/prime-18/results.json /tmp/prime18.json
node research/0101/prime-18/check.mjs "$KIT" > /tmp/prime18-packed.json
diff -u /tmp/prime18.json /tmp/prime18-packed.json
```
