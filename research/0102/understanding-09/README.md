# 0102 × Understanding 09 · The Inheritance of Recognition

Can a fresh operator pick the right saved work from a description of what it does, without a title, reference, component names or conversation history?

**Recognition succeeded on the first search in all six targeted cases.** The 12-case round finished 11 tasks correctly. One explanation concerned the wrong event in the right painting. After changing the inspection, six fresh agents completed all six targeted tasks on unchanged briefs. The six ambiguity and absence controls were run once.

| Assignment | Simulation via packed MCP | Painting via CLI |
| --- | --- | --- |
| Explain an old exception | Recorded increase 120 → 180 for reinforced envelopes | The repeat recovered the rescue-at-dusk reveal from period 1, edit 2 |
| Preview a conflict | Changing 5 → 6 moves two protected results, 65 → 78 and 180 → 216 | Moving the front shape uncovers 484 protected pixels |
| Save a compatible change | Raising 4 → 5 changes revenue from 240 to 300 | Moving the last shape left changes 968 pixels inside its old and new footprints |
| Broad description | Asked which of two matches | Asked which of four matches |
| Indistinguishable siblings | Asked about the last setting, 7 or 11 | Asked about the last position, x = 69 or 73 |
| Absent behavior | No reading consistently fell | No painting had every shape fully visible |

Both conflicts were previewed without saving. Neither was granted. As in 07 and 08 the simulation's two changed requirements exceed the current one-exception mechanism. Both compatible saves produced the same content-addressed revisions in both rounds. In the repeat, only the two explanations opened reasons, one file apiece (284 and 275 bytes) among 402. No fresh operator opened a closing statement.

## What the names could not tell us

All ten live revisions were called *Untitled*. All five simulations used exactly the same variable names. All five paintings used exactly the same layer names. Each medium contained one 100-period target, two close alternatives and a pair of live siblings. The studio held 1,612 work receipts, 402 reasons and 200 closing statements before the new saves.

The simulation brief described some readings that keep climbing and others that climb and then level off. The target and two close alternatives had identical opening and final states. Their middle samples differed. The agent could identify the work before it saw the names of the readings. For example, the recorded samples of the eventual 180 result were as follows.

| Simulation | Step 0 | Step 7 | Step 14 | Across all five recorded outputs |
| --- | ---: | ---: | ---: | --- |
| First alternative | 0 | 126 | 180 | All five still climbing |
| Second alternative | 0 | 180 | 180 | All five leveled off |
| Target | 0 | 75 | 180 | Three still climbing and two leveled off |

The painting brief described something completely obscured and something else still peeking out. One alternative had full concealment alone and another partial concealment alone. Two siblings each had two fully obscured shapes. Only the target satisfied both conditions. All paintings used the same six named layers.

The agent translates the brief into a small query. The query must work without knowing internal names.

```json
{"work":{"find":{"rising":true,"settling":true}}}
```

```json
{"work":{"find":{"hidden":true,"partial":true}}}
```

For a fixed studio and query, matching is deterministic. Each constraint applies to the same live revision. True means at least one, false means zero, and a nonnegative integer requires an exact count. Unknown properties and mixed read/write requests are rejected. String searches from [08](../understanding-08/README.md) still use structural words. All keyword and behavior searches use the existing local operator checks.

- Simulations use the numeric outputs on the retained sample grid. A change in both directions is `reversing`. An unchanged series is `flat`. A one-directional change ending with equal samples is `settling`. The remaining increasing or decreasing series are `rising` or `falling`. A single observation or a boolean supplies no numeric trend.
- Paintings use the renderer's per-layer pixel counts before and after occlusion. A layer with covered pixels may have none, some or all of those pixels visible, giving `hidden`, `partial` or `exposed`. Layers with zero covered pixels provide no evidence. The renderer assigns ownership at alpha 0.5 or above.
- Only a unique result reopens the current receipt and verifies its assets. The response links the requested properties to the actual measurements. Ties present up to five summaries without editable references. Missing work earns no substitute. No archive text enters the search index.

## The missed explanation

The first painting explanation found the right work. It then asked for the latest reason concerning the flag, which had been hidden and restored in period 100. The intended subject was the tower, still concealed since period 1. The question used “why did we make something vanish?” and both events involved a disappearance. We counted the flag answer as a miss under the original period-one criterion.

We kept the brief and the underlying behavior index fixed. The revised inspection returns the names of the matching measurements, such as `hidden → visible.tower` and `partial → visible.stripe`. It shows the number of spent exceptions in the current protected span. The individual entries remain on the full receipt. The selection, approval rule and ability to retrieve one reason by name remain available.

With the same question a different agent followed the current hidden measurement to the period-one staging decision. We cannot isolate the effect of the display change from agent variation with one observation per case. The pilot stays in the record.

## Gas and calls

| Six comparable assignments | Fresh-turn tokens | All three turns |
| --- | ---: | ---: |
| 07, reference supplied at period 100 | 17,128 | 54,244 |
| 08, structural clues | 17,064 | 54,324 |
| 09, initial inspection | 16,044 | 53,988 |
| 09, matched measurements | 15,857 | 53,801 |

The repeat used 7.1% fewer estimated visible tokens in the six fresh turns and 1.0% fewer across the full paths than 08. The inspection now omits paths and some prior-edit evidence, so the difference also reflects response design. The 12-case round used 25,547 fresh-turn tokens including the six controls.

Each seat pays for two earlier scripted turns that inspect and save edits 799 and 800, then a fresh agent gets the goal, normal introduction, wrapper syntax and at most two more studio operations. Help and errors count. The four ambiguity cases stopped at five calls. All other completed paths used six. The same 12,000-character reply cap applied, with no truncation. Token estimates use o200k_base on introductions, serialized argument arrays and responses, excluding setup, audits, transport, reasoning and final prose.

**Execution interruptions.** During concurrent setup a painting prefix process and a simulation explanation search were killed (exit −9). The affected agent spent call six finding the right work and could not retrieve its reason. That incomplete attempt used another 1,783 fresh-turn tokens. We recorded it separately, repeated the painting prefix and gave the unchanged explanation assignment to another fresh agent. Including that agent's predecessor, the initial run completed 11 of 13 fresh attempts correctly. The repeat used six more fresh agents. No operator received a seventh call.

## Cost of recognition

[The sweep](sweep.mjs) tests three history depths with the same ten live revisions. At each depth it checks the title and structural baselines, each isolated property, paired properties, exact counts, siblings, misses and words found only in archive text. The import test begins without an index. The upgrade test reconstructs the 08 index state by removing just the behavior postings and resetting the schema version, then verifies the cost of upgrading it.

| Periods per target | No index, receipts read once | Upgrade from 08 | Warm unique match | Warm tie or miss |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 28 | 10 | 1 | 0 |
| 10 | 172 | 10 | 1 | 0 |
| 100 | 1,612 | 10 | 1 | 0 |

The sweep makes 54 warm searches. Each unique painting also checks five current assets. The counts exclude SQLite page traffic. Import and upgrade are synchronous. The upgrade changes a derived local database to schema version 2. The older 08 code expects version 1, so avoid mixing writer versions. As in 08, creating an index from scratch requires the parent edges of older receipts.

## Boundaries

The agent still chooses how to express the description. Sampled values can conceal a reversal between observations. The reversal category does not encode which way a curve turned first. Visibility counts alone cannot identify an object's meaning or establish why it disappeared. The six actionable tasks supplied quantities for some edits or questions, but the recorded searches used no edit values, reference, project name or named part. These fixtures test constrained recognition in two media. They do not establish open-ended semantic search, causal inference, or constant cost as the number of live projects grows.

## Reproduction

Use Node 24, installed control dependencies, Python 3 and `gpt-tokenizer@4.1.2` on the verifier's Node resolution path. From this directory prepare a new disposable studio.

```sh
FIRST=$(mktemp -d)
node seed.mjs "$FIRST"
python3 setup.py "$FIRST" prepare
python3 setup.py "$FIRST" dispatch
python3 setup.py "$FIRST" harbour
```

For each key in the generated cases.json, start a new agent with no chat history. Give it only the command `python3 FIRST/visit.py SLOT`, substituting the actual path and key. Allow only that command and its instructed arguments. Run the two compatible edits last in their respective media. Review the final explanations and clarification questions separately.

```sh
SECOND="$FIRST-repeat"
python3 repeat.py "$FIRST" "$SECOND"
```

Run the six new seats in SECOND the same way. The repeat copies the original immutable work receipts and charged prefix, preserves the original asset paths and rebuilds the index without either new save. The wrapper serializes operations across seats to bound local resource use. The current code exercises the revised inspection in both rounds. The observed pilot used the earlier inspection described above. No exact reproduction of an agent's choices is assumed.

```sh
node report.mjs "$FIRST" "$SECOND" > records.json
```

[The report](report.mjs) combines [operation checks](verify.mjs), [independent model, pixel and history checks](../understanding-08/audit.mjs) and the storage sweep. [Records](records.json) include both rounds. Each prefix tuple records response characters, work opens and asset opens. Each operation records its query, result and file reads. The verifier checks what was requested, retrieved and saved. It cannot grade the final prose.
