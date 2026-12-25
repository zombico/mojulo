# Cessation · World Engine research lock

**An unresolved question may persist indefinitely. Its presence alone grants no authority to initiate computation.**

This is a governing obligation for new World Engine research. The adjacent module is a serial reference implementation. Bellwater publication, control-plane behavior and existing authority rules remain unchanged.

## When work may begin

An external change, a commission, an authorized user request or an independently observed discrepancy may grant a finite investigation. The host owns the grant, its stable identity, the demanded outputs and the resource ceiling. A new operator, a handoff, an internal evidence write, a retry with a fresh label or an unanswered question cannot renew that grant. Record a discrepancy under the causal event that exposed it. Escalation beyond the budget requires an independent decision.

## What must awaken

1. Resolve the physical inputs and the current rule for each demanded result. Check the dependency graph before evaluation. Reject cycles and unknown dependencies. Bound depth for a recursive adapter.
2. Retain certified observations whose evidence still applies. A matching answer alone does not establish that its evidence is current. Store provenance separately from the displayed value.
3. Look for equivalent certified inputs, even under another name. Version the measurement contract, site, geometry, configuration, sampling and controls as applicable. Recompute a changed predicate from a valid raw trace when possible. A change of label alone need not invalidate evidence.
4. Request each distinct missing measurement once within the grant. Keep unaffected results intact. Park stale work outside current demand. Do not publish a parked or failed result as current.
5. Stop on completion, failure or exhaustion. Persist deferred and failed items without requeueing. A known setting may return without new measurement if all dependencies still match.

## Why the reference stops

For one admitted event, the pending set is finite and no larger than the budget. Each first settlement removes one ticket. Duplicate delivery and late duplicate settlements create no work. With bounded completion or timeout for each ticket, the set reaches zero. The host may then rest while the archive remains incomplete. This argument assumes finite input and a trusted host. It does not prove termination of arbitrary solver code or an infinite external event stream.

The host must serialize admission, settlement and persistence, prevent overlapping grants for the same work, validate returned evidence, and reject stale publication against the current revision. A timeout is a failed settlement. Require explicit recovery after a crash. Retain event identities for the replay horizon. Use an atomic outbox for distributed dispatch. The in-memory example supplies no durable queue, worker watchdog, authentication or distributed coordination.

## Acceptance

Run `node --test cessation.test.mjs` in this directory. Catapult Mojulo 15 supplies the unchanged-world and reactivation cases. Catapult Mojulo 16 distinguishes changed physical support, reuse, selective measurement and dormancy. A successor should be able to explain both why an item woke and why the remaining items stayed quiet.

## Evidence from the water station

In Catapult Mojulo 15, ten unchanged operator visits produced zero measurements. Two later changes required two measurements. A separate outlet change made three of eight retained answers wrong under the previous key.

In Catapult Mojulo 16, a fresh operator resolved physical wiring and wrote a selector for a bounded station. One edit invalidated ten of fifteen leaf observations. Two were outside demand. Three used other archived measurements. Five shared three new measurements. An unchanged lamp sometimes needed a new trace, while a changed lamp sometimes needed only a different archived trace. The selector met the minimum trace count on the original case and five held variants, with zero new measurements on redelivery.

These results assume deterministic traces and declared physical equivalence. Use the Catapult Mojulo 16 study bundle for the operator submission and replay. The generic reference tests exercise admission and settlement separately.
