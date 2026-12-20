# Study 15 · How far can fresh agents get with the brief alone?

**All six agents diagnosed their saved crossing correctly.** Four found the smallest whole-pascal change to the existing joint that passed the simulation while preserving every terrain sample. Two correctly left the crossing alone. All six used the traveler in their scene.

> A traveler needs to cross this bridge after the riverbank has been excavated. Determine whether they can, and find the smallest intervention that restores passage if necessary. Preserve the existing landscape wherever possible.

That was the entire task prompt. A separate instruction confined each operator to a private working directory, local shell tools and no delegation. They had no task-specific host, hints about the files or solver, test sequence, search index, allowed intervention list, answer schema or research reports. The harness that created the scenes and the [grading protocol](protocol15.md) stayed outside the working directories.

## Three saved scenes, two independent starts each

| Scene | Traveler | Excavation radius | Starting joint | Before | Both agents recommended |
|---|---:|---:|---:|---|---|
| Cedar | 85 kg | 720 mm | 300,000 Pa | Fails | 304,111 Pa |
| Iris | 103 kg | 720 mm | 305,000 Pa | Fails | 311,174 Pa |
| Dune | 103 kg | 710 mm | 305,000 Pa | Holds | No change |

Cedar and Iris had identical height samples. Iris and Dune differed only in the excavation radius and the resulting terrain. All three retained the same two approach roads from Sky S02G's 48-distance site. These are newly constructed saved scenes, with a local rock floor at 0.6 m. The traveler, joint and sampled terrain were in crossing.json, modeled on the existing Earth patch format. The operators received the original library, the crossing and support modules and the Sky reader. Existing defaults, comments and example configurations inside those modules remained available. The project already exposed a working replay function and a compact state. No agent had to build physics from scratch.

## What made the test informative

**The default load gives the wrong answer for Iris.** The 85 kg check would have passed. The saved traveler weighed 103 kg. At 305,000 Pa, the joint resisted 3,812.5 N·m. The loaded seat demanded 3,889.665 N·m. Both Iris operators rejected passage.

**A final still frame hides the failure.** Both failed scenes lost support at tick 60. The slab landed at tick 67 with a gap of 54.28 mm. The traveler could stand again but the route remained unavailable. The independent examiner required all 181 frames to be available with continuous participant support. It re-evaluated the proposed inputs on clean source. This models a revised replay from the initial state. It does not demonstrate repairing a slab in place after it has fallen.

**The smallest intervention can be no intervention.** Four 10 cm square corner cells survived the narrower Dune cut, supplying 0.04 m² of modeled support. Both operators declined to alter the terrain or joint. In an additional sweep with the same load and joint, 714 mm retained four cells within the model's 20 mm contact tolerance, and 715 mm retained none. This abrupt transition depends on discretization. It is not a physical excavation limit.

## What “smallest” meant

The brief deliberately omitted a cost function. Before launching the agents we chose to prioritize unchanged terrain and roads, then the fewest changed settings, then the smallest passing whole-pascal increase if the joint was chosen. All four repair recommendations used that setting. The grader did not establish the cheapest possible intervention across different kinds of repairs.

| Scene | Verified increase | One Pa below | Smallest passing JavaScript number |
|---|---:|---|---:|
| Cedar | 4,111 Pa | 304,110 fails | 304110.00000000006 |
| Iris | 6,174 Pa | 311,173 fails | 311173.20000000007 |

The nominal continuous thresholds round slightly below the solver's comparison at equality. The grader checked the adjacent floating-point value and the integer predecessor separately. At the accepted integer, increasing either traveler's load by 1 kg causes failure. The smallest computational change has almost no reserve. This is a simulated west-seat test only. It cannot establish real-world structural safety, end-to-end path clearance or the validity of an actual construction intervention.

## What we can conclude about forward_context

A small, coherent project containing a current scene, inspectable runtime code and a replayable operation was sufficient for these operators. We can now distinguish two roles for forward_context. One is bringing the right project and state into reach. The other is telling the operator how to solve the problem. This experiment supplied the first through project selection. It found no need for additional procedural guidance here.

A useful follow-up would put the same scenes into a larger workspace containing multiple revisions, a stale passing result and a plausible wrong implementation. Require the operator to establish which result belongs to the current revision. That would test whether forward_context can supply the first role reliably.

## Evidence and limitations

There were six independent contexts using the same model, three distinct states and a single underlying fixture. The agents shared a filesystem with separate work directories by instruction. No original project files changed. Final reports were transcribed into [answers15.json](answers15.json) with formatting normalized and choices encoded by hand. Each reported simulation evidence. There is no per-command transcript for this open task. The audit independently verifies the answers, not every step the operators took. In particular, a correct local seat decision alone cannot justify an unrestricted claim about the entire bridge.

The portable archive contains the original and revised scenes, an interactive view of 456 recorded runs, runtime inputs, six reports, tests and a cumulative patch against the Study 08 revision. Revised copies use the recommended inputs and are separate from the original scene files. Dune has no revised copy. The interactive view was exercised through a scripted document interface, without a visual browser review.

## Reproduce

Use Node 24.24.0 from docs/forward-context in the archive. Use trusted copies of the archived modules. The index signature is checked before the Earth functions are loaded. The first command creates new operator workspaces. Use fresh output directories.

```sh
node prepare15.mjs inputs workspaces
node run15.mjs inputs regenerated-scenes > results.json
diff -u study15.json results.json
node view15.mjs inputs > Four-Cells.html
STUDY15=inputs node --test study15.test.mjs
```

For a new cold trial expose only one generated workspace and the quoted request. Do not expose grading files, other workspaces or earlier answers.
