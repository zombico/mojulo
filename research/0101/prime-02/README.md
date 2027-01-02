# 0101 × Prime 02 · The Discernment of Knowledge

[Prime](../../../docs/4.0/PRIME-0101.md) · [Inventory](../prime-01/README.md) · [Rain](rain.json) · [Empty history](unchanged.json) · [Replay](check.mjs) · [Comparison](compare.mjs)

> Mark the moment the runner lands on the second island after rain. Did the runner leave a footprint? Keep the game intact.

This is a study brief. The researcher chose the arrow, the level and the camera. No user preference was inferred from those choices.

**The runner landed on the island and left no footprint on landing.** The replay shows exactly where the distinction matters. The operating manual identifies the relevant tools. To answer the question an agent still has to connect a particular body, place and moment to the material response.

![Course distance from landing to the first impression](landing.svg)

## Which part of the answer belongs where?

| Participant | Evidence or decision | Limit |
| --- | --- | --- |
| World | The same controls land the runner on floor 2. Omitting the press produces a fall. The live EARTH field counts the runner’s marks. | A landing anywhere on floor 2 does not establish contact with its local patch. The independent walk in the soil report belongs to another test. |
| Model | Interpret “lands” as the first grounded sample on the target. Select a legible mark and decide which comparison would establish the claim. | The arrow expresses a choice. It cannot prove that a mark exists in the world. |
| User | The brief asks to preserve the game. Only the author can settle a conflict between depicting the actual landing and changing the action for effect. | Nothing in the brief requires asking the author where the patch is or whether it was touched. |
| PCB | Resolve the level, recording and sample, identify which observation applies, and carry it into the next operation when still valid. | The last step is a proposal. Prime 02 changes no package behaviour. |

A scoped answer can say “No print at landing. Walking forward reaches the soil.” If the follow-up is “make the splash bigger,” establish whether the author wants an illustration or a different event before changing gameplay. Keep an illustration edit reversible.

## Where orientation helped earlier

These are archived fresh-agent visits. Each pair used its own commission and build. Read each row separately.

| Study | Measured result | Implication for Prime |
| --- | --- | --- |
| [Orientation 11](../../1231/11/README.md), first five pairs | 195 discovery probes against a cold count of 618. All ten visits still used six calls each. | Machine work saved and author calls saved are different measures. |
| [Orientation 21](../../1231/21/README.md), CLI and MCP combined | Paying for a guide first took the resident task from 8 to 10 calls and 25,744 to 26,839 reply characters. On the scene, 11 to 12 calls and 21,700 to 12,951 characters. | A guide can reduce reading while spending a call. The resident task already had a short route. |
| [0101 × 06](../06/README.md), harbour successors | First two editors delivered one export between them. With the revised introduction and instructions on inspection, the next two delivered four. Both pairs used 12 calls. | Put the next relevant action beside the source the editor is already reading. Multiple changes and different operators limit causal attribution. |

## Trace of one commission

The study starts with an existing book reference. All six operations are scripted. Each row identifies the source an agent would need. The evidence available to the researcher is broader than the replies.

| Step | What the operation supplies | Work still left to the caller |
| --- | --- | --- |
| 1 · Read the book | `design_game` returns level, map, practice and painting requests. The short level summary covers weather, zones and cues. | Follow the level reference before drawing conclusions about soil. |
| 2 · Inspect the map | `get_game_vocab` with `game-map` identifies the attached patch, floor, seed and ordered events. | Determine whether this recording actually crosses the patch. |
| 3 · Rehearse the press | The decision report states both outcomes. The linked review contains the two traces. | The script reads the review’s embedded JSON and finds the first supported sample inside the target bounds. This is an implementation detail, outside the reply contract. |
| 4 · Study matter | The separate soil study takes settings without a book reference. It measures relief and performs its own three contacts. | Recognize the scope of the three contacts. This call can describe soil response but cannot answer the footprint question. |
| 5 · Project the sample | The painting guide identifies level revision, actor, position, alternate projection and feet at a specified time. | Locate a readable arrow using the projection. The guide carries no measured contact count. |
| 6 · Add the arrow | The marked image changes and the guide stays identical. | Keep the editable recipe. An image comparison alone cannot verify contact. |

There are two places where the researcher supplied knowledge the normal reply lacked. The first was recovering an event time from the review. The second was checking the running field at that time. Only the latter settles what happened to the soil. The script used neither an author interview nor a guessed visual effect. It also cannot measure how much of the guidance a particular model already knew.

The original recording has 162 ticks at 60 Hz. Tick 112 is takeoff. Sample 37 is the first grounded position inside floor 2, at tick 149. Coordinates are measured along the direction of travel. The island starts at 7.077 m and the runner stops at 7.1445 m. The field is centred at 10.348 m. Its near edge is 8.248 m. The [stride rule](../../../control/lib/graph/scene/channels/earth.js) starts accepting grounded contact another centimetre in from that edge.

A separate capture replays every input. It compares all 50 post-takeoff positions and grounded flags to the review at its four-decimal precision. Then it holds forward for 36 extra ticks. This extension is a positive control, outside the commissioned moment. Marks in this simulation belong to the running page. Reopening the save alone cannot establish an earlier footprint.

## The same jump with one cause changed

The two saved level manifests match after excluding the material setting. Both use seed 24. Empty history retains the initial moisture. The comparison is a control for this course and these inputs.

| Observation | Rain | Empty history |
| --- | ---: | ---: |
| Moisture at the centre, model units | 0.60556 | 0.30938 |
| Area wetter by more than 0.01 compared with empty history | 0.71107 m² | 0 m² |
| Marks at landing and at the end of the recording | 0, 0 | 0, 0 |
| First mark after continuing, tick | 178 | 178 |
| First depression near the edge, model depth | 9.5054 mm | 9.5054 mm |
| Marks after 36 extra ticks | 2 | 2 |

Rain changed the field. It did not make the first impression deeper here. The centre measurement does not describe the edge. The two original jump traces match across histories. The runner’s vertical coordinate at the later first mark differs slightly, 0.0046 m versus 0.0052 m. No general claim about traction or subsequent motion follows.

The default painting projects the course and feet. The plain PNGs matched across histories, as did the versions with the arrow. This says nothing about whether a player can see rain in a rendered game.

## What would be worth inheriting?

In the profiled rain visit, the decision rehearsal, the initial projection, the marked edition and the return edit all reached `compareDecision` and `withCoursePage`. The [edition code](../../../control/lib/graph/visual-development/edition.js) asks for the comparison when given a decision. The [comparison](../../../control/lib/graph/game/course-decision.js) runs the original and the omitted input on separate pages. A visibility edit therefore exercises the crossing again. This establishes repeated execution. The cost of checking whether reuse is safe still needs measurement.

On the return, the script loaded the marked recipe and set only the arrow’s opacity to zero. The resulting image matched the original unmarked PNG byte for byte. The parts sheet stayed identical to the marked edition. The four saved manifests matched their hashes from before rehearsal. This exercise measures the effect of one edit. It leaves authorship, aesthetics and legibility with the creator.

## Proposal for Prime 03 · The Inheritance of Understanding

Start with one change to what a participant can learn from the operation already underway. Keep the full inventory available on demand.

1. **When the game observes a landing**, return the first supported sample on the selected floor, the actor, tick, material patch and mark count at that instant. Name the recording and source revision. Distinguish zero observed marks from a missing observation. Exclude the calibration walk.
2. **When the painter needs that moment**, accept the saved observation and project it with the requested camera. Keep the artist’s decisions in the editable recipe. An opacity edit should be able to reuse the observation if its dependencies still match.
3. **When the world changes**, check the recording, course, pilot, material history and relevant rules. Recompute whenever coverage is uncertain. A matching image cannot authorize reuse of a terrain claim. A camera change needs a new projection. Measure revalidation cost against replay.
4. **When intent is insufficient**, ask about the consequential choice. Avoid asking the user to supply a measurable fact. Keep an inferred preference local to this commission until the user adopts it.

Test this against the current interface with fresh CLI and packed MCP visitors, equal six-call budgets and the same brief. Include an unseen follow-up, a changed history, a changed jump and a missing field. Score a correct explanation of contact, a correct editable marker, preservation of the original and completion. Track calls, reply length and replay work separately. A confident invented footprint fails even if the image is beautiful.

## Reproduce

This observational run used Prime 01 at [2ad6aa0](https://github.com/zombico/mojulo/commit/2ad6aa003727cf548f84729bc508e52ad192aee2), an extracted local package with local dependencies, Node 24.24.0 and Chromium 158.0.8127.0. The full registry and Chromium together encountered page crashes and process termination here. The harness releases the registry before rehearsal, uses temporary SQLite homes and runs the histories sequentially. The local Chromium launcher limited V8 semi-space to 2 MB and used software WebGL.

Setup creates two independent copies from the same recipe and attaches one field to each. It runs outside the visits. The first two reads use the in-process packed MCP dispatcher. Steps 3–6 and the separately counted rain opacity edit invoke the package’s [rehearsal function](../../../control/lib/mcp/tools/rehearsal.js) directly with the stored book. The browser instrumentation and source inspection are additional research access. This is a scripted test, with no new independent agent sessions or end-to-end transport score. It cannot tell what a model already understands or how often a human would be interrupted.

The empty-history control reached the marked edition before Chromium and process failures interrupted the return. We recovered its saved map, review, placements, PNGs and game. We regenerated the field report from the stored conditions and replayed the marked recipe’s controls on the emitted capture page in a separate process. For the opacity control we passed the retained guide to the [installed painter directly](repaint.mjs). The returned PNG and parts sheet matched. This tests a possible reuse path with a known unchanged guide. It measures neither automatic reuse nor a second successful full visit. Only the rain receipt includes the visit, return, reply and preservation checks.

The reproduction script combines these stages for hosts with enough memory. We checked both receipts with the comparison script. The combined run of the final script on the empty-history arm remains unverified.

In the receipts, `characters` measures trimmed MCP text for the first two reads and pretty-printed JSON for direct results. Paths affect length. The `calls` fields retain raw V8 coverage counters, which can include asynchronous resumptions. Use presence within each operation only. No inference cost, wall time or frame-rate gain is claimed.

From the repository root, compare the checked results with Node alone. To regenerate, set `PACKAGE` to the extracted package root with dependencies and `MOJULO_CHROMIUM` to a working local Chromium executable.

```sh
study=research/0101/prime-02
node "$study/compare.mjs"
out=$(mktemp -d)
for arm in rain unchanged
do
  node --expose-gc --max-semi-space-size=3 --max-old-space-size=510 \
    "$study/check.mjs" "$PACKAGE" "$arm" > "$out/$arm.json" || exit 1
done
node "$study/compare.mjs" "$out/rain.json" "$out/unchanged.json"
```
