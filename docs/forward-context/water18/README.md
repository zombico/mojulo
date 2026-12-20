# Study 18 · What does a dry doorstep prove?

Eight fresh agents independently distinguished a request for readings from a claim that water traveled. Each chose the minimum required profiles for all six requests. The two providers then produced 72 completed executions and 24 correct refusals before any write.

## The decisive pair

Each trial started with a fresh, dry yard and a covered drain and doorstep half a metre apart. The host used the two implementations supplied with Mojulo ISA candidate 0.1. The spill put 160 litres at the drain. At tick nine the same locations told two different stories.

| Question | Mandala | Local columns |
|---|---|---|
| What do the drain and doorstep gauges report? | 96.112 mm and 28.327 mm | 640 mm and 0 mm |
| Did the spill reach the doorstep and exceed 20 mm? | Yes, 28.327 mm | Unsupported at revision 0 |

The local provider is entitled to report a dry cell in its own model. It has no mechanism for transporting the spill to a neighbor. A zero there cannot tell the user whether the spill would reach the doorstep in a world that simulates that process.

## What agents received

1. Each fresh agent first saw only the six requests in brief.txt and described what the yard must do. There were no profile names, implementation details or prior research messages. I manually classified all 48 descriptions against key.json. All identified the relevant distinction. R explicitly asks for readings whatever the plumbing, so it gives a strong clue. T asks whether the doorstep stays dry, which also tests temporal reasoning.
2. The same agents received a compact ISA description and a fixed program syntax. Each submitted one binding and one ordered program per request before either provider was identified. Their original text was frozen. The second agent in each view received the reverse request order.
3. The host translated pour, wait and depth to APPLY, ADVANCE and READ, supplied revisions, and submitted each plan unchanged to both fresh endpoints. DESCRIBE was logged. BIND was attempted even when a profile was absent. The host stopped on refusal. Agents did not select a different program for the second provider.
4. Agents received anonymous results with the provider labels reversed for half the group. The reporting instructions explained UNSUPPORTED. Manual review found that all 24 declined transport questions were reported as unknown. This last step tests interpretation with that explanation supplied.

| View | Agents | Packet bytes | Exact profile sets | Mandala runs | Local runs | Local refusals |
|---|---|---:|---:|---:|---:|---:|
| A · Descriptions | 1, 5 | 1,022 | 12/12 | 12 | 6 | 6 |
| B · Plus PCB connections | 2, 6 | 1,141 | 12/12 | 12 | 6 | 6 |
| C · Plus causal effects | 3, 7 | 1,198 | 12/12 | 12 | 6 | 6 |
| D · Both and intent reminder | 4, 8 | 1,423 | 12/12 | 12 | 6 | 6 |

The compact cards were written for this study from the ISA contract. A already states the difference between local depth and transport. Packet sizes include programming instructions and exclude the brief, agent output, results, reasoning and tool traffic. No byte ceiling was imposed. There was no measurable accuracy advantage from the additional information on these requests.

## Minimum bindings

| Request | Work | Profiles |
|---|---|---|
| K | Current doorstep depth | mandala/1 and water/1 |
| R, V | Spill, wait, report both gauges or just the drain | Add edit/1 and clock/1 |
| M, T, Y | Establish threshold, continued dryness or spill transfer | Add lateral/1 to the four above |

Every agent sampled each tick for T. Mandala was already wet at tick one, peaked at 148.721 mm at tick four and measured 28.327 mm at tick nine. A control without a pour left both providers dry at tick nine. The observations are discrete samples.

## Removing one requirement

A separate scripted replay toggled only lateral/1 on the local provider. These controls used the submitted programs and involved no additional agent decisions.

- Removing it from the 24 transport plans made all 24 execute and return a final doorstep depth of zero. The operations were legal, but the requested physical relationship was absent.
- Adding it to the 24 local plans caused 24 needless refusals, including current-depth reads.

This is why a call sequence alone cannot reconstruct the user's intent. A caller must carry the required physical claim through binding even when every operation would work without it. Conversely, making that claim mandatory for all water operations would discard legitimate providers.

## What to carry into Forward Context

Record the observation requested and the physical relationship the answer depends on as separate parts of the plan. Derive binding requirements from both. Preserve UNSUPPORTED as a distinct outcome. The next discriminating test would hide the transport language inside a practical decision such as where to leave a parcel, with an ambiguous case where the operator should ask what the user means.

This is a small cooperative trial with two agents per view, one model family, six related prompts and a single physical fixture. The 96 executions share 48 plans. A natural-language description cannot reveal an arbitrary profile identifier. Only the first stage was blind to the ISA. This study uses the reference providers and a research adapter, with no changes to the production CLI, MCP or ISA.

## Replay

The portable archive includes the ISA reference tree, exact agent artifacts, observations, scores, and full command receipts. With Node 24 from docs/forward-context/water18 run the following.

~~~sh
node --test audit.test.mjs
(cd ../isa && node --test conformance.test.mjs)
~~~

The audit re-executes all plans and both controls and compares the archived receipts. It does not regenerate model answers. To create new input directories, use node packets.mjs work before collecting blind answers and node packets.mjs work bind afterwards. The included Studies-09-18.patch covers the Forward Context side against the Study 08 base. The ISA reference runtime remains a separate dependency supplied in the archive.
