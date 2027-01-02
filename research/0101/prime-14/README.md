# 0101 × Prime 14 · The Price of Remembering

**For a series of sibling revisions, ask once whether the first explanation is worth retaining.** For a short electricity bill the studio returned ordinary measurements. For the print shop it kept the first explanation as a reference. Both later answers could be reconstructed directly from that explanation, even when the middle round was skipped.

[Plan](PLAN.md) · [Measured costs](records/metrics.json) · [Forecasts and updates](records/proof.json) · [Reference client](replay.py) · [Rolling tickets](../prime-13/README.md)

## Use the package

Call `run_experiment_sweep` on a retained model or `design_game` on a retained painting or journey. Both use the existing operator-local work interface. To try the [print shop](press.json), supply the fixture's start and observe fields inside work. Send each entry in edits as set against the same original from. Use the resulting three revision handles.

```json
{"work":{"from":"FIRST","ask":{"need":"why","outputs":["printed","boxed","shipped","revenue","paperCost","rent"],"rounds":3,"bytes":4000,"remaining":8000}}}
```

The first question includes the expected number of rounds, counting this one. Omit outputs on editions. A caller can add `quote:true` alongside rounds to inspect the estimate instead of obtaining evidence. The quote is an extra call and is optional.

- **No anchor** means the studio returned an independent answer. Continue with ordinary asks. If the series changes, the caller can ask for another estimate.
- **Anchor present** means retain the first complete answer, excluding its anchor field, and keep the anchor separately. For each later revision use the same question with against in place of rounds. Always use a fresh copy of the first answer when applying an update. A later standalone answer can be used as delivered.
- **No longer holding the first answer** means omit against. A new visitor can independently retrieve any revision with no prior handle beyond its own from. Full results and [paged recovery](../prime-12/README.md) remain independent.

```json
{"work":{"from":"THIRD","ask":{"need":"why","outputs":["printed","boxed","shipped","revenue","paperCost","rent"],"against":"ANCHOR","bytes":4000}}}
```

For form update with basis anchor, remove the listed JSON Pointer paths and set each replace entry, including null values. Arrays are replaced whole. Apply the operations only to the retained answer. Each answer compares a trial to its saved parent. The anchor identifies which explanation the reader holds. It does not change the experiment's baseline.

Use the existing explicit carry and since modes for a chain of revisions with changing parents. Their tickets and fixed anchors are distinct. The operator, work records, relationships and answer checksums are verified on each read. No agent history or additional records are written.

## Economics

The price estimate uses the current answer before seeing any later alternatives. It assumes a common parent, unchanged question and the same edited input. It counts the actual selected dependency rules once in the independent answer. The forecast for an update reserves an edited input, the corresponding initial value when present, and a first event and final value for each output the input can reach. This includes conditional paths whose first event was null. Edition forecasts charge the observed mutable fields. The actual update is computed from the saved answers and can differ from the forecast.

The price unit is a compact JSON byte, with one additional unit per byte of the opaque identifier because such strings are token-dense. The estimate includes asking for rounds, receiving the anchor and returning it on each later request. Common request fields cancel in the comparison. If the projected later cost is lower than the independent cost, break-even is the first whole number of rounds for which the accumulated savings exceed the setup cost. A tie favors independent answers. With one round, an unsupported shape or insufficient space, the studio declines to issue an anchor.

The byte allowance is separate from those price units. `bytes` caps the current successful reply (512 to 11,000, default 4,096). Optional `remaining` starts at the current reply, also caps it and limits the forecast to affordable future work requests and replies. The caller supplies the remaining bytes and updates that figure when necessary. The studio cannot see a provider's remaining tokens. Future sizes are estimates. Transport framing, hidden reasoning and the user conversation are outside the allowance. A page never establishes an anchor.

A controlled test used one 16-stage model and varied only the watched output. For stage 1 the quoted standalone cost was 503 units and the estimate broke even in round 3. For stage 16 the larger explanation cost 985 units and broke even in round 2. Depth is reported as the longest earliest delay in the selected measurements. The decision prices the reachable rules and effects directly, without a threshold on depth alone.

## Fixed comparisons

Three identical questions per case on the new packed build. Each round opened a fresh MCP process. The table includes serialized request and visible reply tokens. Each independent question requests the complete explanation, except for the meter which asks only for differences. Rolling always requests a ticket and returns the latest one. Automatic supplies rounds on the first ask and uses against only when an anchor was issued. A separate diagnostic quote did not enter these totals.

| Case | Independent | Rolling | Automatic | Decision | vs cheaper fixed policy |
| --- | ---: | ---: | ---: | --- | ---: |
| Meter | 738 | 778 | 743 | Independent | +0.7% |
| Print shop | 2,387 | 1,598 | 1,501 | Anchor | −6.1% |
| Dock | 1,937 | 1,327 | 1,225 | Anchor | −7.7% |
| Orchard | 2,162 | 1,567 | 1,353 | Anchor | −13.7% |
| Painting | 749 | 772 | 754 | Independent | +0.7% |
| Journey | 644 | 759 | 649 | Independent | +0.8% |

All six met the target of costing at most 10% more than the cheaper fixed policy. The five-token overhead on independent cases came from specifying rounds. The four earlier cases were available during design. Meter and print shop were new to this study. The check reconstructed every answer, compared it with an ordinary independent read, checked the stored records and artwork for writes, and reopened the last revision without the second turn. No claim of general optimality follows from these six workloads.

## Four independent visitors

One fresh visitor per cell, three progressively revealed alternatives and six available studio operations in total. The task and studio introduction were matched within each pair. A received the [Prime 13](https://github.com/zombico/mojulo/commit/9bf06275976eb421ad912db9a5eb154468e24138) hint. B received the new hint. No visitor was instructed to choose a retention policy. All four used three calls, got the quantities and timing right and gave a correct cold recovery route.

| Visit | Opening and later prompts | Requests | Replies | Total supplied | Including creation |
| --- | ---: | ---: | ---: | ---: | ---: |
| Meter A · CLI | 1,910 | 345 | 451 | 2,706 | 4,740 |
| Meter B | 1,933 | 250 | 516 | 2,699 | 4,825 |
| Print shop A · MCP | 1,439 | 376 | 1,219 | 3,034 | 6,520 |
| Print shop B | 1,462 | 374 | 1,119 | 2,955 | 6,533 |

The controls both chose rolling tickets. The [meter](meter.txt) visitor on B asked for a price decision twice and received ordinary comparisons. The [print shop](press.txt) visitor on B used a single anchor for both updates. The bill first diverged at step 1 and ended at 50, 20 and 70 against 30. Revenue first diverged at step 5 and ended at 448, 224 and 560 against 336. Rent stayed at 200.

**The whole-visit benefit was small.** Supplied context fell 0.3% for the meter and 2.6% for the print shop. Including the initial creation of a parent and three revisions, total context rose 1.8% and 0.2%. The new guidance cost 23 extra opening tokens and was also present in the production receipts. These results support offering the option for repeated explanations. They do not justify claiming a general reduction in whole-session context.

Counts use o200k_base over the wrapper introduction, handoff, two additional prompts, serialized argument arrays and visible replies. They exclude internal reasoning, host framing and final prose. No reply hit the wrapper cap. No pre-existing guidance route was removed.

## Replay

Use Python 3, Node 24, and installed npm pack extracts of Prime 13 (OLD) and this revision (KIT), with the same dependencies. Set ROOT to a fresh absolute directory. From this study directory run the following.

```sh
(cd ../../../control && sha256sum -c ../research/0101/prime-14/frozen.sha256)
python -B proof.py "$KIT" "$ROOT/fixed"
python -B setup.py "$OLD" "$ROOT/elm" control
python -B setup.py "$KIT" "$ROOT/oak" candidate
```

For each arm and each slot 1 and 2, give a separate visitor the corresponding command, for example `python "$ROOT/elm/visit.py" 1`. Use only that wrapper. After inspecting each of the first two revisions append `next` to receive the next prompt. Charge help and failures against six operations. Request all three results, supporting evidence, recovery and a call count in at most 260 words. The audit checks the observed strategies. Review novel strategies separately.

```sh
python -B verify.py "$ROOT/elm" "$ROOT/oak"
node measure.cjs "$ROOT/elm" "$ROOT/oak" "$ROOT/fixed"
```

The study-only meter uses gpt-tokenizer 4.1.2. It writes records/metrics.json. The packed proof writes proof.json to its output directory.
