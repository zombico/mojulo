# Study 19 · Resolving a minimum binding

Forward Context can now turn structured requirements into a candidate ISA binding. The same resolver handled two existing catalogues without domain-specific branches. It matched exhaustive search on 10,000 generated configurations. Of four providers that accepted a strong guarantee, two subsequently failed its test.

## What runs where

The caller supplies an exact core, catalogue revision, required facts, explicit profiles, operations or named tests. It can also constrain tick duration and request a metered budget. The resolver joins the read-only catalogue with an endpoint's DESCRIBE receipt. It emits a BIND request, the dependency edges and the source profiles for each requested fact. It performs no writes. A separate evaluator runs conformance checks.

For example, requesting lateral.transport.fixture in catalogue 0.1.0 selects the address, local water and lateral transport profiles. Conducting neighbor/1 adds editing and time. This protects a useful distinction for future read-only providers. Knowing a relationship and having the ability to run a particular experiment are independent requirements.

## Generated machines

The seeded sweep uses 4 to 9 candidate profiles plus an address profile, four possible facts, random overlapping suppliers, missing installations, repeated requirements, broken dependencies and cycles. Each case requests three possibly repeated facts, occasionally with a pinned profile. The resolver expands dependencies and branches on the remaining fact with the fewest alternatives. It minimizes the number of distinct bound profiles, breaking ties by lexicographic order of the JSON-encoded sorted ID list. An independent oracle checks all installed subsets and tests whether each can be built in dependency order.

| Result | Cases |
|---|---:|
| Minimum binding found | 4,107 |
| Of those, multiple equal minima | 837 |
| No valid set under these rules | 5,893 |
| Disagreement with enumeration | 0 |

A cycle disqualifies that path, leaving unrelated routes available. An exclusion on one profile is a limit on that profile's promise. It cannot erase a guarantee from another supplier. Unknown names never become invented profiles. A failed search describes a gap in available declarations. It cannot establish physical impossibility.

## ISA integration

The two reference catalogues were supplied by the ISA branch. Each was used with three fresh endpoint configurations. The first workload per endpoint only tested binding. The stronger workload additionally ran the reference check when the endpoint offered everything required.

| Endpoint | Basic binding | Stronger request | Outcome |
|---|---|---|---|
| Mandala | 4 profiles | 5 profiles | Neighbor test passed |
| Local columns | 4 | Missing lateral/1 | Stopped before BIND |
| Columns advertising transport | 4 | 5 | Bound, test failed |
| Retaining bed | 7 | 8 | Residual test passed |
| Recovering bed | 7 | Missing retention/1 | Stopped before BIND |
| Recovering bed advertising retention | 7 | 8 | Bound, test failed |

All ten submitted bindings succeeded. Two plans stopped at discovery. The two misleading offers were deliberate controls. The water adapter compared live receipts with the pinned pour and no-pour traces. The bed adapter compared all four live height scans with archived data and evaluated the late residual, overlap and outside depth. The full reference witness suite is included for the other controls.

The evidence helper accepts records from a trusted evaluator scoped by caller-supplied instance identifier, catalogue revision, core and witness. A matching failure dominates a pass. Missing evidence remains unverified. The host must assign unique instance IDs and invalidate records when a provider changes. No authentication or durable identity is supplied here.

## Handoff to the ISA branch

Please encode the required tick duration or elapsed-time constraint alongside the Study 19 residual witness. The current fixture uses 12,000 ticks at 50 ms. A 25 ms clock would only give 300 seconds. The sample goal supplies tickMs explicitly until the catalogue carries this condition. Keep profile dependencies separate from operations needed to run a test. Expose a stable provider identity or host-issued epoch before reusing conformance records across sessions.

For the next PCB study, generate the dependency and supplier edges directly from catalogue declarations. Preserve alternatives in the graph. Highlight the chosen binding separately and retain the attempted route when a prerequisite fails.

## Reproduce

From docs/forward-context/resolve19 in the portable archive with Node 24 run

~~~sh
node cli.mjs bed.json describe.json goal.json
node sweep.mjs > observed.json
cmp sweep.json observed.json
FC19=.. node --test resolver.test.mjs
~~~

The CLI exits with code 2 when no plan can be emitted. The example files contain a real provider description and a goal pinned to catalogue 0.2.0. The archive bundles the ISA reference snapshot and a cumulative Forward Context patch against c2640fc8aa6420ed9ff70972828e5f59714ad6ca. The patch does not install the ISA branch. Nothing was pushed.

## Limits

This is a deterministic resolver for trusted, structurally valid catalogues. It consumes structured requests. Natural-language interpretation, operation sequencing, action parameters and the truth of provider declarations remain separate work. The search can grow exponentially. The sweep tests small graphs and minimum profile count, with no claim about runtime, byte cost or arbitrary production catalogues. The caller pins catalogue and core versions and exact profile IDs. The resolver does not negotiate upgrades or split long waits. No physics, characters or production runtime were changed.
