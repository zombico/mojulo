# Earth · What survives a shovel stroke?

At ed607def1 I followed one change outward from a mutable height grid. The question I set was whether a full bucket could be removed near a post while keeping its base within 1 mm of its starting height after 90 steps. This is a study criterion, not an engineering tolerance or a creator instruction.

## How to read the board

The important distinction is when a fact takes effect. A scoop writes heights immediately. Sampling reads them immediately. A simulation step moves the footing. The post takes multiple steps to settle. Display has its own update trigger. A decision about **which edit to keep** can sit outside that entire sequence.

The loops have different meanings. The pile becomes diggable terrain for the next action. Verification can send the search to another candidate. Publication changes the base of the next search. The final loop holds an immutable plan, while the first changes a live scene in place. Grid version 2 and plan revision 1 count different events.

Observed includes connections exercised by my local harness. The isolated trial and protection check, including their connections to search and publication, are callbacks I wrote in probe.mjs. Repository paths on those records identify the participating APIs and fixture precedent. I found no basis here to claim automatic coupling. Inferred records come from reading code. The replay record is a proposal.

## One cut, two readings

I adapted the steel post fixture from ground-grid.test.js. I used a shovel to isolate loss of support from direct damage. A flat 41 × 41 grid at half-metre spacing carries a post centred at (10, 10). After a warmup step I moved 0.8 m³ of soil from the centre to (15, 15). The shovel returned 1.0 m³ loose. I sampled the surface independently of reading the colliders and post. Each step lasts 1/60 s.

| Time | Centre ground (m) | Footing top (m) | Post base (m) |
| --- | ---: | ---: | ---: |
| Immediately after scoop | −0.7449 | 0 | 0 |
| One step later | −0.7449 | −0.7449 | −0.0050 |
| 90 steps later | −0.7449 | −0.7449 | −0.7449 |
| Reverse scoop and 90 more steps | −0.1178 | −0.7449 | −0.7449 |

The reverse scoop is not an inverse. It takes another fixed volume and distributes it over a bowl and pile. The support rule only lowers the box, so the recovered surface stands about 0.627 m above the post base. Replaying from the original inputs reproduced the entire measured sequence. Keeping only final elevation would lose the support history.

The registration control was equally revealing. Changing the collider label from post:footing to pad left the same hole but kept the post at zero. Bare bedrock gave no scoop. A hand scoop in soil lowered the post by 0.04 m. Moving the bucket cut two metres east preserved post height while still taking the full volume.

## Which edit reaches publication?

The workgroup dispatcher scored x = 10 and 12 by distance to 10. With one finalist the closest location failed verification and no winner emerged. With two, the second passed. Both runs scored both candidates. The budget limited expensive checks, so an empty result cannot prove infeasibility.

I also submitted x = 10 directly to the owner. Its validator reran the trial and rejected it, retaining x = 14 at revision 0. The winning view remained usable. Publishing x = 12 advanced to revision 1, and resubmitting that view raised STALE. Only x was stored. The simulated post and elapsed time were discarded. A successor would still need the fixture, operation sequence, step schedule and decision rule.

## Reach and limits

The page source repacks all height differences on a version change despite the shovel maintaining a dirty rectangle. A local edit can therefore entail work proportional to the whole grid. The ground pass likewise revisits registered footings. I inspected those loops without timing them. No browser, water simulation, arbitrary mesh, camera comparison, sustained load calculation or artistic review was tested. The scalar preservation check sees the endpoint only. The observed tag dependence and downward-only movement limit any broad claim of physical consistency.

I used docs/4.0/MOJULO-4.md, WORLD.md, ARCHITECTURE.md and EVIDENCE.md to separate obligations from implementations, and docs/Earth-Relations.md to locate the runtime. The independent masonry regression passed its 144 layouts and related checks. The world tests import Vitest and did not run under bare node --test. I left dependencies and the checkout unchanged. This is a targeted execution on Node 24.24.0, outside the full baseline suite.

From this directory run `node probe.mjs` to repeat the experiment and assertions. Compare with result.txt. Running `python assemble.py` regenerates board.json and checks JSON parsing, unique IDs, edge endpoints and evidence paths.
