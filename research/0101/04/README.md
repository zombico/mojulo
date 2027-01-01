# 0101 × 04 · The Choice of Manifestation

[Plan](../../../docs/4.0/0101.md) · [Briefs](cases.json) · [Transfer probes](transfer.json) · [Routes](routes.json) · [Paired visits](visits.json)

**Pixel hypothesis.** What matters is the evidence the person needs. The same signal can be explained from a schedule, computed from a rule or drawn from a supplied colour. Only a request to see a newly calculated state requires both a run and a picture.

**3D outcome.** At turn ten, six-turn shifts put Bea on watch. Four-turn shifts put Ren there. Changing the shift length changed 5,884 of the 518,400 pixels in the opening image. All differences were inside the signal panel. CLI and packed MCP returned identical RGB images for each case. The direct instruction to show blue gave exactly the same picture as calculating Ren's watch.

| Six turns per watch · Bea | Four turns per watch · Ren |
| --- | --- |
| ![Red marker above the quay](bea.png) | ![Blue marker above the quay](ren.png) |

These are painted panels in a block model. They provide evidence of colour and framing. They make no claim about moving light, a working gate, player comprehension or creator approval.

## What changed

The [selector](../../../control/lib/mcp/intention.js) reads a short English brief. It looks for a request to use existing information, run a model, create a view or connect those actions. The [manual](../../../control/lib/mcp/machine-guide.js) only lists the relevant installed tools. A combined guide calls for a checked observation, an explicit mapping into a new design and a separate visual check. Missing tools, conflicting orders and unrelated requests can stop the route. No register grants permission to execute it.

For example, try `forward_context({"intent":"Run the model and render a picture using its output."})`. If the answer is already clear, the agent can skip this guidance entirely.

## What was measured

Each row ran once on the installed CLI and once through packed stdio MCP, with isolated homes, orientation and a ceiling of six paid calls per visit. Counts include the optional guidance call. Only the original brief reached the selector. The test driver supplied the prepared [watch model](../03/watch.json), built the scene and interpreted the trace. The selector returned guidance. No fresh agent or language model performed these visits.

| Requested evidence | Paid calls per transport | Verified consequence |
| --- | ---: | --- |
| Explain using a supplied schedule | 1 | Stop at guidance. The quality of the explanation was not scored. |
| Simulate twelve turns | 2 | All 13 states, including dawn. No image. |
| Show a supplied blue signal | 3 | Sketch and inspected HTML. No simulation. |
| Compute and show turn ten | 4 | Checked trace, red marker, inspected HTML |
| “Show me the harbour watch” | 1 | Clarification. Neither a run nor a picture. |
| Repeat the combined brief with shorter shifts | 4 | Checked trace, blue marker, inspected HTML |

The main five visits cost 11 calls per transport. The control added four. No calls failed. No resident was created, altered or advanced. Resident gas spent was zero throughout. The model starts with a simulated allowance of 24 and ends with 12 after twelve waits. That counter is data. The study does not measure frame rate, wall time or AI token savings.

For the matched blue output the direct path took one fewer call. For a trace alone two drawing calls were unnecessary. An agent who already understands the request can avoid the guidance call too. There is no evidence here of a universal speedup over a skilled direct caller.

## Limits and transfer

The previous selector at 5d401163 and the current one received identical briefs. On 24 development cases the expected route matched 9 times before and 24 after. The previous selector asked for clarification on 11 clear briefs and missed one ambiguity. It supplied only the calculation for three combined requests and abstained on another. This is a regression set used to develop the rules.

On 16 additional hand-written prompts outside the harbour, the prior selector matched 4. The first pass matched 11. It dropped the drawing in “Simulate a traffic light. Then draw a picture of the last signal.” After handling that construction the replay matched 12. The four remaining misses all asked for clarification. They include a colloquial request to interpret figures, a staffing scenario, a painted still and an implicit calculation-to-view handoff. The revised score includes a known correction. These authored prompts cannot estimate performance on the general public. The older 1231 × 21 probes still match 23 of 30.

The new tool guidance is deterministic. The driver owns the correspondence between a name and a colour and explicitly reads row ten. Each picture is a fresh snapshot. Phase 05 needs to distinguish preserved snapshots from refreshable links, identify the source revision and test stale changes.

## Replay

Use Node 24, Python 3 with Pillow, the linked [01A installation](../register/stage.py), a compatible Chromium and the git history at 5d401163. Use a new sibling for the linked kit and an empty directory for visits. The stage script overlays the subsequent control sources onto the same 4.0.0-rc.4.1231.9 base. No package was published.

```sh
d=research/0101/04
node "$d/check.mjs" | diff "$d/routes.json" -
node research/1231/21/routes.mjs
python "$d/stage.py" "$KIT_01A" "$NEW_KIT" "$VISITS"
python "$d/visit.py" "$VISITS" 1 2 3 4 5 6 7 8 9 10 11 12
python "$d/verify.py" "$VISITS" --replay | diff "$d/visits.json" -
node "$d/check.mjs" "$VISITS" | diff "$d/routes.json" -
```

The final step checks the final wording against every recorded guide, including visits made before the additional ambiguity safeguards. Exact image checks assume the same browser and renderer.
