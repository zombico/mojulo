# MMU 05 · Can a controller survive a world replacement?

**Yes for the tested direct-rain contract.** The original controller, command interface and agent brief worked unchanged on a second implementation. Two fresh agents protected 653 and 661 of 720 ticks. The second world cannot answer questions about runoff faithfully. A controller requiring that capability should be refused at binding time.

This experiment replaces the world under the archived Mandala studies. It does not compare two released versions of Mojulo. The reusable result is a proposed versioned observation profile and a set of checks for future providers.

## What stayed fixed

The baseline is the archived Mandala simulator loaded by the existing digest-checked harness. The alternative in world.mjs imports its initial terrain and material data. It advances its own column model, using millimetres for anchors, milliseconds for time, a two-bit weather mask and micrometres for water depth. The full world routes water between neighboring cells. The alternative keeps water local to each cell. Neither rendering nor the production MCP is involved.

The source hashes in frozen.txt pin the MMU 01 session, original observer, MMU 04 controller, operator interface and brief plus the new profile and adapter. The live directories preserve the exact CLI and instructions. Their engine modules route weather through two exposed probes and re-export the original controller. The probes provide a precomputed series of independent weather observations. Operators only saw packets for completed ticks. Roof commands were then replayed against actual pad exposure. This is appropriate for externally imposed weather and would need a closed feedback loop for action-dependent signals.

## Compatibility evidence

| Workload | Result | Limit |
|---|---|---|
| MMU 01 · constrained access | 99 commands across six logs agreed under the new depth encoding | 56 original receipts were byte-identical before normalization |
| MMU 02 · resume | 32 read and edit receipts across six migrated worlds matched exactly | The import projects the saved state. No claim of lossless reverse migration |
| MMU 03 · range | All 480 direct-exposure outcomes matched across four recorded plans | Reused original actions |
| MMU 04 · interrupts | Four 720-tick action and exposure traces matched, including all packet times and response budgets | Reused original decisions |
| Sensor sweep | Both exposed probes reproduced weather and flip histories across 200 seeds | Sensor test only |
| Geometry | All 27,648 cell-position comparisons agreed for cover, rain, material and softness | Three declared anchors only |

Two fresh operators independently used the unchanged MMU 04 brief. Neither received solver instructions or the other agent's transcript.

| Weather | Alarm ticks | Replies | Protection | Logical traffic |
|---|---|---|---:|---:|
| Original pilot | 144, 329, 537 | F, S, F | 653/720 · 90.69% | 105 bytes |
| New seed 510819 | 120, 335, 561 | F, S, F | 661/720 · 91.81% | 105 bytes |

Each result matched the original simulator tick for tick for the same decisions. The 105 bytes include 90 logical bytes of previous-weather bits and three five-byte packets. The cap excludes prompts, reasoning and shell overhead. One fresh start per schedule gives no reliability estimate. Both schedules share the same pattern of regime changes.

## Two compatibility failures

**Encoding changed affordability.** The old depth reading was 0.006000000000000227 m. The new reading was 0.006 m. Seven of the 99 commands returned different numerical payloads. The remaining budget propagated the difference to later receipts, leaving only 56 entirely identical. With a budget sized for the shorter reading the old session denied the observation. The optional depth-nm/1 profile rounds projected metres to nine decimal places before charging either provider. All 99 new receipts then agreed between providers. The historical logs remain untouched. This is a versioned change in metering, not a claim of nanometre physical accuracy.

**Identical names hid missing physics.** A 160 L pour at (5,3) followed by nine ticks produced 28.327 mm at (5.5,3) in Mandala and zero in the replacement. That difference crosses the original 20 mm boot pickup threshold. Both implementations can report depth in metres, but a controller depending on water transport needs lateralFlow. The replacement excludes it. A useful test of controller portability must include a case that should fail.

## Design for the next release

Use contract.json to declare an observation version, clock, required semantics, optional capabilities and exclusions. Use bind.mjs to check the caller's declared requirements before mutation. It rejects incompatible versions, clock changes, unknown encodings and missing capabilities. It trusts provider declarations. The replay and negative controls check whether those declarations deserve trust. The binding is opt-in. Legacy callers that skip it have no protection against semantic mismatch.

Keep the controller, addresses, units, tick semantics, transaction guarantees, observation encoding and fixtures stable. A new provider owns the translation of coordinates, weather sensing, saves and actions. New features should carry distinct capability names. A solver lacking a required behavior must decline the workload or route it to a compatible provider.

Remaining implementation ties include the Mandala save layout, the observer's use of player and mark records, a fixed 50 ms clock, three legal anchors, a two-region sensor convention and the assumption that exactly one region receives rain. The experiment moved those concerns into the host. It did not remove them.

## Reproduce

From docs/forward-context/mmu/compat in the portable archive, use Node 24.24.0 and run sh verify.sh. It checks the frozen sources, regenerates terrain.gz from the archived world, runs six tests, rebuilds the audit and compares results with expected.json. The two live transcripts are replayed without new model calls. For a fresh trial, work in a separate copy, remove only its live session log, and provide the corresponding BRIEF.md and ID irq. The cumulative patch applies to the original forward-context base. For patch-only setup see the parent README for the external Mandala HTML.

The replacement can run from terrain.gz without loading the original simulator. The comparative tests require both. The package includes the prior studies and their recorded decisions.
