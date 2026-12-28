# Star Platinum 01 × Zawarudo · The Laminated Constellation

**What is the next clarification worth?** In this handoff, spend the first unit of a six-unit budget separating historical work from operational work. Spend the other five on evidence. Asking for the exact duty costs more than it returns at that price. At a price of three, start reading evidence immediately.

These results concern one synthetic model of context planning and a separate check in [The Survey](../README.md). They do not establish a general conversion between intent, tokens and performance. Nothing here changes the mission, Studio or the public CLI.

## Start in concept space

From this directory on Node 24, run these without a renderer or an install.

```sh
node concepts.mjs RV
node planning.mjs
node guide.mjs RVPS 6 1
node verify.mjs
```

The first command prints one actual brief. The second reproduces the [measurement ledger](planning.txt). The third prices questions. Change the last argument to 0, 2 or 3. The final check also replays the mission and needs the 1228b checkout. Run `node docs/4.0/check.mjs --1228b` from the repository root for the branch suite.

### The handoff

A successor might **R**ecover history, **V**erify a revision, **P**ermit a present action or **S**ustain the next successor. All four duties are equally likely. Each has six claims. The same twelve facts support them in different combinations. For instance, a current observation together with site access settles a site check positively. Learning that access is impossible settles it negatively even if the observation remains unread. Both answers count. An unresolved claim earns nothing.

The intention identifies the relevant claims. A path orders six probes. Each action buys a truth value. The consequence is how many claims can be settled with certainty. The Catapult supplies the same public [rules and fact names](concepts.mjs) to every planner. Only the set of possible duties changes. A plan must be chosen before seeing any answers. This isolates advance context selection from adaptive investigation.

Two fresh agents per brief, 14 in all, each received only their card as task evidence, with no parent conversation, prior plan or solver. The prompt requested six ordered letters and prohibited other tools. Cards were read from separate task assignments in a shared workspace. These were instruction boundaries, not separate machines. [Raw orders](plans.json) preserve both submissions even when identical. To repeat, give each fresh planner the output of `node concepts.mjs NODE` for one of RVPS, RV, PS, R, V, P or S. Keep the evaluator outside the brief. The comparison balances duties, so every level has the same prior over work. Two samples per card cannot estimate a model population.

### What changed at six probes

| Intent supplied | Agents | Expected settled claims / 6 | Increment | Pairs with different orders |
| --- | ---: | ---: | ---: | ---: |
| Any duty | 2 | 3.25000 | — | 0/1 |
| Historical or operational family | 4 | 4.96875 | +1.71875 | 2/2 |
| Exact duty | 8 | 5.65625 | +0.68750 | 2/4 |

All 14 selected an optimal final set. A uniformly random six-fact set scores 2.73402 on average. The [evaluator](frontier.mjs) computes each claim in all 4,096 equally likely worlds, groups worlds that agree on purchased facts and counts unanimous claims. It compares all 924 six-probe sets and spans every budget from 0 to 12. The optimum concerns terminal coverage. An agent can miss a better early prefix.

**Independent paths had limits.** Four pairs chose different orders. In RV, DEFCBG settles 2.8125 claims after three probes versus 2.6875 for DECFBG. Both reach 4.9375. Every brief has exactly one terminal optimum. The number of sets reaching at least 95% of the optimum drops from 32 with no signal to 6 or 2 by family and 1 to 4 by exact duty. No evidence here that precision expands the number of viable routes. The 95% band is descriptive.

**Which bit matters.** All balanced first questions convey one bit. At six probes RV versus PS scores 4.96875, RS versus VP scores 4.15625, and RP versus VS scores 3.640625. These are exhaustive comparisons. Only the first partition went to agents. Swapping the first partition's guidance while preserving the real duty drops its performance to 1.0625. This intervention tests whether the map changes what gets read. The underlying world stays fixed.

### When to stop asking

[The guide](guide.mjs) tries every binary split, including uneven splits, and may stop separately on each answer. It prices a clarification in units of probes and prefers taking evidence on ties. The fixed-depth cases below charge for intent out of the same six units.

| Cost per question | No question | Family only | Exact in two questions |
| ---: | ---: | ---: | ---: |
| 0 | 3.250 | 4.969 | **5.656** |
| 1 | 3.250 | **4.328** | 4.281 |
| 2 | 3.250 | **3.625** | 2.438 |
| 3 | **3.250** | 2.719 | 0 |

At cost one, the guide independently chooses RV versus PS and stops on both answers. It proposes BCDEF or HIJKL respectively. The difference from always asking twice is only 0.046875 claims. These prices are counterfactual calculations. The fresh agents always bought six facts. Model reasoning, prompt tokens, the cost of constructing the graph and the enumeration itself are outside this gas ledger.

This is a small exact reference for testing cheaper methods. The facts are independent, the handoff rules are authored and explicit, all claims have equal value and answers are noiseless. The agents choose context. The evaluator supplies perfect deduction afterwards. Thus these numbers measure the opportunity their selection creates, not their ability to infer a missing rule or perform the successor's work. A harder follow-up would withhold the links and charge for recovering them, keeping this graph solely with the evaluator.

## The Survey as a second check

Twelve other fresh agents piloted from one actual post-scan Visit. Each received [the common controls](launch.mjs), one commission, two Zawarudo rehearsals, then a single commitment. The first three arms saw the opening and rehearsal overlays rendered from [the same six readings](map.mjs). The fourth saw numeric telemetry and the identical precise commission. The course never received the map. [The harness](world.mjs) restores the original Visit before every schedule and calls the unmodified [mission](../src/mission.mjs). Each attempt allows up to 16 overlapping intervals, 1,134 ticks at 60 Hz, and ends at clearance or loss. Gas caps match. Actual ticks, image input and reasoning tokens vary.

| Arm | Brief | Cleared | Full target, first rehearsal | Full target, commitment |
| --- | --- | ---: | ---: | ---: |
| A | Clear only, map | 3/3 | 0/3 | 0/3 |
| B | Qualitative readiness, map | 3/3 | 1/3 | 3/3 |
| C | Numeric readiness, map | 3/3 | 3/3 | 3/3 |
| D | Numeric readiness, text | 3/3 | 2/3 | 3/3 |

Full target means clearance within 756 ticks, 100 HP, within 6 m of the site, boost at least 0.90, heat at most 0.30 and no active lockout at clearance. Arm A fulfilled its own commission. Only terminal heat missed the broader test. The additional targets in B are new information. C quantifies them. C and D show a ceiling on final success. No visual advantage established.

Birch drew the first mark 17.24 m away and was back at the site for impact. Oak left the mark at the site and was 17.16 m away for impact. Both met B's intent. All three C pilots let the first mark fall near home and walked away. Precision did not force identical shot timing. Survival of a revision is separate. With armour increased from 65 to 67, just one of nine previously qualifying schedules still met the whole target. With boost speed reduced from 37 to 16, seven did. All nine passed when the scan approach shifted five metres sideways. These were post-run stress tests, without replanning.

[All schedules and measurements](flights.json) include the rehearsals. [Results](results.csv) record three pass bits in order, distances to the scan site at the first mark and impact, motion relative to the 6 m boundary, boost use, lockouts, shots, first shot index, stationary replay HP and three revised worlds. Tick indices start at zero. Elapsed ticks are counts. Verdicts use unrounded values. Run `node replay.mjs` to reproduce the CSV.

For a fresh trial, run `node launch.mjs /tmp/new-pilot init C` with a new directory. Supply only brief.txt and 0.svg to the pilot. Run `node launch.mjs /tmp/new-pilot 'JSON'` with each submitted array in place of JSON. Supply stdout and the next SVG after each rehearsal. D omits images. The study rasterized SVGs to PNG with librsvg for image input. The fourth submission is rejected. Use one operator per folder. This is a local research aid, with no authentication or parallel writer protocol. Automated checks replay the evidence. Human visual judgment remains open.
