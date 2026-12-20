# Forward Context 4.0 · Rain Pavilion

A fresh operator used a small terminal to make a kinetic poster from a 36-second simulation. Open docs/forward-context/start/Rain-Pavilion.html offline. Jump to 7.20 seconds to see the first strategy change. The rain shifts sides more often and the shelter starts moving to the opposite side of the last observation. Red marks on the timeline show the cost of getting it wrong.

## What the operator received

The brief asked for an interactive poster showing the shelter chasing rain, its mistakes and its changes of strategy. The operator received START.md and a terminal with instructions for discovering the interface. The terminal exposed catalogue.txt, a task-specific explanation of the two strategies, timing, packet format and file outputs. The operator authored skill.mjs and render.mjs. The experimenter supplied the terminal, world, schedule and checks. The packaged terminal also prints the live ISA description alongside the original text. The original discovery command printed only the text.

## Four interfaces exercised

| Interface | Working implementation | Boundary |
|---|---|---|
| Discovery | The adapter queries DESCRIBE and checks the edit, clock, address and metering profiles before binding mojulo/1. | The operator still relies on a handwritten catalogue. |
| Execution | The IRQ engine computes a plan from prior weather. The adapter applies it to a fresh world, advances the clock and verifies direct rain and coverage every tick through ISA READ. | Weather is deterministic. The engine plans before world replay. No live feedback from the renderer. |
| Continuity | A fresh MMU session cross-checks each 120th tick twice. A separate checkpoint saves the first two strategy decisions and the next pending packet. | Page hits are local to a checkpoint. No shared revision counter or memory image crosses processes. Recovery reconstructs the world from seed and decisions. |
| Extension | The operator supplies choose(packet). After six misses in eight ticks the engine can request a change in strategy. | The extension is trusted synchronous JavaScript. The host does not isolate untrusted code. |

## Results

The operator's rule follows the latest rain when at most three of the last eight ticks changed side, predicts the opposite at five or more, and otherwise keeps the current strategy. It received three interrupts at 7.20, 16.45 and 26.85 seconds. The recorded world protected the rainy pad on 653 of 720 ticks (90.7%). Fixed follow scored 353 (49.0%) in the scheduling engine. The alternative column world reproduced the full recorded outputs without requiring lateral flow. This comparison covers direct rain only. Instant roof movement and a rain-free pad do not establish physical feasibility or dry ground.

On 200 deterministic engine seeds, the authored rule and existing local rule each achieved 131,131 protected ticks out of 144,000 (91.1%). Fixed follow achieved 68,429 (47.5%). These are controller simulations with one authored rule. Only the pilot was replayed on both physical providers. The 600 additional interrupts were local function calls. There was one fresh creative operator.

The pilot charged 58,932 ISA payload bytes including write acknowledgements. MMU page reads were separately metered. Neither count measures LLM tokens. Replaying the checkpoint reused two answers and requested one more from the same function. No second model took over. The checks cover stale writes, expired pages, inconsistent observations, budget refusal, missing capability, recovery and provider substitution. They do not authenticate files.

## Architectural decision

Keep the simulation loop and routine interrupt responses local. Expose the current goal, available capabilities, last verified observation and pending decision on entry. After the creative run I added a revision check to the adapter. Each successful ISA revision change replaces the MMU cache and carries forward the remaining page budget. Stale requests fail. The original terminal used fresh sessions at the six checkpoints. Both implementations produced the same take. The adapter assumes all changes flow through one owner. A second writer would need a shared revision service. Preserve the distinction between the world revision, the observation tick and the decision log position.

## Replay with Node 24

From this directory, no package installation is needed.

~~~sh
# Run inside docs/forward-context/start
node computer.mjs describe
node computer.mjs resume
node handoff.mjs pause
node handoff.mjs continue
node --test checks.test.mjs
node render.mjs
~~~

Resume checks the recorded take against a full replay. Pause stops the decision engine at the third interrupt. Continue runs in a separate process and verifies the reconstructed take. To generate a different take after editing the rule, run node computer.mjs record before regenerating the artwork. The tests and pause scenario are pinned to the original pilot.

## Sources

The GitHub comparison between 1219-forward-context-4 and 1219-context-mmu returned zero commits in either direction at c2640fc8aa6420ed9ff70972828e5f59714ad6ca. The working references came from MMU-05.zip and the ISA snapshot bundled with Mojulo-Study-25.zip. The start directory contains the integration work. The remaining code contains the pinned research dependencies. This is a standalone experiment with no public runtime changes.
