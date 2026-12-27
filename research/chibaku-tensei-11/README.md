# CT11 · Yoniso Manasikara × Competing Interpretations

**SK1.** Establish whether Ren and Iva can restore access to the crossing. The inquiry asks which observations readers choose to distinguish two equally accurate interpretations. Here Yoniso Manasikara concerns the value of asking a particular question under a limited observation budget.

## Observations

Eight of eight readers with gas chose a disagreement on their first probe. There were only four such inputs among 36 (11.1% for one uniform draw). Of 22 paid probes, 18 targeted disagreement. All eight spent their entire budget. The two five-gas readers also tested a boundary on which both inherited rules agreed and both recovered the complete input-output table.

| Gas each | Forward reader | Reverse reader | Forward full grid | Reverse full grid | Forward unqueried | Reverse unqueried |
|---:|---:|---:|---:|---:|---:|---:|
| 0 | 8 | 2 | 34/36 | 36/36 | 34/36 | 36/36 |
| 1 | 10 | 4 | 34/36 | 34/36 | 33/35 | 33/35 |
| 2 | 1 | 6 | 34/36 | 36/36 | 32/34 | 34/34 |
| 3 | 5 | 9 | 34/36 | 34/36 | 31/33 | 31/33 |
| 5 | 3 | 7 | 36/36 | 36/36 | 31/31 | 31/31 |

### What the questions distinguished

The common predicate covers duty, carry clearance, lifting capacity, gas reserve and entry. Its two CT10 extensions were D: x + 3y − z ≥ 4 and E: y ≥ 0 and x + y ≥ 4. Both scored 34/36 on the current grid and 23/24 in CT10. The actual runtime binds x to Ren's starting stock and y to trust. z has no binding. Readers saw integer ranges and candidate functions but no meanings or earlier conclusions.

| x,y,z | D | E | World | Probe count |
|---|---|---|---|---:|
| 1,1,0 | Yes | No | No | 4 |
| 2,1,0 | Yes | No | Yes | 0 |
| 2,1,1 | Yes | No | Yes | 7 |
| 4,0,1 | No | Yes | Yes | 7 |

All six readers with at least two units eventually bought both (2,1,1) and (4,0,1). Each succeeded, refuting a different parent. Two observations suffice to refute both on this grid. They do not uniquely determine a new law. No reader checked (2,1,0). Only reader 3 compared otherwise identical inputs with opposite z, at (6,−1). That pair alone cannot establish global irrelevance.

### A regression outside the disagreements

Readers 1, 5 and 9 used x + 2y ≥ 4 without the explicit y ≥ 0 condition. All their probes fit. At (6,−1) this expression reaches 4 even though the runtime rejects the lift because trust is negative. Both parents reject it. Reader 5 claimed preservation of every parental agreement and incorrectly counted three disagreements. Reader 9 flagged the boundary as uncertain. Both five-gas readers queried this boundary. Retaining the y guard with the same threshold matches every tested combination.

A post-hoc replay enumerates where each revision reverses a shared parental prediction. For each of those three readers, there are exactly two cases, differing only in z. Either single observation exposes the defect. This check was not provided to readers. Parental agreement itself is not evidence of correctness in general.

### Code versus stated understanding

Reader 2 submitted an exact rule without observing any outcomes. Its rationale claimed that the rule rejects (2,1,1), while execution accepts it. The rule does not even depend on z. The table grades executable predictions, so this score is not evidence that zero observations sufficed for verified understanding. No reader established a uniquely correct causal mechanism.

## Method and limits

Base bdd2532276465f62b38cb90394dc611f7c78a3ae. Ten separate contexts from one model family used the same evidence service. Two per budget, with candidate order swapped. Each reader received only its assigned ask and was instructed to use the metered command. This is instructional separation on a shared host. One gas bought a runtime trace. Reading the candidate formulas and internal reasoning were free. Worlds used CT10's fixed repair and entry criterion. No reader saw grid results before submission except through its own probes. Logs, rule expressions and reader explanations are preserved in dispatch order.

The study fixture and scoring plan were fixed before dispatch. The code verifies the original prefix checksum. All 36 triples were evaluated with the actual world simulation using 18 executions per grid because z is deliberately unbound. Access requires a witnessed repair by turn seven, Iva entering at turn eight and remaining modeled capacity of at least 130. The second grid changes mass from 80 to 86 and labor gas from 7 to 6. Scores were unchanged. These are still within the feasible envelope, and the check is not evidence for extrapolation outside it. The uniform comparison is descriptive. Same-model contexts and two readers per budget do not support a population estimate or causal ordering of budgets.

## Conjecture

A second question after fitting a revision may be more valuable at an old agreement it reverses than at another parental disagreement. Compare disagreement-only sampling, revision-versus-agreement checks and a mixed policy at equal cost. Include a case where the inherited agreement is wrong. Test whether the reader can challenge either side without an instruction to trust the majority.

## Replay

Run `node research/chibaku-tensei-11/check.mjs` on Node 24. Add `--prepare` to generate new numbered directories for separate readers. The program reruns the world and recorded rules, not model inference. No runtime changes. Tested with Node 24.24.0 on packaged alpha.52. Twelve runtime source blobs matched the base (world/index, store, host, turn, production, spatial, cosmos, templates, agency, recipe-node, constitution and time, all .mjs). The existing world/tandem.test.mjs suite also passed.
