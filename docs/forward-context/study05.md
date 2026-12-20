# Study 05 · Does the execution topology change what M1 can do?

**Yes, under a budget.** Grouping by first operation solved every feasible case and ordering at an allowance of 19 submitted actions per run. Linear breadth-first search needed 33 to reach the same coverage. Two of the grouped solutions took one extra action. With enough work every policy reached every feasible goal.

The supplied SATI2 implementation selected experts, distributed work and synthesized the results. Its fan-out and consolidation inspired the scatter policy here. The other policies implement proposed alternatives. There are no model calls, new instructions, learned weights or additional sensors.

## Matched experiment

The twelve [Study 04](study04.md) starting states, two-hop discovery, transaction grammar, acceptance predicates and independent examiner are unchanged. Each print case has three available actions and each shelter case six. We test every permutation of three and six cyclic rotations of six. Each candidate appears first equally often. Of 72 case/order pairs, 60 are feasible. The other 12 are two unachievable targets repeated six times. Each cell below counts successes among 60. These are repeated measures on ten solvable physical setups.

| Policy | 12 previews | 24 submitted actions | 5 rounds | Full search | Shortest at full | Full previews | Full rounds |
|---|---:|---:|---:|---:|---:|---:|---:|
| Linear | 54 | 54 | 39 | 60 | 60 | 439 | 439 |
| Parallel | 54 | 54 | 60 | 60 | 60 | 507 | 173 |
| Scatter and converge | 54 | 54 | 60 | 60 | 60 | 507 | 209 |
| Hierarchy | 60 | 60 | 60 | 60 | 58 | 476 | 244 |
| Recursive | 49 | 49 | 41 | 60 | 44 | 494 | 494 |
| Speculative | 54 | 54 | 60 | 60 | 60 | 2,247 | 749 |
| Adaptive | 54 | 54 | 54 | 60 | 60 | 472 | 303 |

Work and rounds include the impossible cases. Every proposed winner passed independent verification. An empty result can mean exhaustion or a budget stop. No schedule receives the M0 answer key.

### What changed

- **Linear** previews one plan at a time in breadth-first order.
- **Parallel** keeps that order and previews up to three peers at the same depth together.
- **Scatter** assigns one branch per first action and takes at most one pending plan per branch per round, up to three. Each round ends in a common reduction.
- **Hierarchy** uses the same selection rule but groups first actions by operation (boot or pour, move or rain). This reserves a turn for the less frequent operation.
- **Recursive** searches descendants first using a stack, one plan at a time.
- **Speculative** independently tests whole counterfactual sequences in breadth-first batches of three without waiting to prune rejected prefixes. All policies use isolated previews. This variant specifically measures the cost of skipping pruning.
- **Adaptive** starts with one slot, adds a slot after a batch containing an accepted transaction and falls back to one if the whole batch was rejected. The ceiling is three.

Within a round the controller dispatches before seeing any results. Consolidation picks the shortest goal-satisfying plan in that batch, breaking ties in dispatch order. A returned result ends the search. All previews start from the same state and can contain at most three distinct choices. The driver reads the same observation fields, uses the same success test and generates the same allowable sequences. Topology changes when those sequences are requested and which prefixes are expanded.

### Mechanism and controls

A dry stone transfer needs a pour, a source contact and a stone contact. With stone contact, source contact, pour in that starting order, linear search finds the plan on preview 15. Grouping gives the pour its own slot and finds the plan on preview 10. When water was already available, two orderings across the two rows led the grouped planner to pour unnecessarily before it discovered the shorter two-contact plan.

For the control, rotate the singleton group over every choice while preserving the group sizes. Only scheduler labels change. The mean across balanced assignments was 54/60 at 24 actions, versus 60/60 for operation labels. Three-choice assignments are repeated twice for equal weighting. This isolates a useful ordering bias for these two tasks. The physical rules have a particularly important singleton in both menus. An advantage on larger or differently balanced tasks remains untested.

The action sweep from 1 through 36 is exploratory. At 19 actions linear scored 50/60 and hierarchy 60/60. Those thresholds measure the worst case in this set. At full coverage linear used fewer total action submissions, 697 versus 740. Parallel used 801. The best policy depends on whether the constraint is a deadline, a per-episode cap, aggregate work or plan length.

### Measurement and reproduction

M0 evaluates 1,026 distinct state/sequence pairs with the pinned simulator and restores the scratch world. The examiner reruns successful proposals in fresh worlds and checks the results including a later shelter sample. M1 only sees requested replies. The cache preserves the full charge on every dispatch. A round assumes equal-duration concurrent lanes and a barrier, with no communication cost. These counts do not measure hardware latency. A preview is one transaction. Submitted actions count all requested primitives, even when a transaction fails early. The final batch may only dispatch its affordable prefix. Discovery, final checks and setup are outside the search costs.

Seven policies × four regimes × 72 matched pairs give 2,016 primary episodes. The group control and 36-point sweep are separate diagnostics. Reproduction uses Node 24.24.0 and the same archived [Mandala.html](https://github.com/zombico/mojulo/blob/fc991e028cd77e44eb8d228dbf2994006895d4b4/docs/cosmos-composition/mandala/Mandala.html) as Study 03. From this directory use a fresh log path.

```sh
world=/path/to/Mandala.html
node --test topology05.test.mjs
mkdir -p out
TABLES=out node run05.mjs "$world" --record out/log.json > out/summary.json
diff -u study05.json out/summary.json
diff -u study05-curve.csv out/curve.csv
node run05.mjs "$world" --replay out/log.json
```

The log records the response tables, winning grades, per-round paths, sweep and summary. Order and winner digits in episodes.csv index the choices array for that task, starting at zero. Read these columns as strings to preserve leading zeros. The full run allows 156 rounds and previews. The five-round run allows up to 15 previews. The 12-preview run permits 12 rounds. The 24-action run uses the full limits with an additional primitive submission cap.
