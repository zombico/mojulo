# 1228d × Coalescence 04 × The Unanticipated Wish

A paper lantern has to cross the pond. Choose where to plant a seed and when to depart. Wake as many original flowers as possible by moonset, subject to the lantern surviving each marked crossing point. If no trip works, let the pond continue without spending the seed.

**The two worlds tied.** All six fresh participants passed the same 168 cases, including the continuing pond on rewind. The Third Wish already supplied enough of the world to do this work. One participant used the consolidated garden and five worked directly with the existing relay and wave.

## Replay

Run from the repository root with Node 24. No package installation or model calls are needed.

```sh
node research/1228d/coalescence-04/verify.mjs
node research/1228d/coalescence-04/grade.mjs
node research/1228d/coalescence-04/build.mjs ./lantern-view
```

Open **Moonseed-The-Paper-Lantern.html** offline. Switch among the six original programs. The controller reads each participant's decision and samples their continuing pond. All use the same Coalescence 03 painter with the same illustrated lantern and 17 marks. The trial measured the participants' simulation work. The shared display was built separately.

At 20 mm the south planting permits departure at 2.2 seconds with eight flowers by moonset. At 35 mm the north gives nine. At 50 mm the east gives twelve and the lantern can depart at 1.6 seconds. At 2 mm none of the offered crossings work. Six flowers still open. These are different wishes on the same water. Both arms produce all five decisions in the viewer. The safety test is discrete and says nothing about heights between marks.

## Trial record

[Original brief](wish.md) · [Protocol fixed before dispatch](protocol.md) · [Packet builder](pack.mjs) · [Independent judge](cases.mjs) · [Submitted source](answers/) · [Measured results](results.json)

Six separate agents received no parent conversation or development narrative. Each got an assigned directory, the same brief, a pointer to that directory and the same command limit. The groups shared the same model setting. Folders were separated by instruction. The holdout generator was written separately during the trial, using the design and seed fixed before dispatch. No feedback or resubmission. The 168 cases include 136 from Moonseed, 24 variations of the pond and eight boundary cases. The judge uses graph closure and direct sums, checks every decision, verifies the input and checks arrival times, active rings and water heights over six exposures per case. Twelve cases require no departure.

The earlier arm was Dimensionality 10, the last complete pond before coalescence. The consolidated arm added the Virtual PCB garden, water sampler and allocator from Coalescence 02–03. Both had the same wave, relay and original planting function. The packet builder exposes these as runnable modules and inserts counters. The scoring cap was 1,024 new UTF-8 bytes including whitespace, eight shell calls, up to one relay solve per planting on average and at most one height read per candidate, departure and mark in aggregate. Code, relay and height counts are measured. Shell calls are participant reports.

| World | Participant | New bytes | Shell calls | Relay solves | Planning reads | Cases |
|---|---|---:|---:|---:|---:|---:|
| D10 | K | 751 | 5 | 920 | 3,576 | 168/168 |
| D10 | R | 700 | 4 | 920 | 3,576 | 168/168 |
| D10 | T | 731 | 4 | 920 | 3,576 | 168/168 |
| Consolidated | M | 915 | 5 | 920 | 2,574 | 168/168 |
| Consolidated | S | 738 | 5 | 920 | 2,574 | 168/168 |
| Consolidated | V | 853 | 4 | 920 | 3,576 | 168/168 |

**A mistake in the brief.** The last worked example calls the unplanted pond safe at departure 2. Its height is 0.045, above the 0.01 limit. The planted pond reaches 0.145. Every participant independently flagged the conflict and returned no departure. The original brief is preserved verbatim. The stated safety rule and judge agree. This error was accidental.

**Follow-up control.** M and S tried departures earliest first. Once a candidate succeeds, later departures on the same planting cannot improve its score. M used the shared primitives, S used the consolidated garden. Replaying the unchanged submissions with each input's departure times sorted gave every participant 2,574 reads, saving 1,002 reads for each of K, R, T and V. All scored 168/168 again. This control was added after grading. It isolates an advantage available in both worlds. It excludes sorting work from the water meter.

**Limits.** The comparison starts with a capable earlier world. The instrumented simulation modules supplied totalled 2,827 and 16,648 bytes respectively, excluding instructions and participant code. Source size, shell calls and sampled water do not measure model tokens, reading effort, elapsed time, rendering or earlier development. Three participants per arm give no population estimate. This trial required each call to stand alone. It did not measure reuse between successive changes of wish, where an installed dependency graph might help. No evidence here justifies requiring the larger interface for every participant.
