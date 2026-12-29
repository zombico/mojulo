# Mojulo World Runtime · Maintainer reference

The [installed guide](USAGE.md) is the package entry point. This checkout keeps the development history and earlier API notes.

See [Exports and Recovery](world/EXPORTS.md) for web and Electron targets, inspecting a handoff and recovering a private world.

See [Stand, Star Platinum and MAHORAGA](world/GUIDANCE.md) to preview a route, protect a turn reserve and check previous advice.

See [One World, Many Manifestations](world/MANIFESTATIONS.md) for resident views and PNG export.

See [One Instrument, Many Observations](world/INSTRUMENTS.md) for the offline field notebook, the `--instrument` commands and the `@mojulo/world-runtime/instruments` library.

See [One Game, Many Entrances](world/GAMES.md) for `--game inspect` and `--game resume`.

See [One Object, Many Forms](world/OBJECTS.md) for the assembly editor, measurements, SVG drawings and scaled STL plates.

See [Character Creator](world/CHARACTERS.md) in the installed package for resident identity, wardrobe edits and checkpoint portability.

An ESM library for trusted local Node.js applications. Requires Node 24 or later with node:sqlite. The default world also needs Python 3.12 with sqlite3 and node on PATH. Set PYTHON to the Python executable if needed. Harbour uses Node alone. No npm dependencies, install scripts, network service or development checkout are needed.

Install the local archive from your project directory.

    npm install --offline ./mojulo-world-runtime-4.0.0-alpha.52.tgz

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

See [One Character, Many Performances](world/PERFORMANCES.md) for the take editor, frame inspection and exports.

## Public API

- version is the installed package version. primeWorld() and harbourWorld() return independent editable definitions. constitute(definition) validates and copies one.
- createWorld(directory, definition = primeWorld()) initializes once. openWorld(directory) resumes. Paths resolve against the caller's current directory. Each operation closes its handles.
- session.current is a detached observation. session.look() refreshes without spending a turn. session.act(action) commits one turn. A rejection throws. Refresh and reconsider on a stale tick or author revision.
- session.constitution returns a copy. Change it and call session.edit(copy) to commit without spending a turn. Keep the resident, occupied region, starting region, native service assignments and learned skills. session.revision counts author changes. session.propagation describes the latest successful operation.
- await session.render({focus, angle}) returns a detached world view, camera selection and standalone SVG. Both options are optional. The renderer uses the CPU.
- In the default world, act with {op:'review'}, then {op:'walk',to:'V'} and {op:'pilot'}. In Harbour, learn dispatch from Bea at Tower before operating the Desk. Each save has 24 turns.

## Named Studio worlds

Use the same absolute MOJULO_HOME as the dashboard. Run `mojulo-world --studio visit inspect` to open the Studio save named visit, or `mojulo-world --studio visit import your-file.html` to create it from a public export. Plain directory arguments still address standalone folders. Only named Studio worlds are included in the Studio data backup. Stop writers and run `mojulo script pack-data --out my-backup.db.gz` with the matching core package. Keep that file private. Restore into an empty home with `mojulo script unpack-data my-backup.db.gz`.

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
their original behavior. Use alpha.8 or later to reopen timed native saves.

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
but cannot authenticate history supplied by an external file. Use alpha.8
or later with evidence-bearing saves. The 24-turn budget still applies.

Run `node world/sati.test.mjs` in the source checkout for the evidence cases.

## Phase 09 · Within reach

    mojulo-world quay create wharf
    mojulo-world quay learn Ren signals
    mojulo-world quay review
    mojulo-world quay walk V
    mojulo-world quay fit Iva Short
    mojulo-world quay pilot
    mojulo-world quay fit Iva OneHand
    mojulo-world quay ring Iva
    mojulo-world quay fit Iva Full
    mojulo-world quay pilot

The first pilot request is expected to fail by 0.355 mm without advancing
the save. OneHand reaches the levers but cannot use two hands. A bell strike
at Slip reveals two stations with OneHand and four with Full. The echo follows
PCB-open paths, halves each hop and stops below 0.5 J. It lasts until the next
paid turn. The last strike persists and the example R gate requires Iva to
be the most recent ringer. Violet movement and winning-route rules still apply.

Use wharfWorld() with createWorld or the wharf template in studio and MCP.
Use fit with who and body, ring with who, and train with who, from and skill
for a non-resident pupil. For example at B, train Bea Ren signals, fit Bea
OneHand, then ring Bea. Learn still teaches the resident. Co-present awake
inhabitants have independent fits and training. The operator selects actions.
Changing body is a turn. It preserves identity, training, evidence and clock
continuity. Body names select reusable profiles, not exclusive inventory.

### Constitution and measurements

See world/wharf.json. An optional embodiment provides bodies, an initial fit
per inhabitant, and controls. A body specifies scale (0.85 to 1.15) and hands
(0, 1 or 2 available). A control binds a region and operation to a distance
in metres (0.42 to 0.75), a hand count and a skill or null. Enter applies at
the destination. Other controls apply where the action happens. Pilot requires
pilot training. Ring requires a bell control. Other operations keep existing
behavior unless bound. Use the law prerequisite rang:NAME to depend on a
particular last ringer. Edits must retain fitted profiles and trained inhabitants.
Use alpha.8 or later for these saves.

Inspect state.context.embodiment for local actors, skills, measured reach,
control shortfalls, choices, last impact and any current echo. A physical
check is necessary but route, training, law and time checks still apply.
The Stand's pilot program remains owned by the Bellwater resident.

The runtime projects the symmetric extension math from RECONSTITUTION 12,
Humanji H18 clay.pose, fictional Iva episode 9 (fiction/1), and the Wharf
striker's normal energy loss from Rupa contactResponse. The one-second stroke
uses a 5 ms backward difference, 0.45 kg per available hand and a steel
restitution of 0.5. These are simulation assumptions. This release covers
fitted reach and available hands on one rig. It uses illustrative geometry
and does not simulate arbitrary anatomy, deformable meshes or general dynamics.
All human inhabitants in Mojulo procedural simulations are fictional.
Their identities, circumstances, relationships and appearances are procedurally
generated. Any resemblance to an actual person, living or dead, is coincidental
and unintended.

## Phase 10 · Ferry watch (alpha.9)

    mojulo-world ferry create ferry
    mojulo-world ferry perspective Iva
    mojulo-world ferry attend Iva
    mojulo-world ferry export Ferry-Watch.html

Or use `createWorld(directory, ferryWorld())`, `world.perspective('Iva')`
and `world.act({op:'attend',who:'Iva'})`. The browser session has the
same methods with asynchronous actions. Inspect the ferry definition to
author budgets, turn prices, evidence freshness, destination values, arrival
deadlines and prior probabilities. The planner considers one investigation
and one adjacent crossing. It commits only a worthwhile observation. If it
declines, gas and evidence stay unchanged. Manual observations also count.
KAR records predicted and observed changes in available route value, along
with coverage, accuracy and unchanged repeats. Full inspection and action
responses remain operator views. Use alpha.9 or later for attention saves.

## Phase 11 · Mill commons (alpha.10)

    mojulo-world mill create commons
    mojulo-world mill spin 6
    mojulo-world mill export Mill.html
    mojulo-world mill spin 24

Or import `commonsWorld` and `createWorld` and run this example.

    const w = createWorld('./new-mill', commonsWorld())
    const state = w.act({op:'spin',limit:6})
    console.log(state.context.cosmos, w.perspective('Ren'))

Spin gives inhabitants up to 1–24 turns to investigate and contribute at
their shared workshop. Priorities depend on shortages, time since service,
and practice. Each worker spends a reserve to produce for another household.
The first batch supplies one unit and later batches supply two. The group
stops if no proposal is viable. Inspect `commonsWorld().cosmos` to change
households and trades. Practice and stock survive restart and HTML return.
Use alpha.10 or later for these saves. Existing worlds remain opt-in.

## Phase 12 · Open market (alpha.11)

    mojulo-world square create market
    mojulo-world square spin 6
    mojulo-world square export Open-Market.html

Or use `createWorld('./square', marketWorld())` and call
`world.act({op:'spin',limit:6})`. Inspect `world.current.context.cosmos`
for strain, discoveries, relationships, stock and history. In this mode
households supply only capacity and start. Materials name capabilities
and specify cost and relief as types of strain. Initial shortages represent
fatigue. Work creates further strain. Trials consume a turn and one supply,
even if ineffective. A successful supplier relationship enables double
batches. Use alpha.11 or later to recover these saves.

## Phase 13 · Workshop (alpha.12)

    mojulo-world lab create workshop
    mojulo-world lab spin 6
    mojulo-world lab perspective Bea
    mojulo-world lab spin 1
    mojulo-world lab export Workshop.html

Use `createWorld('./lab', workshopWorld())` and `world.act({op:'spin',limit:6})`.
Inspect `world.current.context.cosmos.techniques` for the inventor,
learner, acquisition turn and successful uses. A learner needs a successful
use before teaching. Demonstrations cost one gas. To enable pair trials in
a market, give materials integer strengths from 1 to 10. Two materials with
the same production cost can be tried together after individual failures.
Matching strengths add toward a relief threshold of ten. Both base skills
are required. Use alpha.12 or later for these saves.

## Phase 14 · Material inheritance (alpha.13)

    mojulo-world mill create inheritance
    mojulo-world mill spin 2
    mojulo-world mill split P2

To try the departure experiment in a fresh directory, import
`createWorld` and `inheritanceWorld` and run the following.

    const w = createWorld('./handoff', inheritanceWorld())
    w.act({op:'spin',limit:1})
    const d = w.constitution
    d.inhabitants.Iva.at = 'Harbour'
    w.edit(d)
    const state = w.act({op:'spin',limit:1})
    console.log(state.context.cosmos.inventory, state.context.cosmos.objects)

Finite mode uses up to 32 individual raw lots with public strengths.
Same-cost materials addressing the same symptom can combine. Products
inherit mass and strength and become shared inputs. Serving consumes
a lot. Splitting restores the original two inputs. Production history,
techniques and ancestry survive export and return. Use alpha.13 or later.

## Phase 15 · Core catalogue (alpha.14)

List the same templates and action names used by the operator tool, Studio and browser.

    import { templateNames, templateWorld, actionNames } from '@mojulo/world-runtime'
    console.log(templateNames, actionNames)
    const definition = templateWorld('inheritance')

Each call returns an independent definition. Existing named factories still work.
The CLI accepts the same template names. Installing this package does not install
the Studio application or convert 3.3 sketch references into world saves.

## Phase 16 · Library recipes (alpha.15)

The Studio and prime_world tool resolve a 3.3 sketch ref through the local operator's sketch repository. Outside Studio, export a JSON row containing ref and manifest. A greybox example manifest ships in world/harbour-recipe.json.

    mojulo-world harbour create harbour
    mojulo-world harbour recipe Quay watch.json > review.json
    mojulo-world harbour bind watch.json review.json
    mojulo-world harbour learn Ren signals
    mojulo-world harbour export watch.html

After editing the original sketch, export its updated row and repeat recipe and bind. Use the same save path. The preview carries the source digest and the save's tick and author revision. Recheck if any has changed. In Node, use previewRecipe(world.constitution, region, row), then bindRecipe(world, region, freshlyReadRow, preview.pin.digest).

A binding stores ref, kind, SHA-256 and an inert manifest in definition.recipes[region]. Kindless diagrams use sketch. The digest covers UTF-8 JSON of the unpacked manifest with keys sorted recursively, preserving array order. It detects mismatches and does not authenticate the source. Only bind content suitable for sharing. HTML and JSON exports include the full pinned manifests. External assets and executable dependencies are never fetched. Combined recipe data is limited to 32 KiB and 96 levels of content nesting.

Greybox blocks (1–256) in place regions use the shared CPU renderer. The first floor anchors a resident marker. Movement still follows regional links. Other kinds and specialist regions retain their usual depiction with a revision caption. No library or network is needed to reopen a pinned save.

## Phase 17 · Studio compatibility (alpha.16)

The packaged harbour fixture uses the same block vocabulary as the 3.3 greybox reader. The lamp is the last block. Existing pinned saves remain readable. The interactive library, editor and live preview run in the Studio source checkout. This package contains the portable player and CLI.

## Phase 18 · Spatial movement (alpha.17)

Use alpha.17 or later with spatial saves. Greybox bindings on place regions use metres with Z up. The first floor centre at its top is the default standing point. The second floor (or the first if alone) supplies a gate 0.30 m inside its positive local Y edge, clamped at its centre. Override individual links with a layout on the binding, outside the hashed manifest.

    "layout": {"origin":[0,-2,0],"gates":{"Tower":[0,1.4,0]}}

A binding with layout set to false is illustrative. A recipe without a floor has no movement surface. The initial harbour has a shared level deck. Local moves are absolute XY segments, each costing one turn. Walking a link checks the departure path to the gate and, if spatial, the arrival path from its gate to its origin. The world still checks skills, time and body controls.

    mojulo-world harbour move 0 -1
    mojulo-world harbour walk Tower

In JavaScript use world.act({op:'move',x:0,y:-1}). Inspect world.current.context.space for position, directions, exits, prior crossings and object sight and reach estimates. A refusal leaves the save unchanged. The checkpoint stores motion.history with successful segment endpoints and source digests. The contact solver sweeps a round body of radius 0.30 m and height 1.70 m, scaled by the fitted body. Floor support uses the foot centre across the full segment. This is level walking without gravity, stairs, jumping or pathfinding. Eyes test the block centre and reach tests the closest surface. These are perceptual cues, not automatic interactions.

## Phase 19 · Resident camera (alpha.18)

Accept a 3.3 greybox on a spatial place. The default view looks from the saved
feet toward the selected exit at 91% of current body height. The horizontal
field spans 103 degrees. Positive yaw turns right from that bearing. Pitch
defaults to 3 degrees above horizontal and ranges from −80 to 80 degrees.
Looking does not advance time or change the saved body. The map remains
available for planning.

    await w.render({focus:'Tower',angle:30,pitch:-12})
    await w.render({mode:'map'})
    // CLI render arguments after the save directory
    // render view.svg Tower 30 eyes -12

In the studio, choose Detailed harbour, create it in the library and accept
it at Quay. Learn signals, cross to Tower and return. Move Crate to (0,0,0),
save and accept again. The crossing stays in history. Look down to see the
obstacle, then step north, east and north twice to go around it.

The studio requests the 3.3 Three.js capture for that revision and turn.
The initial image, SVG downloads and offline player use a CPU depth buffer
over the same 3.3 faces. Shading and antialiasing may differ. Optional
block paint and scene background take six-digit hex colours. The example
is included as world/detailed-harbour.json. Other kinds and nonspatial
places retain their prior view. Blocks above the 3.3 size limit of 400 m
use the map. The camera covers the pinned block geometry only. External
figures, scripts, controllers and live library assets are excluded.

## Phase 20 · Resident interaction (alpha.19)

Import a Phase 19 obstructed harbour, or move the crate to [0,0,0] in the
editor and accept the change. From Quay with signals learned, use these
actions in order. Each successful action costs one turn.

    mojulo-world port move 0 -1
    mojulo-world port reach 8
    mojulo-world port slide 8 east
    mojulo-world port walk Tower

Block numbers are one-based. In the library and MCP, inspect
`state.context.space.interactions` for actions and reasons. For example
`{op:'reach',block:8}` takes hold and `{op:'slide',block:8,direction:'west'}`
slides and releases. Looking and saving preserve a grip. Another paid action
or author revision ends it. The studio and exported player show the same
choices. Re-export old HTML to get the new controls.

Set `movable:true` on a non-floor greybox block. Existing harbour starters
recognize the original crate. Explicit false locks it. A hand, line of sight,
clear reach and a level deck are required. Slides square the block with the
grid, then shift it 0.85 m along one cardinal axis. Both endpoints must be
within reach. The full swept bounds must clear obstacles and the resident.
Axis-aligned deck tiles must continuously support the centre with a 10 cm
margin, capped at each half-extent. The outer edges may overhang. Rotation
clearance uses a conservative bounding rectangle. Mass and lifting are
outside this model.

The saved handling history is scoped to region and recipe digest. A changed
sketch starts at its authored coordinates. Returning to an identical snapshot
reapplies its displacements. The effective geometry is in
`state.context.recipe.blocks`. The library and constitution retain the
authored coordinates. Use a checkpoint or playable HTML to carry progress.

## Phase 21 · Effort and cooperation (alpha.20)

Use the 3.3 block editor’s Mass (kg) field on a movable block, or set
`massKg` in its manifest. Omitting mass preserves the Phase 20 behaviour.
Try 80 kg on the harbour crate at [0,0,0]. Start at Quay with signals learned.

    mojulo-world port move 0 -1
    mojulo-world port reach 8
    mojulo-world port slide 8 east
    mojulo-world port recruit 8 Ren
    mojulo-world port slide 8 east
    mojulo-world port walk Tower

Only the first physically valid attempt reveals a new load. If too heavy,
it costs one turn, leaves the crate in place and keeps the grip. Inspect
`state.context.space.effort` and `space.interactions`. The MCP action is
`{op:'recruit',block:8,who:'Ren'}`. Recruiting takes one turn. The next
slide uses both bodies. A different paid action or an author revision
releases the grip. Evidence follows the block number, region and recipe
digest through later visits and changes of body.

This game uses a level-deck capacity of round(25 × hands × scale²) kg.
Each default inhabitant has two hands and scale 1. A team can include one
awake neighbour from this region. The helper needs a free approach from
the deck entrance, a separate stance, sight and contact at both ends of
the slide. Recruitment prefers the attempted direction, then checks other
cardinal directions. Read the offered direction before acting. A helper
who becomes dormant cannot contribute. The helper appears at that stance
during the shared grip. No independent movement simulation runs between
turns. Loads above the combined capacity remain blocked.

## Phase 22 · Reciprocal agency (alpha.21)

Choose **Harbour · Mutual aid** in Studio or create a fresh example from
the terminal. This sequence lets Iva hear Ren's answers before and after
Bea takes the watch and Iva draws water.

    mojulo-world port create reciprocal
    mojulo-world port learn Ren signals
    mojulo-world port move 0 -1
    mojulo-world port reach 8
    mojulo-world port slide 8 east
    mojulo-world port recruit 8 Ren
    mojulo-world port recruit 8 Ren
    mojulo-world port spin 1
    mojulo-world port reach 8
    mojulo-world port recruit 8 Ren
    mojulo-world port slide 8 east
    mojulo-world port walk Tower

The recruit action asks. Check `state.context.space.reply` for the answer,
`replies` for local history and `assist` for a currently available partner.
A physically impossible request is blocked. An eligible request spends one
shared turn and keeps the grip. A refusal spends no helper gas. Work,
waiting or changing bodies releases the grip. Ask again after reaching.
A helper who falls asleep or takes duty before the push cannot contribute.

The optional constitution field `agency` maps inhabitants to personal
budgets and initial trust. For example, use
`{"Ren":{"gas":4,"reserve":1,"trust":{"Iva":0}}}`. Gas is an integer from
0 to 24. Reserve is between zero and the budget. Directed trust runs from
−3 to +3. Defaults are six gas, one reserved and neutral trust.

Each completed commons work turn, joining and pushing costs the helper
one unit of that personal budget when evaluating future requests. No
second world turn is charged. Two turns must remain in the world and two
personal units above the reserve. Active duties and empty supplies take
priority. Trust increases by one per successful delivery from the requester
and decreases by one per delivery or completed joint push given in return.
With less than half a household reserve, helping requires a positive balance.
Otherwise neutral suffices. Repeated requests never count as favours.
Current supplies come from replaying the same commons as autonomous work.

Responses record the conditions before the turn, so the watch can change
as Ren answers. Editing a recipe starts a fresh local interaction history.
Personal spending and exchanges continue across places and revisions.
Phase 21 saves retain their completed moves. Open them with this runtime
and export again to use the new choices in standalone HTML.

## Phase 24B · Resident rendering

The browser and single-file player draw greybox resident views with WebGPU when available. The CPU fallback accepts the same camera, geometry and surface fields. Maps and the existing session.render() remain CPU outputs. Choose the reciprocal harbour for an already bound recipe.

The package exposes createProjection, validateFrame, packFrame, createMaterials and cpuFrame from `@mojulo/world-runtime/render` and openGPU from `@mojulo/world-runtime/webgpu`. Build the static folder once to obtain the Stillwater field. Its world/browser/stillwater.mjs default export is base64 RGBA8. Pass the decoded Uint8Array to createMaterials. In a browser, use a dedicated WebGPU canvas. To draw a snapshot use

```js
const project = createProjection()
const materials = createMaterials(bytes)
const renderer = await openGPU(canvas, materials, onLoss)
const frame = project(session.current, {angle: 0, pitch: -12})
await renderer.draw(frame)
const readback = await renderer.draw(frame, true)
renderer.close()
```

Open a new projector for each save and release the renderer when leaving the viewer. Treat projection as read-only. Shader code and material bytes come from the trusted build. The save carries neither. Harbour-only standalone exports skip the legacy fixture generator. Full browser builds still prepare Bellwater.

## Phase 24G · Selective WebGPU execution

Keep the renderer alive across draws on its dedicated canvas. The result of
`await renderer.draw(frame)` reports mode (full, repair or skip), reason,
packed and submitted face counts, draw calls, redraw and reuse areas,
upload bytes, target bytes and presentation copies. Readback also returns
this report as `stats`. Call `renderer.invalidate()` before the next draw if
external state invalidates the retained image. A new renderer starts cold.

In the player, expand **Frame changes** before sliding the crate. **Compare
with CPU** also checks the retained image against a forced full GPU render.
These are work counts. Use real adapter measurements to assess frame time.

## Phase 24H · Virtual Illumination

Keep the projection instance alive across frames. Open **Frame changes**
to inspect direct light solves, visibility pairs tested or reused, and
shadow footprints. A camera change can reuse all world-space evidence
while requiring a full screen redraw. Shadow polygons and sky-only
colours travel with the resident frame. A save stores the world alone.
The WebGPU report includes shadowBytes and shadowCapacity in bytes.
This version handles hard sunlight on opaque greybox surfaces.

## Phase 24I · Persistent observation

Keep one retainedCPU() per open viewer. The returned image.observation
reports surface samples, prior visibility hits, new cells, edge tests and
material response evaluations and hits. For a diagnostic mask, pass
{coverage:true} as the third draw argument. Values are 0 for untouched
or background, 1 for earlier visibility, 2 for fresh uniform cells and
3 for exact tests. CPU and WebGPU both retain observations across camera
changes. The GPU reports observationCapacity and observationClearBytes.
History is disposable and independent of checkpoint contents. Changing
viewer ownership requires invalidate() or a fresh renderer.

## Phase 24J · Adaptive detail

Use `cpu.draw(frame, materials, {gas:512, coverage:true})` on a retainedCPU
viewer or `await gpu.draw(frame, false, {gas:512})` on an openGPU viewer.
Read `merit.spent`, `remaining`, `retained`, `deferred`, `deferredSamples`
and `awards` on the result's merit report. Awards are part and patch-count
pairs. One gas funds one visible 12.5 cm patch of optional surface detail.
Reissue the same frame with a positive budget to settle it. Zero holds
detail and still updates visibility. Omitting gas selects unlimited mode.
The CPU diagnostic meritMap marks 0 for no demand, 1 for retained,
2 for newly funded and 3 for deferred. The player and Studio expose
controls in Frame changes. This budget never spends actor gas.

## Phase 24K · Device merit and automatic control

Call `await gpu.draw(frame, false, {gas:'auto'})` or
`cpu.draw(frame, materials, {gas:'auto'})`. Automatic mode bypasses
ranking on CPU or without GPU timestamp queries. On a timed adapter
the viewer tries 1,024 gas and measures one full-quality control.
Scheduling continues only if decision plus drawing costs under 80%
of the control's GPU time. Inspect control.calibration for decision,
render, full and saved durations in nanoseconds and the keep decision.
Those times exclude host work and readback latency.

A numeric gas value enforces its own cap. WebGPU keeps the identity
attachment, patch scores and admissions on device. Inspect meritBytes,
meritReadBytes and meritDispatches for scheduler costs on active passes.
GPU merit.awards is empty because only totals return to the host.
Use unlimited mode for a full-detail reference.

## Phase 32 · The supply run

Create `portage`. Wait ten turns at the entrance. Ren chooses nearby stock, retrieves a peg and cedar, carries both to the crossing and installs a repair. Observe Joinery and learn Mend. Move east once, collect Cedar#2 and Peg#2, then move north once. Shape and install the second repair. On the CLI use `collect Cedar#2`, `drop Cedar#2` and `maintain Garden 2`. Quote IDs when required by the shell.

An embodied joinery workshop opts into spatial stock with a cosmos.freight map. Give every inventory material a positive kg per lot and one XYZ point in metres per unit, ordered by lot number. For example

    "freight": {
      "Cedar":{"kg":28,"points":[[-1.55,-1.37,0],[1.25,-1.82,0]]},
      "Peg":{"kg":2,"points":[[-1.32,-1.32,0],[0.88,-1.74,0]]}
    }

Loose lots need a supporting deck. Pickup checks ownership, crouching reach, clear contact, free hands and combined mass against the existing strength formula. The load contributes to timber demand. Put stock down at the current position before leaving the region or switching to an incompatible body. Custody follows the carrier until drop or consumption. Shaping combines the parents into one carried product with their total mass. The work ledger, recipe view and renderer use the same lot identities. Existing non-freight workshops remain regional.

Freight is scoped to joinery. Regional serve, split and automatic workshop trading are disabled for these stocks. Ren acts on Wait, tries straight swept segments up to one metre and can decline an excessive load. There is no general route search, shared lifting, collision hull for each loose item or inter-region hauling. Graphics use approximate hand offsets.

Run `node world/portage.test.mjs` to check custody, reach, weight, restoration, and production.

## Phase 31 · The apprentice

Create `mender`. Wait seven turns near the entrance. Ren approaches on turn 5, shapes Cedar and Peg into lot P6 on turn 6 and installs it on turn 7. Choose Iva observes Joinery, Learn Mend from Ren, Move North, Shape repair stock and Repair deck. Each step costs one turn. On the CLI the last two actions are both `maintain Garden 2`. The second pair becomes P11 and is consumed on turn 12. Saving just before installation preserves the pending lot.

A keeper environment with an embodied household workshop can add a joinery rule such as

    "joinery": {"skill":"Mend","timber":"Cedar","fastener":"Peg","strength":10}

The worker needs the skill, two usable hands, sufficient reach from a clear stance, and a live combined lot containing both material types with sufficient inherited strength. Shaping requires accessible compatible inputs and proficiency with raw materials. The workshop checks parentage on replay. A successful installation removes the lot from circulation. Each worker step is recorded once in the production ledger and charged against that worker's agency account. Other maintenance remains regional.

The repair:Ren inquiry requires an actual installation witnessed in the same region by an awake resident within three metres and with a clear sightline. In this template the learning law requires Iva's SATI observation of that demonstration. Learning still requires the teacher. Skills survive body changes. Existing upkeep templates are unchanged.

The keeper advances on Wait, using a straight swept approach of up to one metre each turn. There is no route search around obstacles. The renderer shows a kneeling work pose and installed boards. The stock is local inventory, with no separate tool or hauling simulation. Sight uses geometry and proximity independently of the camera direction. Run `node world/mender.test.mjs` for the replay and failure cases.

## Phase 30 · The groundskeeper

Create `keeper`, learn greeting from Ren and wait four turns. Try the crossing after the first wait. Ren holds off during rain, drains the two basins on turns 4 and 5, and keeps one unit of gas. Walk to the teahouse and back. Further rain brings brambles and damaged timber. Use the offered maintenance actions to reopen the route. The original rain template is unchanged.

A clocked greybox with inference enabled can opt in with an environment field `"keeper":"Ren"`. The keeper must be a local non-resident inhabitant with an agency budget. On Wait the highest-priority eligible job in the region or its direct neighbours consumes one personal gas and the existing shared turn. The keeper checks dormancy, duty, depleted household stock and personal reserves. The same account includes work and cooperation. Drainage waits until rain stops. The resident can instead issue `maintain Garden 2` to spend one world turn on block 2. Regional tasks are available on either side of a link, including when a path is blocked. Repairs apply after the turn's weather. The maintenance log survives edits and standalone round trips.

These are deterministic gameplay rules. From four water units a wet halo extends 0.08 metres per unit and limits crossing segments to one metre. From five growth steps a bank obstructs its expanded footprint by 0.49 metres per step. Exposed deck capacity is 150 minus eight per timber exposure and three per crossing. Demand is 100 times body scale cubed. Cracks and preventive repair priority start below 120. The movement solver checks the swept route including elevated basin edges. This model approximates footing and strength and does not simulate slipping or structural failure. Upkeep is a regional action with no tool or reach requirement. Keeper decisions use fixed priorities.

Run `node world/keeper.test.mjs`, `node world/landscape.test.mjs` and `node world/pass.test.mjs`.

## Phase 29 · Persistent environmental consequences

Run `mojulo-world ./garden create rain`. Wait three turns to fill the basins and six more to dry them. Learn the greeting, walk to the teahouse and return to see wear. A clocked greybox region opts in through its environment, for example

    "weather": {"clock":"Sun","rain":["Rain"]}

Name an existing Sun or Moon and rain phases on that clock. Use infer=true to display inferred roles. Each successful turn samples the previous phase, the new block placement and actual traversed segments. The Sun advances every turn. A Moon must receive a parent pulse while active. Weather continues away from the resident. Looking, previewing time and applying edits spend no turns. INDRA and Bifrost retain each region's exposure calculation until placement or definition changes.

The environment history attached to the resident recipe lists [water, timber exposure, growth, wear] per block. Water gains two units of rain up to six, loses one under cover or during dry turns, and drains on the next local pulse after a rim opens. Wood darkens with rain or water contact up to twelve exposures. Shoreline banks seed adjacent banks after two growth pulses. Rain promotes up to eight growth steps outside snow season. Travelling abrades each crossed floor once per turn. The player shows summed units and the evidence panel shows per-block values.

This is discrete surface history with centre-point cover, approximate bank adjacency and deck-level wear. It does not simulate fluid transport or change collision. The SQLite transaction and standalone checkpoint preserve sparse rows by region, authored pose, dimensions, paint, tone, mobility and duplicate ordinal. Editing one support preserves unchanged receivers. Replacing an owner, removing weather or removing its region discards the affected history. Older worlds remain opt-in.

Run `node world/landscape.test.mjs` and `node world/pass.test.mjs` from the checkout.

## Phase 28 · Inferring environmental detail

Create willow and switch Detail between Infer from surroundings and Assigned paints only. Apply each edit. Open Environment evidence in the renderer to see reasons and one-based supporting block numbers. Willowmere now has an empty paint map. To opt another greybox place in, add this entry to its constitution using its region name.

    "environments": {
      "Quay": {"season":"summer","density":"lush","seed":11,"infer":true,"surfaces":{}}
    }

Omitting infer preserves Phase 27. Explicit paint roles win. Use plain to suppress reconstruction for that paint. Movable blocks are excluded from automatic role assignment. The rules look for water below decks, green banks near water, rooted trunks, shoreline rocks, supported overhangs and warm fixtures. Other heuristics identify timber and paving. Vertical faces touching the water can acquire a tide mark. A neutral floor with four distinct raised neighbours at its edge midpoints and an open centre can show a rain puddle.

These are visual approximations based on colour, proportions, orientation and contact tolerances. They cannot establish watertightness, simulate rainfall or identify arbitrary materials. The existing lamp approximation uses the inferred emitters. Geometry, laws and authoritative motion remain unchanged. Each projector retains one inference result across camera movements and recomputes it on slot or paint-map changes. Decorative geometry still rebuilds and the face budget can defer replacements.

## Phase 27 · Shared environments

Run `mojulo-world ./tea create willow`. Learn greeting from Ren, visit Teahouse and return. In Studio or a standalone player, change the environment and apply the draft. The recipe digest, walkable surfaces, interactions and accumulated story remain independent of decorative faces.

A constitution can opt a place with a greybox recipe into reconstruction. Match explicit block paints with lowercase keys, for example

    "environments": {
      "Quay": {"season":"spring","density":"lush","seed":118,
               "surfaces":{"#247e8b":"water","#844222":"tree"}}
    }

Use spring, summer, autumn or snow, light or lush growth, seed 0–65535 and up to 64 colours. Roles include water, tree, bank, rock, roof, lamp, wood and stone. Blocks sharing a paint share the role. Unmapped blocks keep their geometry. The sequence is seeded per block index, so reordering can change planting. Ember Pass retains its dedicated structures and shares the environmental primitives. Decorations regenerate during projection. The 4096-face budget reserves physical proxies ahead of extra detail. Lamp spill uses the first 32 emitters and face-centre distances without occlusion. Decorative geometry adds no physics or new shadow casters.

Pin a view and choose Find next look after a change. Following Manifestation 25M, the top two of eight simulated directions are tested again with paired offsets of ±2° yaw and ∓1.5° pitch at 64 pixels. Rank by worst separation, flag initial scores within 5%, then check the selected direction at three resolutions. These simplified predictions can abstain. This tests local sensitivity inside one renderer and cannot establish an independent painting match.

## Phase 26 · Ember Pass reconstruction

The resident view now reconstructs detail from pass-v1 semantic slots in
both Prime World and standalone builds. Existing pass checkpoints keep
their recipe digest. The editor block draft and a detached local greybox
still show authored boxes. Sanctuary remains a linked regional view.

The default 246 blocks provide collision and directional shadow proxies.
After solving illumination, the resident renderer replaces selected faces
and adds pitched eaves, fir boughs, rocky silhouettes, lamps, shrine
ornaments and movable fittings. The default yields 3,776 quads within the
4,096 face limit. Secondary geometry has stable owner-relative addresses.
It adds no collision or independent shadow casters. A detached recipe
loses the Shrine addresses needed to derive this detail.

The CPU and WGSL paths adapt the Manifestation 25L surface shader to a
mountain palette. Multi-scale noise, directional wood, stone seams, paper
lamps, near-ground darkening, sun, cloud and distance haze are deterministic.
Pass materials are evaluated as base colour before optional funded
synthesis. They cost work even when optional detail is held. Cached
full and budgeted rendering can use the same inputs. A geometry reduction
or performance gain is not claimed. The fixture tests do not compile WGSL.

### Inspect a change

Under Frame changes, pin a resident view, then change the camera, season
or chest placement. Explain change retains the Phase 25 three-angle check.
Find next look compares the distinct types of change present to an
unchanged baseline from eight offset gaze directions. Predictions use
flat-colour proxies. Score each look by the smallest pairwise RGB RMS
separation averaged across widths 32 and 64. Reject a score below four.
Check the selected look against the current world at widths 32, 64 and
128. Require the same winner at all scales, at least 35% error reduction
and a six-point lead at 64. The preview uses the lit renderer.

This adapts 25L to a fixed position and one equal-cost observation. It
neither walks Iva nor spends her turn gas. It measures consistency with
the live model. There is no independent photograph, external image
commission, automatic geometry correction or claim of reference accuracy.
The pass test covers an unambiguous chest slide, ownership, exact settled
CPU pixels, interaction and editing. Run `node world/pass.test.mjs` in a
checkout. Use an actual WebGPU adapter to measure hardware performance.

## Phase 25 · Ember Pass

Choose Ember Pass in Prime World, use templateWorld('pass') or run
`mojulo-world ./ember create pass`. The approach is a Shrine-generated
3.3 greybox. Sanctuary is a linked place with Mei and a return path.
Only the approach has a detailed resident view.

Learn signal from Ren. From the court move north twice, reach for the
offering chest, slide east or west and walk to Sanctuary. The distance
and obstruction checks use the same blocks that Iva sees. Return to Pass
to inspect the cleared path. Save playable HTML carries the checkpoint.

In Constitution choose a span, season and offering position. The generated
recipe changes with these choices, local population and the entrance law.
Changing its digest resets physical placement. Learned skills and turn
history survive. In Studio, opening the generated recipe and applying a
block draft replaces the generator with a local copy. The default has 246
of 256 allowed blocks. The sky ornaments are stylized distant blocks.
This is a hand-designed procedural grammar, not an inferred landscape.

Under Frame changes choose Pin view, then turn, edit or move something
and select Explain change. The same controls work in the Studio viewport
and the portable player. This adapts Manifestation 25K's least-squares
test to three simplified 120 × 62 renders at the current and two offset
headings. Each candidate changes only the camera, physical arrangement
or face colours. Stable addresses match surfaces. The leading candidate
needs at least 35% explained error and a six-point margin. Scores can
overlap. Unresolved results and ties never cause a world edit. Textures,
shadows, artistic reference disagreement and external image fitting are
outside this test. A pin lasts only within the open view and region.

From a checkout, `node world/pass.test.mjs` exercises all twelve choices,
the Studio worker, resident actions, diagnosis, reopening, and 3.3 recipe
binding. The Harbour benchmark remains a separate fixed trace. No harbour
hardware estimate applies to this larger scene.

## Phase 24 consolidation and hardware audit

**Decision as of 26 December 2026** — Keep the native rendering path and
selective repair. Keep learned scheduling opt-in through an initial manual
calibration. Leave the CPU automatic path on cached full detail. No physical
WebGPU speedup, crossover, memory saving in driver allocations or frame-time
guarantee has been established by this audit. No new npm dependencies.

### What reached the application

| Phases | Shipped responsibility | Evidence and boundary |
|---|---|---|
| A–F | Reference sampler, native WebGPU viewport, Shrine manifestation and persistent addresses | The build includes the harbour kernel, resident packet, CPU fallback and GPU implementation. A and E also contain research. The player still ships Bellwater support where requested. This is not a repository-wide Three.js removal. |
| G–I | Selective uploads, lighting evidence, projected damage and retained observation | The command fixture checks frame reuse and invalidation. These are savings in submitted work. There is no general neural upscaler or guarantee for arbitrary scenes. |
| J–M | Gas limits, device merit, paired replay and variable surface workloads | Geometry and direct visibility stay outside optional detail gas. Capped draws still read back counters. The crossover sweep and high tap counts are diagnostics. |
| N–P | Retained material integrals, cache-aware grants, adaptive choice, fused visibility | CPU equivalence passed. The replay below shows why fewer calculations alone cannot justify a scheduling policy. |
| Q–V | Sparse refinement, deferred lists, capacity control, buffer pooling, residency and unified shadow selection | The command fixture exercises allocation decisions under pressure. These counts describe requests to WebGPU. Driver residency and physical bandwidth remain unmeasured. |
| W–Z | Paired calibration, persistent profiles, drift sampling and idle repair | Four shadow comparisons only, for full and 512 gas. Active evidence is scoped to a device description, timing support, workload, dimensions, face count, bytes and forecast range. It is local to the browser. |

**Integration fix.** The 24Z idle predicate compared gas against zero.
The named Automatic and Adaptive policies both failed that comparison.
Both are now eligible alongside positive numeric limits and unlimited
detail. Hold and memory below 32 MiB still pause maintenance. Regression
tests cover all of these choices. The 32 MiB setting limits the live
shadow and idle pool. It does not cap all buffers on a second device.

### Measured CPU control

Node 24.24.0, shared Linux host, 1200 × 620, 68 boxes, 64 combined taps,
six paired runs. Each arm holds, slides the crate, steps and turns, then
settles any detail debt. The baseline already caches material work.
All measured final images matched exactly. Times cover the whole trace.

| CPU path | Median settled ms | Median paired overhead | Wins vs cached full | First trace surface solves |
|---|---:|---:|---:|---:|
| Cached full | 1122.9 | — | — | 320,841 |
| Fixed 512, legacy | 1458.2 | 33.0% | 0/6 | 310,662 |
| Fixed 512, cache-aware | 1508.7 | 35.1% | 0/6 | 304,944 |
| Adaptive | 1331.8 | 17.6% | 0/6 | 312,590 |

Overhead uses the median of paired ratios, so it can differ from a ratio
of the displayed medians. Adaptive avoided 8,251 solves and visited
1,488,000 resolve positions in the first trace. Timing includes other
costs too. These measurements cannot isolate the cost of resolve or
predict WebGPU throughput. Other tests ran concurrently during part of
the shared-host replay. Reproduce with runAdaptive from the crossover
entry point, backend cpu, 64 taps, six pairs and the baked Stillwater field.

### Command and lifecycle checks

The mock WebGPU trace packed 340 faces on entry and none for the identical
view, which required zero submissions. Sliding the crate repacked five
faces, submitted 57 and retained 415,215 of 744,000 pixels. Requested
shadow storage at 32 MiB was 1.5 MiB versus the fixed 16 MiB control.
At zero allowance the policy chose recomputation. The simulated drift
test spent four draws before interruption, then 42 on a later attempt
after refill. It revised full.retain and preserved three other entries.
The fixture has no shader compiler. Its blank images must fail the new
hardware audit even if fabricated timings look excellent.

### Physical device protocol

1. Open the harbour on WebGPU, select retained 64 taps and open Harbour benchmark. Keep the page visible. Use Calibrate 24Z with due estimates and save that JSON separately.
2. Run **Audit saved learning · 64 taps**. Save the audit JSON. It uses 32 MiB independently of the older comparison selector. Six trials cover all six orders of cached full, adaptive and adaptive with saved estimates. Each arm gets an untimed full turn, idle pool trim and invalidation. Device allocations and allocator history may persist. No learning is written during the replay.
3. Inspect motion, settled time, decisions and validation. Each timed draw drains the queue. The final image readback is outside timing. A CPU reference checks the full image and all arms must settle identically. A confirmed adapter, profile use in every pair, a changed decision, at least 80% wins and a median learned/adaptive ratio below 0.8 are required for the settled threshold. This is a single-workload screen. A device description is a browser signal, not hardware attestation.
4. Compare learned against cached full as well. A win over adaptive can still lose to full. Use the separate workload sweep to investigate crossover. Repeat across devices and sessions before promoting defaults.
5. Measure calibration and background checks separately. For each session subtract maintenance and initial calibration time from accumulated paired savings. Compare input-to-present p95 and p99 with maintenance on and off under matched foreground work and memory pressure. The replay excludes those costs and cannot certify interruption latency. Submitted GPU work cannot be cancelled.

**Release disposition.** Remain on the current defaults. Return to Studio
and game integration while collecting physical reports. Reopen performance
policy only when repeated hardware results cover settled fidelity, net
session savings and foreground responsiveness.

## Phase 24Z · Autonomous shadow recalibration

Calibrate 24Z once in Harbour benchmark. In Studio and the standalone
player, a matching WebGPU view with saved evidence can then repair drift
or expiry automatically. Missing or forgotten records require manual
calibration. The foreground continues using default estimates while due.

The player waits three quiet seconds, then prioritizes drift over age.
It uses a separate canvas and device, with a new browser idle callback
offering at least 12 ms before each draw. It requires a visible view,
positive foreground gas, completed automatic refinement, no benchmark
dialog and the 32 MiB shadow and idle memory setting. Lower that setting
to pause checks. Browsers without requestIdleCallback stay manual.

The maintenance allowance is separate from observation gas. A unit buys
one replay draw, regardless of duration. Each display permits 42 in a
rolling minute. One comparison costs seven pairs including warmup, two
arms per pair, three draws per arm for preparation, timing and verification.
No partial comparison starts with less than 42 left. Interrupted attempts
pay for admitted draws. The player aborts after 30 seconds or on activity,
visibility changes, new rendering or loss. Uncertain evidence backs off
for five minutes. Completed timing pairs must pass image, grant, hardware
and confidence checks before live adoption. Maintenance never edits a world.

The crossover entry point exports shadowMaintenance for custom hosts.
Supply knowledge and an abortable idle callback. Call run with context,
signal, visible, prepare (isolated canvas and materials) and apply.
remaining() reports unused draws. Hosts must abort on input and provide
their own timeout. Idle deadlines are estimates. Work already submitted
cannot be preempted, and both devices may share a physical GPU. Timing
and frame impact on real hardware still need validation.

## Phase 24Y · Passive shadow timing

Calibrate 24Y in Harbour benchmark to establish paired estimates. Existing
24X evidence works too. The player samples the first and every eighth
eligible camera movement per estimate with one outstanding completion
callback at most. It issues no extra draws or readbacks. It skips hidden
views, queued draws, repairs, probes, changed geometry and mismatched
forecasts. Only the arm actually selected by a learned rule is checked.
A suppressed build due to a retention veto does not test construction.

The elapsed time includes host work and queue completion. It can reflect
backlog, scene variation or browser load. This is a warning about prediction
quality, never proof of a faster alternative. The initial heuristic flags
five of six observations on the same side of the paired arm median beyond
the largest of 35%, 0.5 ms and four median absolute deviations.

On drift the renderer immediately uses the default multiplier for that
estimate. The player records the flag locally and lists it as due in
Harbour benchmark. Other estimates keep their timestamps. Calibrate 24Y
rechecks due comparisons on request. Observation windows are session-only.
Applications using openGPU directly can pass a second argument to
setShadowProfile(profile, (name, at) => knowledge.flag(profile, name, at))
to preserve flags across sessions. Read stats.shadowWatch on subsequent
draws. An unused estimate still relies on expiry or explicit review.

## Phase 24X · Local shadow knowledge and selective recalibration

Open Harbour benchmark and use Calibrate 24X. The player automatically
restores matching evidence when WebGPU starts or surface detail changes.
Timing trials run only on request. The default checks just the due
estimates. Flag one comparison if performance has changed. Forget saved
learning removes all shadow evidence for this browser storage area and
resets the active renderer. No knowledge is included in exported worlds.

The four estimates are full.build, full.retain, 512.build and 512.retain.
A build trial uses the direct control. A retain trial uses release.
With six pairs this means 12 measured target draws per due estimate
plus separate warmup, preparation and image verification. All current
means zero calibration draws. Valid entries keep their own timestamps.
A current negative retention result vetoes building while applicable.

Each versioned record stores paired queue times and shadow forecasts
for a matching adapter description, timestamp support, surface code,
resolution, face count and shadow allocation. Only identified hardware
with validated measurements can contribute. Restore recomputes verdicts
from the samples. Estimates with at least 15% median separation and four
times the median absolute deviation last 30 days. Other accepted estimates
last seven days. Missing, malformed, noisy, future-dated and expired
evidence does not activate a learned factor. Estimates outside their
forecast range stay inactive. Browser-reported adapter identity may not
reveal a driver change. Use a targeted recheck when that happens.

The browser keeps up to 12 contexts under mojulo.shadow-evidence.v1.
Storage is local to the browser and origin. File URLs may have separate
storage per file. Blocked storage or a failed write falls back to memory.
In the library import createShadowKnowledge, shadowContext and
calibrateShadows from the crossover export. Share one knowledge instance
between calls. Supply a localStorage-compatible storage option outside
the browser. Apply the returned profile to a matching live renderer.

```js
const knowledge = createShadowKnowledge()
const context = shadowContext(renderer, materials.work)
renderer.setShadowProfile(knowledge.inspect(context).profile)
// When the user requests calibration, use a separate benchmark canvas.
const report = await calibrateShadows({ materials, canvas, knowledge })
if (report.valid) renderer.setShadowProfile(report.profile)
```

The command tests exercise reload and selective recovery with synthetic
timings. Physical performance and adapter timestamp behavior remain
unverified in the development environment.

## Phase 24W · Device calibration for shadow evidence

Enter a harbour with WebGPU, choose the surface detail, then open Harbour
benchmark and select Calibrate 24W. Keep the tab visible. Reset learning
clears this renderer's profile. Save JSON exports trials, adapter metadata
and decisions. No automatic uploads or profile storage in world saves.

An isolated renderer uses the same 68-box trace at 1200 × 620. After a
warmup it replays four transitions in alternating order on two camera
moves, at full detail and 512 grants. Both build and direct start without
a shadow cache. Retain and release start with a populated cache. The
test disables idle pooling and forces each transition using the shared
limit. It checks actual buffer requests, matching grants and target
pixels. A stopped or hidden run cannot install a profile.

Each sample includes CPU encoding and waits through queue completion.
The image readback and timestamp mapping happen afterwards. Where the
adapter exposes timestamp queries, gpuMs covers the main pass at full
detail or the visibility capture at 512 grants. The GPU pass excludes
host allocation and destruction costs. Queue deltas drive the decision.
Release measures the draw that relinquishes the buffer. It does not
measure when the driver physically reclaims memory.

The paired median must change by at least 5%, 0.1 ms and twice the
median absolute deviation of relative changes. Require at least six
pairs and 80% agreement on direction. A win scales the 24V benefit by
one plus the median fraction saved. A loss sets the benefit to zero.
A losing warm cache also disables construction. Uncertain comparisons
use the default factor. Only a validated run on identified non-fallback
hardware can supply a new profile. Recalibration replaces it. Different
adapter metadata, dimensions, workload code, face count, cache size,
gas mode or substantially different shadow demand fall back to 24V.
The memory ceiling and displacement costs still apply.

In code, call calibrateShadows from the crossover export with materials
and a separate canvas. If report.profile exists, pass it to the active
renderer via setShadowProfile. Pass null to reset. No calibration draws,
queries or additional queue waits run on the live renderer.

Run node world/render/test.mjs and node world/render/crossover.test.mjs
for simulated device and decision tests. Physical adapter timings and
shader execution remain unverified in the development workspace.

## Phase 24V · Unified computation and memory merit

WebGPU now shares idleBudget (0 to 32 MiB, default 32) between retained
shadow evidence and idle demand resources. Active pending work, depth,
colour, material responses, and integrals that inform gas awards are
outside this policy. Choose Shadow and idle memory in the player. Set
unified to false on a draw to restore 24U with a fixed 16 MiB shadow
allocation outside its idle budget.

The cache needs 4 KiB per face rounded up to 64-face blocks. The model
uses projected receiver bounds, a per-face shadow count capped at 16,
and a discount for overlap and uncertain visibility. One estimated
polygon test contributes half a byte equivalent after discounting.
Building costs 3/8 of capacity in the same units and holding costs 1/8.
The pool estimates displaced reuse by comparing the best affordable
resource sets with and without those bytes, including recently missed
textures. Coefficients are heuristics. No adapter timing was available.

When the predicted benefit exceeds both costs together, keep or build
the cache. Otherwise evaluate the original polygons directly. A four-byte
dummy binding disables cache access. Changing capacity rebuilds bindings
and fresh allocations start clear. The material gate and live refinement
lists remain intact. Inspect shadowMerit for the action, estimate,
displaced value and actual allocation request.

Run node world/render/test.mjs with an optional field24576.bin argument.
Across ten views of the harbour the right-sized cache requested 1.5 MiB.
At a shared 12 MiB the command replay selected direct lighting on eight
draws. At 24 MiB it retained lighting after the first draw and requested
24.86 MiB cumulatively for demand resources versus 138.38 MiB under
24U. This comparison includes the benefit of right-sizing. The protocol
uses CPU demand and a mock adapter. Direct and retained CPU pixels
matched on four views. GPU shader execution and physical timing are open.

Harbour benchmark → Compare 24V uses a common 16–32 MiB budget. The
24U arm reserves 16 MiB first and gives the remainder to the idle pool.
For the programmatic comparison use runAdaptive with unified set to true
and idleBudget in bytes. Compare settled images and total times separately
from request volume. The older reports retain their original controls.

## Phase 24U · Adaptive memory residency

WebGPU now chooses which released demand resources to retain. Each draw
accepts idleBudget in bytes (integer, 0 through 33554432, default 32 MiB).
The limit applies to idle resources only. Zero disables retention. Active
work, gas awards and visibility remain independent of the limit. Change
Idle GPU memory in the player to apply a new limit on the next draw.
Use residency set to false for 24T eviction with the same limit.

The pool records up to 18 requests from the last six draws, including
misses. Each compatible request contributes its requested bytes plus a
256 KiB creation allowance, weighted by 0.7 per draw of age. This is a
proxy for replacement cost. Under pressure the pool maximizes summed
value within the cap across at most eight subsets of three resources.
A buffer incompatible with the next known reservation is released before
it can displace an attachment. Low-value items expire after one reuse
opportunity, others after two. No timers run while paused. trimPool still
releases idle memory immediately. pool.residents and pool.evictions
identify retained resources and decisions for the current draw.

Run node world/render/test.mjs with an optional field24576.bin argument.
The ten-view command replay uses 64 taps and 512 grants. It checks six
fixed budgets and one changing budget against FIFO, including protection
of live refinement work. At 16 MiB, creations fell from 19 to 12 and
cumulative allocation requests from 98.65 to 43.02 MiB. At 32 MiB both
created eight resources. Counts come from CPU demand replayed on a
mock WebGPU adapter. Actual residency and GPU timing remain unverified.

For hardware comparison choose Harbour benchmark → Compare 24U, or use
runAdaptive with residency set to true and idleBudget in bytes. The
benchmark defaults to 16 MiB to exercise eviction. Both arms use the
same limit. It checks settled images and reports elapsed time, active
and idle bytes, resource requests and evictions.

## Phase 24T · Persistent GPU memory pooling

WebGPU draws reuse demand ID and shading attachments by format and
dimensions, plus one idle list buffer. Buffers must fit the request and
may be at most twice its size. The bound range equals the 24S reservation
so spare bytes cannot change overflow decisions. A draw clears attachments
and the append counter before filling them. The serialized WebGPU queue
orders uses without extra submissions or waits. Active refinement inputs
are never handed out for reuse.

Idle resources are capped at 32 MiB per renderer and expire after two
subsequent draws without reuse. There is no wall-clock expiry while
paused. Call renderer.trimPool() to release idle resources immediately
and get the byte count. Pass pooling set to false to a draw for the 24S
control. Invalidation on the next draw, resize, error, loss and close
clear the pool. This storage is local to a device and absent from saves.

The pool counters record resource creations, reuse, destruction, bytes
requested from WebGPU, active and idle capacity and peak capacity. They
cover these three resource types only. pendingBytes remains the logical
shading reservation. Compare 24T in Harbour benchmark or call runAdaptive
with pooling set to true to measure against 24S at both gas policies.

Run node world/render/test.mjs with field24576.bin as an optional argument.
On the 64-tap, 512-grant ten-view CPU demand replay, recorded creations
fell from 30 to 8 and cumulative creation requests from 170.74 to 24.86
MiB. Average demand capacity held after draws rose from 2.85 to 17.53 MiB
including idle resources. Both peaked at 19.87 MiB including demand IDs,
with ten submissions and no overflow. The mock checks resource identity,
clears, range binding, trim and logical agreement. Physical residency,
shader execution and adapter timings remain unverified.

## Phase 24S · Adaptive resolve storage

Capped WebGPU draws learn from validated first resolves. No added pass
or readback is required. A cold draw reserves 24R's one-third screen limit,
bounded by the device. Subsequent reservations use the larger of last
demand and an exponential mean (75% new), with 12.5% headroom. Translation
and turn add a margin scaled to two world units and half the field of view.
A lower budget adds a margin proportional to the fraction of previously
spent grants it can no longer fund. Round up to 1,024 slots within the cap.
This forecast only changes storage. It cannot award patches or spend gas.

Camera cuts, cold starts and the first changed view after overflow use the
full allowance. Still refinements do not train the estimate. On overflow
the original attachments stay live until settlement or a view change.
Storage can exceed the fixed policy on a surprise despite using fewer
slots. Pass adaptiveStorage set to false for the 24R control, or use
Harbour benchmark → Compare 24S (runAdaptive with storage set to true).
Inspect reservation reason, slots, actual deferred samples, allocations,
overflow and submissions alongside settled image validation.

Run node world/render/test.mjs with an optional field24576.bin path.
At 64 taps and 512 grants the command recorder uses measured CPU demand
for hold, slide, step, turn, step, slide, hold, slide, step, turn. Mean
retained shading inputs fell 9.6% over the first four and 37.3% over ten.
Both policies submitted once per changed draw with no overflow on this
trace. Peak shading capacity stayed 17.03 MiB. The test separately forces
underprediction and checks recovery. These are requested buffer sizes.
Hardware timing, GPU residency and shader execution remain unverified.

## Phase 24R · Collect deferred samples during WebGPU resolve

The first capped sparse draw now appends unfunded depth winners during
fullscreen shading. It uses the recorded ID and grant, independent of
cache writes racing in the same draw. Four extra bytes in the existing
readback validate the append count against the merit ledger. Mismatch
fails the draw. Only the live prefix is rendered during refinement.

The staging buffer reserves six words per slot plus a counter. Its limit
is one third of the view or the device binding and buffer limits, whichever
is smaller. Overflow discards the partial list and keeps full inputs until
that view settles or changes. This avoids reusing stale IDs after new cache
hits. A successful pack can retain spare capacity. Later point draws still
use 24Q compaction when the backlog shrinks. Unlimited draws, probes and
the CPU renderer keep their previous behaviour.

In the command test with 744,000 pixels and 33,000 simulated misses, the
initial draw submits once instead of twice. Pending storage is 5,952,004
bytes versus 792,004 bytes, with peak shading input capacity 17,856,004
versus 12,696,004. No physical GPU timing or shader execution was available.

Run node world/render/test.mjs for protocol checks. Pass packResolve set
to false to use 24Q. In Studio or standalone select Harbour benchmark
and Compare 24R, or use runAdaptive with packing set to true on WebGPU.
The 64 and 256 tap trials compare fixed and adaptive budgets against 24Q,
record collection mode, submissions, peak capacity and overflow, and check
settled images. Inspect motion and total time separately.

## Phase 24Q · Sparse shading during refinement

Capped, fused rendering now retains outstanding samples. Pass `sparse: false`
to draw with 24P storage. A changed view builds fresh demand. On a still
view, awards and newly shared cache hits release samples. The unlimited
path stays direct. Observation counters distinguish `resolveVisits`,
`shadedSamples`, `pendingBytes` after the draw and transient `pendingPeakBytes`.
These are shading input capacities. Visibility, colour, depth, merit,
material cache and allocator overhead are outside these totals.

CPU pages hold 2,048 records at 40 bytes each and compact in place.
A dense four-byte patch index remains per pixel. A cold view with many
misses can exceed the old 28-byte-per-pixel shading capacity. WebGPU
starts with the full depth-tested attachments. After the existing merit
counter read, a compute submission packs deferred pixels into 24-byte
records plus a four-byte count if smaller than the shading attachment
and within the binding limit. Otherwise it keeps the dense path.
Point draws then update outstanding pixels over retained colour.
Compaction has its own visits and temporarily requires both allocations.
Calibration probes keep dense targets.

Use Harbour benchmark → Compare 24Q or call runAdaptive with compact
set to true. For CPU replay in the repository run

```sh
node world/render/sparse.test.mjs
node world/render/adaptive-cpu.mjs /path/to/field24576.bin 64 sparse
node world/render/adaptive-cpu.mjs /path/to/field24576.bin 256 sparse
```

Across four views and three refinements at 512 grants, CPU resolve
visits fell from 5,208,000 to 1,081,253. Shading capacity peaked at
17.42 MiB against 19.87 MiB and reached zero at settlement.
Median paired total time over six alternating trials per cost on
shared Linux EPYC 9V74, Node 24.24.0, was 4.8% lower at 64 taps
and 5.3% lower at 256. Adaptive took 4.7% less and 1.9% more,
respectively. These results establish reduced traversal on this trace.
WebGPU commands were tested with a mock device. Shader execution,
adapter timing and actual device memory remain unverified.

## Phase 24P · Demand during shading

Capped and adaptive draws discover demand from the same depth winners
that supply direct lighting and material coordinates. Refining the same
view reuses its shading inputs. Unlimited cached rendering keeps its
direct path. No world migration or extra game actions are required.

Open **Frame changes** to inspect geometry passes, merit prepasses and
shading input bytes. In **Harbour benchmark**, select either **Compare
24P** button for a paired test against the old path. In code, use

```js
import {runAdaptive} from '@mojulo/world-runtime/crossover'
const report = await runAdaptive({canvas, materials, taps:64, pairs:6, fusion:true})
console.log(report.device,report.valid,report.aware.vsPrepass,report.adaptive.vsPrepass)
```

The two vsPrepass summaries compare like policies. A ratio below 1
favours the single geometry pass. Compare report.adaptive.total against
cached full rendering before enabling adaptive mode. The two controls
are different. Use `fused:false` on draw only to reproduce the old path.
At 1200 × 620 the extra inputs occupy 20,832,000 bytes per capped CPU
viewer and 11,904,000 bytes per WebGPU attachment. The latter can stay
allocated until resize or device closure.

## Phase 24O · Cache-aware observation

In **Frame changes**, select retained detail and choose a numeric pass
budget to rank only missing local responses. Known detail remains visible
at zero gas. Choose **Adaptive · cache misses** for a soft policy. It can
switch to unlimited cached rendering to avoid ranking overhead. The
existing Automatic setting and original surface style are unchanged.

```js
import {surfaceWork} from '@mojulo/world-runtime/manifestation'
import {retainedCPU,createMaterials} from '@mojulo/world-runtime/render'
const m = createMaterials(field)
m.work = surfaceWork('combined',64)
const viewer = retainedCPU()
const image = viewer.draw(frame,m,{gas:'adaptive'})
console.log(image.control.policy,image.merit?.hitSamples,image.merit?.missSamples)
```

With openGPU use viewer.draw(frame,false,{gas:'adaptive'}). The return
value carries the same control and optional merit report. Sample counts
describe visible pixel requests before grants, not distinct texels.
Numeric budgets count patches with missing detail. Set cacheAware to
false for the 24N patch control. Geometry and direct shadows stay live.

Use the adaptive comparison buttons in **Harbour benchmark**, or import
runAdaptive from @mojulo/world-runtime/crossover and pass
`{canvas,materials,taps:64,pairs:6}`. Compare full cached detail, old
patch scheduling, scheduling just misses, and the adaptive policy. Wall
times include refinement and queue completion. Inspect device and valid
before interpreting results. No CPU run establishes hardware performance.

## Phase 24N · Persistent surface responses

Open **Frame changes → Surface detail** in Studio or the offline player.
Original leaves the 24M appearance unchanged. Choose 4, 16 or 64 taps for
retained material synthesis, local relief illumination and fibres. These
are viewer settings and never consume the inhabitant's action gas.

```js
import {surfaceWork} from '@mojulo/world-runtime/manifestation'
import {createMaterials,retainedCPU} from '@mojulo/world-runtime/render'
const materials = createMaterials(field)
materials.work = surfaceWork('combined', 16)
const viewer = retainedCPU()
const image = viewer.draw(frame, materials)
console.log(image.observation.surfaceSamples ?? 0, image.observation.surfaceHits ?? 0)
```

Pass the same materials to openGPU for WebGPU. The renderer owns the
cache. Use viewer.invalidate() to drop history before the next draw.
CPU storage is 4 MiB per enabled viewer. WebGPU reserves an extra 2 MiB
on first use until the device closes. Automatic uses cached full detail
for these effects. Select a numeric budget for scheduled refinement.

The Harbour benchmark now measures four variants for surface sweeps.
Call `runCrossover({canvas, materials, workload: 'combined', gas: 512, reuse: true})`.
The API still defaults to the two-path experiment when reuse is omitted.
Inspect row.cacheOnly, row.cacheUnderBudget and row.scheduleAfterCache
for paired comparisons. The result.reuse object gives separate payback
and strict brackets for those comparisons. Only a hardware adapter can establish a WebGPU
crossover. Each trial begins cold and retains responses through motion.

## Phase 24M · Cost of manifestation

Choose **Harbour benchmark** in Studio or the standalone player. The default
panel varies all three surface effects on the same harbour. Use the Vary
menu for a single effect, the wider extended sweep or the 24L geometry test.

The public crossover module below accepts an optional `workload` setting.
The API default remains `geometry`. Use `material`, `illumination`, `detail`
or `combined` for 0, 4, 16 and 64 taps per enabled effect. Use `extended`
for all three at 0, 64, 256 and 512 taps with wider grain and relief kernels.
Large runs may take minutes. For example, call
`runCrossover({canvas, materials, workload: 'combined', gas: 512})`.

Surface reports include the effect on the reference image, full and
scheduled elapsed times and paired ratios. A payback bracket needs a
median saving and at least 80% wins at two or more successive levels
through the largest tested, with all levels valid. Check `device` before
interpreting `payback.settled` or `payback.motion`. The stricter
`hardwareCrossover` requires more than 20% median savings through
refinement on an identified hardware adapter. Moving views may have
less detail. The selected work applies only to this isolated experiment.

## Phase 24L · Harbour crossover

The Studio and browser player include **Harbour benchmark**. For a
separate browser canvas and native materials, use the public module.

```js
import {runCrossover} from '@mojulo/world-runtime/crossover'
const result = await runCrossover({canvas, materials, gas: 512, pairs: 6,
  visible: () => !document.hidden,
  yieldFrame: () => new Promise(resolve => setTimeout(resolve, 24))
})
console.log(result.device, result.hardwareCrossover, result.rows)
```

Choose 256, 512 or 1024 gas and an even 6–30 pairs. The default backend
requires WebGPU. Pass backend 'cpu' explicitly for a separate CPU study.
The sweep supports an AbortSignal via signal and a progress callback.
A null hardwareCrossover means no confirmed hardware result. Inspect
device, per-level validity and paired times to distinguish an unverified
adapter from no sustained win. Wall times are in milliseconds and any
GPU timestamp probes are in nanoseconds. An isolated viewer is closed
after each run. No player actions are committed.
