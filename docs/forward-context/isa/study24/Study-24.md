# Study 24 · Zawarudo and the duration of attention

How much simulated time can a machine supervise before it runs out of attention or misses a deadline? With a fresh operator taking over after 12 seconds, adaptive supervision covered a median 519 seconds in a mixed workload. Continuous participation covered 96 seconds. The adaptive policy used a deterministic rule to acknowledge routine alarms locally. No autonomous response to urgent alarms was allowed.

## Verified time in simulated seconds

Each cell is the median of 32 matched seeds. All main runs share 2,048 cumulative observer-facing JSON bytes and 16 total decision opportunities. The budget survives replacement.

| Policy | Quiet | Mixed | Bursts | Urgent just after fixed checks |
|---|---:|---:|---:|---:|
| A · Decide every six seconds | 96 | 96 | 96 | 96 |
| B · Decide every third window | 264 | 84 | 36 | 18 |
| C · Wake for any event | 588 | 183 | 117 | 144 |
| D · Handle routine events locally and wake for urgent ones | 864 | 519 | 252 | 252 |
| Control · Wait for the earliest deadline and batch, no delegation | 717 | 324 | 192 | 252 |

D ranged from 402 to 714 seconds under mixed conditions. In that workload, delaying routine work until due raised the median from 183 to 324 seconds. Local handling extended this to 519 seconds. With deliberately mistimed urgent events, batching matched D.

A, C and D stopped at the decision allowance in every main run. B missed an urgent deadline in 28 of 32 mixed runs and all 64 burst and deliberately mistimed runs. Its other 36 runs reached the decision limit. Time ends immediately before the first window with an overdue event, invalid action or required wake that cannot be funded. Pending obligations with time remaining are permitted. Every accepted acknowledgement matched a real event exactly once, with the required identity. No run reached the 300-window simulation ceiling.

## Fresh operator check

Four isolated agents received the same standing task, one valid machine packet each and no conversation history. Each had to accept a new revision, bind the current epoch and acknowledge every queued event as [origin window, physical sensor ID] in order. Urgent alarms expire at the close of their origin window. Routine alarms expire two windows later. The agents supplied an immediate JSON decision and a JavaScript continuation rule. Their rules were identical.

| Agent | Remaining calls before the decision | Incoming packet bytes | Acknowledged events |
|---|---:|---:|---|
| A | 14 | 131 | Window 3, ID 13 |
| B | 15 | 142 | Window 2, ID 31 and window 3, ID 13 |
| C | 14 | 131 | Window 3, ID 13 |
| D | 15 | 131 | Window 3, ID 13 |

The handoff occurs after two six-second windows. Two required addresses change before the new operator reads its first packet. The urgent alarm comes from a changed address. B carries a pending routine alarm from before the handoff. A and C already acknowledged it. D handled it locally. The machine retains the queue, scheduler, map, provider identity and counters. The new operator sees resolved events, not raw map pages.

There were four live agent responses on mixed seed 1. All subsequent calls and other seeds replay their rules deterministically. The incumbent uses a separately written equivalent rule. The operator change adds 47 bytes to the takeover packet and 46–47 bytes across an entire run because the remaining-byte counter sometimes shortens. All 512 primary paired runs ended at the same time and for the same reason as their uninterrupted counterparts. The takeover coincides with a scheduled or urgent wake for every policy. This leaves mid-sleep replacement, noisy instructions, missing machine state and independent agent planning untested.

## What the budget means

An always-on monitor uses Study 23's D protocol to validate 32 required channels among 128. Each window contains 120 samples at 50 ms intervals. Idle values are 97. Routine and urgent dips are 84 and 72. Decoys fall to 66. World time pauses for decisions. A response acknowledges a detected event, with no simulated physical repair. A deadline at window close permits detection up to six seconds after a dip.

All strategies wake on initialization, provider change, handoff and at most 12 windows after their last wake. B also wakes at windows divisible by three. The initial routine and urgent events at windows 2 and 3 are common. Subsequent routine probabilities are 8% in quiet, 70% in bursts and 40% elsewhere. Urgent alarms then occur with 12% probability in mixed, in three consecutive windows per nine during bursts, at windows congruent to one modulo three in the timing stress test and never in quiet. Maps change every fifth window and providers restart every 29th.

The cap covers every delivered observation including the handoff, queue and counters. Standing instructions, response tokens and internal machine traffic are outside the cap. This study moves the meter to the agent boundary. Study 23 map traffic is measured separately. In mixed runs A averaged 1,318 observer bytes and 3,932 internal observation bytes. D averaged 1,348 and 20,365 respectively, including the final attempted window. D handled about 36 routine alarms locally. Longer reach costs local work. These measurements establish simulated time per limited set of decisions. Wall time, model latency and energy were not measured.

With the decision ceiling relaxed to 99, the 2,048-byte limit bound all A, C and D runs. Mixed medians were 150, 270 and 822 seconds respectively. B remained at 84 seconds. The batching control reached 420 seconds.

## Replay

Run `sh docs/forward-context/isa/study24/verify.sh` with Node 24.24.0 and sha256sum. This reruns 13 map guards and checks handoffs, deadlines, identities, paired stopping points and hashes. Five deliberately invalid responses test stale epochs, stale revisions, omissions, duplicates and wrong addresses. The results file includes 1,920 simulated runs across the four conditions, batching control and three budget or ownership variants, with seed 1 mixed traces. The recorded live decisions are in operators.mjs. Replay does not call a model. The study adds no ISA instructions.
