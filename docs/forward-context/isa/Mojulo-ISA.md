# Mojulo virtual instruction set

**Candidate 0.1 · Proposed core name `mojulo/1` · 19 December 2026**

An operator should be able to carry a working program into a new Mojulo release, discover what the new world supports, and run it without rediscovering the implementation. If a required physical relationship is missing, the operator must learn that before changing the world.

This is an application-level contract for agents, tools and deterministic controllers. It defines observable behavior. The accompanying JavaScript reference runs in the research harness. Adoption in the public CLI, MCP and Studio remains a separate decision.

## 1. The boundary

| Classification | What belongs here | Release obligation |
|---|---|---|
| Core invariant | Discovery, explicit binding, addressed reads, revision identity within a world, failure semantics | Preserve across releases claiming the same core major |
| Optional capability | Editing, advancing time, metering, world-specific addresses, material quantities, physical interactions | Advertise only when implemented. Preserve the named version's behavior once advertised |
| Implementation detail | Storage, solver choice, buffers, caching, indexes, model, transports and scheduling machinery | Replace freely while every advertised observation and guarantee still holds |

**Test for inclusion.** Would a client have to change its decision if this changed? If so, publish the relevant behavior. If the behavior is meaningful only for some worlds, put it in a profile. If no conforming client can observe a difference, leave it private.

The same principle applies to precision. Changing floating-point arithmetic is private. Changing whether a required observation fits the caller's budget is public.

## 2. The minimum machine

An endpoint owns a single world timeline. A client opens a connection and can inspect its description before binding. The host selects the endpoint. The core has no dependence on files, source names, a renderer or a particular geometry.

| Instruction | Inputs | Required behavior |
|---|---|---|
| DESCRIBE | None | Return the core major, supported profiles, resource address profile, limits and current revision. Never mutate the world |
| BIND | Core major and exact requested profile IDs, plus any profile-specific arguments | Accept the complete set or reject it before access. Grant only the requested set. Require the resource profile and explicit dependencies |
| READ | One resource address and a nonempty ordered list of distinct fields | Return the requested values at one committed revision. No simulation step or world mutation |

Any provider must declare at least one address profile. A motor can expose a speed in revolutions per minute without acquiring a terrain grid. A renderer can consume a committed revision without becoming responsible for advancing it.

The candidate wire format uses JSON objects with an uppercase `op`. Its operation shapes are closed. Unknown arguments must fail. DESCRIBE works before and after binding. A successful binding is immutable for the lifetime of the connection. A failed binding leaves an unbound connection available for retry. An existing binding cannot silently acquire permissions. Binding expresses compatibility, not user authentication.

A successful read returns `{ok:true, revision, value, left}`. DESCRIBE returns `{ok:true, revision, value}`. BIND returns `{ok:true, revision, left}`. The balance is null without metering. A failure returns `{ok:false, error, revision}`. Unknown observations must never be supplied as zero, false or an invented value. A request containing one unavailable field fails as a whole.

### Revision and failure semantics

A revision is a nonnegative safe integer scoped to one endpoint lifetime. Every accepted mutation publishes exactly one new revision, including an accepted no-op. Time and revision are independent. A transaction advancing 40 ticks can publish one revision. Every binding to the same endpoint observes the same revision order. A reset, fork or restore creates another timeline and invalidates old bindings. Clients must discard cached handles across timelines. The reference relies on one owner serializing all changes. Direct out-of-band changes to the underlying object invalidate that premise.

| Error | Meaning | Caller response |
|---|---|---|
| INVALID | Malformed operand, invalid range or attempted rebind | Correct the request |
| VERSION | Core major unavailable | Choose an explicitly supported core |
| UNSUPPORTED | Missing profile, operation, field or dependency | Select a capable provider or explicitly revise the objective |
| UNBOUND | Access before binding | Bind first |
| STALE | Expected revision differs from current revision | Read again and reconsider the action |
| BUDGET | The complete result would exceed the allowance | Narrow the read or obtain a new allocation |
| REJECTED | Provider refused the transaction | Inspect the constraints before retrying |
| UNKNOWN | An advertised value cannot currently be established | Preserve uncertainty |

Failure leaves the world, revision and remaining balance unchanged. A lost network reply is outside these semantics. The prototype supplies no distributed exactly-once guarantee.

## 3. Optional profiles with binding force

Profile names end in a major version. These are the implemented candidate profiles.

| Profile | Promise | Boundary |
|---|---|---|
| edit/1 | APPLY takes `at` and a nonempty ordered `actions` array. Compare revision, validate, reserve reply cost and commit atomically. A failed action rolls back the batch | Cannot advance the clock through an embedded wait |
| clock/1 | ADVANCE takes `at` and integral `ticks` from 1 through the declared maximum. One publication. The endpoint declares tick duration | No universal 20 Hz clock, wall-clock deadline or redraw dependency |
| bytes/1 | BIND takes a nonnegative safe integer `budget`. Charge each successful READ or mutation for the compact UTF-8 JSON of its value after projection and normalization | Counts payloads, including repeated deliveries. Excludes envelope, bootstrap, errors, reasoning and transport |
| mandala/1 | Defines the point addresses, regional weather, shelter and surface fields below | Other worlds can publish their own address vocabulary |
| water/1 | Project nonnegative local depth and wetness. Permit local pours when combined with edit/1 | Water at a point alone conveys no guarantee about transport |
| lateral/1 | Requires water/1. Surface water can enter an adjacent cell under the specified probe | No promise of an identical flow field or general fluid accuracy |

Successful mutations return the value `{"committed":true}`, costing 18 bytes under bytes/1. Use compact ECMAScript JSON serialization with requested field order, no whitespace and finite numbers. Canonicalize depth with `Math.round(depthM * 1e9) / 1e9` before charging. Keep internal water state unrounded. This is a serialization convention. It does not establish nanometre measurement accuracy. Other numeric properties keep their finite values. The standard does not promise equal balances for observations that legitimately differ.

### Mandala binding

Address `[x,z]` uses metres, east and south positive, each in [−24,24). Negative z is inland. Point cover uses a 6 by 5 metre rectangle, inclusive at the lower edges and exclusive at the upper edges. Direct rain uses the containing half-metre cell centre. Thus cover and exposure have different sampling definitions at edges. A wet or flooded point can have directRain false.

| Required profile | Fields or actions |
|---|---|
| mandala/1 | roofX, roofZ in metres, covered and directRain as booleans, material as sand or stone, softness in [0,1] with rigid stone at zero |
| clock/1 | tick as an integer. These fixtures use 50 ms and at most 12,000 ticks per ADVANCE |
| water/1 | depthM in metres, wetness in [0,1] |
| edit/1 with mandala/1 | `["move",x,z]` to a declared anchor, `["rain","coast",true]`, `["soft","inland",0.35]`. Either region is valid. Rain requires a boolean and softness a number in [0,1] |
| edit/1 with water/1 | `["pour",x,z,volume]` with volume in cubic metres, greater than zero and at most ten |

The fixture anchors are (5,3), (6,−12) and (6,11). For the lateral/1 witness, start with fresh Mandala, pour 0.16 m³ at (5,3), then advance nine ticks. Depth at (5.5,3) must exceed 0.02 m. The original reaches roughly 0.0283 m. The replacement remains dry and must decline the profile. Passing this witness is necessary and insufficient to establish general hydraulic equivalence.

## 4. One program, two providers

The example runs these commands on fresh endpoints with no provider-specific branching.

~~~json
[
  {"op":"DESCRIBE"},
  {"op":"BIND","core":"mojulo/1","profiles":["mandala/1","edit/1","clock/1","water/1","bytes/1"],"budget":180},
  {"op":"APPLY","at":0,"actions":[["rain","coast",true],["move",6,-12]]},
  {"op":"ADVANCE","at":1,"ticks":40},
  {"op":"READ","address":[5,3],"fields":["tick","covered","directRain","wetness","depthM"]}
]
~~~

DESCRIBE is optional for this known binding. The executable example starts with BIND and obtains each subsequent revision from a receipt. A live caller should also check any required tick period or bounds before operating an unfamiliar provider.

| Receipt | Revision | Remaining bytes |
|---|---:|---:|
| Bind | 0 | 180 |
| Start rain and move roof | 1 | 162 |
| Advance 40 ticks | 2 | 144 |
| Observe exposed floor | 2 | 69 |

Both providers returned tick 40, covered false, directRain true, wetness 0.95 and depth 0.006 m. A second operator acting on revision 1 after the advance receives STALE. The transaction must be reconsidered against revision 2.

## 5. Where the existing architecture belongs

| Component | Observable behavior worth preserving | Keep private or replaceable |
|---|---|---|
| PCB | Which operations read or own a revision, profile dependencies | Module graph, imports, physical wiring |
| MMU | Addresses, projected values, invalidation and selected accounting rules | Cache strategy, retrieval index, context packing |
| World coprocessor | Transaction boundaries, clock semantics, declared physical behavior | Integration method, CPU or GPU placement |
| Sky and Ground | Declared frames, units, authored constraints and material semantics | Geometry construction, reference-image process, solver layout |
| GPU | Which world revision a frame depicts and whether observing changes it | WebGPU, shaders, packing, visual style |
| MCP and CLI | Equivalent request meanings and errors across adapters | Transport, tool names, process topology |
| SATI and catalysts | Any published event ordering, provenance or replay promises | SQLite schema, prompt layout, agent model |
| Interrupt controller | If standardized, trigger, event revision, delivery and acknowledgement semantics | Detector algorithm, thresholds, scheduler and recovery policy unless explicitly declared |

**Leave unassigned for now.** Interrupt delivery, autonomous controller installation, portable snapshots, rendering, source discovery and deterministic cross-provider replay are candidates for separate profiles. MMU 04's six misses in eight observations is a policy choice. The current work makes no portable interrupt or persistent-save guarantee. The reference does not install new production tools.

## 6. Release policy

1. Publish the compatibility manifest independently of the Mojulo application version. An application upgrade alone must never change the meaning of an accepted program.
2. Add capabilities under new profile names. Existing clients must explicitly opt in. A changed unit, address meaning, time guarantee, charging rule or error behavior requires a new major for the affected profile or core.
3. Keep the old binding through an adapter when possible. If a profile is removed, reject that binding before work begins and label the release incompatible for that workload. A new provider may support a different subset without claiming full parity.
4. Test unchanged client programs, receipts and negative cases. Compare only promised quantities. A provider declaration is a claim to verify. Missing behavior cannot be made compatible by accepting the same command spelling.
5. Before adoption, test an independently developed provider and real version upgrades. Keep the current profile IDs provisional until that review. Once published, do not reuse a retired ID for another behavior.

## 7. Reproduction and scope

In the portable archive, use Node 24.24.0 from docs/forward-context/isa. Run `node --test conformance.test.mjs` and `node example.mjs`. The example compares both complete receipt sequences and the included example.json records the expected result. Run the adjacent MMU 05 verification for the underlying controller and observation comparisons. For patch-only use, supply the archived Mandala HTML as described in the MMU README and run `node prepare.mjs` in mmu/compat first.

The reference is synchronous and in-process. It relies on provider-enforced rollback, honest capability declarations and exclusive mutation through the endpoint. Metering is per connection. Access control, distributed concurrency, durable identity and budget enforcement across new connections remain host responsibilities.
