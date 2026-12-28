# Star Platinum 03 × The Stars Without Names × Use a Ruler

A successor needs to know which six observations to buy. Can a planner recognize useful evidence without an inventory of concepts? Does an exact instrument change the choice or the reliability of the record?

**In this workshop, the unnamed planners recovered 79.4% of the available selection gain with the ruler and 85.8% with raw scales.** Both groups correctly classified every measured contact. One raw measurement was numerically wrong, which mattered when we revised the tolerance. The clearest recurring loss came from overlooking a causal link.

## Four inheritances

Each arm had eight independent planners, one per duty and layout. There were 32 fresh conversations and 192 purchases. Each planner knew one exact duty and six claim titles. All saw the same field notes and contact laws within a matched case. Only A received the rule formulas. A and B received the station-to-concept index. A, B and C received the headless ruler's output. D saw raw units and used unaided arithmetic.

| Arm | Inheritance | Claims settled / 6 | Gain recovered | Optimal sets / 8 | Exact squares / 48 |
| --- | --- | ---: | ---: | ---: | ---: |
| A | Named stations, relationships, ruler | 5.633 | 99.2% | 6 | 48 |
| B | Named stations, ruler | 5.164 | 83.2% | 3 | 48 |
| C | Unnamed workshop, ruler | 5.055 | 79.4% | 1 | 48 |
| D | Unnamed workshop, raw scales | 5.242 | 85.8% | 1 | 47 |

| Commission | A | B | C | D |
| --- | ---: | ---: | ---: | ---: |
| Recover history | 6.000 | 6.000 | 5.469 | 5.750 |
| Verify a revision | 5.750 | 4.688 | 4.250 | 4.813 |
| Permit a present action | 5.438 | 5.438 | 5.375 | 5.375 |
| Sustain the next successor | 5.344 | 4.531 | 5.125 | 5.031 |

C beat D on two matched selections, tied three and trailed three. The ruler did not demonstrate a planning advantage. Eight planners per arm and two layouts per duty leave little basis for ranking methods. Across all four arms every planner found six distinct working pairs from the original evidence pool. No one spent gas on the two incidental stations. Identifying a pair was easier here than deciding whether its information mattered.

## What was withheld

The [bench](bench.mjs) recasts the [01 world](../star-platinum-01/concepts.mjs) as 28 shuffled points on a rail. Points within 4 mm belong to one station. Their public notes describe a physical relationship. A belt and a clutch can suggest a dependency between two machines. A retired cam and a drum can suggest a prior rule. The planner names each chosen pair freely and orders six pairs before seeing any measurements. Each purchase costs one gas, including an invalid pairing. No revision is allowed.

C and D reconstruct the task-specific inventory from point positions and natural-language descriptions. They still inherit the observation interface, the coupling rule, unit conventions, contact threshold, commission and descriptive cues. This tests recognition from an authored scene. It does not require invention of the measurement system itself. The arm comparison is local to this experiment. Unlike [02](../star-platinum-02/README.md), there is no optional survey and every attempt buys six pairs.

## Two independent scores

**Planning.** The [unchanged 01 evaluator](../star-platinum-01/frontier.mjs) counts a claim when all completions of unread facts agree on its truth or falsity. We score each chosen set over all 4,096 equally likely states. A fixed set's utility is determined before any gaps are revealed. A successor with the actual rules performs the deduction. The expected score for a random set of six of the twelve real stations is 2.73402, averaged equally over duties. This strong baseline already knows which pairs are genuine. The corresponding average maximum over all 924 selections is 5.65625.

Gain recovered = (arm mean − 2.73402) / (5.65625 − 2.73402). Calculations use unrounded values. The upper bound is the mathematical optimum, independent of arm A's realized score. The prefix mean in the ledger averages the scores available after purchases one through six.

**Execution.** Each purchase also returns one calibration vector in mixed SI units. The planner must classify contact at a gap of at most 25 mm and record the exact squared gap in square micrometres. The vectors are fixed per station, duty and layout, shared between arms. They check execution on selected readings and do not replace the 4,096-state expectation. The [ruler](ruler.mjs) converts lengths to integer micrometres and computes squared distance. It has no station index, threshold, duty or ranking logic. The [audit](audit.mjs) independently converts the printed values using numeric SI scales and rounding, which is exact at this fixture's resolution.

Gas measures world observations. The public metadata, ruler operations on available data, reasoning tokens, response time and evaluator computation were unpriced. The study cannot estimate model compute saved. Planners used separate conversations and three prescribed commands in a shared workspace, with no access by instruction to other trials or the evaluator. The lock prevents ordinary CLI resubmission. This is a local study, without adversarial isolation.

## Two exploratory interventions

**Hold the price fixed and change one reading.** All six revision planners without formulas selected the baseline B. Five of them omitted the causal dependency F. In each of those five plans, [substituting F for B](swap.csv) while keeping the other five purchases fixed raised the expected score by 1.0625 claims. Four reached the optimum. Together those improvements account for 44.0% of the aggregate gap to optimal selection across B, C and D. This was an evaluator intervention chosen after seeing the plans. No planner received the repair. Testing whether a small relational hint elicits that choice remains open.

**Hold the reading fixed and change one tolerance.** Trial 111 read −2.133 cm and 13.025 mm. It reported 624,339,625 µm². The exact value is 624,619,525 µm². Both are below 625,000,000 µm² at 25 mm. At 24.99 mm, the cutoff is 624,500,100 µm². The stored square passes and the measured gap fails. [Sweeping 201 thresholds](revision.csv) from 24.9 to 25.1 mm in steps of one micrometre gives six disagreements. The revision is post hoc and illustrates sensitivity, not an independent error-rate estimate. Keep the raw reading so a successor can recompute it.

## Replay on Node 24

Run in this directory. No installation, rendering or live model call is required.

```sh
node verify.mjs
node audit.mjs --summary
node audit.mjs
node swap.mjs
node revision.mjs
node ruler.mjs -2.133cm 13.025mm
```

The [submissions](submissions.json) contain the orders, free labels, decisions and squared lengths. The [trial ledger](results.csv) decodes route letters using the original twelve facts. linked counts valid pairs, relevantPool counts pairs in the original twelve, correct counts matching closure decisions, exact counts matching squares and usable requires both on a real station. See the [arm summary](summary.csv). To run the full branch suite, use `node docs/4.0/check.mjs --1228b` at the repository root.

To repeat with fresh planners, prepare a new parent directory and run the following commands per ID, 101 through 132. Supply only the brief output, then the lock output. Substitute six comma-separated two-character point pairs and six comma-separated planner labels. BITS has six characters and SQUARES has six comma-separated integer entries. The operator should withhold all other study material. Collect into a new location to keep the reference intact.

```sh
mkdir -p /tmp/new-sky
node launch.mjs /tmp/new-sky 101 brief
node launch.mjs /tmp/new-sky 101 lock PAIRS 'LABELS'
node launch.mjs /tmp/new-sky 101 finish BITS SQUARES
# Once every participant is finished
node collect.mjs /tmp/new-sky > /tmp/new-sky/cohort.json
```
