# Star Platinum 06 × Infinite Gauntlet × The Steel Thread

**An instrument can tell the planner what is measurable. The planner can decide which observation is worth buying.** Eight fresh planners derived their own rules from crossing duration, carrying capacity, duty, trust and the requested difference between two outcomes. The system gave them no route, success probability, remaining-feasibility flag or simulator access.

All eight improved on supplied order for finding a working seed and for settling every candidate. A simple physical rule also found every attainable witness. The stronger result concerned **which half of a comparison to run first** when the creator needs a defensible decision about every candidate.

## One change in an actual world

A creator wants a crossing where pulling the cord during inspection exposes the courier and waiting until the keeper turns makes the crossing safe. The current Gauntlet measures both departures. In this experiment the Stand can request one departure at a time. The starting point, lane and body stay fixed within a pair.

In a live run of rule A, the keeper inspected for 0.6 seconds. The planner tested the slowest courier after the turn and the fastest during inspection. The slowest was exposed even after the turn. The fastest was safe even during inspection. Each result ruled out one seed for the cost of one reading. The remaining two candidates both satisfied the desired contrast. Six gas, two valid seeds and no unique selection.

When inspection took 1.2 seconds, the 99-tick Walker could cross safely even during inspection. That single observation ruled it out. The planner established the 198-tick Laden crossing as the only match in five gas. The world measured the turn afresh. The creator's intended contrast survived the change.

[Six live receipts](trials.json) include both runs. Run them yourself from this directory on Node 24.

```sh
node live.mjs Slate-0.6 0 a 0125
node live.mjs Slate-1.2 0 a 0125
node live.mjs Off 0 a 1360
node live.mjs Watch 0 a 1360
node live.mjs Watch 0 b 1360
node live.mjs Cedar-1.2 0 f 012345678
```

Arguments select a world, a zero-based [request](instruments.mjs), a submitted rule a–h and four or nine distinct seed indices. The live adapter uses native trials on demand with no answer file. A nine-seed run can return a demonstrated witness and still report unfinished. Only a fully resolved slate with one match yields a selected seed.

## Same six readings

Each reading buys one native run on one side of one candidate. An original two-run Gauntlet comparison costs two. A single contradiction suffices to reject a candidate. Acceptance needs two agreeing readings and valid world checks. A missing observation is never a rejection. Six is a common evidence cap within 06. It does not price CPU, tokens, the preparatory watch for the cue, geometry, checkpoint checks or planner creation. Ren's seven units of work gas are a separate budget.

| Method | Witness by two | Witness by six | Mean readings to witness¹ | Whole slate settled | Affordable slates settled² |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fixed complete pairs | 37.50% | 74.31% | 4.014 | 0% | 0% |
| Supplied order, reject early | 37.50% | 79.86% | 3.604 | 67.06% | 76.91% |
| Simple physical rule | 87.50% | 100% | 2.375 | 75.30% | 86.35% |
| Eight fresh rules, mean | 84.38% | 100% | 2.227 | 87.10% | 99.89% |
| Same rules, prior history omitted | 84.38% | 98.09% | 2.404 | 85.60% | 98.16% |
| Same rules, physical fields shifted | 19.79% | 71.35% | 4.541 | 72.29% | 82.90% |

¹ Discovery uses nine seeds. Of 432 ordered cases per method, 288 admit an answer. Rates and costs use those 288, charging six on failure. No method produced a false witness on the remaining 144. The fixed-pairs control has room for three candidates. The stronger supplied-order control can use saved gas immediately.

² Certification uses four seeds. Of 24,192 ordered cases, 21,096 can be settled under the measurement rule with perfect foresight. The affordable column uses this denominator. The main result includes every ordered case. No completed judgment disagreed with full Gauntlet composition. Exhausting gas leaves the answer unfinished.

| Domain | Discovery, supplied → fresh | Whole slate, supplied → fresh | Affordable cases settled by fresh rules |
| --- | ---: | ---: | ---: |
| Crossing | 75.93% → 100% | 70.83% → 88.39% | 100% |
| Lift | 91.67% → 100% | 59.52% → 84.52% | 99.65% |

All eight rules certified every uniquely supported case. Four reached the affordable ceiling across all outcomes. The other four each missed 48 affordable orders, all on the Watch request for unfinished/joint. The planners submitted one rule each. These are eight same-model submissions in separate contexts, with instruction boundaries on a shared filesystem. The many replays are repeated decisions over 54 native pairs. Slate and Cedar gave identical outcomes here. Orders, requests and villages are not independent samples of intelligence.

## Where the gas goes

For four seeds and a chosen first side for each, the cost of a complete decision is

**4 + the number of first readings that match their requested outcome.**

Every seed must be touched. A first match still needs its counterpart. Reordering seeds alone cannot lower that cost for a fixed choice of sides. If k seeds really satisfy the request, the minimum is 4 + k. Three or more successes make a full decision impossible under this evidence contract. A creator who only needs one working example has a different problem.

The [post hoc check](sides.csv) counted 16,224 complete decisions starting with side zero and 13,896 starting with side one. Even choosing the better common side in hindsight for each world and request yields 20,616. The eight rules averaged 21,072. The remaining advantage requires varying the first test across candidates or slates. The hindsight comparison also shows how far a simple choice at the level of the brief can go.

On Watch, every load stayed unfinished, including light loads. Rule A expected light loads to finish solo and used six readings without settling the slate. Rule B tested the required joint outcome first on all four loads. Four contradictions settled the same request as unmet. Both respected the evidence. The observed task outcome alone does not identify the cause of the light-load failures.

## What changed in the system

- [The planner](navigate.mjs) takes the intended outcome pair, permitted measurements, paid evidence and remaining gas. It chooses an index and side. It cannot turn its estimates into a verdict.
- [The instruments](instruments.mjs) derive crossing ticks from the existing route ruler, read a visible turn and run the original crossing. Tandem exposes a [single trust trial](../../1228a/gauntlet/tandem.mjs) with checkpoint and continuation checks. The original paired API remains available.
- The host retires a contradiction and uses [Gauntlet comparison](../../1228a/gauntlet/resonance.mjs) for finished pairs. The experiment checks the result against full composition. The current brief and options are authored. Inferring the right contrast from a free-form request remains open.
- This is an opt-in 1228b experiment. The default composer, public Studio, mission, world laws and renderer retain their existing behavior.

The scrambled control rotates the physical description one place while evidence stays with the real seed. Shared fields such as duty remain the same. Hiding history retains the open candidates' partial readings but also removes clues about original slate size. Neither intervention isolates a geometric angle or the pure value of feedback. No rule received a calculated bearing. The strongest evidence here is for choosing a discriminating measurement using correct relationships.

## Audit

[Design](protocol.md) · [Exact planner brief](brief.txt) · [Submitted rules](pilots) · [Native outcomes](worlds.json) · [By request](rows.csv) · [Summary](summary.csv)

Run `node verify.mjs` for native regeneration, complete composition checks, six live receipts and deterministic replay. Run `node replay.mjs` for the summary, `node replay.mjs rows` for individual requests and `node sides.mjs` for the fixed-side calculation. The evaluator caches outcomes, charging each simulated purchase in every replay. The live runner never imports the cache. From the repository root, `node docs/4.0/check.mjs --1228b` includes this study.
