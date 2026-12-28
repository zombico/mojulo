# Star Platinum 01–07 · What 1228b can pass on

**Carry the intended consequence, the evidence for it and the conditions under which it needs another look.** Keep the successful recipe available. A fresh author may find another way to preserve the same consequence.

[Play The Survey](README.md) · [1228b consolidation](../../docs/4.0/1228b.md) · [Working thesis for 1228d](../../docs/4.0/1228d.md)

## What survived the seven studies

| Study | Observation | What to carry forward |
| --- | --- | --- |
| [01 · The Laminated Constellation](star-platinum-01/README.md) | In the finite handoff, when a question costs one of six probes, one family question leaves 4.328 expected claims settled. Two questions for the exact duty leave 4.281. | Price the question against the evidence it displaces. Preserve the original ask. |
| [02 · The Uncharted Sky](star-platinum-02/README.md) | With the exact duty, eight planners sketching dependencies recovered 90.9% of the available improvement over random selection. Direct selection scored 5.445 claims against 5.391 with a sketch. | A useful bearing can be implicit. Leave drawing the map optional. |
| [03 · Use a Ruler](star-platinum-03/README.md) | Unnamed stations yielded 48/48 exact squared lengths with the ruler and 47/48 unaided. The raw group chose slightly more useful evidence. | Delegate exact measurement. Keep the choice of what to measure open. |
| [04 · The Navigational Computer](star-platinum-04/README.md) | Seven of eight unguided planners arrived fully. None copied the reference order. | Test arrival, timely progress and route agreement separately. |
| [05 · The Invisible Navigator](star-platinum-05/README.md) | Eight rules improved the pooled result, from 5.016 to 4.861 visits on average, with earlier settlement. Every rule spent more on revision and permission. Suppressing feasibility flags reduced completion to 85.64%. | Make the cost and knowledge behind a bearing explicit. A strong constraint solver provided part of this result. |
| [06 · The Steel Thread](star-platinum-06/README.md) | Across all ordered four-seed cases, early rejection in supplied order resolved 67.06%. The fresh rules averaged 87.10%. A simple physical rule also found every attainable witness on nine-seed cases. | One contradiction can reject a candidate. Confirm both sides before accepting it. Keep a working example distinct from a unique solution. |
| [07 · The Unnamed Navigator](star-platinum-07/README.md) | Four of eight authors met every orientation criterion. All eight preserved every already-working gameplay variant and shipped correctly on all 162 cases. All missed the same nine cheaper edits. | Keep authority, knowledge and attention distinct. The role can be useful without a name. Sometimes a direct write is economical. |

The units change across the series. A probe in 01–05, one half of a comparison in 06 and a command including shipping in 07 have different meanings. The authors are the independent submissions. Replaying a rule on thousands of worlds or orders does not create new authors. No universal token conversion, visual advantage, golden ratio or self-sustaining sequence follows from these figures.

## Where the evidence actually runs

- **Playable mission.** [01's world adapter](star-platinum-01/world.mjs) reaches the post-scan Visit through the real Survey mission. Its target and overlays stay outside the mission. The synthetic claim studies in 01–05 do not steer the game.
- **Authoring comparisons.** [06's instruments](star-platinum-06/instruments.mjs) call the native keeper and Tandem trials. [07's world adapter](star-platinum-07/world.mjs) exposes those outcomes to scoped local edits. [The original composer](../1228a/gauntlet/resonance.mjs) still works in supplied order. The planner remains opt-in.
- **What can be checked after a handoff.** [07's matched traces](star-platinum-07/twins.json) distinguish agents that observed changed circumstances from those that restored a known value immediately. The [one-field repair](star-platinum-07/repair.mjs) is a counterexample found after scoring. Keep it out of a fresh planner's brief.

## A regression check for the Warlords handoff

Run `node research/1228b/check-handoff.mjs` from the repository root on Node 24. The [check](check-handoff.mjs) crosses the [12 original commitments](star-platinum-01/flights.json) with three page budgets and two armour values. It reaches a new checkpoint under each recipe, holds each control schedule fixed and checks that replay does not mutate the Visit. It compares the starting simulation state, recorded trajectories, events and final readings at each page budget.

| Rhino armour | Optional pages tested separately | Cleared, per budget | Ready at clearance, per budget |
| ---: | --- | ---: | ---: |
| 65 | 0, 26, 72 | 12/12 | 9/12 |
| 67 | 0, 26, 72 | 2/12 | 1/12 |

Readiness requires clearance within 756 ticks at 60 Hz, 100 HP, distance at most 6 m, boost at least 0.90, heat at most 0.30 and no lockout. Three pilots were originally asked only to clear. All three did so at 65. At 67, Larch and Aspen cleared, and Aspen alone met the full target. This is a replay of fixed schedules without replanning.

For a compatible port, pass its `{opening, play}` functions to `checkHandoff`. The baseline at 26 pages must agree with the original headless adapter. A visual-only change must preserve the observed gameplay trace. The armour change is a positive control that should alter the result. Keep the original reference if a new commission intentionally changes the rules.

This check invokes no renderer. A browser run, WebGPU performance, legibility of the warning and the player's experience need separate evidence. Run `node docs/4.0/check.mjs --1228b` to include the earlier revision, restoration, Visit, terrain and seven study checks.
