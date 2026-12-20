# MMU 04 · When should the controller call for help?

**The alarm improved the timing of corrections. A two-rule local controller matched every action of the interrupt agent in the pilot.** For this task the local controller is the better default. An agent could instead handle failures outside that rule set. Whether it can do that well remains open.

## One live trial

Two fresh operators independently answered the interrupt and periodic interfaces. Two additional paths ran without agents. All four received the same external rainfall. The host replayed the chosen actions through the original paused Mandala simulation and verified direct exposure at every tick. Instantaneous roof movement and direct rain protection are inherited from MMU 03. Runoff, water damage and movement cost are outside the objective.

| Control | Agent decisions | Metered bytes | Protected ticks | Protection |
|---|---:|---:|---:|---:|
| Hold last weather rule | 0 | 90 | 353/720 | 49.0% |
| Check every 120 ticks, starting at 60 | 6 | 120 | 543/720 | 75.4% |
| Interrupt the agent | 3 | 105 | 653/720 | 90.7% |
| Switch locally on alarm | 0 | 90 | 653/720 | 90.7% |

An agent decision is one submitted reply. The same session handled successive packets in its condition. The live operator interface paused simulated time while waiting. These results do not measure real-time model latency.

## What triggered the interrupt

At 20 Hz the world usually repeated the last rain location, then usually flipped it, alternating between those behaviours at ticks 138, 324 and 530. The flip probabilities were 1/15 and 14/15. Operators knew the two possible behaviours but had no schedule. The first sample gives the previous weather. No sample reveals the next rain location.

After 16 observations the monitor checks whether at least six of the last eight actions missed. The pilot emitted alarms at ticks 144, 329 and 537. At each alarm the controller sent the current rule and four digits counting flips in successive groups of four completed ticks. The live agent selected flip, stay and flip. The automatic alternative switches to the other rule immediately. The monitor waits eight ticks after a reply before rearming. Scheduled checks use the same packet. Both agent conditions have at most six decisions.

## The observation budget changed encoding

Every condition has a maximum of 120 logical payload bytes. The local sensor consumes 720 binary observations, charged as 90 packed bytes, with each bit made available individually on time. Each operator packet costs five ASCII bytes. The JavaScript implementation stores symbols, not a physical bit-packed transport. Prompts, command overhead, actions, timestamps and computation are excluded. This accounting differs from MMU 03's one ASCII byte per reading. The longer run does not establish a sixfold gain from interrupts. The local alternative has no agent packet cost and can switch without the six-call ceiling.

## Scripted checks

The generator, seed list, operator brief and alarm implementation were frozen before collection. In the secondary replay a deterministic responder selects flip above four changes in the most recent eight ticks, stay below four and keeps the rule on ties. This reproduces the live choices on the observed packets. It does not estimate how consistently a language model would respond. The direct-exposure identity was checked against Mandala in the pilot. The sweep uses that identity without running fluid dynamics.

On 200 changing sequences, mean protection was 47.52% with the fixed rule, 70.14% with polling and 91.06% with either immediate alarm response. The last two alarm paths passed 183 times each. In 200 stable controls there were no interrupts and mean protection was 93.37%. Stable here means the probability stays fixed, although the rain can still switch sides.

| Added reply delay | Mean protection | Runs reaching 90% |
|---|---:|---:|
| 0 ms | 91.06% | 183/200 |
| 50 ms | 90.69% | 163/200 |
| 100 ms | 90.35% | 136/200 |
| 150 ms | 89.98% | 106/200 |
| 200 ms | 89.63% | 69/200 |
| 400 ms | 88.16% | 3/200 |
| 800 ms | 85.29% | 0/200 |
| 1,600 ms | 79.52% | 0/200 |

The delay model keeps the old rule active until the pending answer arrives. At three ticks the mean falls just below target. This boundary depends on the disturbances, policy, detector and horizon. The two available actions make recovery particularly simple. We tested detection of a failing policy, not recognition that all available policies are inadequate.

## Reproduction

Use Node 24.24.0 from docs/forward-context/mmu/irq in the portable archive. The cumulative patch targets the original forward-context branch. The archived Mandala HTML for a patch-only checkout is described in the parent README.

~~~sh
sha256sum -c frozen.txt
node replay.mjs
node sweep.mjs
node --test checks.test.mjs
node plot.mjs
~~~

The two JSONL files hold operator packets and replies. Keep them for replay. To repeat the live pilot, use a separate copy without those logs, and provide BRIEF.md and only the assigned ID to each new operator. The replay regenerates pilot.json with full per-tick paths. The sweep writes sweep.json and the plot uses both results to generate Interrupt.svg.
