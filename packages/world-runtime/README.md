# Mojulo World Runtime

An ESM library for trusted local Node.js applications. Requires Node 24 or later with node:sqlite. The default world also needs Python 3.12 with sqlite3 and node on PATH. Set PYTHON to the Python executable if needed. Harbour uses Node alone. No npm dependencies, install scripts, network service or development checkout are needed.

Install the local archive from your project directory.

    npm install --offline ./mojulo-world-runtime-4.0.0-alpha.5.tgz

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

This package includes the regional providers and their runtime data. The Next.js workshop, MCP adapters and browser execution are separate distribution concerns. The bundled Three.js core license is under docs/4.0/world-engine/geometry/fixtures/base/LICENSE.

## Terminal

The same install provides the mojulo-world executable. From the project where you installed it, use npx --no-install mojulo-world, or use the executable directly in an npm script. Run with --help or --version for discovery.

    npx --no-install mojulo-world port create harbour
    npx --no-install mojulo-world port inspect > draft.json
    npx --no-install mojulo-world port edit draft.json
    npx --no-install mojulo-world port learn Ren signals
    npx --no-install mojulo-world port render quay.svg Tower
    npx --no-install mojulo-world port walk Tower
    npx --no-install mojulo-world port export harbour.json
    npx --no-install mojulo-world port export --private my-backup
    npx --no-install mojulo-world my-backup look

Change draft.json's definition before edit. For example, add Garden with kind place under regions and append ["Tower","Garden"] to links. Keep the top-level tick and revision intact so stale drafts fail. The state and propagation fields are observational. Applying an unchanged definition has no effect. A bare definition is also accepted with an optional expected author revision. With no version specified a bare definition replaces the latest one.

Use create prime for Bellwater, Violet and RIVER. Use create FILE.json to start from an exported layout. Use play for an interactive session. Look returns local state. Inspect includes the full author definition. The terminal form is SAVE COMMAND. File inputs accept - for stdin. For example, after entering Tower, run

    echo '{"op":"learn","from":"Bea","skill":"dispatch"}' | npx --no-install mojulo-world port execute -

Execute accepts one action. For a conditional action, pass {"tick":2,"revision":0,"action":{"op":"walk","to":"Quay"}} using the actual observed tick and revision. Execute returns the updated inspection including the transition trace. Each one-shot invocation opens a fresh session. Errors return nonzero status and JSON on stderr.

Render writes a new standalone SVG. Optional arguments after the filename are a linked exit and camera angle in degrees. Export writes a new JSON definition with no progress or host credentials. Review authored content before sharing. Export --private creates a new resumable directory including the active regional databases and Bellwater supervisor credential when present. Keep it private. Never upload it as a public project. Use a separate destination outside the save with a trusted parent. Neither export is an executable browser build.

## Local browser runtime

Run `mojulo-world-browser ./prime-browser` to build the static viewer and runtime in a new directory.
Serve that directory on localhost or HTTPS. Use `mojulo-world SAVE export --browser NEW.json` to
resume a copy of a saved world there. See world/browser/README.md for the browser API and limits.

## Single-file export · Phase 06E

    mojulo-world SAVE export World.html

The destination must be new. The library equivalent is
`import {exportHTML} from '@mojulo/world-runtime'` followed by
`const html = exportHTML(saveDirectory)`. This synchronous operation reads one
committed checkpoint and embeds the local player. Share the HTML alone.
The recipient can open it in a modern browser without installing Mojulo.
See world/browser/README.md for local persistence and portability.

## Return a playable world · Phase 06F

    mojulo-world harbour-return import Iva-turn-6.html
    mojulo-world harbour-return inspect
    mojulo-world harbour-return export Updated.html

Use a new destination. The import accepts saved standalone HTML or a public
checkpoint JSON file. From JavaScript use `importWorld(newDirectory, text)`
from `@mojulo/world-runtime` with file contents or a checkpoint object.
It returns an open native session. Original saves are never replaced.
See world/browser/README.md for the studio workflow and persistence limits.
