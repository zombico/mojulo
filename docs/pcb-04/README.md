# PCB 04 · The letter home

Can a machine discover which judgments to reopen without an authored change-to-decision table? This is a working slice of [PCB 03](../pcb-03/README.md). It combines the existing [world owner](../../control/lib/world/contracts.js), two venues, shared timing, local exceptions, changing surveys and a scripted spectator. The larger conceptual graph remains unimplemented.

## Run

From this directory with Node 24, run `node test.mjs` to verify the probes and regenerate [results](results.json). Run `node build.mjs` to produce PCB-04.html. Open that file offline. The viewer bundles the same owner, rules and evaluator used in the tests. It computes the sequence locally. A manual intervention replaces future events and recomputes the chosen prefix from the initial state. Reset restores the scripted sequence. Counts are for one logical traversal of the prefix.

Try event 5. The landing moves from four beats to six for both houses. A follows, B has a fixed local opening cue and needs retiming. B keeps its violet light. At event 6, B follows the shared landing again. The cue rule drops its dependency on the actual beat because following the landing is now automatic. At event 17 a motor delay changes the landing and rechecks speed. The speed remains valid, so permission does not run. The choice to follow the landing remains valid too.

## How it decides

The [engine](engine.mjs) receives pure functions with a single read interface. It captures the ordered values each function consulted, whether external facts or other answers. Each step demands every answer, checks prior inputs recursively and re-executes a body only after the first difference. The new execution replaces the old read set. Downstream checks stop propagating when a derived answer stays equal. All cached entries change together after successful evaluation. Cycles, missing inputs and nonscalar values fail the evaluation. Feedback crosses steps. Recreate the evaluator when its code or epoch changes. This implementation scans the decision set, so fewer function executions need not mean less elapsed time.

The [theatre](tour.mjs) supplies the meanings. Earth contributes current measurements and timing. Sky contributes the intended order of discovery and the protected ending. An external survey survives rejection of a production edit. Crew disagreements and expiring approvals are independent of the production revision. The seat observes opening visibility separately from the basic angle prediction. A conflict holds the affected house. A single-field rewind reports suspects, without editing the work. It cannot establish all interacting causes.

## Results

| Policy over 25 scripted steps | Decision bodies evaluated / 400 | Seat checks / 50 | Wrong clearances against the simulated seat |
| --- | ---: | ---: | ---: |
| Scheduled inspections | 56 | 10 | 2 |
| Inspect previously unread changes and outstanding conflicts | 54 | 10 | 2 |
| Track both rule and seat inputs | 56 | 9 | 0 |

Event 20 adds a reflective panel and changes the poster. The panel alone accounts for the new conflict under single-field reversal. Event 23 raises contrast. The final reading rule already reads that field, so the unread-change policy misses a new leak through the paper. The tracked seat rereads it. The contrast threshold, the meaning of reflection, and the visibility model are authored assumptions. None measures an actual audience.

The default strategy matched all fresh outputs on this sequence. A baseline retaining all decisions until the next accepted publication gave nine wrong play/hold answers across the two houses. The seeded stress run used 2,000 steps and 5,807 decision evaluations out of 32,000, plus 800 seat evaluations. All outputs matched a full evaluation with freshly sampled seats. The unread strategy differed on 491 output cells including changes to reasons for a hold. It incorrectly cleared five house-steps. The stress mix often held both houses for multiple simultaneous reasons. Counts are descriptive and exclude diagnostics, validation, audit and rendering costs. There is no measured speedup.

Two comparisons separate reuse error from missing observations. The first recomputes the rules using the strategy's current evidence. The second samples both seats unconditionally and recomputes the rules with that fresh evidence. Neither comparison feeds the scheduler. Both share the authored world model. In the negative control an early caption is introduced on an unrepresented third route. Neither rules nor seats read the fact. Both comparisons pass while the wrong show is cleared. This is a coverage failure by construction. The machine can discover dependencies of existing instruments. Inventing the missing instrument remains open.
