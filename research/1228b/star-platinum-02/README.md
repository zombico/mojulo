# Star Platinum 02 × Concept Encirclement · The Uncharted Sky

**How much of the benefit of a supplied map survives when a planner has to infer it?** With the exact duty named, the eight planners asked to sketch dependencies recovered **90.9% of the gain over random evidence selection**. With just the family named, four recovered **81.1%**. With no orientation the two planners performed around chance. The direct comparison gives little reason to require a written map.

This is a text-only experiment on [01's original handoff](../star-platinum-01/README.md). No images, renderer, new mission or model calls are required to replay the results.

## The measure

The same 12 facts, 24 claims, four duties, 4,096 equally likely worlds and six gas remain. A planner sees fact descriptions, claim titles and possible duties. The rules linking facts to claims stay with [the evaluator](../star-platinum-01/frontier.mjs). A successor with those rules can settle a claim if it is true in every completion of the unseen facts or false in every completion. Score the context by the expected number of claims the successor can settle out of six. The planners never see a truth value or a score.

| Intent | Written map, n | Random six | 01 full rules | 02 written map | Gain recovered | 02 direct |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Any duty | 2 | 2.734 | 3.250 | 2.656 | −15.1% | 2.484 |
| Family | 4 | 2.734 | 4.969 | 4.547 | 81.1% | 4.453 |
| Exact | 8 | 2.734 | 5.656 | 5.391 | 90.9% | 5.445 |

Gain recovered = (committed score − random six) / (01 ceiling − random six). A score of zero on this scale means chance selection. The 01 planners reached the ceiling for each brief. This comparison measures available leverage in the same world. The shuffled order and optional survey differ from 01. Random six is the exact average over 924 sets, and also the expected result of shuffling fact identities on any fixed six-fact plan. We use the six-reading benchmark even for buyers, who spent one of those units elsewhere.

The broad case has only two samples and 0.516 claims of possible gain. Their original six-reading plans averaged 2.758. Buying guidance lowered one to 2.484. Treat the negative fraction cautiously. With the written map, the first refinement added 1.891 settled claims and the second 0.844. Their combined slope exceeds 01's because the starting point was lower. It does not mean these planners surpassed the full-information optimum.

## What did the planners actually recover?

Fourteen fresh agents wrote a tentative list of dependencies for every active claim before locking their evidence order. Across the three precision levels the mean F1 score for predicted links was 0.687, 0.668 and 0.681. Randomly permuting fact identities while preserving each sketch's size would give 0.261, 0.261 and 0.271 on average. A claim's dependency list is the union of all facts capable of changing it. F1 counts matching links twice and divides by proposed plus actual links. It ignores the grouping of alternatives.

Only **21 of 144** individual claim lists were exactly right. Kite and Lake each got zero of six lists exactly right and still picked an optimal six-fact set. Kite chose the anchor, baseline, witness, old law, provenance and dependency to recover history. Lake chose the baseline, dependency, observation, authority, rollback and substitute to sustain a successor. A good decision about what to read can survive specific mistakes about why it helps. The successor still needs the real rules.

### Does requiring the sketch help?

After the first cohort, 14 additional fresh planners received the same briefs and letter permutations, omitting the request to record a map. Each planner was given one brief only. The [paired scores](pairs.csv) compare independent submissions under matched conditions. Written maps won four, tied seven and lost three on committed scores. With six unaided readings on both sides they won three, tied six and lost five. Both groups found five optimal unaided sets apiece. This control tests the instruction to externalize links. It cannot say whether a direct planner formed an internal map.

The exact-duty cases show a useful distinction. All four history planners picked the same six facts in four different orders. The same happened for present action. In contrast, four planners facing all duties chose four different unaided sets. The final set, its order and the correctness of the sketch are separate observables.

## Was a better bearing worth one reading?

Before seeing any survey result, each planner locked a map if requested, an ordered six-fact plan and a binding choice. KEEP executes six readings. BUY spends one gas to learn how many active claims each fact can affect, then selects five readings. After the lock every planner supplied a five-reading plan with that survey. Only the selected branch counts. The other branch is a matched hypothetical and may receive different effort. No planner combines evidence across branches.

| Comparison over 28 submissions | Better | Equal | Worse |
| --- | ---: | ---: | ---: |
| Survey plan versus the first five unaided choices | 15 | 12 | 1 |
| Survey plan versus all six unaided choices | 3 | 0 | 25 |

Four bought guidance. All four would have done better with their original six. Reed, Dune and the direct Frost declined it when their submitted survey plans would have improved their results. Even perfect five-fact selection could beat the unaided plan in only four of 28 cases. This limits how often a one-gas survey could pay at this price.

**Convergence can be misleading.** Within each brief all four survey plans converged on the same set, sometimes in different orders. In revision verification the old law D and the independent witness C both affect two claims. All four chose DEFGH for 4.875. Replacing D with C yields CEFGH for 5.0625. The counts do not express what a fact adds given the other four. The independent witness can settle a challenge alongside the current observation and help revalidate a dependency. The exact computation includes the losses from giving up D.

A candidate Catapult test follows directly. For a proposed set, compare what an additional bearing can resolve with what the next evidence reading can resolve. The experiment measures that comparison after the fact. Learning to predict it without the evaluator is open.

## Reproduce

From this directory on Node 24, use:

```sh
node verify.mjs
node measure.mjs
node measure.mjs --summary
node compare.mjs
node compare.mjs --summary
```

[Map submissions](submissions.json) and [direct submissions](direct.json) retain the displayed labels. [Trial scores](results.csv), [map summary](summary.csv), [paired results](pairs.csv) and [direct summary](direct-summary.csv) use 01's fact identities. The code strings in [sky.mjs](sky.mjs) identify which original letter each displayed A through L means. The same two permutations per brief were used in both cohorts. No individual saw both. R recovers history, V verifies a revision, P permits a present action and S sustains a successor. Groups are RVPS, RV or PS, and R, V, P or S. Results weight underlying duties equally within each precision.

The columns free, prefix, hint and chosen give six unaided readings, the first five, the survey plus five, and the committed score. The net change is surveyChange minus marginal6. The optional bySketch, byCount and byPaidCount checks select facts by frequency in the sketch or true dependencies, averaging ties at the boundary. True counts with six readings are a free-information diagnostic. They are unavailable at the experimental price.

To collect fresh trials, use a new directory per id. The operator runs the following commands, substituting the planner's own values. Share only brief output, then lock output. The second cohort uses direct.mjs and omits MAP. A map has one slash-separated segment per active duty, with six comma-separated sets of displayed letters per segment.

```sh
mkdir -p /tmp/sky02
node sky.mjs /tmp/sky02/iris init iris
node sky.mjs /tmp/sky02/iris brief
node sky.mjs /tmp/sky02/iris lock CHOICE SIX 'MAP'
node sky.mjs /tmp/sky02/iris finish FIVE
# After all 14 trials, use a separate output for each cohort
node collect.mjs /tmp/sky02
node collect.mjs /tmp/direct02 --direct
```

The local CLI rejects repeated locks and submissions. Agents used separate fresh conversations, shared storage and explicit instructions to use only the three trial commands. There is no process security boundary. Gas meters evidence and the optional survey. Fact names, titles, drawing time, model tokens and evaluator compute are outside this budget. The graph is small and authored. Facts and candidate questions were supplied. Neither independent invention of concepts, generalization across models nor an advantage for visual maps was tested. The direct control was added after observing the sketch cohort. These are descriptive results.
