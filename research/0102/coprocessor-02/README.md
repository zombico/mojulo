# 0102 × Co-processor 02 · The Inheritance of Consequence

A queue starts with eight jobs. At two jobs per turn, six remain after one turn. Change the rate to four, then three, then back to two. Every saved run shows eight jobs at the beginning and zero at the end. Did the change matter?

**Yes. The first edit left four waiting instead of six on turn one.** The comparison recorded that difference even though only turns zero and eight were sampled. A disabled bonus rule could have read the rate. Its value happened to stay equal in every run. Rent had no dependency on the rate within the eight turns. Only that last finding permits structural reuse for this change and horizon.

[Co-processor 01](../coprocessor-01/README.md) checks whether an explanation is still current. This pass checks what happened to the work. A current manual cannot establish that the queue stayed the same.

## Ask the owner

Find the owner through `forward_context` with `dependencies.intent`. Use `run_experiment_sweep` for a retained model or `design_game` for a retained journey or flat painting. Replace both placeholders with local work references.

```json
{"work":{"from":"LATEST","ask":{"need":"impact","base":"EARLIER","bytes":1600}}}
```

Omit `base` for a single edit. Supply an ancestor up to eight edits back for a longer review. On a model, optional `ask.outputs` selects watched names. On a painting, optional `ask.box` selects an in-bounds pixel rectangle [x, y, width, height]. For a page, set `ask.offset` to `nextOffset` until null and join the JSON fragments. Read impact independently of guidance tickets, answer tickets and sibling quotes.

| Result | Meaning for the selected span |
| --- | --- |
| inherit | Every link supports preservation within the stated scope. |
| sameThisRun | Equality was observed. A different input, play sequence or time horizon can change the result. |
| changed | The earliest edit with a measured difference, even if a later edit undid it. Edits are numbered from one. A model step is local to that comparison. |
| review | The available evidence leaves a check open. |

The [reader](../../../control/lib/machine/impact.mjs) reopens each parent through the existing operator-local store. It verifies receipts and linked files. It reads stored comparisons without creating an edition, re-rendering or rerunning simulation rules. A missing link, changed asset, sibling, wrong owner or excessive span fails the read. The eight-edit bound limits the files inspected in one request. Split a longer history at an intermediate reference.

## What was checked

- **Simulation** uses the owner's every-step comparison, including step zero. A condition that stayed false still creates a possible dependency. An influence that would arrive after the horizon is outside the claim.
- **Painting** moves a lamp twice and then returns it. The bottom strip is outside both crops on every move and the measured count of changes outside those crops is zero. When a selected region overlaps a crop and pixels changed, the report requests inspection. The existing count cannot locate a particular changed pixel within that region.
- **Journey** changes rain to winter, advances twenty ticks and restores rain. The world and rules survive. The recording changes on edit two. Health stays equal across the saved checkpoints. The page's appearance requires visual review.

## Cost and replay

Run `python3 research/0102/coprocessor-02/check.py` with Node 24 and control dependencies. The [script](check.py) uses a disposable home. Each scripted MCP case uses six calls through the impact read, including lookup, creation and three revisions. Additional calls measure the alternatives. A separate CLI process repeats the model read and checks the full response.

| Three-edit review | Three difference reads | One impact read | Added guide text | Net bytes saved |
| --- | ---: | ---: | ---: | ---: |
| Queue | 1,542 | 720 | 70 | 752 |
| Painting | 1,135 | 793 | 98 | 244 |
| Journey | 931 | 814 | 70 | 47 |
| Total | 3,608 | 2,327 | 238 | 1,043 |

[Recorded sizes](results.csv) include compact UTF-8 JSON for the work requests and answers, plus the incremental guide text once per case. Common setup, envelopes, execution time and model reasoning are excluded. The comparison assumes an agent needs to recover earlier evidence. An agent holding all receipts may need zero extra reads. A summary omits detail available through difference or why and adds classifications. The 28.9% reduction applies to this review comparison only.

For a single last edit, difference cost 514, 379 and 319 bytes respectively. Impact cost 571, 606 and 654 before any guide charge. Use the existing difference read when one edit's raw evidence answers the question. Keep impact opt-in. Agent task success and token savings remain unmeasured.
