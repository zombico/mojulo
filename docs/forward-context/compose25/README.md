# Study 25 · Quiet Watch

Can a fresh agent make a fifth Skill from four existing Skills without changing them?

> Monitor each window as cheaply as possible. If something appears suspicious, investigate it thoroughly. Recover automatically when a provider proves unreliable. Alert me only on verified evidence.

Six agents independently wrote working compositions. All six matched every reference answer and every physical read. They split on one question. **Who is allowed to decide that there is insufficient evidence?**

## Compare window 08 in the viewer

Use strict mode with two reads. The only available summary fails verification. Composer 1 runs Alarm and lets it return unknown. Composer 4 sees the failed investigation and returns unknown itself. Both flag the contradiction and withhold the alert. Neither spends another byte.

That shortcut explains every missed procedure check in the shorter brief. All three independent implementations made it. A caller concerned only with verified alerts can accept both. A caller who wants a particular reviewer to sign off even on silence needs to name that obligation.

| Instructions | Programs | Exact outputs | Physical routes in order | Full procedure |
|---|---:|---:|---:|---:|
| Explicit escalation and roles | 3 | 336/336 | 336/336 | 336/336 |
| Shorter policy with identical API | 3 | 336/336 | 336/336 | 264/336 |

The shorter brief left role assignment open. The 72 differences are deviations from the explicit reference, all on unresolved complete audits. Each program skipped Alarm 24 times. No read denials or false alerts occurred. Route order reversals preserved answers and payload charges in all 672 replays. The role check requires Economy first and the prescribed set of children thereafter, with flexible order. The reference checks execution results, not the accuracy of the accompanying prose contracts.

## Compare window 17 under three budgets

The summary claims 97. Verification fails. The alert cutoff is 70. The full records establish 69.

| Caller policy | Physical reads | Payload | Result |
|---|---:|---:|---|
| Strict, one read | 0 | 0 B | Conflict before observation. Full investigation cannot be guaranteed. |
| Best effort, one read | 1 | 60 B | Unknown, investigation deferred. |
| Either mode, two reads | 2 | 1,056 B | Alert on 69, audit complete, summary contradicted. |

One Shot used its single attempt. Recovery reused the first receipt and opened the records under the caller's remaining authority. Audit and Alarm reused the observations. Seven logical accesses cost two physical reads. Charging every access would total 3,228 B against a 2,048 B limit.

Across the 28 windows at cap two, each explicit program in either mode made 101 logical accesses and 39 physical reads. The host charged 23,962 B. Billing every logical access would cost 55,837 B, a 57.1% saving from reuse. Twelve windows would exceed the limit under that accounting. The shorter programs made 92 logical accesses for the same 23,962 B. These are simulated payload charges including fixture overhead. Repeated billing is a calculated comparison. No model token, latency or real network savings were measured.

At cap one each explicit program declined 18 of 28 strict requests and deferred 13 of 28 best-effort investigations. A successful test includes the appropriate refusal.

## What I would put in forward_context

Give each constraint an owner, a resource, a scope and an expiry. One Shot owns one attempt per invocation. The caller owns the physical read cap across all children for this window. The host owns receipt validity. Keep evidence reusable within a fixed observation window and recheck authority for each new read.

Separately declare whether a child must run and which outcomes require its sign-off. For Quiet Watch I would allow the parent to withhold an alert on missing evidence by default. Make mandatory review an explicit option. The next discriminating test would swap in an Alarm that also records unresolved windows and check whether the parent preserves that obligation even when its visible answer stays identical.

## Method and limits

Three primary agents received interface.txt. Three exploratory agents received short.txt with the same callable API, read limits and output schema. Both groups received intent.txt, api.txt and the unchanged Skill directories from declare24, numbered 0 through 3 for alarm, economy, audit and recovery respectively. An earlier exploratory packet accidentally omitted the host API line. Its three submissions were excluded before scoring and replaced with fresh agents. withdrawn.txt records the error. Folders 4 through 6 contain the replacements in recruitment order.

Each agent submitted one synchronous program without test feedback. Each was exercised on 18 prior fixtures plus 10 new ones across two modes and two caps. These are six authors and 672 deterministic cases, with repeated fixtures. They provide a small test of composition under a defined interface. They cannot establish general model reliability or portability to arbitrary Skills.

The host runs trusted read-only JavaScript with a fixed provider snapshot. It clones receipts and supports a host epoch callback for invalidation. A guard test changes the epoch. Live provider changes, writes, hostile plugins and automated compilation of contracts remain outside this test. No runtime installation or remote change was made.

## Replay

From docs/forward-context/compose25 in the archive, use Node 24. The first three commands regenerate the traces and counts. The tests include guard failures, receipt isolation and the exploratory mismatch check. The viewer check exercises the selection logic with a simulated DOM. Browser layout was not verified.

~~~sh
node run.mjs > results.json
node probe.mjs > probe.json
node overview.mjs > summary.json
node --test audit.test.mjs
node viewer.mjs
node check-viewer.mjs
~~~

Open Mojulo-Composition-25.html offline. For a working starting point inspect 1/compose.mjs alongside host.mjs. The study harness in run.mjs supplies the Study 24 observation environment and independent expected outcomes.
