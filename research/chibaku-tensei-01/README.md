# CHIBAKU TENSEI 01 × World Boot × Reconstitution

Three independent readings recovered the same dependency order in the Node runtime. None recovered the proposed five necessary stages. The smallest persistent world had neither a temporal schedule nor a route. A later edit made it traversable without spending a turn.

## Protocol

Base commit 5eaa06c53d4d531df08c8e528751e6a36940ccb8 (Phase 34). The agents read the packaged alpha.52 implementation. Git blob IDs matched the base for world/{index,host,store,turn,constitution,bifrost,templates}.mjs and control/lib/world/catalogue.mjs. This was a targeted comparison, not a checkout-wide audit.

Three context-isolated runs with identical briefs except scratch paths. Count literal recovery only when the agent independently separates and orders all of constitution, activation, contention or evaluation, retention, and inhabitable manifestation as necessary for boot. Optional operations or merged stages fail that strict test. Record any shared dependencies separately. Reopening must preserve decisions without replaying side effects. Do not score metaphorical matches.

The comparison rule was recorded by the coordinator during the runs before receiving the answers. It was not shown to readers. Brief with paths normalized:

> Independent code study. Use only [package] (Mojulo alpha.52 runtime sources). From the implemented primitives, infer the minimal ordering, if any, by which a world comes into being and can continue after reopening. Choose your own decomposition. Cite code and test a counterexample. Use Node 24 and scratch [private path] only for any writes. No outside sources or communications. Return your findings directly in under 240 words, with ordering first. Flag any prior exposure to a proposed answer.

All three reported no prior exposure. Separate agent contexts used the same model family and source, with separate requested scratch paths on a shared machine. The brief names reopening. Agreement measures recovery of implemented dependencies, not independent invention of a universal architecture.

## First statements, verbatim

**A** — Validate and materialize the definition → place its resident at tick 0 → derive and validate the first view → atomically commit the definition and mutable state → reopen by loading those facts and rebuilding the view → apply an available action, advance the tick, and commit again.

**B** — Validate a definition containing a resident located in a region → initialize tick 0 and project the resident’s view → commit the definition and state → reopen by loading and reprojecting the committed state → perform a permitted action and commit its effects. Reopening can precede the first action. Subsequent actions can proceed in the same session.

**C** — Validate a definition with a resident in a region → initialize at tick 0 → derive and validate the first view → commit → reopen by loading saved facts and rebuilding the view → apply a permitted action and commit again.

A tested linked places without authored time. B introduced a link by edit after an unsuccessful wait. C separated revision from tick across restarts. B and C reported three-process tests. The replay below uses fresh sessions within one process.

## What the runtime requires

| Dependency | Source | Interpretation |
|---|---|---|
| Valid resident and place together | world/constitution.mjs 76–97, world/index.mjs 56–57 | Joint constraint, no required authoring order |
| Initial state before projection | world/store.mjs 81–110, world/turn.mjs 150–155 | Tick zero exists without an authored clock |
| First view before successful commit | world/turn.mjs 237–262, world/store.mjs 155–185 | View means available context, not pixels. Database setup starts earlier inside the transaction |
| Saved state before renewed projection | world/index.mjs 17–35, world/bifrost.mjs 6–32 | Reopen uses look. The projection can be rebuilt |
| Permission and freshness before an ordinary move | world/turn.mjs 166–234, 258–262 | The next move need not exist at boot. Reopen is optional during continuous play |

The five-stage hypothesis predicted mandatory activation and contention before retention, then manifestation. A quiet save defeats that necessity. If manifestation means a resident view, it already occurs before commit. If it means rendering, it can be omitted. Neither reading supports the strict order. This leaves the ordering of real interventions open.

## Replay

Run `node research/chibaku-tensei-01/check.mjs` with Node 24 and the runtime's Python dependencies. Tested with Node 24.24.0 on the packaged runtime. No runtime changes.

- Minimal fixture rejected a dangling resident, accepted one plain place, preserved state after rejected wait, then reopened with a new link at revision 1, tick 0. Two walks with a reopen between them returned home at tick 2.
- All 20 templates rejected missing saves and duplicate creation and matched public state, constitution and revision on immediate reopen.
- Ten additionally rejected a stale action, survived directory relocation at tick 1 and agreed with uninterrupted execution after a second action and another reopen. Harbour and Shrine used learning and walking. The eight timed templates used waits. The other ten have boot coverage only.
- This does not test crash recovery, every possible next action, browser parity, GPU rendering or the full application. The execution order comes from source inspection. The tests check observable consequences.

## Next experiment

Hold the seed constant and vary one event across quiet reopen, denied operation, legal move, author edit and interrupted cooperative work. Record reads, decisions, writes, dependency invalidations and observable results, including absent operations. Compare uninterrupted and reopened paths. Verify actual cargo ownership and obligations before claiming that ongoing work resumes exactly once. Keep the elemental mapping out of future briefs and exclude this directory from blind evidence.
