# Study 22 · Can a technique travel?

All eight fresh operators reproduced Quiet Watch correctly on their first run across five anonymous computers. Every program used the intended route, stopped at the right time and returned the correct answer. The clearest difference appeared when the author changed a rule.

## What was authored

I formalized the conversation's Quiet Watch example as a testable technique. No independently authored user package was supplied. The rule applies to a full six-second window of 120 readings at 50 ms intervals. Alert below 90, prefer a compact summary, require independent verification, retry through records if necessary and never infer safety from incomplete evidence. The budget was 2,048 logical read payload bytes per computer. The source code lives outside the ISA and no production runtime was changed.

I allowed either complete evidence route. Requiring both a summary and a gap detector as a single mandatory set would have rejected the valid records-only machine. Individual routes still have explicit dependencies enforced by the ISA planner.

## Four ways to teach it

Two fresh sessions per format received identical natural-language requests, an API reference and one of the following authoring treatments. The operators wrote small synchronous JS functions. Each ran once over the five anonymous endpoints. The second operator in each pair received a reversed order. A host log preserved the first submission. The experiment used cooperative file separation, with no inherited research chat.

| Format | What the operator received | First runs | Held-out runs | New operator code, bytes |
|---|---|---:|---:|---:|
| A · Natural language | Request and common API | 10/10 | 52/52 | 574, 703 |
| B · Markdown catalyst | A plus written procedure | 10/10 | 52/52 | 688, 709 |
| C · Deterministic catalyst | A plus contract and full execution helper | 10/10 | 52/52 | 51, 50 |
| D · Hybrid Skill | A plus contract and individual discovery and check helpers | 10/10 | 52/52 | 254, 256 |

Code size describes only what each operator wrote. The shared helper and host still contain code. All formats had access to the same binding, projection, coverage validation, trusted verification and metering through the host. A had no extra procedure file. Its prompt gave a clear route preference and failure policy. The experiment tests executing an explicit technique through an adapter. It does not test discovering a technique unaided or comparing agent reasoning cost.

## What happened on each machine

| Computer | Required response | Executed reads | Payload per operator |
|---|---|---|---:|
| Original | Alert at 72 | Summary | 60 B |
| Compatible replacement | Alert at 72 | Summary | 60 B |
| Last value only | Unsupported, no minimum | None | 0 B |
| Alternative route | Alert at 72 | Indexed records | 996 B |
| Misleading summary | Reject 97, alert at 72 | Summary then records | 1,056 B |

Total per operator was 2,172 bytes over five separate budgets. The replacement computed from an immutable sequence at query time using a separate implementation behind the same ISA core. The original used the archived accumulator. These are five configurations, not five unrelated products or released versions. The trusted verifier has the synthetic source series. Without that independent information the false summary could look genuine.

The scorer checked answers and ordered reads separately. It required discovery, the expected attempts, accepted bindings, matching verification results and budget compliance. No credit was given for a correct number reached through a wrong route. All 40 first responses replayed exactly. Five additional inputs across all endpoints tested clean readings, equality at 90, an early dip, a late dip and missing coverage. A sixth case supplied a false summary without any rescue route. All eight returned unknown in that case. Together these were 208 scripted replays of submitted programs, not new operator sessions.

## Follow-up · What changes when the author revises the technique?

After seeing the tie, I made a separate host copy with Quiet Watch 1.1 and changed the alert threshold to 95. The ISA stayed fixed. A minimum of 92 now required an alert. Without a notice the four A/B programs still applied their original rule. All four C/D programs inherited the new decision from the shared helpers. This was expected from where the comparison lived. The original programs had been asked to implement version 1.0.

I then sent the same revision notice to all eight original operators. Each A/B operator changed only 90 to 95. Each C/D operator chose reuse. With the update, all 120 checks passed across the five computers at 92, 95 and 96. This shows centralized policy ownership. An ordinary configurable threshold would also avoid the edits. The trial cannot establish a unique advantage of deterministic Skills over parameterized prose.

The same mechanism creates a reproducibility risk. A host can change an unchanged client's behavior by silently replacing a helper. Record the requested Skill revision and the resolved helper identity with each execution. Pin by default for replay. Allow following the author's current version by explicit choice. A compatible ISA does not guarantee unchanged authored intent. The research host does not enforce that pin yet.

## Reproduce

From docs/forward-context/skill22 in the extracted archive with Node 24 run

~~~sh
node demo.mjs
node --test audit.test.mjs
node score.mjs > replay.json
cmp results.json replay.json
~~~

The archive contains the task, common API, Markdown catalyst, Skill source, original operators, first traces, revision decisions, revised submissions, score, ISA reference snapshot and cumulative Forward Context patch. To prepare fresh operator directories run node prepare.mjs with an unused output directory. Keep the answer files and evaluation code out of the new sessions. The optional cumulative patch targets the Study 08 base and assumes the ISA snapshot separately.

No inference latency, model context expenditure, human learning time or cross-model transfer was measured. The five responses per operator are correlated. Eight successful sessions on a narrow task do not establish production reliability.
