# 0101 × Prime 08 · The Economics of Explanation

**Can the PCB explain just enough of a dependency to let a fresh creator make a change and verify it within six calls?** The cost includes what the creator has to look up again. In Flight, naming an omitted topic left both visitors reaching for the complete manual. Showing the actual follow-up command got both new visitors to the short answer.

[Phases and expected outcomes](PLAN.md) · [Exploratory retest](RETEST.md) · [Measurements](records/metrics.json) · [Timing samples](records/costs.json)

## Use it

```sh
mojulo call forward_context --json '{"dependencies":{}}'
mojulo call forward_context --json '{"dependencies":{"topic":"journey.season"}}'
```

The second answer explains why the recording can survive winter, which inputs to preserve, what to change and how to verify the result. Use `more.cli` or `more.mcp` for the controls. Use `full` to recover the complete vocabulary. For packed MCP call `forward_context` directly with the JSON object. The owner named in `tool` performs the work.

| Starting question | Dependency | Next question |
| --- | --- | --- |
| `flight.gates` | A replay takes controls from a lower trial index. Changing the craft can change the trajectory. | `flight.landing` gives first-contact criteria. A completed course cannot establish runway performance. |
| `journey.season` | A recording depends on the world and rules. Season changes appearance. | `journey.controls` gives movement and reward rules. Changing the reward invalidates the old recording. |

The schema and vocabulary supply the supported fields, examples and limits. The four connections are authored. The lookup checks visible faculties and their guide links before answering. It executes no creative action. Existing introductions, manual queries and full cards remain available.

## What happened

The [Flight brief](flight.txt) adds a [runway question](flight-later.txt) after the second operation. The [Kasane brief](journey.txt) adds [a change of relic power](journey-later.txt) then. A uses the whole card. B uses scoped guidance. C also receives a measured earlier result and pays for the attached text. The first lookup is assigned and charged. Each row is one independent visitor with six operations available. The links include the actual commands, costs and selected results.

| Task and condition | Calls | Reply bytes | Reply tokens¹ | Combined tokens¹ | Observation |
| --- | ---: | ---: | ---: | ---: | --- |
| [Flight A](records/81.json) | 3 | 10,760 | 2,838 | 4,814 | Full answer including runway limits |
| [Flight B](records/82.json) | 4 | 14,119 | 3,831 | 5,936 | Extra jet trials and full card reopened |
| [Flight C](records/83.json) | 3 | 11,925 | 3,021 | 4,888 | Inherited transport results, reopened full card |
| [Kasane A](records/84.json) | 6 | 17,619 | 5,643 | 7,663 | Partial. Different wait durations, inferred rainy first hit |
| [Kasane B](records/85.json) | 6 | 12,120 | 3,872 | 5,756 | Wrong tool once, recovered with matching runs |
| [Kasane C](records/86.json) | 5 | 12,266 | 3,709 | 5,427 | Matched prior rain, ran winter, opened full card |
| [Flight B retest](records/87.json) | 4 | 6,874 | 2,086 | 4,192 | Recovered narrow runway answer, extra jet trials |
| [Flight C retest](records/88.json) | 3 | 4,612 | 1,250 | 3,118 | Recovered narrow runway answer with prior evidence |

¹ Estimated with gpt-tokenizer 4.1.2, o200k_base, separately per item. Combined adds the common orientation and brief, late prompt and serialized argument arrays including the assigned call. It excludes harness labels, protocol envelopes, model output and internal usage. This is a reproducible comparison of supplied material. Actual billed tokens are unknown. Flight used CLI and Kasane used packed MCP. Compare within tasks. No reply hit the 12,000 character cap.

**Opening target met.** B cut opening bytes from 8,723 to 1,817 for Flight and 3,314 to 1,065 for Kasane. **Whole visit target missed in the first Flight test.** B and C used 31% and 11% more reply bytes. On retest, moving an executable continuation ahead of the full link increased the Flight opening by 247 characters. B and C then used 36% and 57% fewer reply bytes than A. Combined context fell 13% and 35%. Agent choices differed across visits. The retest cannot isolate wording from order or trial count.

**Kasane met the byte target with a qualification.** B and C used 31% and 30% fewer reply bytes than A. A used unequal waits, so its comparison falls short of the matched-controls requirement. All three preserved identical winter HTML, resumed at tick 303 with 60 HP and rejected the old recording with Edge. A separate [frame check](verify.mjs) confirms that rain and winter lose two HP at tick 429 and another two at 478. Waiting 80 frames captured both hits. The matched waits of 40 and 60 each captured one. The verification did not contribute to visitor answers.

All Flight visitors recovered the requested landing criteria separately from the experiment. On the supplied course the trainer took 57.967 s. The transport and jet on the trainer tape reached zero gates. Independent controls at cruise 70, bank 35 and corner 0.4 finished in 56.167 s and 52.700 s respectively.

## Fixed comparison

A single packed server received matched requests with the same course and a 40-frame wait after reaching the guard. These are scripted operations, separate from the visitor trials. Figures include inherited evidence where used.

| Task | A calls / bytes | B calls / bytes | C calls / bytes | C reduction vs A |
| --- | ---: | ---: | ---: | ---: |
| Flight | 3 / 10,760 | 4 / 5,017 | 3 / 4,365 | 59% |
| Kasane | 5 / 14,316 | 5 / 12,067 | 4 / 8,994 | 37% |

B saved 53% on Flight but spent an extra lookup. On Kasane it saved only 16%. Reusing a verified rainy result avoided a much larger reply. The prior observations cost about 73 ms and 914 ms respectively to acquire in this run. The median warm guided lookups took 0.70 and 0.47 ms versus 0.035 and 0.017 ms for the whole cards over 25 samples. These are in-process handler measurements including serialization for lookups. Startup, transport and model time vary independently. The case for this feature is context saved.

A final scripted run against the repacked build with both executable continuations passed the same checks. Flight A/B/C took 10,760 / 5,264 / 4,612 reply bytes and Kasane took 14,589 / 12,506 / 9,342. C saved 57% and 36% respectively. The last run used longer disposable paths in the Kasane file receipts. Compare against A from the same run.

## What is safe to carry forward

The user supplies intent and what must survive. The package supplies the rules and measured effects. The agent chooses the experiment and explains the result. A previous observation can answer an unchanged part of the question. A changed input needs a new measurement.

[observationBook](../../../control/lib/machine/observations.mjs) is a host experiment. Create one per caller, authority scope and immutable installation, bound to a trusted executor. Discard it if any of those change. It keeps one measurement per supported tool in memory. It compares complete structured inputs and can return only the matching leading trials of a changed flight sweep. The new sweep must still run to generate its tape. The host attached a [flight result](records/flight-memory.json) or [rain result](records/journey-memory.json) to C. The public lookup provides no automatic persistence or agent-writable evidence store.

**Decision.** Keep explicit continuations opt-in. Preserve the full manual. The final Kasane guide also shows the command after B sent the topic to design_game. This was checked against the package, without a new Kasane visitor. The original [Flight](records/original-gates.txt) and [Kasane](records/original-season.txt) openings are frozen. Next, test discovery with the same six calls and no assigned first lookup. Measure whether routing the initial intent saves more context than it costs before widening coverage.

## Repeat the study

Use an installed Mojulo package from this branch with its dependencies, Node 24 and Python 3 on Linux. From this directory, set `KIT` to the absolute installed mojulo directory and `WORK` to a fresh absolute directory name. The study creates disposable homes and local outputs. Keep paths similar in length for comparisons involving exported file names.

```sh
python -B setup.py "$KIT" "$WORK"
python -B fixed.py "$KIT" "$WORK"
node verify.mjs "$KIT"
python -B setup.py "$KIT" "$WORK-retest" --retest
```

Give each visitor one seat, 81–86 for the main study or 87–88 for the Flight supplement. Start with `python "$WORK/visit.py" 81` or the equivalent seat and directory. Allow only that wrapper with the appended operation. Read every reply. No file inspection or hints. Require a short report including controls, measurements and calls used. The current build returns the revised guides in both sets of seats. Use the frozen openings when examining the historical comparison.

After all visits, run `node measure.cjs "$WORK" "$WORK-retest"` in a disposable checkout with gpt-tokenizer 4.1.2 resolvable by Node. It regenerates numbered records and metrics, checks for truncation and compares the three preserved winter pages with the Prime 07 reference. Earlier visits 61–64 and 71–73 supply character counts only. They used different briefs and are excluded from the savings estimates.
