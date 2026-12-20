# Study 26 · Temporal reach at a fixed token budget

**At 74×, all 64 predictive controllers ran to the token limit without a breach. At 75×, every one eventually breached.** This is a boundary of a discrete reservoir simulation under assumed response times. It is specific to the clock, packet format, actuator authority, disturbances and delay model.

## What was measured

All policies can spend 2,048 tokens per run. OpenAI's o200k_base encoding counts the literal standing brief and policy instruction once, plus each compact JSON observation and reply separately. These are exact message token counts. Deterministic programs issue the commands. There are no live model calls, model reasoning token counts, chat wrappers or billed inference measurements. The programs, local sensor readings and forecasts are outside the token meter. The simulation advances one logical second per tick. It does not measure how fast the host can actually run the workload.

A run stops before an unaffordable exchange or on the first out-of-range tick. A sent command consumes tokens even if it arrives too late. Times below count completed safe ticks. An independent replay retokenized all main exchanges and reconstructed the reservoir from delivered commands for all 1,280 primary runs. The 20,000-second ceiling was never reached in the primary sweep.

## Median verified simulated seconds

| Policy | 1× | 10× | 100× | 1,000× |
|---|---:|---:|---:|---:|
| A · Single action whenever channel is free | 104 | 104 | 30.5 | 26.5 |
| B · Ten-second offset and target correction | 803 | 522 | 94.5 | 26.5 |
| C · Local feedback, request boost at overload | 9,506.5 | 9,506.5 | 305 | 136.5 |
| D · Look ahead and request only necessary boosts | 12,123 | 12,123 | 1,344 | 442.5 |
| X · Single action once per wall second | 103 | 34.5 | 27 | 26.5 |

At 1× and 10×, A, C and D stopped on budget in all 64 worlds. X did so at 1× and breached in all worlds at 10×. B breached 16 times at 1× and 50 times at 10×. At 100× and 1,000× all five policies eventually breached in every world. A long median does not guarantee uninterrupted operation. D at 100× ranged from 107 to 7,996 seconds. At 1,000× it ranged from 95 to 2,450 seconds.

Precision is the hard operating band. Closeness to the target tells a different story. At 1× the median per-run mean absolute error was 0.033 units for C and 0.812 for D. D deliberately allowed safe excursions. It reached 27.5% further by the ratio of medians. Both made a median 59 calls. D's median 2,038 tokens supported 12,123 local steps and 74,937 logical projected steps. Repeated projections use a cached function. Projected steps count mathematical work before caching.

## Physical and timing assumptions

Storage begins at 50. At every tick add the signed net flow and pump command. Levels 10–90 inclusive are valid. A normal pump can change storage by three units per second. Commanded overload relief can use eight while a surge is active. Baseline flows of ±1 or ±2 last 12–36 seconds. Surges of ±5, ±6 or ±7 last 14–23 seconds, beginning 115–205 seconds apart after the first onset at 80–140 seconds. Separate seeded random streams generate base flows and surges. The same 64 worlds are reused by every policy.

A and X calculate a single correction from observed level and flow. B holds a flow estimate and locally corrects toward 50 for ten ticks after arrival. C and D act on current measurements every tick, with external permission needed to increase authority during a surge. D sees the next announced surge up to 240 seconds ahead, once the previous surge ends. Each surge has an 80% chance of advance notice. Announcements give exact timing and magnitude. Unannounced surges become fully characterized at onset. D compares the predicted nominal and boosted trajectories during that surge. The nominal servo restores the target between surges. Only a predicted breach triggers a request. This is a small deterministic model with favorable forecasting assumptions.

One exchange can be in flight. Input rate is set at 1,000 tokens per wall second and output at 100, plus 20 ms fixed overhead. The live lag in ticks is the ceiling of speed times (0.020 + input/1000 + output/100). Setup consumes tokens before the live clock starts. Local control and projection have no modeled delay. At 1× A and X largely coincide. X keeps its fixed wall-clock polling rate as speed rises.

## Why the limit moved

For a surprise inflow of 7, nominal pumping removes 3. The remaining 4 units per second exhaust the 40-unit margin in ten ticks. In seed 0 a request at tick 2,722 used 24 input and 9 output tokens, a modeled 134 ms. At 74× the answer arrives in ten ticks. At 75× it takes eleven. Tick eleven breaches the band before relief arrives. The 64-world result is a sample, not a proof for every possible disturbance or speed.

| Additional D test | 1× | 100× | 1,000× |
|---|---:|---:|---:|
| Same forecasts, approve all surges without projections | 9,374.5 | 1,344 | 428 |
| Every surge announced | 12,118 | 12,118 | 1,255.5 |
| Twice as fast a response | 12,123 | 12,123 | 651 |
| Twice as slow a response | 12,123 | 651 | 136.5 |
| Reload standing brief at first call at or after tick 30 | 11,649 | 899.5 | 284.5 |
| Pause logical time during each exchange | 12,123 | 12,123 | 12,123 |

The matched forecast control keeps the same D message format and instruction charge, bypassing the projected-breach filter. At 100× the entire median advantage over C was reproducible with advance warning alone. All 64 D failures at that speed involved unannounced surges. Median spending was just 282 tokens. At 1,000× even an announced surge may leave too little time. At 1× selective approval reduced spending on harmless surges and extended coverage by 29.3% relative to approving every forecast.

The pause control gives zero logical delay while retaining token charges and accumulating modeled waiting time. It trades wall time for simulated precision. The replacement control simply recharges and retransmits the instruction set for the same deterministic policy. No fresh agent was tested. Local work, repeated controller implementation and exact forecasts are real assumptions behind the observed gains.

## Reproduction

Use Python 3.12, install requirements.txt and run sh verify.sh. The tokenizer needs the o200k_base data on first use. runs.csv and summary.csv contain the 6,912 main and sensitivity runs. boundary.csv contains 26 additional speed checks of 64 worlds each, including 71–75× and repeated reference speeds. messages.json contains the full main-policy transcripts for seed 0. Source and numerical files are checked by SHA-256. The chart is regenerated separately from the numeric results.
