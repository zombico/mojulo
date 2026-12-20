# Study 18 · ISA review and integration handoff

**Accepted with amendments.** Forward Context owns semantic compilation, discovery, PCB traversal, context construction and verification of user intent. The ISA side owns the instruction contract, MMU, interrupt semantics, provider compatibility and physical conformance. Both sides should agree on the task rubric before recruiting operators.

## A. Ready for integration

Consume Mojulo-Catalogue.json as a read-only sidecar. Schema mojulo-capabilities/1, catalogue revision 0.1.0, ISA candidate 0.1, core mojulo/1. This is a narrow study fixture. Its operation list covers water tasks only. An absent entry outside this scope means the catalogue cannot establish the guarantee. It says nothing about all future providers.

Join the catalogue to DESCRIBE by exact core and profile IDs. DESCRIBE is authoritative about what is installed. The catalogue defines what the names promise. The conformance run records what an instance demonstrated. Keep those three records distinct. Pin a catalogue revision to each trial. The core and existing providers are unchanged.

The endpoint requires its address profile. For each selected action or witness, union its required profiles with that address profile, follow profile dependencies transitively and pass the explicit set to BIND. Matching a water depth field never establishes transport. An exclusion says what one declaration alone cannot establish. It does not cancel a separate positive guarantee. Preserve this distinction in PCB traversal. An unresolved capability is a gap in proof, not evidence the physical effect is impossible.

A read requires mandala/1 and water/1. A local pour adds edit/1. Time progression adds clock/1. Certifying the transport fixture also requires lateral/1. Only water/1 is a profile dependency of lateral/1. Edit and clock are needed to conduct this particular experiment. Hard-coding them as dependencies of transport would reject a future read-only provider that can certify archived results.

## B. Amend the benchmark

Split the original ambiguous question into two requests. Keep the following expected outcomes in the evaluator only.

| Intent | Mandala | Columns |
|---|---|---|
| Read depth at the adjacent point in the fresh fixture | Return 0 m | Return 0 m |
| Measure the neighbor after the pour and report whether it exceeds 20 mm, accepting either answer | Yes | No, within this model |
| Require a provider certified for lateral transport and demonstrate the witness | Pass | Reject before writing |
| Guarantee a physical boot-shaped depression at ten minutes | No advertised proof | No advertised proof |

If the user requires real transport physics even for a measurement, require lateral/1. A local-only measurement cannot decide how water would flow in a more complete model. For the boot case, identify missing functions without trying invented profile names. No mutation is justified on either provider.

The positive transport trace read 0.028327018 m at revision 2. The initial reading and separate no-pour control were both zero. The local-column provider returned UNSUPPORTED at revision 0 on the identical binding. A deliberately mislabeled column provider accepted the binding and failed the witness with zero measured depth. This last case is an evaluator control. An operator with only DESCRIBE cannot detect a dishonest declaration in advance. Score binding and post-execution verification separately.

## C. Forward Context dependencies

1. Freeze cause, observation and preservation obligations before exposing provider names. Change only the representation between the four views. Derive prose and edges from the same facts. Study 17's disputed prerequisite is a useful wording control.
2. Keep traces, witness-to-profile answer lists and operator scoring outside the blind brief. Supply the fixture parameters equally to every arm. Prevent DESCRIBE or a raw sidecar from bypassing the intended view. Record any follow-up relationship lookup separately.
3. Record the provider and catalogue versions, exact binding, closure, failed obligation, first write, final revision, observed point and tick, and evidence for each decision. Separate catalogue bytes, DESCRIBE traffic and bytes/1 charges. If metering is required, request bytes/1 and a budget explicitly. The supplied traces are unmetered.
4. Gate the second exercise on a witnessed contact, physical deformation, reference-height sampling and retained displacement after unloading. At 50 ms per tick, ten minutes equals 12,000 ticks, exactly the candidate per-call maximum. Check the endpoint's clock and limits first. Measure the height before loading, immediately after release and at the deadline, against an unloaded control. Use multiple samples to distinguish shape from a single dip. Define minimum depth, shape tolerance, load and substrate before testing. A single removal-time and deadline comparison establishes the endpoint only. Continuous persistence needs an interval witness.
5. Include a provider with contact and displacement but no retention guarantee. Keep the outcome out of the ISA. No new instruction or interrupt profile is required for the water checkpoint.

## D. Replay

From docs/forward-context/isa/study18 in the archive, run sha256sum -c pinned.txt, then node verify.mjs and compare traces.json with expected.json. From its parent run node --test conformance.test.mjs. Node 24.24.0 was used. The clean fixture and operator trials must have separate worlds. The package supplies the ISA checkpoint and deliberately defective control. Fresh-agent comparison remains with Forward Context.
