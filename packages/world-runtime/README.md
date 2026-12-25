# Mojulo World Runtime

An ESM library for trusted local Node.js applications. Requires Node 24 or later with node:sqlite. The default world also needs Python 3.12 with sqlite3 and node on PATH. Set PYTHON to the Python executable if needed. Harbour uses Node alone. No npm dependencies, install scripts, network service or development checkout are needed.

Install the local archive from your project directory.

    npm install --offline ./mojulo-world-runtime-4.0.0-alpha.7.tgz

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

## Phase 07 · Living settlement

    mojulo-world town create living
    mojulo-world town preview Kiln
    mojulo-world town start Kiln
    mojulo-world town walk Kilnhouse
    mojulo-world town learn Apprentice glazing
    mojulo-world town walk Quay
    mojulo-world town export Living-Settlement.html

The fourth turn changes the watch from Ren to Bea. Inspect state.context.time
for clock readings, awake and dormant inhabitants, duties and available starts.
Use `mojulo-world town wait` to advance one turn or `preview` to forecast one wait.

In JavaScript create a world with `createWorld(directory, livingWorld())`.
Use `world.preview([{op:'start',clock:'Kiln'},{op:'wait'}])` to examine a
possible sequence without spending gas, then `world.act({op:'start',clock:'Kiln'})`
to commit the first action. Preview uses the session's last observed state.
Call look() to refresh a stale session. The browser supports the same preview.
The prime_world MCP tool accepts the living template and preview with ref
and optional actions. Commit through act with the observed tick and revision.

### Constitution

The optional time object is illustrated in world/settlement.json.

- sun has an ordered phases array and a positive integer every (1–24).
  Each successful turn advances the Sun's elapsed count. At each multiple
  of every it emits one pulse and advances one phase, wrapping at the end.
- moons maps local names to phases, every, parent, during and optional startAt.
  A parent is Sun or another Moon. A Moon counts parent pulses when active
  in the outgoing phase. Its own pulse can advance descendants on the same
  turn. A closed parent window pauses the entire subtree without resetting it.
  A startAt region requires an explicit start there during an open window.
  The newly started Moon begins at zero in the next moment. Cycles are
  rejected and each world supports up to 64 Moons.
- wake maps inhabitants to clock and during. A sleeping teacher is unavailable.
  A dormant resident can wait. Unscheduled inhabitants stay awake.
- duties maps each role to a priority list. The first awake inhabitant holds it.
  A role can be vacant. Watch changes, waking and sleeping appear in
  propagation.events on a turn. Assignments are recomputed from the moment.
- Laws may require phase:Kiln:Firing, awake:Ren or duty:Watch:Ren. These facts
  drive the same dependency index as capabilities and never become learned skills.

Zawarudo holds the current moment during inspection, rendering, editing and
speculation. Forecasts support wait and start within the remaining 24-turn
budget. They do not run arbitrary regional actions. There is no background
timer. Edits keep elapsed counts by clock name and reinterpret them under the
new rules. Removing a clock discards its count. Existing untimed saves retain
their original behavior. Use alpha.7 or later to reopen timed native saves.

## Phase 08 · SATI, Skandha and World as Guru

    mojulo-world school create school
    mojulo-world school observe Ren Flow
    mojulo-world school teach Ren Iva Flow
    mojulo-world school teach Iva Bea Flow
    mojulo-world school turn W
    mojulo-world school observe Iva Flow
    mojulo-world school teach Iva Bea Flow
    mojulo-world school inspect
    mojulo-world school walk West

In JavaScript start with `createWorld(directory,schoolWorld())`. In MCP use
the school template. Both take actions such as `{op:'observe',who:'Ren',question:'Flow'}`
and `{op:'teach',from:'Ren',to:'Iva',question:'Flow'}`. Each successful action
costs one turn and uses conditions immediately before time advances. The
operator chooses the participants. They must be awake and in the resident's
current region. Observations read installed world facts, never supplied answers.

Add an optional inquiries map to a constitution. Each key names a question.
For example `"Flow":{"at":"Desk","read":"water"}` reads the RIVER water side.
Other readers are keeper at RIVER, phase:Clock, duty:Role and exit:Destination.
The exit reader measures the resident's current travel permission. A dormant
clock or vacant role gives no observation. Add `"scope":"Sun"` or a Moon name
to distinguish phases. A scoped lesson can be observed, used or passed on
only in its active phase. Without a scope it remains active until superseded.

SATI keeps an append-only sequence for each native world. The applicable
belief for a holder, question and scope is the latest original observation
they received. The same or older evidence cannot replace it. Retelling keeps
the original witness and age. Correcting a lesson leaves the original intact.
An observation counts as evidence about its turn, not a timeless truth.
There is no automatic inference, independent investigation or truth guarantee.

Skandha exposes `state.context.knowledge` with events, beliefs, byQuestion and
byWitness. IDs index the same event sequence. The origin field refers to the
direct observation, via points to the immediate teaching source, and previous
points to the holder's prior record for that scope. Those indexes and
operator views do not grant inhabitants access to each other's beliefs.
Existing witnessed questions must retain their meaning. Add a new question
when changing the subject, source location or phase scope.

A law can require `believes:Bea:Flow:W`. It tests Bea's applicable belief.
Keep physical constraints separate. A change in the world can leave a belief
outdated. Only a new observation or newer teaching updates it. The portable
checkpoint carries the event sequence. Import checks the chain and schema
but cannot authenticate history supplied by an external file. Use alpha.7
or later with evidence-bearing saves. The 24-turn budget still applies.

Run `node world/sati.test.mjs` in the source checkout for the evidence cases.
