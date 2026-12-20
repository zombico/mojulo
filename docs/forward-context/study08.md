# Study 08 · How much catalyst does M1 need?

**Keep the question at the skill boundary. Put the answer and its counterexamples beside the operation.** Once intent is resolved, M1 can run these three tasks without receiving any of the original prose. It still needs to know who can deliver, which messages expire, and which changes to the world are permitted. Removing those distinctions breaks all three cases.

This is a deterministic selection experiment. A human supplied the mappings from intent to checks. M1 receives candidate evidence and selects the first passing edit or abstains. It never interprets text, discovers a tool or authors an edit. This does not establish what a language model could infer from a shorter page.

## How far can we strip it?

| Scenario | Main check always available | Smallest extra set on measured options | Extra checks after isolated faults |
|---|---|---|---|
| Sunset Post | Lead completes correctly | Second alone OR alternating couriers | All 3 including bystander |
| Survey t8 | Immediate find at six seconds | Immediate OR interrupted reminder schedule | All 8 including untouched tasks |
| Mandala | One accepted mark at the target | Kind, minimum strength and unchanged softness when requested | No injected faults |

The first two minima are accidents of which alternatives survived in the archive. For example, both courier implementations reject the bystander. Deleting that test looks free until a patch credits anyone who walks through the door. A test that distinguishes today's builds can still be a poor description of the intended game.

| Observed set | Candidate evaluations | False accepts with main check alone | Wrong first choices across rotations | Extra comparisons, eager → conditional |
|---|---:|---:|---:|---:|
| Sunset | 4 | 2 | 2 | 12 → 8 |
| Survey | 6 | 2 | 3 | 32 → 28 |
| Mandala | 2,880 | 1,146 | 1,396 | 3,102 → 2,320 |

Both complete policies have zero false accepts, false rejects, wrong picks and missed feasible tasks. Rotations put each candidate first once per task. A bad candidate can win several rotations if earlier ones are rejected. These are repeated decisions on the same evidence. The counts do not estimate real-world accuracy. On Mandala, deleting only kind admits 658 bad candidates, deleting only strength admits 50 and deleting only preservation admits 282. These counts need not sum to the bare result because multiple requirements can fail together.

## Five presentations, three executable policies

| Input | Sunset bytes | Survey bytes | Mandala bytes |
|---|---:|---:|---:|
| A · source text | 3,681 | 3,319 | 3,473 |
| B · selected tool-free excerpts | 123 | 175 | 217 |
| C · complete extra rules per task, mean | 59 | 134.5 | 30.25 |
| D · rules reached per task, mean | 59 | 134.5 | 23.69 |
| E · main check alone | 0 | 0 | 0 |

A and B are UTF-8 text measurements only. To execute either at M1 requires the same explicit translation as C. If shipped alongside C their bytes are additive. The excerpts in [the results](study08.json) keep 3–6% of the source bytes. They omit entire stages and do not encode the complete test suite. Mandala uses the embedded field notes as its closest analogue to a catalyst. Sunset includes the compact Study 35 suggestion alongside create-level. Survey uses smart-clone. Whole pages are reference sizes, not observed 3.3 traffic. A stage reader might fetch much less.

C sends key and expected value pairs as compact JSON. D waits for the main check to pass, tests in declaration order and stops on the first failure. It counts the union of reached pairs once as a JSON array per task across all candidates. This models a cached prefix with no request overhead. Both games always have a passing candidate so D eventually needs every pair. Mandala needs 13,644 instead of 17,424 bytes across 576 tasks. A main-check failure or a preview failing an earlier condition can make later rules unnecessary. E retains the main check and drops every extra rule. All costs exclude shared controller code, the examiner, evidence acquisition, field definitions, the main check and resolving intent. No token, latency or model savings were measured.

## Evidence and controls

- [Studies 33–36](../catalyst-studies-33-36.md) supply the two event tables and suggestion. [create-level](../../control/lib/mcp/catalysts/create-level.md) and [smart-clone](../../control/lib/mcp/catalysts/smart-clone.md) are read directly. Source revision 1857050c3b63dafeb735fd4f77eaa9e97241d42d. Game results replay archived observations. No new playthrough, rendering, travel, save or HUD test took place.
- Sunset runs the generic and adapter results against both lead-only and shared intent. The examiner matches the corresponding recorded column. The controller computes expected receipts, remaining parcels and wins. Alternating lead, second, lead earns two receipts for a scout and three for a partner. Stress adds one mixed-credit defect, a bystander win and a second-seat error per intent.
- Survey compares the original ten-second version and both six-second versions. The two test intents deliberately disagree about whether messages persist. The controller schedules reminders at 6 and 12 seconds, retaining only times strictly before completion for active-only dialogue. The examiner compares against the selected archive column. The reported t9 and t12 controls and progress check are transcribed from the accompanying paragraph. Stress separately corrupts each of two completion times, two unchanged tasks, progress and three cue schedules.
- The 22 synthetic faulty rows are constructed to challenge individual checks. They establish sensitivity by design, with no claim about fault prevalence. The augmented sets include the original observations. The sweep enumerates 8, 256 and 8 subsets respectively, then repeats the first two sweeps with faults. Minimality is relative to these named checks and this candidate set. A combined host predicate can hide all of them behind one call.
- [Study 07](study07.md) provides 72 worlds, eight goals, five alternatives and the independent raw mark examiner. Of 576 tasks, 392 have a solution. Separately, a wet coastal impression at (2, 8) retained strength 0.671162 after changing softness to 1. Five ticks later its remaining fraction fell from 1 to 0.984375. This is one persistence check outside the sweep.

## Forward context 4.0

A co-op skill should resolve whether the second player delivers or scouts. If intent is missing, surface that question before choosing a policy. Once resolved, store the expected receipt pattern with the operation. Give the caller the first failing witness, such as “The scout got three receipts. Expected zero.” Keep the longer catalyst available for unfamiliar work, repair and explanation. A useful next blind trial would withhold the resolved intent and measure whether an agent asks the right question, including cases where no question is necessary.

## Reproduce

Use Node 24.24.0 from docs/forward-context and the [pinned simulator](https://github.com/zombico/mojulo/blob/fc991e028cd77e44eb8d228dbf2994006895d4b4/docs/cosmos-composition/mandala/Mandala.html). The offline package includes the HTML and fixture in this directory. Omit the fixture argument for a full rebuild.

```sh
node --test study08.test.mjs
CSV=results.csv node run08.mjs Mandala.html fixture07.json > result.json
diff -u study08.json result.json
node run08.mjs Mandala.html > rebuilt.json
diff -u study08.json rebuilt.json
```

CSV rows contain retained keys, candidate count, false accepts and rejects, rotated decisions, incorrect choices, misses, extra comparisons and eager rule bytes. The JSON adds conditional costs, source excerpts and persistence evidence.
