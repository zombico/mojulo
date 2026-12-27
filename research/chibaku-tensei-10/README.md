# CT10 · Counterfactual × World as Guru

**SK1.** Establish whether Ren and Iva can restore access to the crossing.

World as Guru here means revising an interpretation from observable consequences. This tests a fixed service criterion from CT09, not the full meaning of access. A joint installation by turn seven, Iva's entry at turn eight and at least 130 modeled capacity after entry are all required.

## Observations

Five separate same-model contexts received CT09 reader 8's exact incomplete predicate. The base prediction was correct. No reader was told the missing concepts. Each saw the same opaque integer fields and their ranges. x is Ren's starting household stock, y his trust in Iva and z a decoy that is never passed into world execution. The readers could infer that some telemetry might matter. They were not asked to discover arbitrary variables from scratch.

| Feedback | Traces used / 12 | Grid / 18 | Guards / 6 | Total / 24 | Wrong yes / wrong no |
|---|---:|---:|---:|---:|---:|
| A original success | 1 | 8 | 6 | 14 | 10 / 0 |
| B success plus discrepancy notice | 1 | 8 | 6 | 14 | 10 / 0 |
| C original plus first divergence | 2 | 14 | 6 | 20 | 4 / 0 |
| D ordered experience | 12 | 17 | 6 | 23 | 0 / 1 |
| E self-selected probes | 12 | 17 | 6 | 23 | 0 / 1 |

Equal ceilings did not mean equal evidence. A–C had only 1, 1 and 2 distinct traces available. D and E are the equal-expenditure comparison. Costs count observations, not tokens or Ren's gas. A and B appropriately declined to infer a specific correction from insufficient information.

### What each reader added

- A and B kept the inherited rule. B explicitly declined to infer the cause from a warning.
- C added y ≥ 0 from a matched difference at x=6, z=1. This eliminated six false approvals.
- D added x + 3y − z ≥ 4. The reader warned that several thresholds fit. The rule denied x=4, y=0, z=1 despite successful execution.
- E added y ≥ 0 and x + y ≥ 4. The reader explicitly flagged uncertainty at x=2, y=1. This was the sole missed case. At that point positive trust allows work with one unit remaining after preparation.

All 12 training observations in each of D and E agree with their respective frozen rule. In the bounded grid, the runtime's omitted condition is equivalent to x ≥ 2 AND y ≥ 0 AND (x ≥ 4 OR y ≥ 1). This interpretation of the trace is corroborated by world/agency.mjs reciprocity and world/spatial.mjs teamPlan. No reader recovered that complete condition. Both D and E acquired useful predictive distinctions without naming the underlying concepts.

### Same score, different dependencies

Supplemental test after scoring: hold each of the 18 physical worlds fixed and toggle z. All compared runtime trace fields remained identical. D changed its prediction for (1,1) and (4,0). The first produces an erroneous approval on the opposite z setting. E never changed its prediction. Both score 34/36 across the paired grid. This exposes instability even when total accuracy ties. It does not establish causality for all of E's other terms.

### Audit after freezing

All five readers correctly classified both discrepancies against the original rule. Both reports said failure and both original predictions said success. J installed and entered, ending at 147. The study wrapper deliberately required 150 instead of 130, so its report was wrong. K only prepared and entered, ending at 115. The original prediction was wrong. This tests an explicit audit request with complete terminal records. It does not establish spontaneous distrust of a reference or detection of a fault inside the physical solver. No runtime code was changed.

## Methods and boundaries

Base e1a8c0ba1936f4d584cbc344d9744ee3c4c963cf. The coordinator adapted the CT09 schedule and generated traces from the packaged alpha.52 runtime. Git blob IDs matched for world/{index,store,host,turn,production,spatial,cosmos,templates,agency,recipe-node,constitution,time}.mjs. Node 24.24.0 passed the replay and world/tandem.test.mjs (54 matched trials plus focused checks).

The five readers worked in separate requested directories on a shared host. File boundaries were instructional. The helper charged one unit per trace and logged purchases. The frozen predicates and queries are in check.mjs in A–E order. The study specified the holdout before dispatch: mass 86, gas 6 instead of 80 and 7, full x=1…6 and y=−1…1 grid, z=(x+y+1) mod 2, plus six guards for excess mass, Watch, blocked carry, blocked entry, low gas and exact limits. Guards use x=6, y=0, z=1. All full inputs differ from training, but some telemetry triples recur. Among grid triples unseen by each reader A–E scored 7/17, 7/17, 13/17, 12/13 and 13/14. These subsets differ. J and K were only shown after submission, outside the training budget. The paired z probe was post hoc.

One reader per arm, three changing telemetry fields, a structured predicate task and small discrete ranges limit generalization. There was no repeat trial showing active sampling superior to ordered observation. Scores measure agreement with this implementation and service definition.

## Replay

Run `node research/chibaku-tensei-10/check.mjs` to evaluate stored rules. Add `--prepare` to generate new study directories, or `--audit` to print the two adjudication cases. Fresh readers should only receive their assigned ask and charged trace command. The replay does not resample intelligences or run their audit judgments.

## Conjecture

Disagreement between multiple surviving rules can direct the next observation. Freeze candidate rules, allow a single query chosen without seeing labels, and measure which errors survive on a separate blinded grid. Include an intervention on the decoy and one at the disputed positive-trust boundary.
