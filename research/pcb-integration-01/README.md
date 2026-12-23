# PCB Integration 01 · Rattlewick

**Can someone build and revise a place through one command?** One fresh operator did. The operator chose the names, story, point placement, heights, paths and trip. The interface supplied a coastal settlement model, tide rules, routing, a publication boundary and SVG drawing. This trial measures discovery and use within that model. It does not test whether an operator invents the simulator, chooses this tool over the installed CLI, or can build an arbitrary 3D world.

![Rattlewick at low water](trial/map-1.svg)

## Try a new commission

Use Node 24. No packages or server are needed. From the repository root, keep the project outside the checkout.

    entry="$PWD/pcb.mjs"
    work=$(mktemp -d)
    cd "$work"
    node "$entry"

The menu is the whole authoring interface. Replace pcb.mjs in its usage examples with the absolute entry path when outside the checkout. Use one trusted writer and one working directory per project. No arguments discovers capabilities. The first accepted creation establishes revision 1. Use show for the current state and history for accepted changes. A forecast writes only a separate SVG. An edit requires the current revision. A duplicate edit returns the existing revision.

## What happened

The [protocol](protocol.md) and implementation were frozen at 0073871dfd807d08c5e41764502d52bb127cec65 before dispatch. See the [actual briefs](trial/brief.md), [submitted site](trial/site.json), [all four calls](trial/calls.json) and [evening forecast](trial/forecast-1-9ecc429d.svg).

| Request | Observed action | Result |
|---|---|---|
| A · Low tide | Discover, create | 8 places, 11 paths, 31 rule calls. Quay → Herring Steps → Key Gate → Smokehouse. |
| B · Unexpected tide of 2 m | Preview revision 1, show | 19 rule bodies ran and 12 were reused. No dry route. Both morning files remained identical. |

The quay and its link to Herring Steps are at 1 m. Eel Cut was already submerged. At 2 m the quay becomes wet and the route disappears. All eight location checks and ten path checks ran again, along with the route. Eleven endpoint height differences remained valid. Eel Cut still blocked the remaining path before it needed to read tide. The evaluation scans all rules and redraws the whole SVG. There is no measured wall-time improvement. Both deliveries succeeded on their first attempt without coaching. The operator was instructed to start here. Prior conversation was excluded and filesystem boundaries were cooperative.

## How the pieces connect

- [Entry point](../../pcb.mjs) restores the local project and checks its checksum and program fingerprint. The saved revision becomes the next owner's epoch. Each short-lived owner starts at revision zero. Acceptance adds one to the durable base revision. Validation uses the existing [world owner](../../control/lib/world/contracts.js).
- [Logical clocks](../../control/lib/world/clocks.js) account for one review plus executed rule bodies. A preview advances a private branch by one step while published time stays still. Climate is an authored input. The clock records a forecast step and does not simulate the passage of a real tide.
- [Settlement rules](site.mjs) feed scalar facts into [PCB 04](../../docs/pcb-04/engine.mjs). Its optional checkpoint restores the last read sets. Changing the story alone executes zero rule bodies. Editing a single deck in the test reruns only its availability and the route. [Depiction](map.mjs) reads the resulting state. Contour lines are illustrative.
- This applies the 1223 evidence principle through a separate Node checkpoint. It does not invoke the Bellwater SQLite notebook or geometry worker. The previous acceptance trace is kept with the site. Full prior traces and forecast histories are outside the normal project. Only the trial logger captured the complete four-call session.

## Reproduction and limits

From the repository root run the following commands without external dependencies.

    node research/pcb-integration-01/test.mjs
    node docs/pcb-04/test.mjs

The first command uses disposable storage and Node 24. It compares the four call results, both SVGs and the original project fingerprint, checks 180 configurations against clean evaluation and independent all-pairs distances, then tests stale and invalid writes, a no-op, a story edit, a deck edit and damaged state. Use LF source files for byte comparisons. The second is the existing theatre regression.

The editor assumes trusted local files and serial use. Checksums detect accidental damage. They do not authenticate callers. After creation the topology is fixed. The 71-call limit is checked after evaluation and before acceptance. For creation allow one rule per point, two per path and one route. The project file is atomically replaced separately from the map. Use render to recover a missing map. If a process dies mid-write, verify no writer remains before clearing a leftover .settlement.lock or temporary file. There is no project migration across program versions. This is a research branch and does not change the installed 3.3 CLI.
