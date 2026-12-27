# CHIBAKU TENSEI 16 × Reverse Cessation × Manufactured Ignorance

**Six of ten runs independently reached the same minimum.** All six allowed deletion. One additional run preserved exact behavior with two redundant clauses. A subsequent site edit broke every rule in the catalog.

## Commission

Predict whether Ren and Iva will complete a witnessed joint installation on turn 7 in Willowmere. A solo installation, a late installation and a failed installation are different events that all miss this target. The engine executes seven waits from the tandem template. Readers choose conjunctions from 13 clauses. All see the same definitions. The cheapest exact conjunction wins, measured by number of clauses.

| Method | Binding sets in run order | Feedback gas | Misses on 21 calibration cases | Misses on 88 withheld cases | Exact minimum |
|---|---|---|---|---|---|
| A · Direct | BCDEGHJ, CEGJKM | 1, 1 | 2, 2 | 0, 12 | 0/2 |
| B · Add only | BCDEFGHJ, BCDEFGHJM | 5, 5 | 2, 0 | 0, 0 | 0/2 |
| C · Remove only | BCDEGJM, BCDEGJM | 4, 4 | 0, 0 | 0, 0 | 2/2 |
| D · Revise both ways | BCDEGJM, BCDEGJM | 5, 4 | 0, 0 | 0, 0 | 2/2 |
| E · Revise across re-entry | BCDEGJM, BCDEGJM | 4, 5 | 0, 0 | 0, 0 | 2/2 |

Five observation gas allowed per run, 38/50 spent. Each submission bought an aggregate miss count plus the first false positive and false negative if present. A commits once by design. B pays for the empty baseline. C pays for the full baseline, which already works. D and E can replace clauses. E changes readers after two observations. Each successor inherited the two feedback records and a fixed clause C, chosen by both predecessors from evidence that still allowed a competing gas threshold. One E run used only two of its three remaining observations. Tokens, prior training, clause complexity and the expense of supplying the catalog are outside this accounting.

## Exhaustive certificate

All 8,192 subsets were scored. Exactly 64 worked on all 109 settings. Each contains BCDEGJM, so all six optional clauses may be independently dropped. The 21 calibration cases alone already single out the same shortest set. The withheld grid covers numeric shifts and interactions but misses some calibration faults, particularly the distinction between four and six spare gas for light kits.

| Clause | Retained condition | Errors after removing this clause alone |
|---|---|---:|
| B | Starting stock at least two | 7 |
| C | At least three labor gas above reserve | 14 |
| D | Nonnegative trust | 7 |
| E | Mass within combined lift | 6 |
| G | Ren off Watch | 3 |
| J | Positive trust or at least half capacity left after using one stock | 9 |
| M | Mass above 50 kg or less than four spare gas | 3 |

M matters because the target specifies cooperation. In the observed light-kit cases, sufficient gas lets Ren pursue solo work. The joint outcome disappears. Treat this as a tested boundary in the sample. The catalog was adjusted during pilot work to represent the light-kit exception, then frozen before readers began. The researcher used the grid to check representability. The withheld cases were unseen by readers and are not an independent validation of catalog design.

## What survived re-entry

Both addition-only readers named the seven-clause solution or its necessary edits in their explanations after spending their gas. Their executable submissions still carried the earlier commitments. Method constraints differ, so these results do not establish an intrinsic reasoning deficit or a causal advantage for a particular contemplative method.

An additional five fresh readers each received one distinct final rule as bare clauses and 12 input records. No scores or method labels accompanied them. All 60 responses reproduced the inherited predicates. Only 54 agreed with the runtime. The minimum and the exact nine-clause rule each scored 12/12. This post hoc check measures execution of an inheritance, not independent rediscovery. Its cases intentionally stress the observed mistakes.

## Where the certificate ends

With the base input fixed, a wall inserted at the approach after bracing prevented installation. A further fresh reader saw that pair and proposed checking clearance. The following post hoc controls varied the wall position and binding time. These are outside the original gas budget and scoring grid.

| Garden edit | After turn 5 | After turn 6 |
|---|---|---|
| Wall in approach | No installation through 8 | No installation through 8 |
| Wall offset by 3 | Install on 7 | Brace again on 7, install on 8 |

With no edit, installation occurs on 7. The distant wall leaves the approach open. The runtime checks the prior brace against the current site digest in [teamPlan](../../world/spatial.mjs). A later recipe edit invalidates that continuity. Moving the wall is a timing and placement control, not a detour test. Whether the invalidation is necessary for a distant change remains open.

## Conceptual Register

The smallest tested rule inherited an implicit condition from the environment. The site remained stable during the lift. An omitted condition can be supplied by the world until an intervention removes it. A useful successor needs a way to recognize when the evidence supporting a rule no longer applies.

**Next experiment.** Hold the seven clauses fixed. Compare unchanged sites, distant edits, obstructed grips, changed loads and edits reversed before the lift. Ask fresh readers which established relationships need rechecking. Compare their predictions to full replay and separately check whether re-bracing changes physical feasibility or simply follows the runtime's invalidation policy.

## Replay

Run `node research/chibaku-tensei-16/check.mjs --detail` with Node 24. The [script](check.mjs) checks the design prefix, regenerates outcomes, enumerates subsets, replays the binding submissions and reports transfer and timing controls. Use `--prepare` for fresh exercise directories. For E, replace the method line after the second submission with the saved relay brief and first two feedback records before resuming with a fresh reader. New readers may choose a different clause to retain. Replay does not reproduce model sampling.

Ten trajectories used twelve independent same-model contexts including the two handoffs, plus five transfer readers and one extension reader. Isolation was by separate directories and instruction. The study evaluates rule selection for an existing runtime. It does not infer a minimum prompt, alter model weights, generate the cooperation mechanism or establish a universal law.
