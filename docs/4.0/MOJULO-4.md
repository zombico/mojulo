# Mojulo 4.0 Alpha · 21 December 2026

**Start with the change the creator expects to make next.** A director asks for a quiet station where the cliff becomes legible on approach. Later they want to move a lamp. Which surfaces should respond? Which parts of the scene must stay quiet? Can a successor recover why?

This baseline preserves those relationships through edits. It combines world, observation, authority, painting and transfer studies in one checkout. Their integration into a single production runtime remains open.

## Prime World runtime

[Phase 15 integration audit](CORE-AUDIT.md) compares the 3.3 application, 1224 research and Phase 14. Run `node world/audit.mjs` to check the installed and source interfaces together.

[Create, reopen and operate a persistent world](../../world/README.md) with Node 24 and Python. Run `node world/test.mjs` for the focused lifecycle checks.

## 1224 research consolidation

[CASCADE](../../research/cascade/README.md) connects the settlement editor, command host, world clock and inherited guides in one playable example. The agent choosing a command and the player making a move use the same saved map. The current session supplies the deadline. Changing that deadline leaves the map revision intact.

To reproduce the decision, select Storm, visit Sand Spit and return to Shard Slip. Ask Beacon. Repeat in Long Storm. Only the shorter session requires an undo. The original fastest time and tour record agree across both editions.

Read [the current skandha](SKANDHA-1224.md) for the conceptual synthesis and [the evidence inventory](../../research/1224-consolidated/README.md) for PCB and Game Payload replay commands.

## Bellwater research runtime

For the December 23 private comparison and the two-stage operator study, see [Bellwater 1223](../../research/1223-bellwater/README.md).

For the resident Stand, start with the [consolidation handoff](world-engine/HANDOFF.md). The [local runtime](world-engine/README.md) runs in isolation from the control plane. Its acceptance tests are separate from the baseline check below.

## Start a commission

1. Choose the [working agreement](../Mojulo-4.md). In [Freestyle](../Mojulo-Freestyle.md) the artifact and its source carry the decisions. In Engine the project retains the relationships and regenerates affected outputs. Either can run autonomously. Freestyle needs no project conversion or Mojulo runtime.
2. Record the request, its authority, what must survive and one observable acceptance condition. Mark guesses explicitly. See [Intelligence](INTELLIGENCE.md).
3. Identify the smallest shared state that supports the next edit. Assign responsibilities with [Architecture](ARCHITECTURE.md). Engine agents can consult [Forward Context](../forward-context/entry/README.md) for bounded discovery.
4. Build one revision, inspect it from a second use or view, then change one fact. Check consequences and preservation against the [world contract](WORLD.md).
5. Leave the editable work, decision record and unresolved judgments with the next author. Consult [Evidence](EVIDENCE.md) before claiming a capability.

## What a lock means

A lock is a design obligation for subsequent 4.0 work. A replacement implementation must preserve its observable guarantees. To revise one, identify the affected guarantee, give a failing case, document the successor rule and update its evidence. A study may explore another rule when it labels the departure.

Creative authority, shared state within a work, revision ownership, bounded observation, selective realization and replay are durable. Models, APIs, UI, storage engines, depiction algorithms, thresholds and schedules remain replaceable. The alpha designation leaves package versions and release policy unchanged.

## Verify the checkout

For the combined research run use Node 24, Python 3.11 or later, Bash and LF checkouts. Run from the repository root.

```sh
npm ci --prefix control --ignore-scripts
node docs/4.0/check.mjs --consolidated
```

This includes the baseline below, [bounded work](world-engine/cessation/CESSATION.md), Bellwater, Gravity 28, PCB, RIVER, the playable CASCADE build and Game Payload. The [inventory](../../research/1224-consolidated/README.md) distinguishes automated replay from creative review. The published package keeps its existing version.

From the repository root with Node 22.14+ or 24, npm and Python 3, install the control dependencies once and run the checks.

```sh
npm ci --prefix control --ignore-scripts
node docs/4.0/check.mjs
```

The runner exits on failure. See [coverage and exclusions](EVIDENCE.md) before interpreting a pass.
