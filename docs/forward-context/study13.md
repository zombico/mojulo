# Study 13 · Can the computer describe itself?

**The generated source index let three fresh agents find all six answers each without a hand-written task-to-file map.** With only file and symbol names indexed, the other three found nine of eighteen. The task was to find the exact implementing line and recover its numeric value. We did not test authoring edits or proving their consequences.

## Results

| Searchable material | Supported answers | Sky | Earth | Discovery calls | Empty replies | Reply bytes |
|---|---:|---:|---:|---:|---:|---:|
| Names and declarations | 9/18 | 3/9 | 6/9 | 60 | 24 | 16,527 |
| Plus source, evidence and import names | 18/18 | 9/9 | 9/9 | 45 | 2 | 28,233 |

The richer index used 25% fewer calls and returned 71% more bytes overall. Per supported answer that works out to 1,569 bytes versus 1,836. Bytes count compact UTF-8 discovery replies only. They exclude instructions, reasoning, questions, requests and submission. None of the nine misses supplied a false number. Those agents abstained.

| Agent | Index | Exact | Calls | Empty replies |
|---|---|---:|---:|---:|
| P | Names | 2/6 | 20 | 9 |
| S | Names | 3/6 | 20 | 9 |
| T | Names | 4/6 | 20 | 6 |
| Q | Source | 6/6 | 13 | 0 |
| R | Source | 6/6 | 15 | 0 |
| U | Source | 6/6 | 17 | 2 |

## What the operators recovered

| Question | Implementing file and line in frozen inputs | Value | Names | Source |
|---|---|---:|---:|---:|
| Sky B lighthouse placement | sky/B/world.mjs 87 | depth argument 199 | 1/3 | 3/3 |
| Sky automatic deck crossing | sky/viewer.js 62 | 25 s | 1/3 | 3/3 |
| Sky audit track spacing | sky/audit.mjs 41 | 0.499 m | 1/3 | 3/3 |
| Earth ledge bearing tolerance | earth-03/support.mjs 47 | 0.02 m | 3/3 | 3/3 |
| Earth west seat change | sky-crossing/contact.mjs 6 | tick 60 | 2/3 | 3/3 |
| Earth inclined bedrock pivot | strata/replay.mjs 16 | coordinate 42 | 1/3 | 3/3 |

The lighthouse number is the third argument in a construction call. It is an authored depth, distinct from a surveyed position or an absolute world Z. The bearing threshold and rock plane are properties of these specimens. No physical constants were inferred.

## The most informative search

All three source operators began with “lighthouse.” That term occurs in project prose. The implementation calls the object a beacon. Q followed “tower” and “beacon.” R used the documentation then “beacon.” U used a file outline to find the declaration. All three located the same call in version B. One names-only operator also recovered it. A useful entry point can be a document even when a document is insufficient as final evidence.

There is a counterexample to treating this as better one-shot ranking. We submitted each full question unchanged to both search functions, scoped to the correct project. The target files ranked 5, 1, 1, 3, 2, 16 with names and 7, 7, 10, 2, 3, 3 with source. Only three of six source targets appeared in the first five, versus five of six with names. The live result came from repeated search and inspection. A single ranked list would have told a different story.

## Which features mattered?

After the live sessions we replayed the 38 distinct search requests from 62 calls against four index configurations. These are the same queries each time, not four new agent groups.

| Indexed material | Empty searches out of 38 |
|---|---:|
| Names and declarations | 18 |
| Add JS and Python source text | 3 |
| Add Markdown and recorded JSON evidence | 1 |
| Add weak terms from outgoing imports | 1 |

Adding imported filenames changed none of the top-five file and line lists for these queries. That result concerns ranking only. Links remain inspectable. “Footway” still returned nothing in Sky. Search does not know that the audit tests forms marked “walk.” The diagnostics establish coverage for the recorded queries. They do not isolate the causal contribution of each feature to agent accuracy.

## Method

The builder reads the pinned PCB at 3b688c9ed04730010c71e4558fd048bda4c17d35 and adds a separate source overlay. It extracts paths, routing-card names, tool declarations, simple declaration patterns, relative imports and searchable line text. Camel case is split. Each term contributes its strongest match per file, weighted by inverse document frequency. A name has weight 2.5, a path 2, source text 1 and an imported basename 0.35. The highest contributing term selects the suggested line. The parser is lexical and can miss dynamic imports and destructured declarations. JSON is formatted for line navigation.

The [frozen manifest](freeze13.json) contains 10,770 addresses, including 77 files with readable content, 3,014 declaration matches and 82 resolved overlay imports. The remaining 10,693 PCB addresses carry metadata. They do not have full source here. Sky S04 supplies A and B, audit, viewer, notes and recorded evidence. Earth Strata supplies source, documentation and results, with Earth Crossing filling absent files. Two earlier catalysts are also present. The overlay is separate from the historical PCB. The project scopes were supplied. Results do not establish discovery from the entire repository without a scope hint.

Both arms could read identical source excerpts, outlines and links. The treatment changed which terms could retrieve a file and its initial excerpt. The index was frozen before the operators ran. A human selected the material and authored six source-based questions and a separate key. No answer filenames or line numbers entered the operator prompts. This is a new task set relative to Studies 08–12, not an independently sampled benchmark.

Six fresh sessions of the same model worked under the same instructions with a shared filesystem and CLI-only access by instruction. They received the questions together in fixed order, twenty discovery calls and one submission each. A score requires the exact path, line and value plus evidence that the line appeared in a search or read response. A plausible file or a matching numeric guess alone earns no credit. Each agent shared its budget across tasks, so the 36 answers are correlated.

## Implication for forward_context

Start with a searchable index generated from the same revision as the work. Keep a narrow symbol lookup available for precise queries. Let the operator expand into source text and notes when a search fails. Return evidence with a revision and location. Keep the distinction between a design explanation, an implementation and a measured result visible.

The next question is whether the system can recover a **relationship** that spans modules. For example, ask whether changing the ground can remove support for a loaded crossing while leaving the visible roadway in place. Require the agent to identify the edit, the support calculation and a replay that could disprove its answer. Accurate lookup of six numbers only establishes the first step.

## Replay and reuse

Use Node 24.24.0 in docs/forward-context of the portable archive. The archive includes inputs, the six transcripts, a generated index snapshot, the independent key and the scoring tools. It includes source and evidence extracts, not complete renderable projects. The reusable lookup has no dependency on the question set or examiner.

```sh
node lookup13.mjs inputs sky beacon
node lookup13.mjs inputs earth datum tilt
node lookup13.mjs inputs read 10748 14
node lookup13.mjs inputs export rebuilt-index.json
cmp index13.json rebuilt-index.json
node run13.mjs inputs > replay.json
diff -u study13.json replay.json
node probe13.mjs inputs > diagnostic.json
diff -u probe13.json diagnostic.json
STUDY13=inputs node --test study13.test.mjs
```

Use a new output path for export. IDs refer only to this snapshot. Replay checks recorded actions and responses without invoking a model. For an independent repeat, keep the key, results, logs and report outside the operator's view. The accompanying patch applies to the Study 08 revision. Its replay tools require the archive's inputs.
