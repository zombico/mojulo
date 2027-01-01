# 0101 × 06 · The Stranger Returns

[Plan](../../../docs/4.0/0101.md) · [Commissions](briefs.json) · [Calls and evidence](results.json) · [Independent checks](audit.py)

**Question.** Two harbour scenes open on the same red signal. Can a new editor learn which one should change, recover the stored calculation, shorten the watch and export both scenes without development history?

**Outcome.** In the final visits both editors recovered the relationship and exported the right two pages. At turn ten Archive still shows Bea on duty under the previous six-turn schedule. Working shows Ren on duty under the revised four-turn schedule. Both copies kept the layout, camera and other paint. The pictures below are the [04 reference frames](../04/README.md). The corresponding 06 exports matched them pixel for pixel.

| Archive · evaluation 1 | Working · evaluation 2 |
| --- | --- |
| ![Fixed red panel](../04/bea.png) | ![Linked blue panel](../04/ren.png) |

## What the first visitors taught us

Nine fresh agents had no branch history. Each had a ceiling of **six tool calls after orientation** including failed attempts. Each used six. Authors received the supplied harbour geometry and watch model. Successors received the studio, their own brief and the author's unedited short note. Each visitor was restricted to the assigned adapter, commissioned materials, local calculations, their replies and returned images. No tool sequence was supplied. The adapter starts a new process for every call. This is a test of continuing supplied work with a bounded interface.

| Stage | CLI | Packed MCP |
| --- | --- | --- |
| Original 05 introduction | Archive saved. Working rejected an invented recipe field. | Two fixed designs. The link preview rejected an unsupported argument. |
| Point to the paint contract in orientation | Both designs and their relationship saved and checked | Both designs and their relationship saved and checked |
| First successors crossing interfaces | Revised correctly. Exported Working only. | Revised correctly. Neither export fit after a failed read and retry. |
| Return revision instructions alongside the source | Both exports delivered and inspected | Both exports delivered and inspected despite a failed read after the edit |

One additional CLI visitor inherited a copy of the original MCP failure, the original materials and explicit permission to repair it. It found no stored link, established one on the existing Working sketch with the new four-turn watch and preserved Archive. It exported and inspected both pages. That is a recovery from incomplete work, separate from revising a saved relationship.

**Why the extra calls mattered.** Both first successors looked up a sketch, opened its source, then requested the index for the edit instructions. They already had the source id. The revised introduction distinguishes opening a known id from looking up an unknown one. A named inspection now includes the applicable review and commit instructions. Both new successors opened the id directly. Each used one call to inspect, one to preview, one to apply, one to recheck and two to export. A snapshot-only source offers no refresh instruction. The update and approval rules stayed the same.

## Conditions and limits

- Each final visitor started from an untouched SQLite backup of the corresponding successful author's work and the same handoff. This was a staged improvement study. The successful authors had the first guidance change. The last successors had both. No additional calls were granted to an earlier visitor.
- Two different MCP reads closed before replying. The first MCP successor retried an index read. The final editor reported the failed post-edit read and used the remaining calls to export. A separate database check verified revision two. No automatic retry or hidden tool credit was added. Both reads succeeded when replayed separately against copies of the matching databases. The cause of the closures remains unknown.
- The audit checked the source and initial conditions, both refs, owner, block 45, retained evaluations, all 45 blocks in each design, screenshots and browser output. It reopened every delivered page offline, sampled the panel and exercised the wireframe control. The four final pages had no remote requests or browser errors. Corresponding CLI and MCP files were byte-identical.
- Across nine visits there were 54 paid calls and seven exported and inspected pages including the partial visit and recovery. The final comparison covers four of those pages. No resident save, turn or gas was used. Model input starts at 24 simulated units. Agents used inference during authoring. Calculation and review run locally.
- An offline page contains the resulting view. The editable relationship remains in the studio. The experiment covers painted greyboxes, one supplied model and one change from dawn. It gives no general success rate, human approval or GPU speed estimate. The separate 1231 commission benchmark remains unchanged.

## Repeat the study

Use the installed [05 kit](../05/stage.py), Node 24, Python with Pillow and Playwright, and a compatible Chromium at `MOJULO_CHROMIUM`. Create a fresh directory for `BASE`. The adapters retain logs in it. The commands below prepare each cohort and audit the visitors' own work. Never prefill calls from the results file.

1. From the repository root set `d=research/0101/06`. Run `python "$d/stage.py" "$KIT_05" "$BASE/run"`. Give separate authors east slot 1 and west slot 2.
2. Run `python "$d/candidate.py" "$KIT_05" "$BASE/kit2"` and `python "$d/stage.py" "$BASE/kit2" "$BASE/second"`. Repeat the same two briefs with new authors. For the separate repair use `python "$d/repair.py" "$BASE"` and a new CLI editor in repair slot 1. That case requires the original incomplete pair.
3. For each successful author use `python "$d/pass.py" "$BASE/second/east"` or substitute west. Give a new successor east slot 2 or west slot 1.
4. After the initial successor visits, run `python "$d/retry.py" "$BASE"` and give two new successors those same slots under final. These use the clean authored copies. Keep all attempts.
5. Run `python "$d/offline.py" "$BASE" repair second/east second/west final/east final/west`, then `python "$d/audit.py" "$BASE"`. Inspect different outcomes independently. The assertions encode what was observed here. The optional `transport.py` diagnostic is specific to the two failed reads in these logs and uses separate database copies.

In each cohort use `python ../visit.py SLOT` from the assigned author or successor directory for free orientation. CLI calls append `mojulo ...` or `mojulo-world ...`. Packed MCP calls append `call TOOL JSON`. The author writes only `handoff.txt` outside the studio. No game turns or replacement designs are authorized for successors.
