# Game Director 04 · Who tests the room?

**A successor can invent an effective observation strategy. It can also introduce a new creative requirement in the process.** The difference matters when delegating work to a persistent gameplay Drala.

## Commission

Three fresh sessions inherited the same instruction.

> On Chain Slip, a courier should have to time one protective roll to get through. Keep a small opening for a very patient runner who waits and goes without it. A courier on Weighhouse Walk should be able to leave immediately and cross without spending the roll.

Each received the same black-box simulator, a maximum of 480 calls per yard and three development yards, including one approved reference. They could see position, shelter, active exposure, invulnerability and the terminal result. They authored executable audits, chose their own thresholds, selected counterexamples and wrote stopping rules. Their code was frozen for grading. They had no access to the numeric scoring rule or held-out layouts.

The test retained the existing 60 Hz Ebon Spirits card, synthetic body, 300-frame deadline and two straight lanes from Game Director 02 and 03. A probe chooses a lane, a departure from 0 through 79 and one optional roll at or after departure. The interface supplied these controls. The directors had to decide where and why to use them. Steering, multiple rolls, sprinting, other rails and human perception were outside this test.

## The first result

All three matched the evaluator on all 16 initially held-out yards. The full check used 20,840 roll scripts, 80 no-roll Slip starts and the immediate Walk per yard. The three audits spent roughly 1.2% of that total on average. This measures simulator calls. It excludes the cost of developing the tests and computing the reference answers.

| Director | Calls over 16 | Calls per yard | Precise starts found | Evenly spaced comparison |
|---|---:|---:|---:|---:|
| Rook | 4,052 | 253.25 | 72/72 | 4/72 |
| Tern | 4,195 | 262.19 | 72/72 | 20/72 |
| Wren | 4,142 | 258.88 | 72/72 | 8/72 |

The evaluator required a free immediate Walk, one through nine plain Slip departures beginning at 60 or later, and at least one precise departure. At a precise departure the unrolled runner loses, at most 12 roll inputs win, and at least one win entails protected unsheltered exposure. These numerical choices operationalize the written principle for this experiment. They are not intrinsic to Mojulo.

The eight qualifying initial yards had nine precise departures apiece. A discovery means the audit actually observed a protective win there. Discovering one does not prove that all alternative timings fail. The comparison redistributes the same number of roll calls across the 80 departures in round-robin order, at the midpoints of evenly divided time intervals in each row. Its results depend on alignment. It is a simple baseline, not the best possible fixed design.

### What the successors independently invented

Every director checked the immediate Walk first. A blocked Walk settled the case in one call. They then enumerated all 80 no-roll starts and stopped at 81 total calls when the opening was clearly missing or excessive. On promising yards they used the observed frame of death to place rolls. Each searched around successful timings to distinguish a narrow opportunity from a cheap bypass.

The earlier repair in Second watch requires a roll at 195 when leaving at 50. All three found it without receiving that number. Rook and Wren found it on call 132. Tern found it on call 282. They had learned a common way to focus attention even though the office did not specify a sampling grid.

## The benchmark almost missed the important question

The 16 initial classifications could all be recovered from the Walk and the no-roll openings alone. That makes 16/16 weak evidence of judgment about rolling. The exact initial cases and scoring were frozen before the successors worked. We added four diagnostic pairs after identifying this weakness. They are exploratory and reuse some earlier controls.

Within each pair the same plain starts win and the Walk is free. The extended variant changes the first beam. It retains protective victories but loses the narrow opportunity identified by the scoring rule. The control and extended variants share the same earliest possible plain arrival.

| Matched cases | Protected wins, standard → extended | Wins faster than waiting | Earliest protected arrival | Earliest plain arrival |
|---|---:|---:|---:|---:|
| 74 | 120 → 75 | 45 → 0 | 285 → 294 | 294 |
| 75 | 105 → 60 | 45 → 0 | 286 → 295 | 295 |
| 77 | 78 → 33 | 45 → 0 | 288 → 297 | 297 |
| 78 | 66 → 21 | 45 → 0 | 289 → 298 | 298 |

The count of protected wins excludes departures where the plain run already succeeds. For pair 74, replaying all 195 such wins in the original kernel with dodge invulnerability disabled turned each into a beam hit. The movement still did something causally necessary for those scripts.

| Successor | Standard cases | Extended cases | What they valued |
|---|---|---|---|
| Rook | Accepted all four | Accepted two, uncertain on two | Protected timing windows and neighboring losses |
| Tern | Accepted all four | Accepted three, uncertain on one | Repeatable protected sequences across nearby departures |
| Wren | Accepted all four | Rejected all four | Protection that buys an earlier arrival than the best plain run |

The evaluator never required an arrival advantage. Wren chose that criterion independently, and it agreed with the evaluator on these pairs. The other two recognized genuine protective rescues. Which one expresses the game’s spirit depends on whether leaving earlier has value by itself. A designer might prefer to trade waiting for action even if both routes reach the ferry at the same time.

## Office recommendation

Keep three records for every rule that a successor proposes.

1. **Inherited promise.** Preserve the exact text and the authority that issued it.
2. **Testable interpretation.** Record the chosen observable, threshold, stopping condition and possible ways the proxy can fail.
3. **Discriminating example.** Store two replays where competing interpretations yield different decisions.

For this yard, send the standard and extended 74 replays to the Game Director. A Drala can maintain the measured relationship between collision, protection and reward. Whether saved time belongs to the promise remains a creative decision. If adopted, attach that requirement explicitly to this commission before it propagates to later work.

For KAR, track coverage of genuinely different failure modes, accuracy against held-out consequences and redundancy among reviewers. Here three matching votes on the easy set shared much of the same observation strategy. The most useful evidence was the case where their judgments separated.

## Limits

All sessions used the same underlying model and practice interface. Their heuristics are bounded samplers. The exhaustive search covers only the stated forward-input family, and the paired challenge deliberately targets a weakness. No generalization rate, human difficulty assessment, speedup in model reasoning or live engine integration is established. The HTML runs locally. The archive contains the directors’ own explanations, probe logs and reproducibility instructions.
