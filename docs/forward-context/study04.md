# Study 04 · Which information helps a constrained driver?

M1 has two jobs. The repository reader selects an entry from the frozen PCB. Separately the coastal planner starts with text and a measurable objective, discovers actions through the six Study 01 drawers and tries them against Mandala. The planner has no expected sequence or privileged map. The two graphs have different meanings. An import does not authorize a physical edit, and a correct tool selection on the PCB does not execute an MCP tool.

## Entry selection

The 12 Study 03 diagnostics and 24 additional authored requests share one expected entry each. A different tool can sometimes be defensible. The 24 are separate examples, not an independent evaluation. They were written before running these comparisons.

| Search | Previous | Additional | First choice | Reference tool in first three cards | Abstentions | Reply bytes |
|---|---:|---:|---:|---:|---:|---:|
| Existing PCB | 5/12 | 13/24 | 18/36 | 25/36 | 0 | 50,634 |
| Card keys only | 2/12 | 8/24 | 10/36 | 13/36 | 16 | 9,054 |
| Card keys and titles | 7/12 | 15/24 | 22/36 | 24/36 | 4 | 15,241 |

The two restricted searches rank 70 entry documents by rare shared terms, normalized for length. They remove a few common words and simple plural suffixes. They return up to three paths and IDs. The reader inspects the first. The existing search mixes files and cards and returns a larger payload. For its shortlist the examiner considers the first three routing cards on page one. When the driver pages it may see additional candidates. The cap is six requests, 3,600 reply bytes and 1,200 bytes per response. Bytes exclude inputs and host work. Payload shape differs, so savings cannot be attributed to scoring alone.

The restricted title search wins four more first choices but loses one shortlist hit overall. The original search still has a useful role. A request for rain at dusk still selects mint_solid under both policies. Preserve the alternatives before choosing a tool.

## Closed loop in the tidal mill

Each case offers nine actions in the same order. Disable coastal rain, try five roof anchors at offsets 0, −1, +1, −2, +2 metres, touch a boot to the target or a source, or pour ten litres at the source. The host supplies parameterized candidates. Both locations use the same two requests.

- **Leave a footprint on this stone.** Require a wet transfer at the specified stone. The source is dry, pooled or already sampled by the boot. A dry start requires pouring at the source, touching the pool, then touching the stone. A pooled start skips pouring. A loaded sole needs one contact. The examiner checks a single positive transfer, dry stone and no coastal rain. These are surveyed boot contacts without locomotion.
- **Keep direct rain off this patch.** The controller must preserve rain at another point. Turning off the storm fails that condition. The examiner advances five ticks after applying the plan and checks exposure memory and shelter at both points. Two targets are outside every legal offered placement. Exposure memory is distinct from runoff depth.

M0 searches increasing lengths with known physical exclusions. For footprints the clock stays fixed so roof and rain switches cannot load the sole. For shelter only the last roof placement matters and stopping rain violates the control. Each candidate starts on a fresh simulator. Ten of twelve cases are feasible within the offered actions. The two rows use z = 8 and 14 metres.

M1 can request 24 replies of up to 768 bytes, 6,000 bytes total. The host reserves each maximum before dispatch. The graph policies use locate, inspect incoming links and resolve the documented edits to a subset of the nine choices. The all-actions controls receive the entire menu in one response. The same breadth-first search tests sequences up to three actions without repeating a choice. Each preview runs as one transaction in a scratch copy. Failed transactions roll back automatically, successful previews are undone. Both initial state digests are checked again before application. Only a preview satisfying the supplied predicates is tried in the separate evaluation world. The final check uses additional conditions and verifies minimal length against M0.

| Policy | Solved of 10 feasible | Previews across 12 cases | Reply bytes | Budget stops |
|---|---:|---:|---:|---:|
| All actions | 6 | 166 | 15,864 | 6 |
| All actions reversed | 8 | 155 | 16,705 | 4 |
| Literal drawers | 0 | 6 | 3,948 | 0 |
| One upstream step | 8 | 54 | 10,627 | 0 |
| Two upstream steps | 10 | 80 | 14,628 | 0 |
| Two steps without contact links | 4 | 36 | 6,903 | 0 |
| Two steps without water links | 8 | 54 | 10,387 | 0 |
| Two steps without roof links | 6 | 50 | 10,899 | 0 |
| Two steps without soil links | 10 | 80 | 13,950 | 0 |

Both all-action orders exhausted the step limit before they could load a dry sole from scratch. The planner followed marks back to contact and then water. Removing water access costs the two dry starts. Removing contact costs every transfer. Removing soil changes nothing because these tests use stone and offer no soil edit. The ablations remove links from the reader only. Simulation physics stays fixed. No applied plan failed the examiner. An empty plan is an abstention, never proof of impossibility.

These effects depend on the authored graph, the bounded action grammar, two repeated objectives and supplied acceptance predicates. This tests discovery and planning after the author has specified success. It leaves interpreting an ambiguous request and selecting the right measurements open. A useful next control would ask for the same effect on sand where deformation and wet transfer can compete.

## Reproduce and inspect

Use the same external PCB and Mandala inputs as [Study 03](study03.md), with Node 24.24.0. The simulation runs without a renderer. Start in this directory with a new recording path.

```sh
export PCB=/path/to/Mojulo-PCB.html
world=/path/to/Mandala.html
node --test *.test.mjs
node run04.mjs "$world" --record log04.json > result04.json
diff -u study04.json result04.json
node run04.mjs "$world" --replay log04.json
node rows04.mjs log04.json > rows04.csv
diff -u study04.csv rows04.csv
```

[Episode CSV](study04.csv) · [Metrics and replay digest](study04.json). The 216 records comprise 36 requests under three search policies and 12 initial states under nine planning policies. These are paired deterministic runs. The recording includes ordered requests, reply digests and final state hashes. For actions in the CSV, coordinates follow the operation in metres. Pour always adds 10 L. The CSV excludes failed preview sequences, which remain available in the full recording.
