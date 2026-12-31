# 1231 × 08 · The Return of Craft

31 December 2026 · [Plan](../../../docs/4.0/1231.md) · [Historical F07C](../../1228f/craft/README.md) · [Call receipts](results.json) · [Visual assessments](review.json)

**Pixel hypothesis.** If a creator gets a reliable first picture with two calls left, can they identify a visual problem, edit the same world and see a useful correction? Call 4 was the last possible first look under this two-step route.

**Three of ten saw a revision, up from zero in F07C.** All three cleared a blocked workbench and revealed the torch. None of the ten demonstrated the complete requested look. These are visit counts. Each counts at most once per column.

| Trial | Visits | Received HTML | Saw first view | Saw a visible revision |
| --- | ---: | ---: | ---: | ---: |
| F07C total | 10 | 5 | 2 | 0 |
| 08 total | 10 | 6 | 4 | 3 |
| Workshop | 4 | 4 | 4 | 3 |
| Portrait | 4 | 0 | 0 | 0 |
| River | 2 | 2 | 0 | 0 |

| Revised workshop | First view | Edit | Revised view | Pixels above the change threshold out of 491,400 |
| --- | ---: | ---: | ---: | ---: |
| 01 CLI | 4 | 5 | 6 | 305,097 |
| 07 CLI | 4 | 5 | 6 | 364,140 |
| 10 MCP | 4 | 5 | 6 | 388,780 |

The fourth workshop (MCP 04) received a first view on call 4. Setting `dress: true` failed on call 5. The studio accepts false or omission. A corrected edit succeeded on call 6. Only the earlier page was returned. Both interfaces supported visible revision in this trial. The sample is too small to rank them.

No returned receipt reported an early renderer crash retry. These studio visits started fresh processes. They do not demonstrate that 07's in-process cache, the prepared camera schedule or any one change caused the improvement. The 09 distribution test should verify this exact route from a clean installation before advertising it. Treat the portrait build, river observation, material bindings and room fit as open issues.

## What the room knew before a pixel was drawn

All four workshop agents chose the gen-7 gothic-night room, a workbench and the same industrial press. Each placed the press to the right of the workbench in a six-metre square room. All four saw the press obstructing the subject on call 4. The [stage card](../../../control/lib/graph/sketch-vocab/stage.md) lists the available prop names without their dimensions.

As a separate check **after the relevant visits**, we ran [fit.mjs](fit.mjs) on returned recipes. It uses the studio's own [PIECES and footprintOf](../../../control/lib/graph/era/compose-dress.js) and needs no renderer. The press is 3.0 × 2.2 × 3.6 m. The bench is 2.0 × 0.8 × 0.9 m. Exact floor rectangles overlap in every initial room. These bounds describe allotted space, not triangle intersections, visibility or usable walking space.

| First view | Shared floor area | Past wall | Above ceiling | Largest tested scale clearing these three checks |
| --- | ---: | ---: | ---: | ---: |
| CLI 01 | 0.592 m² | 26 cm | 20 cm | 50% |
| MCP 04 | 0.760 m² | 5 cm | 0 cm | 36% |
| CLI 07 | 0.696 m² | 0 cm | 10 cm | 42% |
| MCP 10 | 0.680 m² | 15 cm | 10 cm | 43% |

The [bounds experiment](fit.json) holds both positions fixed and tries press scales in steps of 0.01 from the current scale down to the supported minimum of 0.25. It omits every other object. Resizing a machine may be the wrong creative choice. Offer a warning and alternatives, including a smaller tool or a different layout, then judge the actual view. These suggestions were never given to the creators.

On 01 the press moved farther through the wall, from 26 to 89 cm, while its shared floor area with the bench fell to 0.0759 m². On 07 the overlap disappeared but the press went 58 cm through the wall. On 10 the overlap also disappeared, but the press extended 28 cm past the wall. All three views improved. The geometry check catches something the opening view misses.

Three initial recipes named the workbench `oak` and the press `steel`. Those are identifiers. The kit's `propFaces` uses the surface assignments of the parts of each kind. Naming a prop does not bind a wood grain or polished metal finish. The orange in the flame was easier to see than a warm cast on the masonry. These visits do not isolate light transport or demonstrate success while moving.

## Where the other commissions stopped

All four portrait agents reached the fitted hero instructions. Every one of nine `create_character` attempts returned exit 124. Both CLI agents found empty recipe lists after the first attempt. Both MCP agents tried exporting a named reference and received a missing-manifest error. There was no portrait to judge. A timeout alone cannot distinguish CPU work, memory pressure, I/O or waiting. Record the build phases and time to a durable character recipe before changing the art direction.

## Conditions

We repeated [the three briefs](../../1228f/craft/briefs.json) verbatim in ten fresh sessions from the same model family. No development history, examples from earlier visits, hints about which tools to choose, coaching or outside file access. The commission asks for a finished scene. It does not explicitly ask the creator to revise it. Each agent was instructed to open each delivered PNG and describe it before another studio action. Those descriptions and the returned pictures informed the assessments. Each session had its own home. Requests from different sessions queued behind the original single lock. Only one studio call could run at a time.

* Odd visits used CLI. Even visits used packed stdio MCP. Free orientation or initialization, then at most six calls, including manuals, failures and retries. Each reply exposed at most 12,000 text characters and the actual returned image. The [unchanged adapter](../../1228f/loop/visit.py) applies 150 seconds to a CLI subprocess or an MCP response wait. Queue time is outside that budget. MCP initialization and cleanup can push elapsed time above 150 seconds.
* All ten used the final guide. F07C revised its guide after six visits and tightened it further after ten. These are different agents with varying host load. The comparison fixes the commission, assignment and tool allowance. It does not control reasoning tokens, wall time, GPU work or the sampling of agent choices. Local Linux Chromium with SwiftShader cannot establish Mac speed or native plugin discovery.
* The [01 kit](../01/README.md) received nine source and guide overrides from the 07 checkout at `9c424b19` and a local pack of `@mojulo/world-runtime@4.0.0-alpha.52`. [Setup](prepare.sh) compares the installed files. The studio capture code matched [07](../../../control/lib/mcp/tools/visual-observation.js). A newly packed runtime sitting beside the studio does not imply the agents used the prepared chamber or kept a resident runtime alive. No AI runs in the players.
* A page counts when the studio returned a file the adapter copied. An image requires an actual captured PNG with verified receipt, hash, dimensions and reference. An observed revision requires two views of the same reference around a successful edit, different recipes and pages and a change visible in the returned frames that the agent described. We count pixels with an absolute change above 12 in any RGB channel as a descriptive measure. Moving more pixels earns no extra credit. No operator reopens, later saves or pages found after timeouts count toward the score.

## River timing

Approximate seconds from the adapter's call record to the final file write, then from that write to the completed call record. This includes startup, browser work and shutdown where applicable. It does not isolate GPU time. We use only the last write to each path. Earlier copies were kept separately to check content.

| Visit and call | Export | Until write | After write | What the creator got |
| --- | --- | ---: | ---: | --- |
| 03 · 3 | CLI WebGPU | 60.2 | 74.0 | Page, preview wait expired |
| 03 · 6 | CLI HTML | 60.7 | 0.6 | Page, preview switched off |
| 06 · 3 | MCP WebGPU | 65.7 | 72.3 | Page, preview wait expired |
| 06 · 6 | MCP HTML | 75.3 | 84.5 | Call timed out |

Visit 03 calls 2, 5 and 6 wrote byte-identical HTML. Visit 06 calls 2 and 6 also wrote identical HTML to each other. We saw two different worlds across the two visits. Both WebGPU receipts reported grass, one river and zero stones. The parser recognized mountain, river, grass and dawn but left rocks and the motion wording unread. Neither receipt can tell us whether a viewer would see flowing water.

The current [observer](../../../control/lib/mcp/tools/visual-observation.js) takes the newly built page. A retry after the call ends starts another export. A useful next test is to retain the exact trusted bytes for an unchanged recipe, export options and compiler version. Retry capture against that immutable result with the same isolation. Invalidate on any relevant change. No arbitrary caller paths or URLs. The repeated writes identify an opportunity. They do not measure how much faster a new implementation would be.

## Operator evidence outside the six calls

We ran the historical [offline check](../../1228f/craft/reopen.py) on the exact final page from workshop 10. [The fresh open](reopen.json) had no page errors or external requests. Its 9,553 changed pixels above the same threshold were all within the flame region (x 305–431, y 222–368 inclusive). In the agent's comparison of calls 4 and 6, 370,111 pixels changed **outside** that rectangle. The agent was seeing more than the flicker of a torch. This control is one repeat. It does not establish exact repeatability or guarantee a particular frame on other devices.

## Recheck

Run the compact checks in a checkout with Python 3. Use Python with Pillow, Node 24, the research kit and local Chromium for raw checks and new trials. The historical summaries hold hashes and counts. They cannot recreate the creator conversations. The results describe this trial and are not targets that a new trial must match.

```sh
python3 -B research/1231/08/check.py
```

To repeat, start with the disposable output of [01](../01/README.md) and a new study directory. Run from the repository root with the same local Chromium selection. Preserve the guide and implementation under study for the whole visit series.

```sh
study=/tmp/return-of-craft
export MOJULO_CHROMIUM=/absolute/path/to/chromium
bash research/1231/08/prepare.sh /tmp/return-to-form "$study"
python3 research/1231/08/clock.py "$study" &
```

Use a new session for each slot. Give it only its original brief, the assigned adapter prefix and the conditions above. No agent sees other sessions, internal logs, sources or a second entrance. Each starts with `python3 /tmp/return-of-craft/visit.py N` for free. For paid calls append ordinary `mojulo` or `mojulo-world` arguments on CLI, or `call TOOL 'JSON'` on MCP. Observe each PNG returned. Record the agent's visual description before the next studio action. Keep personal assessments in a separate review. Stop at six calls or earlier if the agent finishes.

The optional clock samples filesystem metadata independently of the adapter. After a timeout, the operator may copy a freshly written export from that visit's own outcome directory to `outside/N-I/world.html` before a later call overwrites it. Only do this for the requested reference and format. Never show those files to participants. On completion run the collector and footprint analysis. Use a separate copy of the study scripts for a new cohort, with the new results, fit and review together. Preserve this historical record.

```sh
touch "$study/done"
python3 -B research/1231/08/collect.py "$study"
node research/1231/08/fit.mjs "$study" > "$study/fit.json"
```

For this original study, the following commands verify the raw evidence and produce the offline viewer and archive. The archive contains only files the adapter returned, plus the index and assessments. The viewer embeds the opening images unchanged. Its diagrams use the saved placements.

```sh
python3 -B research/1231/08/check.py "$study"
python3 research/1231/08/report.py "$study" "$study/1231-08-The-Return-of-Craft.html"
python3 research/1231/08/scenes.py "$study" "$study/1231-08-Scenes.zip"
```
