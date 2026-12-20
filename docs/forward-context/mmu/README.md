# Context MMU 01 · Operating Mandala with a limited observation budget

**One fresh operator verified all six goals with 817 bytes of replies.** That is one observed working point. The minimum budget and reliability across starts remain open.

## Branch and scope

Base is zombico/mojulo 1219-forward-context-4 at c2640fc8aa6420ed9ff70972828e5f59714ad6ca. This revision includes the read-only forwardContext observer and digest-checked simulator. The world comes from 1219-coprocessor-coasts at fc991e028cd77e44eb8d228dbf2994006895d4b4. The experiment adds a standalone host alongside the observer. It leaves the installed MCP, physics and viewer unchanged.

Six fresh agents with no inherited chat received BRIEF.md, their session ID, mode and budget. One agent ran each condition. All began with the same paused 96 × 96 tidal mill world. Its initial compact JSON state occupies 542,217 bytes. The task touched four locations and two regional settings. Grid size describes the backing state. We have no evidence that an agent understood every cell.

## Live results

| Agent | Interface | Limit | Bytes used | Commands | Denied | Goals reached | Verified |
|---|---|---:|---:|---:|---:|---:|---:|
| A | Full | 600 | 556 | 16 | 7 | 6 | 1 |
| B | Paged | 600 | 598 | 12 | 0 | 6 | 4 |
| C | Full | 1,200 | 1,145 | 9 | 0 | 5 | 4 |
| D | Paged | 1,200 | 817 | 23 | 0 | 6 | 6 |
| E | Full | 2,400 | 2,135 | 17 | 0 | 6 | 6 |
| F | Paged | 2,400 | 905 | 22 | 0 | 6 | 6 |

The strongest contrast is A. Its edits achieved every requested condition. After its first observation, seven more reads failed to fit. C moved the roof and advanced time in one transaction, losing the opportunity to inspect the newly exposed floor at tick zero. More bytes alone would not recover that observation from C's recorded commands.

D measured a covered floor during coastal rain, relocated shelter and immediate exposure, then wetness 0.95 and roughly 6 mm of water after 40 ticks. Stopping rain preserved wetness. Inland sand changed to softness 0.35 while stone stayed at zero. A pour and two contacts produced one transfer. All measurements come from the simulation.

## Fixed-command comparison

Replay the paged agents' exact requests with whole rows. This controls for the chosen requests while preventing adaptation to denied reads. These are counterfactual runs using recorded commands, separate from the live sample.

| Trace | Paged verified | Full verified at same limit | Paged bytes | Full bytes with ample space |
|---|---:|---:|---:|---:|
| B | 4 | 0 | 598 | 1,446 |
| D | 6 | 2 | 817 | 2,843 |
| F | 6 | 5 | 905 | 2,652 |

D's complete requests used 71.3% fewer reply bytes with projection. This compares the same requests, including optional checks. E demonstrated that a different full-row strategy can finish for 2,135 bytes. B included five read requests, all denied under full replay. One live run per condition cannot establish an average effect.

## Accounting and limits

The budget is cumulative compact UTF-8 JSON payload bytes, including discovery, errors, successful reads and edit acknowledgements. No reply can overdraw it. A write must have room for the larger acknowledgement. Each successful transaction increments the revision and invalidates cached observations. Reads can select named fields in paged mode. Full mode always returns the whole observer row. Both modes charge repeated deliveries even on cache hits. A missing field returns an error in paged mode. The CLI reconstructs the paused world by replaying the session file on each invocation. This is a local cooperative study with one writer per log, without concurrent access controls.

The fixed brief, requests, reasoning, command wrappers, revision numbers, remaining balance and denial signals are outside the meter. The CLI allows up to 24 commands. This tests observation traffic. It cannot enforce resident LLM context, evict text already seen, measure inference cost or establish a true RAM capacity. The simulator still copies state during observation. No runtime speedup was measured.

The scorer checks conditions at command boundaries using the backing world and separately requires matching returned fields for verification. The two-location goals require both reads. The host checks the actual mark location because worldTransfers is a global counter. The full transcripts are the record of commands and replies. Agent summaries are excluded. In results.txt digits indicate goals and a dash indicates missing evidence or a missing condition.

## Reproduce

The portable archive includes the frozen HTML in docs/forward-context. For a patch-only checkout, first copy docs/cosmos-composition/mandala/Mandala.html from the world commit above to docs/forward-context/Mandala.html. The simulator checks its digest before execution. Use Node 24.24.0 from docs/forward-context/mmu.

~~~sh
node --test mmu.test.mjs
node replay.mjs > replay.txt
diff -u results.txt replay.txt
~~~

For a new agent, use a new log filename and give it BRIEF.md and the configuration only. Reserve A through F for replay.

~~~sh
echo '{"mode":"paged","budget":1200}' > pilot01.jsonl
node cli.mjs pilot01 'get map' 'read 5 3 covered'
~~~

A stronger follow-up would replace the agent after each phase, limit the handoff independently and change one condition while it is absent. Require the replacement to detect a stale observation before acting.
