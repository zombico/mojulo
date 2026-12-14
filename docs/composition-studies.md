# Composition studies 04–09

Baseline `0a952a9` on 1214-math-studies. Find repeated work between a creative decision and a playable world. Keep the figure work separate.

| Study | Question and experiment | Decision criterion |
| --- | --- | --- |
| 04 · GeoCube | Expand the four limestone domains and compare repeated reads of shared style. Exercise presets, overrides, edits and invalid input. | Preserve every manifest and diagnostic. Count reads and time the affected calls separately from scene construction. |
| 05 · Scapeshift | Count placement attempts and failed laws across fixed seeds. Identify constraints that can reject impossible candidates before building. | Preserve the chosen seed, random stream, geometry and reasons for rejection. |
| 06 · Incremental compilation | Change one input at a time, beginning with hour. Compare affected outputs and trace which steps actually rerun. | Reuse only with explicit dependency coverage and equivalence to a fresh build after edits. |
| 07 · Playscape | Compare translated pairs of anchors, rises, drops and different riders. Track unique feasibility queries and time repeated solutions. | Preserve direction, clearance, duration, ordering and explanation. Include key construction costs. |
| 08 · Cosmos | Group repeated capability requirements in seeded sweeps. Test near-genre and broad samples separately. | Match verdicts, multiplicities, dependency closure and unlock rankings. Count avoided work relative to indexing overhead. |
| 09 · Perception | Measure legibility along a route at several speeds. Compare visible and interactive objects against generated detail by distance. | Preserve navigation, collision and interaction. Require human review before reducing visual detail. |

## Method

Record baseline and candidate on the same runtime. Alternate timing order, warm both paths, include short and repeated workloads, and report variability. Compare complete serialized results where possible. Measure any new retained state, isolate ownership and test invalidation. Keep an optimization only when the evidence warrants it. A negative result is worth recording. Report generation time, agent usage and player frame time separately. Never infer one from another.

## First pass

Run `node scripts/composition-studies.mjs` from `control` after installing dependencies. Add `--scenes` for the slower full scene hashes. Compare on the same runtime and architecture. This pass used Node 24.24.0. For a baseline run, copy the study script into the baseline checkout.

### 04 · Share the style read within a scene

The four named limestone domains already take a checked cube at expansion. Repetition occurred downstream. Era, crease register, contrast, bloom, atmosphere and near softness independently read the same source. A lazy reader now holds at most one checked cube for these six queries during one scene resolution. A changed spec identity replaces it after successful validation. New renders start empty, including after an in-place edit. Mutable geometry consumers retain independent reads.

Instrumenting the document validation point inside readGeocube showed nine full reads falling to four in each scene. JSON payload SHA-256 hashes agreed on the temple hall, crag path, cove at dusk and harbour town. No cross-render cache was introduced.

### 05 · Measure retries before rewriting placement

Two prompts × twelve seeds × three levels gave 72 recorded attempts for 72 levels. Each world’s serialized recipe matched the original. The sample gives no evidence that an early rejection pass would pay for itself. It does not cover every constraint or imply that every level contains a town. A stress set should target town constraints before changing the retry loop.

### 06 · Determine what an hour changes

Dawn → dusk → dawn changed the cove stage's kit identifier and preserved its terrain recipe. Returning to dawn reproduced the manifest. The kit is content-addressed and points to the registered look, including lighting. Equal terrain input alone cannot establish that final shaded faces are reusable. Keep the existing build until downstream dependencies are traced.

### 07 · Separate spatial equivalence from cache economics

Three signed rises × three jump speeds × twenty translated origins produced 180 queries and seven distinct ordered answers. Every translation matched at fixed rider and rise. The fixture intentionally repeats work. It establishes an equivalence for these samples, not the frequency of repeats in production. Avoid caching mutable link arrays until a real workload shows repeated requests and key costs are measured.

### 08 · Stop scanning after the first facet lookup

The sweep already memoized prerequisite closure. Eager argument evaluation still enumerated the unbuilt capability index on every facet touch. Moving enumeration behind the lookup reduced scans from 732 to six on a broad sweep and 167 to six near the genre probes. Both used 500 samples and seed 17. Full sweep hashes matched, including unlock rankings. The counts were 79/307/114 and 352/128/20 for makeable/gaps/blocked.

### 09 · Preserve perception, skip invisible work

The driver now computes the heading vector once per sample, rejects objects behind the driver before measuring 3D distance and reuses the bearing for gaze. On the kart oval both vehicles saw the same 161 candidate props. These are filler by design. The study compares the entire eye report, including per-sample reads, not only corner focus. No generated detail, collision or gameplay changes.

## Timing notes

Median milliseconds per call, before → after. Three processes alternated old and new implementations for 14 paired batches, discarding the first three pairs. A batch used 30 sets of the six cove style queries, one full 500-sample sweep or 12 driver reports with an identical precomputed speed plan. Each pair also passed deep equality before timing.

| Operation | Run 1 | Run 2 | Run 3 |
| --- | ---: | ---: | ---: |
| Six style queries | 3.276 → 0.966 | 1.886 → 0.458 | 1.413 → 0.354 |
| Broad sweep | 37.53 → 32.31 | 35.85 → 31.77 | 38.45 → 32.47 |
| Near-genre sweep | 45.54 → 44.90 | 15.79 → 14.76 | 15.00 → 17.05 |
| Kart perception | 2.338 → 1.506 | 1.442 → 1.210 | 1.559 → 1.102 |
| Sports car perception | 1.233 → 1.107 | 1.357 → 1.126 | 1.272 → 1.081 |

Near-genre timings are inconclusive. One preliminary run that included speed planning while other work was running was slower for both vehicles. Track construction and speed planning can dominate the perception loop. No claim about total scene time, inference savings or frame rate follows from these measurements.

### 06 · Follow-up on final scenes

[World revisions](world-revisions.md) compares complete cove payloads after changes to lighting, weather, palette and grit. It separates what can stay on a client from what the compiler can skip calculating.

### 20 · Retain fewer tile sources during map assembly

The grid renderer previously kept every source tile while copying its clipped geometry into the page. It now builds places first for shadow casting, places tiles in row order, and retains only the first tile for page defaults, pending places and the small list of soft groups in build order. The page still owns its placed geometry.

From `control`, run `node --expose-gc scripts/map-budget-study.mjs`. For the baseline, copy the same script into a checkout of `51ab33a`. Node 24.24.0, one fresh process per version. The fixture builds eight path tiles and eight water tiles. The heap measurements subtract the reading just before grid assembly and force garbage collection at each boundary.

| Boundary | Before | After |
| --- | ---: | ---: |
| Before building the last tile | 76.5 MiB | 86.2 MiB |
| As placement of the last tile begins | 137.8 MiB | 88.8 MiB |

Placing as we build means more placed geometry is already live at the first boundary. At the second boundary, the previous sources can be collected. Live heap growth there fell by 35.6%. Both serialized pages hashed to `ff476436c6fadb60ce71cd83cb595071404902a70a7cbcedcd4ffad11cb536c6`.

The [compact Study 19 round](agent-orientation.md#study-19--can-a-player-find-and-complete-the-handoff) provided a separate end-to-end check. Starting with the same saved hero, compile the orders, mint the game and export the folder. With a 2,800 MiB V8 old-space setting, sampled process RSS peaked at 1,661 MiB before and 1,644 MiB after (Linux VmRSS sampled roughly every 100 ms). Elapsed time was 97.5 s and 102.6 s respectively, including startup. All ten files matched byte for byte. One pair of runs with variable startup and other workspace activity cannot establish an export speedup or meaningful reduction in peak RSS. No extrapolation to the full 143-tile page.
