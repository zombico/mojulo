# 0101 × 08 · The Gravity of Creation

[Consolidation](../../../docs/4.0/0101.md) · [Six questions](briefs.json) · [Replay results](results.json) · [CPU measurements](timing.json)

**When can we settle a design question before building its visible world?** Give the compiler a seed, the intended outcome and 24 decisions. Require it to preserve each possible ending, its timing, and which actions can still lead to a win. Check every reachable decision against the reference. Stop there for a conceptual question. No game export, browser, rendering or inference in play.

## A one-space change

The causeway is an unobstructed line numbered 0 through 17. Movement costs one turn per space. An outward move at the boundary spends a turn in place. A coin at the starting position is collected on arrival. The coins are at 0, 4, 11 and 17. An exit at 17 and a four-coin victory are separate commissions.

| Call | Question | Result at 24 turns |
| --- | --- | --- |
| 1 | Cross 18 spans under the watch from [07](../07/README.md) | Hide or dash first. 29 time and position pairs need more information to choose. |
| 2 | Fire 18 layers with the same episode rule | Flame first. 36 time and progress pairs need more information. |
| 3 | Reach the exit from 7 | Either first move can work. The shortest path takes ten turns. |
| 4 | Gather every coin from 7 | Only left works. Seven left, then seventeen right uses every turn. |
| 5 | Move the start to 8 | At least 25 turns. The spatial check stops the authoring pass before state expansion. |
| 6 | Find a smallest change to the starting position alone | Of 18 allowed starts, 7 is the unique nearest feasible one. The repaired graph matches call 4. |

The two 07 checks at 18 reuse the local game logic, including a new firing target above the prior 12 and 15. The causeway uses a new model. Its audit invokes the original 3.3.0 mechanic composer, zones, reactions, pickup state and watches. The movement rule, map and turn cutoff are supplied here. The reference is the gameplay slice under study. No whole-level 3D equivalence is implied.

## How the Cube gathers what matters

1. **Intention.** [Rank](select.mjs) the short names and use descriptions of all 63 mechanics in the released inventory. Rare matching words count more. Require at least two hits and a lead over the runner-up. The chosen cards plus a named seed select a supported binding. The crossing uses reach-exit and unseen. The kiln requests win-when with prior episode inheritance. The causeway uses reach-exit alone or coins with win-when. Missing or unsupported combinations fail closed.
2. **Mandala.** The [spatial model](worlds.mjs) asks which relationships follow from the layout. Visiting both ends of the coin interval necessarily visits every interior coin. The minimum distance is its width plus the distance to the nearer end. Test the two orders against the budget. For each feasible order, remember whether the first end has been visited. This projection is an authored theorem for an empty line with mandatory pickups. A shortcut, branching path, optional pickup or partial score changes the question.
3. **CCA.** A [cell](cca.mjs) here is a turn and location, or turn and progress. Within a cell, preserve separate histories if either action leads to a different future. Process children first. Terminal labels distinguish losing, overheating, running out of time and winning. An open state can be merged with another there only if both ordered child identifiers agree. This preserves future endings by induction over remaining turns. Each resulting row takes two 16-bit links, one ending byte and one action mask byte. Those six bytes exclude build memory, labels, inputs, maps and verification.
4. **Discernment.** [Search](discern.mjs) for the smallest subset of supplied fields distinguishing all pairs with different winning moves. Repeat for pairs with different complete futures. Minimum here means fewest fields among the supplied candidates. Several subsets can tie. The full bridge and kiln graphs are explored before reducing them. Only the causeway also has a pre-expansion reduction.
5. **Check.** [Walk the reference and compact graph together](reference.mjs) under both inputs, comparing the precise outcome and all actions that still permit a win. The [checks](check.mjs) separately exercise all 18 starting positions, a shorter course where either ordering can work, unsupported bindings, incorrect reductions and an observation that invalidates the projection.

## What can be omitted depends on the question

At start 7 the only additional field needed across the causeway for victory was whether the coin at 0 had been taken. At start 10 the necessary coin switched to 17. Both conclusions agreed with a separate search over the count and all four pickup flags. Starts 8 and 9 are unwinnable under these rules. Across the 18 starts the projected model agreed with the released event logic on 22,540 action edges, including branches where the player had already lost every route to victory. The same cases overlap the six-call checks and are counted once in this sweep.

Now ask for the current score. From 7, left-left-left-right and left-right-left-left both reach space 5 on turn 4. Neither has visited an endpoint. One has a coin and the other has none. The compressed victory representation gives the same state to both. It cannot answer the score question. That counterexample belongs with the projection.

| Model | States explored for this call | Distinct continuations | Array bytes |
| --- | ---: | ---: | ---: |
| Bridge | 1,562 | 540 | 3,240 |
| Kiln | 4,519 | 2,879 | 17,274 |
| Exit | 269 | 269 | 1,614 |
| Four coins at 7 | 406 | 314 | 1,884 |

The initial bridge count includes output flags from the preceding move. Phase 07 counted 1,145 by dropping those flags up front. The difference in counts reflects the state key. The four-coin reference tracks all pickups and has 790 states at 7. The spatial projection removes work before the graph is built.

## What it cost

[Paired batches](cost.mjs) used six warmups and 21 measured batches per method, rotating order. Each batch covers all 18 starts on the same CPU. Times include model selection within the batch, expansion, grouping, field search and solving. They exclude module startup, card lookup, CLI transport and independent validation.

| Causeway solver | States across 18 starts | Median batch |
| --- | ---: | ---: |
| All four pickup flags | 12,439 | 52.994 ms |
| Keep feasible endpoint orders | 7,182 | 19.718 ms |
| Also skip the two impossible starts | 6,588 | 20.072 ms |

The smaller representation saved about 42% of explored states and 63% of median batch time here. Skipping two additional starts did not show an additional timing benefit. There was substantial host variation. These are two CPU models of one experiment. No comparison to rendering time, game frame rate or end-to-end generation is warranted.

## Limits and next gate

Six scripted local research CLI calls in separate processes used one ledger. Each scenario has a 24-decision ceiling. Development, independent audits and timing runs were separate. No resident turns or game gas were consumed. There was no visitor trial or change to installed tools. The phrasing is deliberately bounded. Of eight additional exploratory phrases, four selected the expected card and four asked for clarification, including “collect every coin”. General language understanding, automatic invention of spatial laws and suitability for other level geometries remain open.

Use a counterexample to decide when to widen the model. Inspect form only when the remaining uncertainty concerns perception, timing cues, feel or physical performance. A computed winning action gives no evidence that a player can recognize it.

## Reproduce from the repository root

Use Node 24, Git with the 3.3 release object, and the control dependencies. Use a new temporary directory. No graphical host is required.

```sh
set -eu
d=research/0101/08
work=$(mktemp -d)
git archive 33bfcca60649096c29784ab57d3e294a92470556 control/lib control/package.json | tar xf - -C "$work"
ln -s "$PWD/control/node_modules" "$work/control/node_modules"
sh "$d/run.sh" "$work/control" "$work/visit"
node "$d/check.mjs" "$work/control" "$work/visit" > "$work/replay.json"
cmp "$d/results.json" "$work/replay.json"
node "$d/cost.mjs"
```
