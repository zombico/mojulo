# 0101 × Prime 13 · The Inheritance of Understanding

**The caller decides what it still has. The studio verifies what that answer said and what needs to change.** This lets a creator retain an explanation between revisions while another visitor can still request the complete answer.

[Plan](PLAN.md) · [Costs](records/metrics.json) · [Evidence](records/proof.json) · [Reference reader](replay.py) · [Prime 12](../prime-12/README.md)

## Continue a question

The [orchard](orchard.json) has a pump that needs an open gate and supply of at least 5. The baseline supply is 9. Use the fixture's start and observe fields inside work with `run_experiment_sweep`. Send each entry in edits as set against the original from. This creates three alternative revisions, with supply 7, 3 and 8. Each revision compares against the same baseline.

Ask about the first revision. On packed MCP the owner is in `pack_plan`.

```json
{"work":{"from":"FIRST","ask":{"need":"why","outputs":["watered","fruit","storage","fees","boxes","rent"],"bytes":4000,"carry":true}}}
```

Keep the complete answer and its ticket. Use the latest ticket only while the answer is still available. Substitute the second revision and return the ticket in place of carry.

```json
{"work":{"from":"SECOND","ask":{"need":"why","outputs":["watered","fruit","storage","fees","boxes","rent"],"bytes":4000,"since":"TICKET"}}}
```

- For form **update**, use the answer acknowledged by since, excluding its ticket. Delete the paths in remove and assign the exact values in replace, including new members. Paths use JSON Pointer escaping. Arrays are replaced whole. Apply changes to the answer only. Never send these fields as edits to the world.
- For any standalone answer, replace the previous answer entirely. Keep the new ticket if present. If it is absent, ask independently next time. For a page, use the [ordinary offset instructions](../prime-12/README.md). A page never issues a ticket.
- For the third round, substitute THIRD and the second answer's ticket. The distinction between null and removal matters. When supply returns above the threshold, `/effects/fruit/first` becomes null. This says the two runs never diverged. Dropping fruit from a later question can remove the entire fruit entry.
- For a fresh colleague, lost context, uncertain ticket, or stale reference, use the desired revision and ask **without since**. The result stands alone. To restart the sequence, add carry again. For the original sampled trace use `need:"full"` independently. The existing recipe, full and guidance routes are preserved.

The same protocol works on `design_game` paintings and journeys. Omit outputs for editions. Supported question types are final, difference and why. The accepted source relationships are the same work, a direct revision of the acknowledged work or alternatives sharing an immediate parent. An unrelated or invalid ticket returns a recovery instruction.

## What the PCB knows

There is no global seen flag. Receiving an answer cannot establish that the model read, understood or retained it. Returning a ticket is the caller's explicit assertion that it still holds that complete answer. Delivery and comprehension remain outside the package.

The ticket identifies one immutable work reference, the question type, the selected output positions and a checksum of the owner, descriptor and answer. It carries no chat transcript or user profile. It grants no access. The operator and local work checks run first. The studio reopens the old record and reconstructs its answer under the current code. A failed check stops reuse. An acknowledged update can itself be acknowledged on the next turn because its ticket represents the entire reconstructed answer. No chain of prior responses needs to be stored or replayed.

The selector compares the byte lengths of a standalone answer with a ticket and an update with a ticket. It falls back to an ordinary answer or ordinary pages if the ticket would force a budget overrun. An independent question never silently loses facts. The process costs local reads, validation and serialization. It does not start a new simulation or redraw an edition. Repeated answers can be more expensive when the context saved is smaller than the request and ticket overhead.

## Three rounds with four fresh visitors

Each visitor received only the first reference, the installed hint, the same task within a pair, and an opening introduction. Two more prompts revealed one new reference at a time. Six studio operations across all three rounds included help and errors. There was no instruction to use tickets. Each operation started a new process. A used [Prime 12](https://github.com/zombico/mojulo/commit/c79e2319a50a525996acd250b60c397e204a711a). B used the frozen build. The prior work records matched byte for byte.

| Visit | Calls | Opening + follow-ups | Requests | Replies | Supplied tokens | Change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Dock A · CLI | 3 | 1,894 | 256 | 1,206 | 3,356 | — |
| Dock B | 3 | 1,947 | 372 | 973 | 3,292 | −1.9% |
| Orchard A · MCP | 6 | 1,393 | 530 | 2,494 | 4,417 | — |
| Orchard B | 4 | 1,446 | 418 | 1,594 | 3,458 | −21.7% |

All visitors reported the correct numerical conclusions and independent recovery routes. Both B visitors requested tickets and used the two updates. Only the orchard cleared the 20% target. Dock A already economized with one why and two difference calls. Orchard A spent a call on the wrong pack and two more inspecting the pump separately. Orchard B consulted the manual first. These choices affect the totals. One independent visitor per cell cannot establish typical savings.

The [dock](dock.txt) rate changed from 3 to 5, 7 and 2. Across 41 states, shipped and charges first diverged at step 3 and insured at step 4. Overhead never changed. The [orchard](orchard.txt) crossed the pump threshold only in round two. Watering first diverged at step 2, fruit at 3, storage and boxes at 4 and fees at 5. Rent never differed. In the third round the agent correctly restored fruit to 66, storage to 126, fees to 258 and boxes to 21.

The study counts o200k_base tokens over opening text, follow-up prompts, serialized argument arrays and visible replies. This excludes internal reasoning, host wrappers and final prose. Including production of the parent and three alternatives, the dock went from 6,940 to 7,088 tokens (+2.1%) and the orchard from 7,810 to 7,063 (−9.6%). Both arms kept 10,011 bytes of model records for the dock and 11,422 for the orchard. No additional record was stored during the three questions.

## Fixed requests across fresh processes

Every row uses three identical why requests on the same packed build, changing the reference each time. The retained path adds carry once and since twice. Totals include the packed request and the reply, including all tickets. They exclude production, orientation and the natural-language brief. The independent client reconstructed each answer and checked it against the standalone version.

| Work | Independent tokens by round | Retained tokens by round | Three-round total | Change |
| --- | --- | --- | ---: | ---: |
| Dock | 642 / 648 / 647 | 702 / 313 / 312 | 1,937 → 1,327 | −31.5% |
| Orchard | 684 / 794 / 684 | 748 / 466 / 353 | 2,162 → 1,567 | −27.5% |
| Painting | 249 / 248 / 252 | 305 / 230 / 233 | 749 → 768 | +2.5% |
| Journey | 232 / 191 / 233 | 287 / 217 / 261 | 656 → 765 | +16.6% |

The first receipt cost 55–64 extra tokens. Both model comparisons paid that back by the second round. For one why followed by two ordinary difference questions the dock used 1,447 and the orchard 1,618 tokens. Compared with this stronger baseline, retaining all three explanations saved 8.3% and 3.2%, respectively.

**Use receipts selectively.** They helped with repeated explanations containing long, stable rule sets. For short painting and journey answers, start with an ordinary Prime 12 read. The painting retained its 3,900-pixel first displacement with no changes outside the two crops. The controller sequence measured one, zero and two losses and correctly withdrew and restored the first-loss record. Both tasks recovered exactly, even where the ticket cost more.

## Repeat

Use Python 3 and Node 24 with OLD pointing to [Prime 12](../prime-12/README.md) and KIT to the new installed npm pack extract. Use the same dependencies for both and a disposable absolute ROOT. From this directory run the following.

```sh
(cd ../../../control && sha256sum -c ../research/0101/prime-13/frozen.sha256)
python -B proof.py "$KIT" "$ROOT/fixed"
python -B setup.py "$OLD" "$ROOT/elm" control
python -B setup.py "$KIT" "$ROOT/oak" candidate
```

For each arm and each slot 1 and 2, give an independent visitor the initial command, for example `python "$ROOT/elm/visit.py" 1`. Use that wrapper exclusively. Append `next` after inspecting the first revision and again after the second to receive the next question. Those two prompts cost context but no studio operations. Require all three rounds, supporting evidence, recovery instructions and a count of calls in at most 300 words. Use six operations total, including help and errors. Keep each reply within the stated target. The supplied audit checks the observed read strategies. Other approaches may require manual review.

```sh
python -B verify.py "$ROOT/elm" "$ROOT/oak"
node measure.cjs "$ROOT/elm" "$ROOT/oak" "$ROOT/fixed"
```

The measurement script uses study-only gpt-tokenizer 4.1.2 and writes records/metrics.json. The packed proof writes proof.json in its own output folder. Keep the tests and the fresh visitor comparisons separate. The prior packed [Prime 12 checks](../prime-12/proof.py) also exercise complete results, skipped observations and byte budgets.

All 93 focused tests passed. The 55 machine and related tests, five rehearsal tests and 33 sweep tests ran in separate groups after worker exits during combined testing. The sweep groups covered six and 27 distinct tests respectively. Registration, profile and relevance checks passed. The packed replay ran in isolation after an earlier process closed during initialization.
