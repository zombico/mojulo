# Star Platinum 05 × The Invisible Navigator

**Can a planner beat a calculated course without receiving a single waypoint?** All eight independently submitted rules beat the 04 reference when averaged equally over four duties. Every rule finished every case. They saved 3.08% of visits on average, with most savings coming from history recovery. For two duties every rule used more gas than 04.

## The decision all eight discovered

In the history duty, 04 takes D then A. All eight planners also started at D. Their second stop depended on what D revealed.

| What the computer learned at D | Claims already settled | Next choice | Expected new claims | Why the choice pays |
| --- | ---: | --- | ---: | --- |
| The old law is gone | 3 | C | 1.0 | An independent witness can resolve the remaining history questions. |
| The old law survives | 0 | B | 1.5 | Checking the baseline immediately after D also measures the dependency F. |

A would yield 0.5 in either case. The planners saw opaque station IDs, link rules and updated bearings. The meanings above come from the [world definitions](../star-platinum-01/concepts.mjs). The change in bearing sufficed to recover this fork. Hiding the feasibility signal left **every history journey** unchanged.

Rules 4, 6 and 7 reached both adaptive limits on this duty. They averaged 4.25 visits and 4.229 settled claims per tick. The cheapest guaranteed fixed itinerary takes 4.375 visits on average. The 04 course takes 5.0. These three rules saved visits in 2,560 history worlds and spent extra in none. The two fresh live pilots assigned to history also took opposite sides of this fork, DBCH and DCA.

## What was held constant

The [protocol](protocol.md) fixes the criterion. The four duties, 12 independent fair facts, six claims per duty and consecutive station bonuses come from [04](../star-platinum-04/README.md). Each distinct visit costs one gas, up to six. Every method stops when all answers are determined, including the fixed reference. A negative answer counts. Each of the 4,096 worlds per duty has equal weight.

Progress is the mean number of settled claims after ticks 1 through 6, carrying six forward after early completion. A superior rule must finish every case, match or improve both mean progress and mean gas, and improve at least one strictly. We apply that test to each duty and to the equally weighted pool. A pooled win allows losses in individual worlds.

Eight fresh agents independently received the same [brief](brief.txt) and submitted deterministic [rules](pilots) without seeing any course, hidden formulas, scores or world values. Each rule was fixed before evaluation. The replay uses the same 16,384 duty–world pairs per rule. These are eight submissions, not 131,072 independent planners. Separate contexts and instructions provided the isolation. They shared a filesystem.

| Display or control | Complete | Progress / 6 | Gas / 6 | Superior rules |
| --- | ---: | ---: | ---: | ---: |
| 04 calculated itinerary | 100% | 4.016 | 5.016 | — |
| Eight rules, live bearings | 100% | 4.092 | 4.861 | 8/8 |
| Same rules, readings withheld from display | 100% | 3.923 | 5.252 | 0/8 |
| Same rules, feasibility flags suppressed | 85.64% | 4.078 | 4.831 | 0/8 |
| First feasible station in display order | 100% | 3.320 | 5.445 | — |
| Largest immediate gain among feasible stations | 100% | 4.103 | 4.852 | — |

The live rules spent less gas than 04 in 29.69% of paired journeys and more in 19.53%. Only 13.98% of their decisions had a single feasible move. The simple largest-gain rule beat every submission on mean progress. Three submissions (4, 6, 8) used less gas than that control and even beat the 4.859 mean gas floor for guaranteed fixed routes while exceeding 04's progress. Lower gas on failed journeys earns no efficiency credit.

| Duty | Progress, 04 → live mean | Gas, 04 → live mean | Superior | Complete without flags |
| --- | ---: | ---: | ---: | ---: |
| Recover history | 4.115 → 4.223 | 5.000 → 4.289 | 8/8 | 100% |
| Verify a revision | 4.010 → 4.115 | 4.625 → 4.750 | 0/8 | 75% |
| Permit action | 3.813 → 3.828 | 5.313 → 5.375 | 0/8 | 75.78% |
| Sustain a successor | 4.125 → 4.203 | 5.125 → 5.031 | 8/8 | 91.80% |

## What the navigator calculates

The [computer](computer.mjs) sees only purchased readings when building its display. A claim remains open when two worlds compatible with those readings disagree. For these positive formulas, the all-false and all-true completions of missing bits suffice to check that condition. The verifier independently groups compatible worlds to recheck the result.

For each next station the six components of the bearing give the probability that each open claim becomes settled. The display also supplies their sum, the angle to the open-claim vector, available links and a feasibility flag. Each flag answers a strong question. **For every possible reading at this station, does some continuation still guarantee arrival within the remaining gas?** The recursion allows the next choice to depend on the reading. No continuation, cost-to-go or ranking is transmitted. Choosing an unmarked move remains legal.

The frozen control updates the visited prefix, uses 04's unconditional probabilities and marks moves that permit a guaranteed fixed suffix. The flags-off control gives every move the same true flag while retaining live probabilities. These replays test the submitted rules under changed signals. They do not measure how agents would redesign their rules under a new brief.

We enumerated 60,480 fixed itineraries per duty. A separate dynamic program uses complete observation histories to optimize guaranteed adaptive progress and gas independently. Its pooled bounds are 4.112 progress and 4.602 gas. Different strategies can attain the two bounds. The extra information in a refreshed display changes what is achievable relative to 04. The contribution of angle alone remains untested.

## Eight direct journeys

A second group of eight fresh agents chose binding moves one at a time from a text panel. Each duty used one predetermined world and its bitwise complement. All eight finished. Five improved, two tied and one lost against the matched reference. Together they used 35 visits against 39. This small check tests direct use of the display. It does not estimate a population win rate.

In revision world 2121, pilot 506 took G → H → D. The G → H pair also measured F. Negative H and F readings settled five claims by tick two. Only the contrast of old and new law remained. The reference took G → C → H → I → D. In the complementary world 1974, pilot 502 took five visits while 04 finished in four.

## Consequence for Catapult

Keep the destination stable. Recompute which uncertainties a visit can settle from the evidence actually acquired. Where a missed obligation would strand the successor, expose whether a guaranteed finish remains. Retain the fixed course as a cost benchmark for duties where faster early progress can delay completion.

The instrument performs exact search in a small known world. Equal gas measures evidence acquisition only. Computation, context and model tokens are unpriced. The test establishes a benefit from feedback in this model. It leaves open how cheaply the same constraint can be estimated in larger worlds. This study changes no runtime or visual assets.

## Replay

From this directory on Node 24, run `node verify.mjs` for the checks, `node replay.mjs` for pooled results and `node visits.mjs` for the direct comparisons. Use `node replay.mjs rows`, `node replay.mjs routes` or `node replay.mjs bounds` for the other tables.

To operate a fresh panel, run the following commands in order. Each letter commits one choice in the temporary directory. Choose another trial ID from 501 through 508 to make your own decisions.

```sh
trial=$(mktemp -d)
node live.mjs "$trial" 506
node live.mjs "$trial" 506 G
node live.mjs "$trial" 506 H
node live.mjs "$trial" 506 D
```

[Aggregate results](pooled.csv) · [By duty](rows.csv) · [Path frequencies](routes.csv) · [Bounds](bounds.csv) · [Live decisions](visits.json) · [Live comparisons](visits.csv)
