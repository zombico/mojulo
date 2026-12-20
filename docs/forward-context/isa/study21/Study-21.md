# Study 21 · Two routes to one verified answer

**One goal ran on two independent read providers through the existing ISA.** An accumulator supplied the minimum and a coverage summary. An indexed store supplied records and gaps for a client reduction. Both found a single low sample of 72 in an otherwise steady series of 97. A last-value sensor could only say 97. The planner declined that route before binding.

## What was fixed

Determine the minimum of 120 consecutive readings, indexed 0 through 119, sampled every 50 ms. Decide whether every reading is at least 90. One reading at index 52 falls to 72. The coverage promise is discrete. Nothing here certifies what happens between samples. The 2,048-byte allowance covers the compact READ value under bytes/1. It excludes descriptions, reasoning, catalogue traffic and computation. No physical rules were added.

| Provider | Selected path | Payload | Outcome |
|---|---|---:|---|
| Streaming summary | Inclusive window and extrema | 60 B | 72, target missed, answer verified |
| Indexed records | Timeline, records and gap detection | 996 B | 72, target missed, answer verified |
| Both | Summary | 60 B | Same answer |
| Last value only | None | No read | Declined before binding |
| 25 ms records | None | No read | Wrong clock, declined before binding |
| False summary | Summary | 60 B | Returned 97 and claimed success. Independent witness failed |

The summary used 94% fewer bytes for this fixture. The tie-breaking objective is the smallest number of bound profiles followed by route ID. Byte optimality is not guaranteed. A permitted binding can still exhaust its budget during READ. With 60 bytes the indexed request failed with BUDGET while the summary completed. No path silently switched to checking just the final reading.

## How the two branches fit together

Forward Context's resolve19/resolve.mjs is included unchanged as forward19.mjs, pinned by checksum. It computes a minimum binding within each declared alternative. The ISA registry independently expands the selected suppliers and operations and requires the exact same binding. The new route layer keeps every attempted alternative and selects among viable bindings. It also supplies a route-specific evaluator. The PCB file records all declared dependency and supplier edges separately from the choices. The only new domain is a read-only signal fixture. The original ISA core and providers are unchanged.

The input and scoring oracle are shared. The accumulator and record store are separate implementations behind a common host. This is a deterministic composition study using synthetic inputs, without fresh agents or a new physics model. The resolver does not infer the equivalence of arbitrary programs. The catalogue explicitly offers the two alternatives and the evaluator checks their results.

## Compatibility and evidence

- The new Bed-0.2.1.json adds tickMs 50 to both timed soil witnesses. The earlier 0.2.0 catalogue is preserved. A 25 ms endpoint is rejected without a caller-supplied clock hint. A maximum advance of 11,999 ticks also fails the 12,000-tick recheck.
- Each signal host issues a new epoch on creation. A plan from another instance is rejected before binding. Evidence is scoped to epoch, world revision, core, catalogue, witness and objective. A matching failure dominates a pass. Epochs are not credentials. The evaluator must be trusted, and historical providers do not automatically gain this feature.
- An honest gap produces incomplete evidence. A false declaration can still pass binding. The independent verifier knows the synthetic input. A real deployment needs a separate trusted basis for certification.
- The complete and incomplete sweeps cover a clean series, every single-dip location and every single missing location on each read path. The regression suite also checks duplicate and out-of-range indices, stale host replacement, refusal, budget and clock limits.

## Replay and handoff

From the extracted archive run sh docs/forward-context/isa/study21/verify.sh with Node 24.24.0. It checks the pinned resolver, nine new tests, graph and catalogue reproduction, plus Study 20's 24 earlier tests and preserved experiment outputs. Host epochs intentionally change on replay. The graph and decisions remain deterministic. The incremental patch targets the extracted Study 20 archive.

For Forward Context, the important distinction is between choosing among implementations of a fact and choosing among different evidence procedures. A single fact can have several suppliers. Two different sets of facts can also establish one obligation through different checks. Keep the obligation, route, binding and verified outcome separately inspectable.
