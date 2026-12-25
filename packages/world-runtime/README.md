# Mojulo World Runtime

An ESM library for trusted local Node.js applications. Requires Node 24 or later with node:sqlite. The default world also needs Python 3.12 with sqlite3 and node on PATH. Set PYTHON to the Python executable if needed. Harbour uses Node alone. No npm dependencies, install scripts, network service or development checkout are needed.

Install the local archive from your project directory.

    npm install --offline ./mojulo-world-runtime-4.0.0-alpha.1.tgz

Save this example as start.mjs and run node start.mjs once in a new directory.

```js
import { createWorld, openWorld, harbourWorld, version } from '@mojulo/world-runtime'
import { writeFileSync } from 'node:fs'

const world = createWorld('./harbour', harbourWorld())
console.log(version, world.current.context.requirements)
world.act({op:'learn', from:'Ren', skill:'signals'})
console.log(world.propagation.changed)
const resumed = openWorld('./harbour')
const {svg} = await resumed.render({focus:'Tower'})
writeFileSync('quay.svg', svg, {flag:'wx'})
resumed.act({op:'walk', to:'Tower'})
console.log(resumed.current.at)
```

## Public API

- version is the installed package version. primeWorld() and harbourWorld() return independent editable definitions. constitute(definition) validates and copies one.
- createWorld(directory, definition = primeWorld()) initializes once. openWorld(directory) resumes. Paths resolve against the caller's current directory. Each operation closes its handles.
- session.current is a detached observation. session.look() refreshes without spending a turn. session.act(action) commits one turn. A rejection throws. Refresh and reconsider on a stale tick or author revision.
- session.constitution returns a copy. Change it and call session.edit(copy) to commit without spending a turn. Keep the resident, occupied region, starting region, native service assignments and learned skills. session.revision counts author changes. session.propagation describes the latest successful operation.
- await session.render({focus, angle}) returns a detached world view, camera selection and standalone SVG. Both options are optional. The renderer uses the CPU.
- In the default world, act with {op:'review'}, then {op:'walk',to:'V'} and {op:'pilot'}. In Harbour, learn dispatch from Bea at Tower before operating the Desk. Each save has 24 turns.

## Compatibility

The library uses the Phase 05 save format. New saves use SQLite user_version 2. Older Delta versions 0 and 1 support play but lack editable constitutions. Package version, save format, author revision and turn are independent. Bellwater checks its model identity. Keep the matching runtime version with archived saves. Back up the entire idle save directory including hidden regional folders and private host files. Use a single writer per trusted local save. Never open an untrusted directory as a save.

This package includes the regional providers and their runtime data. The Next.js workshop, CLI, MCP adapters and browser execution are separate distribution concerns. The bundled Three.js core license is under docs/4.0/world-engine/geometry/fixtures/base/LICENSE.
