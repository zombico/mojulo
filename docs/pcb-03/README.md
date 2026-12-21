# PCB 03 · Does the pattern recur?

Four new makers formed two pairs at ed607def1. Each had a separate worktree, fresh context and a role. The repeat pair used the PCB 01 briefs. The transfer pair received a [travelling theatre commission](commission.txt) as well. Each saw only the peer's first board and report before independently revising. A fifth agent wrote two hidden tests before seeing the theatre work and later evaluated its four snapshots. See the [protocol](protocol.md) and [exchange prompt](exchange.txt).

## What recurred

**The two roles connect different kinds of knowledge.** We measured the largest strongly connected component as a percentage of all functions. Every member can reach every other member by following directed links. Excluding proposed links leaves the same denominator and retains source inferences. The values below are Earth / Sky percentages.

| Pair | First | Revised | First excluding proposals | Revised excluding proposals |
| --- | ---: | ---: | ---: | ---: |
| Historical | 35 / 78 | 27 / 85 | 35 / 33 | 27 / 22 |
| Fresh | 72 / 100 | 78 / 100 | 72 / 17 | 78 / 23 |
| Theatre | 60 / 95 | 69 / 92 | 45 / 16 | 42 / 13 |

Sky has a larger share in all six full graphs. Earth has a larger share in all six filtered comparisons. This can follow from the assignment itself. The two revised Sky graphs classify 40 of 50 and 46 of 54 links as proposed. The corresponding Earth figures are 5 of 43 and 11 of 43. Removing most of Sky's links is a severe intervention. These are authors' judgments about their own evidence. The historical pair suggested the hypothesis. The six readings are neither independent trials nor a performance benchmark.

**What must still be true when a decision is used?** All four new makers found cases in which a successful check could obscure a consequential difference.

* [Earth, fresh](repeat/second/earth/reading.md) used a real soil and footing simulation. Two forbidden changes preserved the post height. In another trial the ground at the center stayed fixed while the post dropped 134 mm. The location sampled matters.
* [Sky, fresh](repeat/second/sky/reading.md) simulated a moving screen. Identical settings and final poses produced different first sightings under different motor delays. An approval needs its assumed starting conditions.
* [Earth, theatre](theatre/second/earth/reading.md) separated an external survey from a rejected staging change. The old performance still ran in the wider house until a separate check withheld it. Another house stayed usable.
* [Sky, theatre](theatre/second/sky/reading.md) found that a cached answer could ignore a corrected viewing angle after a failed edit. Including the survey generation in the lookup made it agree with a fresh evaluation. The implementation assumes an append-only measurement history.

In the theatre, both makers independently asked how much a spectator can suspect about a letter before understanding that it is a letter **home**. The probes tested simplified conditions. No audience reaction was measured.

## What did not recur

Earth's original disconnected regions did not recur. Both new Earth boards were connected before exchange. No new maker removed a function. Fresh Sky removed two shortcuts and introduced live state, a forecast, rehearsal evidence and a clearance decision. The earlier pattern of retaining every edge therefore failed.

Across all pairs the number of shared directed links rises only when we revisit the alignment. This is consistent with building new counterparts, but counting new pairings is a coordinator judgment.

| Pair | Shared links, first to revised | Revised with original matches | Revised, strong matches only | Common cited paths, first to revised |
| --- | ---: | ---: | ---: | ---: |
| Historical | 1 → 7 | 1 | 1 | 2/16 → 6/18 |
| Fresh | 3 → 7 | 3 | 3 | 1/16 → 1/17 |
| Theatre | 4 → 12 | 4 | 3 | 2/6 → 3/6 |

File counts use intersection over union, excluding docs/4.0/. Similarity of references did not rise consistently. Matching mechanisms can occur in different files. Read [fresh matches](repeat/second.json), [theatre matches](theatre/second.json) and [results](results.json) for the exact comparisons.

## Hidden evaluation

The [rubric](observer/test.md) was frozen before the observer saw the files. [Scoring](observer/scores.md) credits explicit proposed mechanisms and specified human decisions. Each test is worth two points. Only two complete tests pass.

| Snapshot | Role | Seat change | Shared timing change |
| --- | --- | ---: | ---: |
| J | Earth first | 1 | 1 |
| Q | Earth revised | 2 | 1 |
| H | Sky first | 2 | 2 |
| L | Sky revised | 2 | 2 |

Earth learned a seat-specific review path. Its revised design still treats both durations as local. It cannot say which saved cue inherits a common timing change. Sky had a complete manual procedure on paper even before the exchange. Neither pair demonstrated an end-to-end production or audience test. No evaluator saw executable probes beyond descriptions in the reports. Role and order could be inferred.

## Replay and next test

Run `bash docs/pcb-03/replay.sh` from a trusted checkout with Node 24, Python 3.10+, sha256sum and Graphviz neato. This verifies the frozen files, runs the new probes in temporary folders, recomputes results and builds PCB-03.html. Open that file offline. Select a pair, round and layer. The proposal switch changes the summary table only. Overlay positions stay fixed between rounds within each pair. Use the native views to inspect edits without changes in coordinator pairing.

The next experiment should change an external condition while keeping the accepted revision fixed. Compare unconditional reuse, selective rechecking and a fresh evaluation. Include a genuinely unrelated change so a policy that always blocks cannot pass by default. Measure missed invalidations, needless holds and time to recover a usable decision.
