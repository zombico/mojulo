# Mojulo World Engine · Consolidation 0.1

**One world, one resident Stand, one authoritative state.** The Bellwater research build combines geometry, measured experience, paging, interrupt handling, extension, approval and succession behind world.py. Start with python world.py in the extracted folder. README.md contains the command walkthrough.

## Ownership and lifecycle

| Responsibility | Implementation |
|---|---|
| Entry point | world.py returns JSON, exposes discovery and accepts scoped commands |
| Authoritative host | runtime.py owns the SQLite transaction, session, pending proposal, grant check and publication |
| Resident Stand | stand.py defines the portable observe, propose, check and report sequence |
| Local memory | bellwater.py compiles 12,288 measured cases into a ranked directory on first boot |
| World computation | geometry/live.mjs builds masks for requested weather and verifies approval with complete triangle meshes |
| Evidence | verify.py tests live state transitions. regression.py compares 480 prior decisions |

The world row is the source of truth. It holds the active screen, weather, revision, Stand program and count, session generation, pending proposal and last receipt. Skills, directory and event log share the same database. Each mutation runs under BEGIN IMMEDIATE. No daemon, model call or periodic poll is required. The process exits after each command.

A changed weather event increments the revision and marks work pending. A review uses the nearest historical weather cell, then checks the current geometry. The Stand compares the qualifying candidate with the actual installed screen. A compliant incumbent stays when the alternative cannot improve its score. Otherwise the host stores a proposal and ticket. A host decision consumes the ticket. A successful publication advances the revision once. Handoff rotates the session, clears pending work and preserves the Stand.

## What the machine can decide

| Result | Meaning |
|---|---|
| ASK_WIELDER | No objective supplied |
| NEED_CAPABILITY | No matching built-in or installed objective |
| INSUFFICIENT_EVIDENCE | The allowance ended before a screen qualified |
| INFEASIBLE | Even a superset of all allowed opaque components fails a required rain direction |
| KEEP | Retain the incumbent against this shortlist |
| RECOMMEND | Await host approval of a specific change |
| SUPPRESSED | Repeated event or last identical review with unchanged dependencies |

Weather and objective are explicit inputs. Unknown goals can be installed as four-weight policies. The runtime does not launch an external intelligence. A pending proposal must be resolved before a different review. The last-response cache is deliberately small.

## What changed since Shrine 41

The earlier command demo read a pair of recorded weather cases. This runtime accepts arbitrary inputs within the fixture's bounds. A Node worker builds obstruction masks from the physical scene. Candidate tests combine the base with their selected components. The same masks yield a conservative upper bound. The host independently rebuilds both complete meshes and checks all measurements before it commits. A mismatch aborts the transaction.

The first page contains eight historical leaders. Later pages interleave robust designs, seeded diversity and objective ranking up to 64 candidates. The floor requires 94 of 117 simulated rain paths in each of three directions. A successful page ends search. This preserves feasibility and can miss a higher-scoring design. The upper-bound proof relies on additive opaque geometry. It cannot be carried over to interacting fluid physics without new justification.

## Acceptance evidence

The local tests regenerated the 480 earlier candidate searches. All matched, including 411 qualifying candidates and 69 geometric infeasibility results. Those are regression comparisons over 160 shared weather conditions, not independent new trials. The end-to-end test separately exercises process restarts, installed goals, old sessions, rejected and competing publication requests, stale weather, over-budget requests and the distinction between exhaustion and proof.

On a fresh crosswind review, private proposed 000200111121. Only one of two simultaneous publication calls committed. The published state remained readable after restart. This is an experimental local host. The lock is held during geometry computation, trading concurrent throughput for simple publication semantics.

## Integration boundaries

This is a standalone Bellwater adapter. The World Tree and Mandala are represented by a fixed screen grammar and one local site. The host implements a local event and reducer path. General graph traversal, distributed INDRA or Bifrost services, live rendering, cross-world transfer and preference learning remain outside this build. The historical directory is static. New decisions accumulate in the event log and do not retrain the directory.

A static model fingerprint prevents writes across mismatched engine or geometry code. This release has no database migration tool. Keep the original release, database and host file together before changing versions. A local host grant helps separate intentional publication from ordinary review. It is not a security boundary against someone who controls the files or Python interpreter.

For a future repository integration, keep the host interface independent of Bellwater. Replace the fixed capability adapter behind ranking, search, geometry measurement and full verification. Preserve the current regression set while adding a second site. The original Three.js license is in geometry/fixtures/base/LICENSE.
