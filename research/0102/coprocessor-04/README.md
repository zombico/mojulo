# 0102 × Co-processor 04 · What had to stay the same?

Move a lamp ten pixels right, then move it back. The final painting looks exactly like the original. Did the patch beneath the lamp stay untouched throughout both edits?

At pixel (14, 14), the first move exposed the background. At (24, 14), the lamp covered the same point in both positions. Both patches overlapped the moved layer. The previous [impact report](../coprocessor-02/README.md) correctly left both questions open. The new check reads the verified images when necessary and can distinguish the two.

## Ask about a promise

Supply the saved revision as LATEST. Omit EARLIER and the `base` field for just the last edit. Otherwise use an ancestor up to eight edits earlier. All reads use the operator's own local studio.

For a model, ask `run_experiment_sweep` about up to eight watched outputs.

```json
{"work":{"from":"LATEST","ask":{"need":"check","base":"EARLIER","keep":["waiting","rent"]}}}
```

For a painting, ask `design_game` about an in-bounds rectangle in pixels, given as x, y, width, height.

```json
{"work":{"from":"LATEST","ask":{"need":"check","base":"EARLIER","box":[14,14,4,4]}}}
```

On its own a rectangle selects `box`. You can also check `canvasSize` and `image`. If you specify both a rectangle and a list, include `box` in that list.

For a journey, ask `design_game` about `world`, `rules`, `season`, `recording`, `appearance` or a named checkpoint field such as `state.position`.

```json
{"work":{"from":"LATEST","ask":{"need":"check","base":"EARLIER","keep":["world","state.hp"]}}}
```

Use `work:{from,read:"guide"}` to inspect the owner's guidance. Check one to eight distinct facts independently of other asks. Optional `bytes` limits each page to 512–11,000 bytes. For paged results, pass `nextOffset` as `ask.offset` until null, concatenate the json fragments and parse once.

## Interpret the verdict

| Verdict | What the evidence establishes |
| --- | --- |
| changed | At least one selected fact differed. Each changed entry gives its first differing edit, counting from one. Other facts may still require review. |
| unresolved | No selected change was established and at least one fact needs inspection. |
| unchanged | Every selected fact was preserved or observed equal over the stated scope. |

Look at the detail groups even when the verdict is unchanged. `inherit` means the recorded relationships support reuse within scope. `sameThisRun` means observed equality under these inputs. `review` lists open questions. A successful read has `ok:true` even if a protected fact changed. Invalid names, unavailable evidence and an invalid ancestry chain fail the read.

The [shared traversal](../../../control/lib/machine/impact.mjs) verifies every link, including edits that were later reversed. The [check](../../../control/lib/machine/protection.mjs) selects existing evidence and examines pixels only when required. The operation creates no revisions and makes no proposals. It does not prevent an edit.

- Model evidence includes every step, even between displayed samples. The queue's final size was zero throughout the study. On step one the first revision left four jobs waiting instead of six.
- Journey comparisons cover saved checkpoints. A season change preserved the recording. Walking changed position at edit two while HP stayed equal. The recording alone cannot verify rendered appearance or every intermediate frame.
- Painting checks use the saved canvas. When the crop positions and outside count prove a region clear, the check skips PNG decoding. For ambiguous edits, it decodes the saved images and compares pixels within the box in row order. A witness gives absolute coordinates and before/after RGBA hex values. `pixelChecks` counts edit pairs compared this way. Asset integrity checks still run on every link.

## Replay and cost

Run `python3 research/0102/coprocessor-04/check.py` with Node 24 and control dependencies installed. The [replay](check.py) uses a temporary home, discovers the three routes, checks eight cases through packed MCP tools and repeats the restored lamp check from a fresh CLI process. The [unit tests](../../../control/lib/machine/protection.test.js) also compare 48 rectangles across three saved images against an independent row-by-row comparison.

| Eight two-edit questions | UTF-8 bytes |
| --- | ---: |
| Impact requests and replies | 7,599 |
| Targeted check requests and replies | 4,814 |
| Added guide text charged once per question | 497 |
| Difference after guide charge | 2,288 (30.1%) |

[Recorded sizes](results.csv) include compact work arguments and the actual indented response text. Both methods used one read per question. Impact selected the same model outputs or painting rectangle. It supplied broader context, and left two overlapping regions open. A check focuses only on the requested facts and can spend extra CPU decoding images. The script reuses one guidance lookup per domain. The table conservatively charges the incremental escaped guidance on every question (61 bytes per model, 60 per painting, 65 per journey). Common setup, optional work guides, transport envelopes, latency, token counts and agent reasoning are outside the comparison.
