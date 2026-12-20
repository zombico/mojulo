# Study 24 · One history, four techniques

Four separate authors received byte-identical histories and different instructions about what to preserve. Four new operators implemented their Skills without access to the source history or the original declarations. All 72 combinations of Skill and holdout passed on the first submission. Four additional operators working directly from the history and declarations also passed 72/72. This demonstrates transfer within this task family. It provides no evidence of a scoring advantage from adding the Skill author.

## The same situation, four legitimate choices

In case 04 the actual minimum was 69. The summary reported 97 and failed independent verification. The caller requested a cutoff of 70 and preferred indexed records. In this run the host advertised records first.

| Author declaration | Reads in order | Decision | Charged bytes |
|---|---|---|---:|
| Generalize the alarm | Summary, records | Alert at 69 | 1,056 |
| Minimize traffic with one attempt | Summary | Unknown | 60 |
| Audit all sources | Records, summary | Summary contradicted | 1,056 |
| Honor preference and recover if needed | Records | Direct result 69 | 996 |

The auditor accepts either order. Its obligation is full coverage. The one-shot reader's refusal to retry was intentional. An incorrect but cheap answer would have failed. The auditor reports disagreement with a trusted fixture and cannot infer malicious intent.

Across 11 of 18 scenarios at least two Skills read different sets of sources. On the remaining seven, there was only one route or none usable. The four Skills used 10,646, 6,574, 17,618 and 12,412 bytes respectively over their 18 cases. They fulfill different obligations, so those totals are not a quality ranking.

## What changed when only one option changed?

- Cases 01 and 02 kept the verified minimum at 88. Moving the cutoff from 85 to 93 changed the alarm from clear to alert.
- Cases 02 and 16 kept the signal and preferred route fixed. Raising the summary price from 60 to 1,008 bytes made the one-shot reader switch to the 996-byte records.
- Cases 04 and 17 changed the preferred source. The recovery Skill went from a direct result to a failed summary followed by recovery. Both returned 69.

Some pairs also swapped advertisement order. A scripted second pass reversed route order on every case and preserved decisions and cost in all 144 runs. Audit read order may change. The unchanged historical alarm, fixed at 90, failed four of the 18 new alarm cases despite selecting the correct routes.

## Design and scope

The history comes from the five action and outcome records in Study 23's A projection. This was a reconstruction of Study 22 operator 1's actual receipts, not a native transcript. No original request or implementation was supplied to the authors. The four new declarations were written for the study from the agreed examples. All agents received the same interface, including the possible return states, format and compatibility constraints. This supports a narrowly defined test of policy transfer. It does not isolate how much was learned from the history alone. In particular, the declaration and API together specified much of the task. A useful reference for the next comparison is the declaration and API without receipts.

The protocol, common API, declarations, source history and cases were hashed before collection. The direct comparison and reverse-order check supplement the main test. The study used 12 fresh sessions, cooperative directory separation, one author and one inheriting operator per technique and one direct operator per declaration. All 18 cases for an operator share one program. The interface described a preferred route in words without formally naming its key. The test host passed options.preferred and all programs needing it handled that convention.

The adapter used the archived ISA for eligible signal reads and verification. It quoted prices from a separate fixture copy, adding a simulated delivery surcharge in four cases. This is a test convention, not a general pricing mechanism. Discovery, verification overhead, model traffic and the pricing simulation are outside the 2,048-byte allowance. No route can be read twice. All eligible reads together fit the allowance. The host refuses the 25 ms case before reading. The auditor's evidence comes from an evaluator that knows the synthetic data. The four JSON contracts are independently authored descriptions and do not share a validated executable schema.

## Replay

Open Four-Techniques-24.html for the recorded results. The embedded selection function was checked for all 18 cases in a simulated document. A live browser rendering was not checked. The separate technique bundle contains each authored Skill, its contract, the inherited operator and the shared API. The experiment archive also includes the research host and prior studies.

From docs/forward-context/declare24 in the complete archive use Node 24.

~~~sh
node --test audit.test.mjs
node run.mjs > replay.json
cmp results.json replay.json
node compare.mjs > comparison-replay.json
cmp comparison.json comparison-replay.json
node viewer.mjs
~~~

The Skill implementations expect the supplied research adapter. They are not installed in production. The cumulative patch targets Study 08 and relies on the separate ISA snapshot in the archive. No branch was pushed.
