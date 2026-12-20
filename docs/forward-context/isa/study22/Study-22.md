# Study 22 · How far can attention reach?

Under a 2,048-byte observation limit, the existing resolver covered 24 required sensors. Local interrupts covered 175 when failures were sparse and 128 when half failed. A one-bit result per sensor covered 182 in every workload, with answers available only at the end of the window.

## Test

Identify every required sensor that ever fell below 90 in 120 discrete readings at 50 ms intervals. Each bank has four sensors. One PCB edge selects the required sensor in each bank, independently of physical address order. Other sensors can also fail. Count a run as complete only when every required sensor has coverage and the returned set of IDs matches an independent scan. An incomplete run may still deliver true alarms. Silence never certifies safety.

Range is the largest number of required sensors for which every smaller size and that size completed on all 32 seeds. The sweep tests each size from 1 to 256, using nested prefixes. World size is four times the number of required sensors. The 700-sensor world at 175 targets has 525 distractors.

| Strategy | Clean | Rare, helpful cues | Rare, reversed cues | Half fail |
|---|---:|---:|---:|---:|
| A · Scan addresses in order, stopping after all required sensors | 6 | 6 | 6 | 6 |
| B · Follow required edges, Study 21 resolver in bank order | 24 | 24 | 24 | 24 |
| C · Same edges ranked by descending risk | 24 | 24 | 24 | 24 |
| D · Ranked local monitors, first alarm per sensor and coverage close | 186 | 175 | 175 | 128 |
| Control · Ordered minima in one array | 140 | 140 | 140 | 140 |
| Control · Ordered failure bits in one base64 field | 182 | 182 | 182 | 182 |

Across A–D, 28,337 of 131,072 runs completed. The other 102,735 were incomplete. Zero false alarms and zero incorrect completed sets across all four arms and both controls. The sweep deliberately includes sizes far beyond the budget. Its overall completion fraction does not estimate deployment reliability.

## What ranking changes

Rare workloads place one dip per full block of 16 banks at a random tick. A dip is 72 and the normal value is 97. Scores occupy disjoint high and low bands by construction. Reversing them leaves the signals unchanged. These are extreme stress tests. No predictor was trained. The dense workload alternates failing and healthy banks. Each distractor has a one-half chance of a dip.

At 64 targets, 32 seeds contain 128 rare failures. A found 32, B found 40, C found all 128 with aligned cues and zero with reversed cues. None could certify a complete set there. D and both controls completed every time. In D, ranking only orders simultaneous checks. Every edge is serviced each tick. The increase comes from moving monitoring and aggregation to the provider. Ranking alone cannot certify unseen targets.

## Timing and cost

At 64 targets with aligned cues the first D alarm was available on average at tick 24.69, about 1.23 seconds after tick zero, versus tick 119 for end-of-window observations. D still needs the closing frame to establish coverage. At its sparse limit D performs 21,000 logical sample checks and sends about 14 frames on average including discovery. The bitmap uses 21,840 checks at its limit and sends three frames. These are logical costs. No agent calls, wall-clock latency, resident memory or physical actuators were measured.

The meter charges compact UTF-8 JSON values, including a 353-byte shared DESCRIBE reply, the full ordered PCB list of [sensor ID, risk] pairs, all received payloads and closure metadata. No partial frames. A preinstalled catalogue, requests, binding acknowledgements, transport envelopes, internal computation and scoring are excluded. This is a homogeneous fleet with a single shared description. Study 21 charged only READ values, so its totals are not directly comparable.

At 182 targets the bitmap itself is 23 binary bytes, encoded in 32 base64 characters. The full response averages 2,047.5 bytes including discovery. Most of the budget now goes to naming and locating the things to monitor. The next test should compare a cold map with a revision-checked cached map under topology changes, charging invalidations and requiring stale reads to fail.

## Scope and replay

This is a deterministic simulation of observation policies. It measures exact monitoring range under a payload cap. General intelligence, fresh-agent performance and continuous physical safety remain untested. A through C reuse verified Study 21 summary payloads cached for all 121 possible traces. D simulates a trusted ordered alarm channel. It checks a missing sample, a lost alarm count and an absent close in separate negative tests. Both batch controls assume complete traces. A dishonest monitor, repeated alarms, arbitrary graph traversal and communication failures need separate tests. No ISA change is required for this benchmark.

From the extracted bundle run `sh docs/forward-context/isa/study22/verify.sh` with Node 24.24.0 and sha256sum. This reruns 33 earlier tests, regenerates the sweep and checks hashes. In study22, runs.csv contains all 196,608 rows including controls. The first field named first is the zero-based tick of the first reported failure, blank when none was reported. The checks column models logical sample work. Summary tables and selected ID traces are in summary.json.
