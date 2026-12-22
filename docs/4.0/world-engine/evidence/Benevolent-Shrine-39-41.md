# Benevolent Shrine 39–41 · When to stop searching

**Decision** — Keep one Stand per world. Give its interrupt controller three distinct responses to a failed search. Fetch more evidence when authorized, defer when the budget runs out, and report infeasibility only with a proof or an exhaustive check.

The Bellwater prototype integrates the existing resident Stand and SQLite experience directory with adaptive paging, a geometry check and a discoverable command interface. The host retained publication authority throughout. This is a local research build.

## 39 · Adaptive memory paging

We replayed Shrine 38's 64 weather conditions and added 96 seeded conditions. Each condition carried three objectives, so the decisions within each group share geometry. Every direction must intercept at least 94 of 117 simulated rain paths. Alternatives are 256 screens made from twelve slots.

The first eight candidates match the old nearest-cell directory and the original decisions exactly. The extended index interleaves candidates ranked by weakest historical bearing, a seeded shuffle and historical objective score. It skips duplicates. When a page has no qualifying option, the controller doubles the cumulative allowance from 8 to 16, 32 and finally 64. It stops at the first qualifying page and chooses its highest-scoring feasible candidate.

| Policy | Original recommendations / 192 | Original checks | New recommendations / 288 | New checks | Best feasible score on new cases / 240 |
|---|---:|---:|---:|---:|---:|
| Fixed 8 | 156 | 1,536 | 208 | 2,304 | 181 |
| Fixed 16 | 171 | 3,072 | 240 | 4,608 | 189 |
| Fixed 64 | 171 | 12,288 | 240 | 18,432 | 218 |
| Cost-matched allocation | 171 | 2,832 | 240 | 5,248 | 189 |
| Adaptive | 171 | 2,832 | 240 | 5,248 | 182 |
| Adaptive with geometry check | 171 | 1,656 | 240 | 2,560 | 182 |
| Exhaustive | 171 | 49,152 | 240 | 73,728 | 240 |

The matched allocation spreads the adaptive total evenly, assigning spare checks by seeded shuffle. The original set gets 14 or 15 per decision, the new set 18 or 19. It uses the same candidate order and knows the final total after the run. All policies respect the same minimum. Best-score counts include ties. The geometry check adds separate work detailed below.

All 15 previously missed feasible decisions and 32 new misses were recovered at 16. The 69 decisions still unresolved after 16 had no feasible catalog entry. Plain adaptive paging spent 48 more checks on each. On the new set, fixed 16 was cheaper and matched the optimal score seven more times. If optimality matters, stopping at the first feasible page is a weak policy.

## 40 · World interrupt controller

A page with no viable result triggered a second experiment. For each direction, take the union of all rain paths intercepted by the base frame and each individual fin and plank at every slot. This deliberately allows mutually exclusive components to coexist in the calculation. Every realizable screen blocks a subset of those paths. If even the union covers fewer than 94 paths on one bearing, the entire screen family fails the floor. The converse does not follow.

The resolver checks that upper bound after eight unsuccessful candidates. A conclusive result stops the search. Otherwise paging continues. We tested this refinement after seeing the first paging results, on the same two sets. The catalog oracle confirmed every infeasibility decision, with 21 in the replay and 48 in the new set. These are 23 weather conditions with three objectives each. No feasible case was rejected.

The check used 25 component inputs per queried weather condition. It was requested under 22 original and 48 new weather conditions, or 550 and 1,200 component inputs with reuse across objectives. The benchmark precomputed mask data, weather bounds and all screen outcomes. The reported checks count logical candidate probes. They exclude directory construction, metadata, bound generation and runtime overhead. This is no wall-clock speed claim. A different physics model with interactions between components would need a new proof.

| Condition | Controller action |
|---|---|
| Duplicate request on the same revision | Suppress repeated review |
| Ambiguous list of objectives | ASK_WIELDER |
| Missing named objective | NEED_CAPABILITY |
| Changed weather | Expire the current binding and update the local revision |
| Unsupported geometry epoch | Refuse stale measurements |
| No qualifying candidate on this page | Check geometry if available, then expand within the allowance |
| Cap reached without proof | INSUFFICIENT_EVIDENCE |
| Conclusive upper bound or exhaustive failure | INFEASIBLE |
| Verified qualifying candidate | RECOMMEND and return to sleep |

The tests cover stale bindings, excessive budgets, invalid extension weights, duplicate suppression, a solvable miss at a cap of eight and successful reissue at sixteen. The controller routes explicit conditions. It does not infer semantic conflict from prose or launch an AI service by itself. One host process runs the local subscription, resolver and reducer functions. Distributed INDRA or Bifrost services were outside this test.

## 41 · Cold boot

Two fresh same-model sessions with no parent history accessed the same Bellwater database through one command. They received a commission and an entry point. The command advertises its own catalog and extension mechanism. Access limits were by instruction, without a security sandbox. The world seed points into a preinstalled runtime with fixture data and a default screen.

The first operator tried a natural-language review, received a missing-capability response and inspected existing behaviors. It installed harbourwatch with weights of 30% on weakest-bearing shelter, 35% on sightlines and 35% on open speech paths. The second operator received a changed condition and no ability name. It discovered and used harbourwatch without installing anything.

| Observation | First operator | Successor |
|---|---:|---:|
| Screen code | 000000010101 | 000000010101 |
| Rain interceptions out of 117 | 117, 117, 117 | 117, 117, 104 |
| Clear sightlines | 1,320 / 1,320 | 1,320 / 1,320 |
| Open speech paths | 222 / 234 | 222 / 234 |
| Candidates checked for harbourwatch | 8 | 8 |

Both recommended the existing screen. A separate machine replay found that the inherited ability and the built-in listen objective chose different screens in 6 of 96 conditions. This confirms a behavioral difference. It does not establish better judgment. Speech paths are geometric proxies. The extension is a persisted scoring rule over existing instruments, and the original interpreter instruction set stayed unchanged.

The live agents used the original controller without the later geometry option. The final code replays their 16 recorded calls in clean processes and compares every receipt. No creative edits were published. The principal result is that a new operator could discover and reuse a prior operator's work through the machine.

## Scope

The architecture has been tested in one pavilion under deterministic simulations. An unresolved question is whether a new dependency can be discovered when there is no predeclared routing rule. A useful next test would introduce an instrument change that invalidates a cached bound, then require the Stand to discover which evidence needs refreshing.
