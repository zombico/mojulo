# 0101 × 09 · The World That Takes Shape

[Consolidation](../../../docs/4.0/0101.md) · [Six requests](requests.txt) · [Results and route](results.json)

Can a gameplay intention determine a change to a GeoCube before graphics? Start with the released Gothic Night crypt. A courier must steal the relic and return to the stair unseen in 24 turns. Keep the guard watching four points along the gallery. Keep the tomb keeper on their circuit. Protect the west chamber and its entrance. Preserve every arena law the original passed.

**A conditional success.** The search adds a 7 × 8 m passage from the stair to the east chamber. Its chamber door sits one metre east of the kit's rounded centre. The existing gallery door into that chamber moves one metre north. All five original rooms keep their dimensions and positions. The crypt keeps its outer bounding box but gains 56 m² of floor. Neither actor changes course. The best route takes the relic on step 37 and reaches home on step 70 of 72. Recentring the new door or undoing the old door shift still permits the pickup. Either change loses the return.

## What the six calls established

Each call starts with the same expanded seed. Each row includes the unchanged proposal. Counts overlap across rows. Admissible means the protected room and native law tests passed. Pickup includes successful returns.

| Call | Permitted edits and reading | Proposed | Admissible | Pickup | Home |
| --- | --- | ---: | ---: | ---: | ---: |
| 1 | Existing shell, full openings | 9 | 5 | 0 | 0 |
| 2 | Add a passage, native 3 m grid | 303 | 99 | 7 | 0 |
| 3 | Same edits, 1 m grid, one edge per door | 303 | 99 | 25 | 7 |
| 4 | Same edits, 1 m grid, full 2 m openings | 303 | 99 | 12 | 0 |
| 5 | Also allow one existing door shift, full openings | 1,767 | 361 | 105 | 5 |
| 6 | Same options, guard starts at the opposite end | 1,767 | 361 | 0 | 0 |

**The trap in call 3.** The released arena reader reduces a door to one grid edge. At 1 m it silently halves the width of this kit's openings unless the caller compensates. The cheapest apparent winner added 48 m². Replay with the specified openings exposes the courier at step 21 in cell (16, 8) to the guard at (10, 13). All seven apparent wins disappear. The 3 m and 1 m readings also differ in when the player can change direction. Only calls 3 and 4 isolate the width effect.

**The cost of discernment.** In call 5 the protected chamber excludes 851 patches and the old laws exclude 555 more. Removing cells visible throughout the patrol disconnects 97 of the remaining 361 plans. That saves 97 timed searches, leaving 264. The guard visibility calculation, proposal generation, building reads and law checks still cost CPU. The [second solver](reference.mjs) plays all 361, including those 97. Both find the same number of pickups and wins and the same minimum. No elapsed-time saving follows from these counts.

## When the encounter begins

The replay tests all 361 admissible layouts at six guard starts with the keeper fixed. At the south end the guard sees the stair at time zero in every layout. Starting at the north end produces the five wins. Each other start allows 105 pickups and zero returns. No plan wins at two different guard starts. On the selected plan all four keeper starts give the same result for each guard start. A precise encounter cue is part of this solution. A free-entry game would need a different requirement.

## What is doing the work

- [Source](geo.mjs) loads the pinned [3.3.0 release](https://github.com/zombico/mojulo/tree/33bfcca60649096c29784ab57d3e294a92470556). It runs the crypt program, stage planner, arena reader, map index, sight predicate and laws. Work on the expanded stage for seed 1. The shared Gothic Night kit stays untouched. The old laws use 3 m constants, so check them only on the native map. The same twelve of fourteen pass before and after. Loops and spawns remain outstanding. At 1 m the full-width mode opens the second edge of each 2 m door. The audit checks every walking edge against room rectangles and door intervals.
- [Edit options](edits.mjs) are authored. Rank by tier, new area, total door displacement, then completion time. Break ties in generation order. Tiers allow keeping the plan, sliding one entrance, opening a shared wall, joining two rooms with a rectangle, or pairing that join with one slide at a served room. Try integral sides from 4 through 9 m, integral positions inside the original bounds, no overlap, at least 4 m of shared wall and door centres at least 2 m from the ends. New passage doors can move along their walls. The west chamber and all its links are fixed. Minimum is relative to this finite set.
- [The search](shape.mjs) uses the same [24-turn limit](../07/recover.mjs) for each attempt. The [wheel](wheel.mjs) moves all actors together. Each turn covers 3 m or the equivalent wait. A fine turn allows three 1 m actions. The guard sees in every direction within 9 m subject to walls. Sight at any sample loses. Actors cannot share a cell or exchange places on one step. Search keeps one path per time, cell and possession state. The reported moves use compass initials and dots for waiting, starting at the stair. These are point bodies at discrete samples in an undressed single storey. Continuous sight, body clearance, player comfort and a dressed scene remain untested.
- [Verification](check.mjs) checks source files against Git, plays admissible candidates without the visibility shortcut, replays both proposed winning routes and repeats the selected plan after JSON round-trip. The independent time solver uses a different patrol calculation and tracks both possession states as bits. It shares the released sight predicate, candidate set and map with the search. The results include the exact patch, phase sweep and counterexamples.
- [The research CLI](visit.mjs) processes six scripted requests in one process and charges a request before interpreting it. Exploratory iterations, the independent replay and negative tests are outside that measured visit. The request limit and simulated travel are fixed. CPU search effort varies. The intended roles, constraints and allowed edits were supplied during development. Execution uses zero model tokens and no GPU, render or game export. The experiment leaves the installed tools unchanged.

## Reproduce

Use Node 24 from the repository root with control dependencies installed and the release object available locally.

```sh
set -eu
d=research/0101/09
work=$(mktemp -d)
git archive 33bfcca60649096c29784ab57d3e294a92470556 control/lib control/package.json | tar xf - -C "$work"
ln -s "$PWD/control/node_modules" "$work/control/node_modules"
node "$d/visit.mjs" "$work/control" "$work/visit" < "$d/requests.txt"
node "$d/check.mjs" "$work/control" "$work/visit" > "$work/replay.json"
cmp "$d/results.json" "$work/replay.json"
```
