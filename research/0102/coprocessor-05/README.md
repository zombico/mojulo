# 0102 × Co-processor 05 · The Inheritance of a Promise

A designer wants to move a lamp without disturbing a particular patch of wall. The next person to work on the painting may have only its latest reference. How can they recover the original question, including the area and the version to compare against?

A watch saves that question with a local revision. It never approves an edit or records an automatic pass. Each request checks the actual saved evidence again. Use the existing [one-time check](../coprocessor-04/README.md) when the question applies only once.

## Try it

Give the owner of the work one edit and a selection. For a retained flat painting, use `design_game`. Replace FIRST with the actual source reference.

```json
{"work":{"from":"FIRST","move":{"layer":"lamp","by":[10,0]},"watch":{"box":[14,14,4,4]}}}
```

Make the next edit from the returned reference. Omit `watch` to carry the same selection and starting point. In this example the second edit moves the lamp back to its original position.

```json
{"work":{"from":"SECOND","move":{"layer":"lamp","by":[-10,0]}}}
```

From the same local studio, even in a new process, send the latest reference to the same owner.

```json
{"work":{"from":"LATEST","ask":{"need":"check"}}}
```

In the replay the box changed on the first edit at pixel (14, 14). Comparing only the opening and closing images would miss it. The report identifies the base, the span and the evidence for each selected fact.

| Owner | Sample edit with a watch | Scope |
| --- | --- | --- |
| run_experiment_sweep | `{from,set:{rate:4},watch:{keep:["waiting","rent"]}}` | Every step of each saved comparison, including unsampled steps |
| design_game | `{from,season:"winter",watch:{keep:["world","state.hp"]}}` | Saved journey checkpoints |
| design_game | `{from,move:{layer:"lamp",by:[10,0]},watch:{box:[14,14,4,4]}}` | Saved painting pixels |

- Preview the same edit inside `work.preview` alongside `work.from`. It validates the selection without saving it. An invalid box fails before rendering.
- Read `work:{from,read:"guide"}` for the selection, original base and edit count. A normal watched receipt gives only the count in `watchEdits`. No watch is attached to the original or an independent sibling.
- In Understanding 02, repeating an active selection carries the original baseline. Change the selection or use `restart:true` inside the watch to start at the immediate parent. Use `watch:false` on an edit to stop carrying it. A one-off check with its own facts or rectangle remains independent and defaults to the last edit.
- The ninth edit can proceed. Its receipt shows `watchExpired:true`. A bare check refuses to claim coverage. Check shorter spans explicitly using intermediate references or begin a new watch for subsequent work.
- A check uses ordinary reply paging. Pass `ask.offset` set to `nextOffset` until null and join the JSON fragments. The selection stays fixed across pages.

The [watch](../../../control/lib/machine/watch.mjs) is part of the existing immutable local work record. It changes that reference, leaving the underlying recipe and exported files free of watch metadata. The same operator and owner checks apply. A missing parent or damaged asset invalidates the read. A portable recipe alone cannot restore this local history. No background process monitors edits.

## What the handoff costs

Run `python3 research/0102/coprocessor-05/check.py` with Node 24 and control dependencies. The [script](check.py) creates two branches per example from one common starting point. One repeats the baseline and selection on every check. The other attaches them once, then asks the shorter question. All 12 corresponding reports matched exactly. After closing MCP, three fresh CLI processes each received the owner, latest reference and generic check. Each recovered the same complete answer. All processes shared the original local studio.

| Workflow across the three examples | Explicit bytes | Watched bytes | Difference |
| --- | ---: | ---: | ---: |
| Check after every edit | 23,081 | 22,163 | 918 fewer |
| Check only after the last edit | 17,407 | 17,428 | 21 more |

The [measurements](results.csv) include every edit request and receipt, plus the chosen check requests and replies. The last-only totals omit intermediate checks from the same replay. Those checks are read-only. Both strategies make the same number of calls. Counts use compact UTF-8 work requests and the indented MCP replies. Paths can affect the absolute sizes. The comparison excludes creation, discovery, verification calls, transport wrappers, local storage, CPU time and model reasoning.

To estimate first-use cost, charge the new relationship hint once per example (29 bytes each) and the added watch instructions on an initial work guide (174, 174 and 180 bytes). That adds 615 bytes against the previous guides. With this charge the repeated checks saved 303 bytes (1.3%) and the last-only case cost 636 bytes more. If a caller opens a guide solely to learn the feature, it must also pay for the rest of that guide.

**Use a watch for continuity.** A later session can recover the same question even if it only retained the latest reference. For a single planned check where the original details are already available, pass them directly.
