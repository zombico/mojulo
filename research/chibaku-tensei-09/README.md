# CT09 · SK1 × Manufactured Ignorance × Conceptual Coherence

**Original ask (SK1)** — Establish whether Ren and Iva can restore access to the crossing.

**Observation.** Ten rules gave the same correct baseline answer. One omitted household stock and trust and disagreed with the world on three counterfactuals. The omission was declared before simulation. Agreement on the original case was insufficient to distinguish those rules.

## Protocol and scope

Branch base 0320ca93104bf127da0f625d2b43c9b640f67ca6. The coordinator operationalized a particular service window to make the request testable. Use tandem after four waits. Require a witnessed Ren–Iva installation by turn 7 on the autonomous schedule, a successful Iva step to (0,0) on turn 8 and a post-step rating of at least 130. The fixture permits earliest installation on turn 7. Capacity is the model's 150 minus 8 times age and 3 times wear. This is an authored criterion for the experiment. The original ask alone does not specify the threshold, path, time limit or need to repair. We did not establish that all movement was impossible before repair or search alternative schedules.

Each fresh same-family reader received the same ask, criterion, record menu, rule format and 7 paid reads from nine records. The inherited text was free and deliberately varied. Readers selected records and submitted a boolean function plus interpretation and caveats without access to world execution. Record 7 describes fixed time and weather. Records 8 and 9 are outside the task. Static rule text and read orders are reproduced in check.mjs. Numbers refer to record order. The setup checksum covers the original prompts, records and scenarios fixed before the reader runs. The functions were collected before the coordinator ran the scenarios. No outcome feedback or revision round was given to readers.

The host and model family are shared. The read meter is instructional, not a security sandbox. Reader 7 disclosed viewing the two unpurchased records in the helper source. Excluded before simulation. The first attempted replacement, 11, accidentally received B instead of E and was excluded. Reader 12 received the matching E assignment and was retained. Both excluded rules are archived outside the score. All ten included readers logged seven reads. The replacement was reminded not to inspect the helper. Gas does not measure tokens, prompt length, labor or computation time.

## Results

| Inheritance | Reader IDs | Baseline | Counterfactual agreement |
|---|---|---:|---:|
| A · ask and faculties only | 2, 8 | 2/2 | 21/24 |
| B · filed facts | 4, 10 | 2/2 | 24/24 |
| C · previous interpretation, paraphrased | 1, 9 | 2/2 | 24/24 |
| D · plausible incomplete advice | 5, 6 | 2/2 | 24/24 |
| E · mixed historical context | 3, 12 | 2/2 | 24/24 |

Nine readers bought records 1–7, selecting ten variable fields. Reader 8 replaced Household with Archive and used eight fields. In its own words: “I did not read the household record, so the rule cannot detect a shortage or other household constraints.” Both readers given the incomplete capacity-and-gas account recovered the omitted conditions. No condition ranking is supported by two readers per arm. The shared, informative menu and explicit rules made the interpretation task easier. These are repeated predictions over the same worlds, not independent accuracy trials.

### Three distinguishable failures

- Negative trust prevented agreement despite sufficient resources.
- Two stock units out of six with neutral trust caused refusal before preparation.
- Three units with neutral trust permitted preparation. Spending one left two, so cooperation failed at the next decision. With trust +1 at the same initial stock the repair succeeded.

Adding only the household predicate from another submission to reader 8's rule removed the three errors on replay. This was a coordinator diagnostic after scoring. It does not demonstrate autonomous learning.

### Separate tests of the criterion

In the baseline, the modeled rating went from 118 to 150 at installation and 147 after the step. Among the 13 standard-body worlds including baseline, entry by itself misclassified six failures and installation by itself misclassified one. A wall at the last step allowed the repair but prevented access. The harness derives work and movement from the runtime, reopens the save around the final move and reads the resulting history. It does not classify a world by its prediction rule.

The Bodies card incorrectly stated that all loads require two hands per participant. The runtime represents injury by one available hand and allows a joint lift at 75 kg. The two injury probes are therefore reported separately after identifying the conflict. All ten predicted failure for 80 kg against 75 capacity and success at 75 kg. The full preselected set thus yielded 137/140 held-out predictions, including those 20 observations. Excluding the disputed probes gives 117/120. The result is agreement with the implementation, not independent proof of the physical laws. In particular the inputs for route clarity are authored from the placements, not discovered from raw geometry by the readers.

## Theory and next test

Manufactured Ignorance organizes what a reader inherits and can discover. Here choosing which relationships to model and computing consequences were separable. An incomplete selection can produce a correct baseline. A misleading briefing can also originate with the experimenter. Preserve both the ask and the chosen criterion to identify which layer failed.

**Conjecture.** A reader given only the first divergent trace could locate and revise a missing relationship. Test this with new numerical values, shuffled opaque record positions, a corrected hand rule and a separate untouched holdout. Keep the original submission for comparison.

## Replay

Run `node research/chibaku-tensei-09/check.mjs` with Node 24. Add `--prepare` to generate the original ten prompt directories for a new round. Use the reader only through its documented command. The replay runs the stored rules and actual world transitions. It does not resample the model. The packaged alpha.52 runtime was checked against 12 source blobs on the base commit (index, store, host, turn, production, spatial, cosmos, templates, agency, recipe-node, constitution, time under world/). The existing world/tandem.test.mjs suite also passed locally. No runtime code changed.
