# MMU 03 · How far can one decision reach?

One agent programmed a two-entry lookup table that protected the raining pad for 111 of 120 ticks. A six-turn agent and six fresh replacements independently chose identical actions. Their shared weakness was waiting too long between readings.

## Live operator trial

Mandala has two legal shelter positions, coastal (5,3) and inland (6,−12). At each tick one region receives rain. A protected tick means the raining sample pad has no direct exposure. Moves take effect instantly at no cost. Runoff, accumulated moisture and other cells do not affect the score. The simulator runs at 20 ticks per simulated second. At tick t, weather is available through t−1. The pretrial history is weather data only. Scoring starts from the same fresh paused world for each condition.

| Condition | LLM turns | Weather delivery | Roof moves | Protected | Precision |
|---|---:|---|---:|---:|---:|
| A · Close range | 6 | Six batches of 20 | 3 | 56/120 | 46.7% |
| B · Long range | 1 | 120 historical samples | 1 | 82/120 | 68.3% |
| C · Automatic | 1 | 120 single samples to the rule | 10 | 111/120 | 92.5% |
| D · Detached | 6 | Six batches of 20, fresh agent each time | 3 | 56/120 | 46.7% |

Budget means exactly 120 one-byte weather symbols per condition across agent and controller. It excludes the brief, shell, requests, confirmations, reasoning and actions. Equal volume does not imply equally recent evidence. A, B and D could preplan every tick of their own block. C selected a rule from four possible tables. It received no weather in its prompt. The host evaluated the rule locally. There were nine agents total. D received no previous agent messages. Each session was instructed to use only its assigned interface on a shared filesystem.

The host generated the hidden series in advance. Agents submitted commands against past observations. After collection, score.mjs replayed each schedule through the digest-checked Mandala physics core and checked direct rain at every tick against the independent pad match. Weather does not depend on the actions. No real-time control latency was measured.

B kept the roof inland, where 82 ticks happened to be rainy. A and D chose I I I C C I in blocks of 20. C chose CI, which copies the last observed side. Nine switches caused nine misses. This task gives little advantage to long-term memory because the weather generator uses a constant switch probability. The result tells us little about replacement on tasks with hidden history.

## Fixed-duration check

The task, target, seed, intervals and 200 additional seeds were fixed before operator collection. The scripted comparison applies the observed last-side strategy to each series. It checks direct exposure algebraically, with no new agent calls or fluid simulation. For interval h, take h trailing bytes and hold the most recent side for h ticks. The full six-second task consumes 120 bytes.

| Ticks between local decisions | Mean protection | Runs at or above 90% |
|---:|---:|---:|
| 1 | 93.09% | 179/200 |
| 2 | 90.11% | 124/200 |
| 3 | 87.51% | 70/200 |
| 20 | 63.56% | 7/200 |
| 120 | 52.63% | 2/200 |

This reverses the pilot ranking of the planner and close-range policy. A single seed is a weak guide to relative performance.

## Extending the horizon

A secondary check spends one byte per local decision and holds between samples. It extends the same weather seeds. These are policy replays, independent of any further LLM decisions.

| Seconds per instruction | Ticks per sample | Mean | Runs at or above 90% |
|---:|---:|---:|---:|
| 6 | 1 | 93.09% | 179/200 |
| 12 | 2 | 90.38% | 119/200 |
| 18 | 3 | 87.75% | 49/200 |
| 24 | 4 | 85.40% | 8/200 |
| 30 | 5 | 83.23% | 0/200 |
| 60 | 10 | 74.94% | 0/200 |
| 120 | 20 | 65.19% | 0/200 |

For an ideal symmetric Markov process with independent flip probability p = 1/15, the chance that a reading d ticks old is still correct is (1 + (1 − 2p)^d)/2. The last reading maximizes expected hits. Each further tick between samples adds less expected protection. Moving a tick from a longer interval to one at least two ticks shorter improves the expectation. Hence evenly spaced integer gaps maximize expected protection for a fixed horizon and 120 scheduled single-byte readings.

With 106 two-tick gaps and 14 three-tick gaps, 254 ticks (12.7 s) give 90.009% expected precision. At 255 ticks this drops to 89.980%. This is a model bound under these observation and actuator assumptions. On the same 200 sequences, 254 ticks gave 89.93% and 106 passes. Even the fastest six-second schedule fell one pass short of 180/200. Average protection and per-run reliability are different design targets.

## Reproduction

Use Node 24.24.0 in docs/forward-context/mmu/range in the portable archive. The cumulative patch targets the original 1219-forward-context-4 base and needs the archived Mandala.html as described in the parent README.

~~~sh
sha256sum -c frozen.txt
node score.mjs
node horizon.mjs
node plot.mjs
~~~

The JSONL files are sealed observation and action logs. The commands regenerate results.json, horizon.json, bound.json and Range.svg. Use a separate copy without those four JSONL logs to collect new choices. FIELD.md supplies the identical operator instructions. Assign one new agent per D block sequentially.
