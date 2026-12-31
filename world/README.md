# Prime World runtime

[The Inheritance of Light](../research/pcb-manifestation-01/README.md) covers camera reuse, skill-bound lighting, exact pixel queries and the offline crossing.

[Exports and Recovery](EXPORTS.md) covers web and desktop exports, checkpoint inspection and independent recovery of a private save.

[Route planning and review](GUIDANCE.md) covers optional route guidance, rechecking a saved remedy and taking a single step.

[One World, Many Manifestations](MANIFESTATIONS.md) covers matching a resident view across devices, local lighting and PNG capture.

[One Instrument, Many Observations](INSTRUMENTS.md) covers source checks, matched trials and transferring a controller between simulated bodies.

[One Game, Many Entrances](GAMES.md) explains how to identify a release and return a Visit to the same game.

[One Object, Many Forms](OBJECTS.md) covers mounting a parts graph, comparing revisions and exporting a drawing or a print bed.

[Character Creator](CHARACTERS.md) explains how to assign a resident, adopt a saved hero name and resume a C project in Studio or offline.

[Phase 24E · Rendering research and reconstruction tests](../research/rendering-24e/README.md) examines what can be retained when a world changes.

[Phase 24D · Benevolent Shrine](SHRINE.md) builds a playable harbour from its constitution. Run `node world/cli.mjs ./haven create shrine` or choose **Harbour · Benevolent Shrine** in Studio.

[Phase 24A rendering recovery](../research/rendering-24a/README.md) replays the resident harbour through the recovered Shrine and Digital Sand code with Three.js imports blocked.

See the [Phase 23 game engine and Studio audit](../docs/4.0/GAME-ENGINE-AUDIT.md) for controller reuse, collision differences and the boundary between game saves and Prime checkpoints. Run `node world/game-audit.mjs` in the source checkout.

Start with the [core integration audit](../docs/4.0/CORE-AUDIT.md) for the 1224 and 3.3 comparison. Run `node world/audit.mjs` for live template and host parity or `node world/verify.mjs --pcb` for the focused suite. Add `--control` after installing control dependencies.

Use `templateNames`, `templateWorld(name)` and `actionNames` from world/index.mjs to enumerate entry points. Existing named factories are preserved.

From the repository root with Node 24 and Python 3.12 (python3 or PYTHON), run

    node world/cli.mjs /tmp/first-world init
    node world/cli.mjs /tmp/first-world play
    node world/cli.mjs /tmp/first-world look
    node world/test.mjs

In play enter review, walk V, then pilot six times. Use help for syntax and quit to leave. On a different save, try walk V, walk R, offer W, accept W, turn W. Shell actions print JSON and exit nonzero on error. Use a fresh directory per world outside the checkout.

[One Character, Many Performances](PERFORMANCES.md) covers approval, recutting, Animation Studio orders and offline screenings.

## Library

```js
import { createWorld, openWorld } from './world/index.mjs'

const world = createWorld('./my-save')
world.act({op:'review'})
world.act({op:'walk', to:'V'})
const resumed = openWorld('./my-save')
console.log(resumed.current.local.pilot)
resumed.act({op:'pilot'})
```

Synchronous calls throw on rejection. Each command closes its database handles before returning. Drop the session to leave. current returns a detached snapshot of the last successful call. look() refreshes without spending a turn. act() uses the session tick unless the caller supplies an explicit tick. Refresh and reconsider after a stale tick. Each accepted action costs one of 24 turns.

| Region | Actions |
| --- | --- |
| All | walk with to set to an adjacent B, V or R along B–V–R |
| Bellwater | review trains the resident privately |
| Violet Channel | step with to set to a site ID, or pilot for one guided step. Leave at Slip or after winning. Eight steps total. |
| RIVER | river with cmd containing op and local.rev as rev. offer and turn take to, accept takes by, report takes who and a boolean value. |

The host adapts the RECONSTITUTION 15 Delta experiment. It uses the repository's Bellwater runtime and Stand, CASCADE rules, PCB evaluator and RIVER directly. The default world retains those three regions. There is no background simulation.

## Storage boundary

Use trusted local saves and serialized access. Keep the entire directory private, including hidden .delta-* folders and host files. The outer delta.sqlite transaction publishes the resident, path and relative regional pointers together. Regional writes run on staged copies. An interrupted process can leave unreferenced folders. Back up the whole directory while idle. New saves use user_version 2. Versions 0 and 1 use the original default world and remain readable and writable in their original format. No migration of other experimental hosts is provided.

The focused test starts separate processes for a complete journey and exercises two saves in one process. The consolidated checker also invokes it. The published control package is unchanged.

## Compose a world

Run these commands from the repository root with a fresh save path.

    node world/cli.mjs /tmp/harbour init world/harbour.json
    node world/cli.mjs /tmp/harbour learn Ren signals
    node world/cli.mjs /tmp/harbour walk Tower
    node world/cli.mjs /tmp/harbour learn Bea dispatch
    node world/cli.mjs /tmp/harbour walk Desk
    node world/cli.mjs /tmp/harbour offer W

[Harbour](harbour.json) is a complete definition. To adapt the default instead, call primeWorld() for a fresh object.

```js
import { primeWorld, createWorld, constitute } from './world/index.mjs'
const d = primeWorld()
d.regions.Pier = 'place'
d.links.push(['B', 'Pier'])
d.laws.push({at:'Pier', on:'enter', requires:'pilot'})
d.edition = 'short'
const definition = constitute(d) // validate and detach before creating a save
const session = createWorld('./coast', definition)
session.act({op:'review'})
session.act({op:'walk', to:'Pier'})
```

- regions maps IDs to any number of place regions and at most one each of bellwater, violet and river. links are bidirectional pairs. Native services are initialized only when included. The Violet edition is short or long at tide 3.
- resident selects one controlled inhabitant. Each inhabitant has a starting region (at) and initial capabilities (has). Other inhabitants stay at their assigned locations. The resident's current location is the saved session position. Bellwater supplies the native who identity when present.
- capabilities lists skill IDs. The reserved pilot ability comes only from native review. teachers declares directed relationships. A co-located teacher must hold the skill. Use act({op:'learn',from:'Ren',skill:'signals'}) once per new skill.
- laws require a skill on entry to the named destination or on a local action (learn, review, step, pilot or river). All matching requirements apply alongside regional rules. Entry checks apply to travel, not initial placement. Validation checks references and shapes. Creators remain responsible for reachability and avoiding circular requirements.
- context exposes the region kind, resident ID, nearby inhabitants, linked exits, skills and local teaching relationships. A linked exit can still be locked.
- Creation stores a snapshot of the definition. Editing its source JSON affects future saves. Learned skills and movement commit with the turn. The format supports these built-in behaviors without executing user code. Adding a new regional engine or law operator requires implementation.

## INDRA and Bifrost

INDRA indexes prerequisites in both directions and groups laws by region and operation. Bifrost compares current capabilities with those seen by the session, then reevaluates the affected groups. Each group returns its first missing skill in declaration order, or null. Closed destinations and later prerequisites remain indexed. A local requirements view refreshes on relocation or when a visible result changes. Both authorization and inspection use this view.

```js
import { readFileSync } from 'node:fs'
import { createWorld } from './world/index.mjs'
const def = JSON.parse(readFileSync('world/harbour.json','utf8'))
const session = createWorld('./port', def)
console.log(session.current.context.requirements) // { 'Tower:enter': 'signals' }
session.act({op:'learn', from:'Ren', skill:'signals'})
console.log(session.current.context.requirements) // { 'Tower:enter': null }
console.log(session.propagation.evaluated) // ['Tower:enter']
```

context.requirements covers linked entry laws and current local action laws. An absent key means no matching capability law. A null result satisfies only those laws. The host separately checks adjacency, teaching relationships, turn budgets and native regional rules. A pilot may be trained and still lack a winning route.

session.propagation is a detached diagnostic for the last successful operation. total counts groups. rebuilt signals index construction. dependencies counts distinct skill-to-group edges built on that call. inputs names changed skills on warm updates. deliveries counts reverse edges visited before deduplication. evaluated lists groups run, changed lists warm results that differed, and localRefreshes counts local view rebuilds. A call may reconcile another writer's committed changes before applying its own action.

Use a live session or CLI play for reuse. Reopening, changing the saved definition or recovering from a failed dispatch triggers a full rebuild. Each one-shot CLI invocation opens a session. Nothing is added to the save format. SQLite reads, definition byte comparisons, capability comparison, local view copying and native evaluations still cost work. Gate counts measure selective evaluation only. There is no background delivery between sessions. Use look() to refresh after another writer commits.

Run node world/propagation.test.mjs for the independent law scan comparison and node world/test.mjs for the complete runtime checks.

## Phase 04 · Render a saved moment

    node world/cli.mjs /tmp/quay init world/harbour.json
    node world/cli.mjs /tmp/quay render before.svg Tower
    node world/cli.mjs /tmp/quay learn Ren signals
    node world/cli.mjs /tmp/quay render after.svg Tower

Open the standalone SVGs in a viewer. Output files must be new. The same render command works inside play. Store exports outside your save.

```js
const {world,view,svg} = await session.render({focus:'Tower',angle:32})
```

Both options are optional. Focus selects a linked exit, defaulting to the first. Angle is an orthographic camera azimuth in degrees. Rendering captures session.current at invocation. Call look() first to refresh another writer's changes. No turn, save mutation or propagation event occurs. A frame describes that snapshot only.

Earth reads local presence, lessons, skills and exit restrictions. Travel and display share travelBlock, including Violet departure and global gas checks. Sky selects a focus and captions. The Virtual GPU runs a CPU triangle rasterizer with a depth buffer and diffuse shading. It embeds PNG pixels in SVG with readable labels. Each request redraws the frame.

Bellwater uses the repository's trusted geometry fixture. Violet uses settlement positions and PCB-open paths at the runtime tide, with an illustrative flat layout. Generic places and RIVER use an illustrative quay with up to six nearby figures. The semaphore depicts the focused exit's permission for this resident. It does not change shared terrain. RIVER also positions a boat by water side. This is a local overview, without simulated first-person perception, WebGPU acceleration or continuous playback. Skill indicators describe constitutional requirements only. Native actions still have their own checks.

Run node world/manifestation.test.mjs for pixel, authority and recovery checks.

## Phase 05 · Workshop Home

Use Node 24, Python 3.12 and the existing control dependencies in a full source checkout. Start the studio from control with npm run dev. On Workshop Home open Prime World, or visit /prime-world on the same studio origin. Use the local operator account when authentication is enabled.

1. Give the save a short lowercase name and choose Harbour and select Create world.
2. Expand Inspect and edit constitution. Remove the signals requirement, apply the edit and check that the Tower signal changes. Restore the requirement before continuing. Neither edit spends a turn.
3. Learn signals from Ren. Walk to Tower. Learn dispatch from Bea. Walk to Desk and offer W. The action panel shows shared skill checks. RIVER itself validates the keeper, side and request.
4. Add a place in regions and link it to Tower in links. Apply edit. Leave the workshop and reopen the same entry under Saved worlds or bookmark /prime-world?ref=harbour for the default name.

The route runs a fixed local worker from the repository for each request. It sends JSON over stdin and returns the saved snapshot, propagation diagnostics and a rendered SVG. The session rebuilds on open. The returned action trace describes the transition within that request. The editor sees the full constitution. The image uses resident observations. Camera changes and uncommitted drafts are temporary.

Saves live under the resolved studio SQLite filename plus .prime-world, in a directory per name. Back up that directory with the database while idle. This operator workshop uses the source checkout and separate runtime saves. It does not publish a gallery sketch, mint a design_game project or bundle the external runtime into the npm package. Scoped callers and authenticated delegates cannot use this route.

### Editing contract

Read session.constitution and session.revision, modify the detached definition and call session.edit(definition). Version 2 saves support edits. The resident ID, starting location, occupied region and native service assignments must survive. Acquired skills must remain declared separately from initial skills. Rejecting an edit leaves the last committed snapshot intact. Reapplying the same serialized definition leaves the revision alone. Actions and edits check both tick and author revision inside the SQLite transaction. Refresh with look() after a conflict and reconsider the draft. The author revision is separate from RIVER revisions.

Run node world/test.mjs and node world/studio.test.mjs from the checkout root. The latter uses a temporary local HTTP server, real route handlers and separate worker processes. Its small DOM adapter exercises the inline module. Also check layout, navigation and login in the running Next.js studio.

## Phase 06A · Standalone Node library

From the repository root, build and test the package with Node 24 and npm.

    node packages/world-runtime/pack.mjs /tmp/mojulo-dist
    node packages/world-runtime/test.mjs

The first command stages a fixed set of runtime sources in a fresh temporary directory and reports the tarball path, file count, version and integrity. The second builds its own archive, installs it offline into a temporary consumer and checks the public interface, all three native services, rendering and save exchange with this checkout. It needs Python 3.12 for Bellwater.

The [consumer guide](../packages/world-runtime/README.md) covers installation and usage. Version and exports live in [package.template.json](../packages/world-runtime/package.template.json). The package entry point resolves its files inside the staged distribution. Install the generated tarball, not the source template directory. Use a new prerelease version and update the example filename when changing the distribution. No registry publish or change to the control package is part of this build.

## Phase 06B · Installed CLI

The same npm tarball includes mojulo-world. See the [terminal walkthrough](../packages/world-runtime/README.md#terminal) for shell commands, draft checks, conditional actions and export boundaries. The source entry point remains node world/cli.mjs SAVE COMMAND. Run node packages/world-runtime/cli.test.mjs to exercise the installed npm binary in a temporary offline consumer, including independently resumed RIVER and Bellwater copies.

## Phase 06C · Prime World through MCP

The operator's existing Mojulo agent interfaces can use the same saves as Workshop Home. Use Node 24 and a checkout of this branch with control dependencies installed. The new tool is in the game pack (creative install group). It uses the active host's normal registration, telemetry, authorization and write serialization. It does not add a second MCP server.

### Discover the runtime

Use `prime_world` with `{"op":"list"}` first. On success, `refs` lists the saved worlds. `runtime` reports the checkout or package, its version, the agent operations, resident actions and templates. The current world still determines which actions are possible. Studio shows the same runtime version beside the workshop name.

If `runtime.available` is false, `refs` is omitted. Read `runtime.error`. A missing package needs the runtime installed alongside core. Incompatible packages need a matching build. A load failure means initialization failed and the cause needs local diagnosis. See the [candidate kit](../packages/recovery-candidate/README.md) for installation and the cross-process check.

### Share one save root

Installed commands share `MOJULO_HOME` by default. The CLI form `mojulo-world --studio port inspect` addresses the same name as the agent. Without `--studio`, the CLI takes a directory. Use the same absolute home when launching from different directories. An explicit `SQLITE_PATH` takes precedence over `MOJULO_DATA_DIR` and the home default.

Start the studio and the stdio host with **the same absolute SQLITE_PATH**. Otherwise the development studio and the installed command can default to different databases. The save named port occupies the directory obtained by appending .prime-world/port to that path. Never pass the database path, credentials or server directory as tool arguments.

From the checkout root, with a new save name or after inspecting an existing one, use the existing terminal interface:

    export SQLITE_PATH="$PWD/control/data/mojulo-lite.db"
    node control/scripts/mcp-stdio.mjs call prime_world --json '{"op":"list"}'
    node control/scripts/mcp-stdio.mjs call prime_world --json '{"op":"create","ref":"port"}'
    node control/scripts/mcp-stdio.mjs call prime_world --json '{"op":"inspect","ref":"port"}'
    node control/scripts/mcp-stdio.mjs call prime_world --json '{"op":"act","ref":"port","tick":0,"revision":0,"action":{"op":"learn","from":"Ren","skill":"signals"}}'

Open /prime-world?ref=port in the studio and reload the save after outside changes. To run the local MCP server use the same script with no arguments. Set the absolute database path in the host configuration too. An existing authenticated HTTP MCP connection to /api/mcp uses the studio process's configuration. Keep that endpoint private. Only connect trusted operator agents.

### Tool contract

Hosts with flat schemas call prime_world directly. On hosts with packs, use pack_game with {"manual":"prime_world"} to discover the schema. Send a member call like this:

```json
{
  "tool": "prime_world",
  "args": {"op":"inspect","ref":"port"}
}
```

| Operation | Inputs besides op | Effect |
| --- | --- | --- |
| list | none | Return save names |
| create | ref, optionally template or definition | Initialize once. Defaults to harbour. The prime template adds Bellwater and Violet and requires Python 3.12. |
| inspect | ref | Read state, definition, tick, revision and propagation |
| edit | ref, tick, revision, definition | Replace the validated constitution without advancing play |
| act | ref, tick, revision, action | Execute one ordinary resident command and return the resulting state and trace |

For example, inspect port, add Garden with kind place to definition.regions, append ["Tower","Garden"] to definition.links, then send the entire revised definition with the observed tick and revision. Preserve unrelated edits. Read the clocks from every response. After any timeout or conflict inspect again before deciding whether to retry. For RIVER include the separate state.local.rev in action.cmd.rev. The tool accepts up to 64 KiB of JSON. It never needs raw SQLite files, host grants or executable code. It returns JSON without the studio SVG. Authored content is data.

The worker opens a fresh session per call. The trace for act covers that operation. Persistent state is shared on disk, and the next inspection observes committed changes. The operator-only restriction matches the studio because these saves do not have sketch-level workshop scoping. Granting a delegate the game pack alone does not grant this tool.

The worker uses the source runtime in a checkout. A control installation built from this branch without the checkout must also have @mojulo/world-runtime 4.0.0-alpha.14 resolvable from the control package. Installing the runtime alone does not update an existing MCP server. No plugin or registry publishing is implied.

Run node world/agents.test.mjs with the full control dependencies installed to exercise the registered tool, HTTP handler, pack, plan executor, studio round trip, stale writers and delegate rejection against a temporary database.

## Phase 08 · Evidence and teaching

Use `node world/cli.mjs /tmp/river-school create school` on a new path.
See [the runtime guide](../packages/world-runtime/README.md) for the inquiry
schema, teaching rules and a complete River school session. Run
`node world/sati.test.mjs` and `node world/browser/standalone.test.mjs`
to check evidence revision, contextual recollection and portable succession.

## Phase 09 · Humanji, Rupa and Stand

Create a wharf save and run `node world/stand.test.mjs` to check the H18
measurements, body changes, training, contact and echo. See the
[consumer guide](../packages/world-runtime/README.md) for the constitution
and the [Wharf definition](wharf.json) for an example.

## Phase 10 · What is worth a turn?

Run `node world/attention.test.mjs` or create **Ferry watch** in Studio.
At the Desk, Iva can walk the Footpath for 2. Flow decides whether she
can justify East (6) or West (10). Her prior gives East probability 0.6
and West 0.4. Asking costs one turn valued at 1. The expected improvement
is 0.6 × 6 + 0.4 × 10 − 1 − 2 = 4.6. Ren cares about Keeper instead.

    node world/cli.mjs /tmp/ferry create ferry
    node world/cli.mjs /tmp/ferry perspective Iva
    node world/cli.mjs /tmp/ferry attend Iva
    node world/cli.mjs /tmp/ferry attend Iva
    node world/cli.mjs /tmp/ferry turn W
    node world/cli.mjs /tmp/ferry offer W
    node world/cli.mjs /tmp/ferry attend Iva
    node world/cli.mjs /tmp/ferry walk West

The second attend declines for free. At T3 the old observation still permits
East, but another reading is worth 0.6 in expectation. The new W observation
replaces E and changes the entry laws' results. Walking remains a separate choice.

### Authoring an attention policy

See [ferry.json](ferry.json). Each optional attention entry names an inhabitant
and supplies an observation budget, a price per turn in the same units as
route values, a freshness interval in turns since the original witness,
destination uses with inclusive arrival deadlines, and explicit normalized
priors over every answer to each candidate SATI question. An omitted question
can still be asked manually. Its observation counts against the same lifetime
budget. Teaching spends a world turn and transfers evidence without charging
the recipient for another observation. Edits retain previous spending.
Limits per world are 16 policies, each with up to 32 destinations, 16 questions
and 32 answers per question. Values and prices range from 0 to 1,000,000.
World time and observation budgets range from 0 to 24 turns.

- **Gravity** follows entry laws from valued adjacent destinations back to
  evidence that this inhabitant could obtain for the resident's next crossing.
- **Manufactured Ignorance** limits the planner to that inhabitant's evidence,
  declared alternatives, public requirements, time and physical constraints.
  Unknown prerequisites stay unsatisfied. The operator can inspect the whole
  world. A perspective is a decision view, not an access control boundary.
- **Yoniso Manasikara** compares the best available crossing, stopping, and
  (in timed worlds) waiting one turn, against each possible observation followed
  by the best feasible crossing. Zawarudo projects the next moment. A probe
  must change a possible choice and have positive net value. Equal scores
  follow declaration order. This is one-step planning with authored priors.
- **KAR** records automatic and manual observations in SATI. Coverage counts
  distinct sampled questions among current priors. Accuracy scores unique
  most probable answers, excluding ties. Redundancy counts unchanged repeats
  in the same scope over all direct observations. Empty rates are null.
  Forecast and actual are net changes in available opportunity, measured
  before travel. A receipt cannot prove that the inhabitant took the route.
  Imported receipts are structurally checked, and depend on save provenance.

For the local prime_world MCP tool use `{"op":"perspective","ref":"ferry","who":"Iva"}`
and then `{"op":"act","ref":"ferry","tick":0,"revision":0,"action":{"op":"attend","who":"Iva"}}`
with current clocks. Act returns the operator view. Older definitions need no migrations.

## Phase 11 · A commons that can come to rest

Create Mill commons in the Studio, or run this example in a fresh directory.

    node world/cli.mjs /tmp/mill create commons
    node world/cli.mjs /tmp/mill perspective Iva
    node world/cli.mjs /tmp/mill spin 2
    node world/cli.mjs /tmp/mill perspective Ren
    node world/cli.mjs /tmp/mill spin 24
    node world/cosmos.test.mjs

The [mill](commons.json) starts with bread for Iva, no water for Ren and
no flour for Bea. There is no route commission, job queue or demand feed.
Iva can afford to investigate Flow. Her observation determines which pump
she can use. Pumping spends bread and replenishes water. With that water,
Ren can mill flour, which allows Bea to bake. Work changes both what is
needed and who can address it. Try turning the water west **before** starting,
removing Ren's milling skill, or filling every store at creation.

### Author a commons

The optional `cosmos` section names a single region (`at`), up to 16
`households` keyed by inhabitant and up to 16 named `trades`. Each
household has a resource (`need`), capacity from 1 to 24 and an initial
balance (`start`) between zero and capacity. A trade specifies a capability
(`skill`), a resource (`makes`) and a belief condition (`when`, either
null or a SATI question and answer such as `Flow:E`). Both participants
must be present and awake. The resident must be awake at the commons.
An optional embodiment control with op `work` gates the worker's reach,
hands and training. A trade consumes one unit of the worker's reserve.
Its first completion supplies one unit to another household. Practice
subsequently produces a batch of two for that worker and trade, including
after a change of body. A whole batch must fit.

- **COSMOS** generates priorities for each worker from the fractional
  shortage times ten, plus a quarter point per turn since the recipient
  last received supplies (or turn zero), plus one point for a practiced
  batch. These coefficients are runtime assumptions. The ranking can change
  without editing a goal or supplying another request.
- **TAO** exposes the available and blocked contributions in
  `state.context.cosmos.surface`. Phase 10 considers these alongside
  declared uses. Its one-step comparison holds the present shortage score
  fixed while checking next-turn feasibility. Only explicit priors enable
  autonomous investigation. A belief is evidence, and can go stale.
- **SPIN** compares proposals, selecting the highest valued contribution
  or its investigation at expected value less price. Ties favour whoever
  worked least recently, then declaration order. Each committed moment
  costs one world gas. The runtime re-evaluates after every moment.
  The batch ends at the requested limit, exhaustion, or no viable offer.
  It never silently travels, waits through dormancy, or starts another batch.

The local MCP operation is `{"op":"act","ref":"mill","tick":0,"revision":0,"action":{"op":"spin","limit":6}}`.
Use the current tick and revision. A batch accepts only a bound from 1 to 24.
The native transaction and browser save persist the whole batch together.
Work records are replayed to recover stock, practice and recency. Import
checks transfer arithmetic and turn consistency. It cannot authenticate
external history. Keep used trade identities, original stores and the
commons location stable when editing. Changing available capacity can
bring a resting group back to work.

The default run uses one observation and twelve contributions. Eleven gas
remain. Ren has five water, Iva four bread and Bea four flour. No practiced
batch fits. Increase Iva's capacity to seven to reopen a contribution.
The tests also cover a worker switching recipients, a broken chain, no
input stock, price and body constraints, sleep, cold restart and exhaustion.

## Phase 12 · Open market

    node world/cli.mjs /tmp/square create market
    node world/cli.mjs /tmp/square spin 1
    node world/cli.mjs /tmp/square spin 2
    node world/cli.mjs /tmp/square spin 24
    node world/market.test.mjs

[Open market](market.json) uses the same spin, perspective, work history,
physical controls, clocks and save format as Mill commons. Choose one
economy per commons. The original trades model remains available.

In discovery mode, households specify only starting reserves and capacity.
Each missing initial unit represents fatigue. Each material names a capability
of the same name, the strain it relieves and the strain its production causes.
These are world laws. Leave recipients, product requests and trading pairs
unspecified. The operator can inspect the laws. Residents decide from public
shortages, skills and witnessed responses. They address the oldest strain
first. The operator can see the full queue in state.context.cosmos.strain.

1. Someone with spare stock and a relevant production capability can try
   their product. A trial costs one gas and one unit of the producer's stock.
   Even unsuccessful work creates new strain for the producer.
2. On commitment the world checks the response. A failed trial yields zero.
   Everyone can avoid repeating that product for that recipient and symptom.
   Success removes strain, restores stock and adds two priority points for
   that known remedy. These discoveries are public within the commons.
3. A successful delivery creates a directed supplier, recipient and product
   relationship. Repeat deliveries on that link supply two units and require
   two matching deficits. Another supplier starts at one. Past relationships
   survive absences. Only currently feasible offers compete for the next turn.

The projection includes discoveries, relationships, surface, stock and history.
Replay recomputes effects and rejects contradictory outcomes. The record
does not authenticate externally supplied history. Keep used material laws
stable across edits. New capabilities and materials can reopen a resting
market. The test introduces Fruit after two ineffective products exhaust
the available experiments and checks that another relationship forms.

The default run takes 23 turns, with five failed trials and 18 successful
deliveries across six directed product relationships. It comes to rest with
one gas. This model discovers useful exchanges within a local material
system. Production abilities and material physics are still authored.

## Phase 13 · Workshop

    node world/cli.mjs /tmp/lab create workshop
    node world/cli.mjs /tmp/lab spin 6
    node world/cli.mjs /tmp/lab perspective Bea
    node world/cli.mjs /tmp/lab spin 1
    node world/workshop.test.mjs

[Workshop](workshop.json) contains no recipes, named techniques or teacher
assignments. Three individually insufficient materials and a water supply
are available. Iva and Bea share an experimental record. The first three
attempts with single ingredients fail. Beans + Bran also fails. On turn
five Iva succeeds with Beans + Grain. She demonstrates the method on turn
six. Bea supplies Ren herself on turn seven. Ren can later provide water
to the people whose work has made them thirsty.

### How to constitute a workshop

Set an integer strength between 1 and 10 on at least one market material
to enable experiments. Omitted strengths count as 10. Old markets with
no strengths keep their original individual trial rules. The operator
can see the strengths. Candidate ranking uses the outcomes of completed
trials. A product works when the combined strength for the current symptom
reaches 10. Pairs use two distinct materials with the same production cost.
The worker must have both base skills. Each experiment spends one turn
and one reserve, and creates that common cost as strain.

A failed trial rules out that product for the symptom across the workshop.
Two individual failures for the same symptom open the corresponding pair.
Successful production establishes a technique held by the inventor. Other
workers can see its success but need a demonstration to apply it. The
workshop proposes lessons when another worker can use a proven method
for a current need, with a turn left to practice. The teacher must have
successfully practiced. Presence, wakefulness and any teach, learn and
work controls apply. A lesson costs a turn and transfers no goods.

Inspect state.context.cosmos.techniques for acquisition turns, teachers
and independent successes. The inhabitant perspective includes only their
own techniques. Work history retains demonstrations as lesson records.
Production requires the original faculties and base skills even after
learning. Retaining a technique does not grant a missing ingredient skill.
Changing body preserves practice. Replaying a save checks trials and
teaching lineage against earlier events. External history is unauthenticated.

The regression suite changes the strengths to reverse the discovery,
blocks a lesson with a physical constraint, removes the inventor's base
skills after a return, and checks that a practiced learner can teach Sol
when the original teacher cannot. Pair composition is bounded. The model
does not invent raw material properties or recursively combine products.

## Phase 14 · Material inheritance

Run `node world/production.test.mjs` or try the handoff with Node 24.

```js
import {createWorld, inheritanceWorld} from './world/index.mjs'
const w = createWorld('./mill', inheritanceWorld())
w.act({op:'spin', limit:1})
const d = w.constitution
d.inhabitants.Iva.at = 'Harbour'
w.edit(d)
const result = w.act({op:'spin', limit:1})
console.log(result.context.cosmos.objects)
```

Iva combines Grain and Beans at the mill. The operator moves Iva to
Harbour using the existing constitution editor. Bea has Honey and access
to the batch. She can refine it while lacking both original material
skills. Another turn serves Ren two units. Before serving, try
`w.act({op:'split',lot:'P2'})` to recover P1 and the original honey.
In Studio or standalone, choose Material inheritance, step once, move
Iva to Harbour in the definition and apply. The ordinary fresh template
does not move anyone automatically.

### Finite material rules

Add `inventory` to a materials commons as shown in [inheritance.json](inheritance.json).
Each entry names a raw material and declares positive integer quantity
and an owner (household ID or null for shared). A maximum of 32 initial
units bounds pair search. Each unit is a distinct lot in the commons region.
Working with raw stock requires access and the corresponding skill.
Manufactured products are shared, independently usable objects. The
creator retains the technique. A learner can receive a demonstration
for a previously proven combination when the inputs are available.

This mode uses measurable strengths. Spin considers compatible pairs
matching the same symptom and production cost. It compares strength in
tenths, capped by need, with the units separately available. Serving a
ready lot has a one-point preference at equal yield. A newly taught
method gets a two-point practice bonus. This is a local heuristic, with
no guarantee that an intermediate will ultimately be used. The original
workshop without inventory retains its hidden-strength trials.

Combining consumes two live lots and creates one new lot whose mass and
strength are their sums. Its generation is one plus the maximum parent
generation. Products can recursively enter later combinations. Each
production or serving spends a worker reserve and one turn. Serving
consumes a whole lot, yields one unit per ten strength up to the matching
shortage, and discards any excess. Splitting a live product costs one
turn and restores both original inputs with their original ownership.
The reserve and time spent making it remain spent.

Inspect `context.cosmos.inventory` for live lots and `objects` for
the entire lineage. IDs, makers, parent references and properties are
derived from the initial inventory and ordered events. Keep initial
inventory and material definitions stable after work starts. Imported
history is checked for consistency, not authenticated. Current locations
and skills can change through edits. Past presence cannot be proven
from an externally supplied checkpoint.

Tests cover an absent inventor, a no-product control, a third generation,
replay, nested splits, stock exhaustion, body restrictions, teaching and
offline return. The existing 24-turn horizon applies.

## Phase 16 · Return to a revised harbour

In the 3.3 library create a sketch using the manifest in [harbour-recipe.json](harbour-recipe.json). Open a Harbour save in Prime World. Under **Library recipe**, select Quay, enter the sketch ref, preview it and accept. Learn signals from Ren and walk to Tower. Use the 3.3 sketch editor to move the last block (the lamp) from [2,-1,0] to [-1,-1,0]. In Prime World select Quay again, preview the changed digest and accept it. Walk back as Iva. Only the walks and lesson spend turns. A previously exported HTML keeps the earlier lamp.

Through prime_world use previewRecipe with ref, region and recipeRef. For bindRecipe send those same fields, digest from pin.digest and the latest tick and revision. Missing refs, a changed source or a stale save fail without writing. No library lookup occurs when opening imported data. The binding records a single snapshot, so export before replacing it if you want a separate playable past.

See [package usage and limits](../packages/world-runtime/README.md#phase-16--library-recipes-alpha15). Run node world/recipes.test.mjs for the harbour acceptance test and node world/agents.test.mjs with control dependencies for the repository and transport test.

## Phase 17 · Create and inhabit in Studio

Run the Studio with its control dependencies, Node 24 and the local operator account. Open Prime World and create or reopen a Harbour save.

1. Select **Create & edit places**. Choose Quay. **Browse library** opens the existing library on its Scenes shelf. Select a row and open the recipe, or choose **New harbour** and **Create in library**.
2. Review the live 3.3 world and its revision. **Accept revision and return** attaches it. Learn signals from Ren.
3. Open creator mode again. Choose Lamp, change X to −1 and **Save to library**. The 3.3 view reloads the saved recipe. Returning as Iva without accepting keeps the old world geometry.
4. Accept the revision. Iva keeps the turn, skills, evidence and regional history. Reload to verify. A stale library edit requires reloading the sketch. A stale world requires reloading the save.
5. For a portable save without its original library, use **Copy saved recipe**, then **Create in library**. This creates a new ref. Copying the Phase 16 starter removes its obsolete block labels from the draft so the 3.3 parser accepts it.

Library selection sends only a ref from the same-origin picker. The editor uses the 3.3 world creation and revision handlers. The preview uses the live world endpoint and verifies the selected library revision, including the title. Referenced external assets can change independently. Only the explicit accept operation changes the Prime binding. Live preview movement has no authority over play. Resident rendering still uses the Phase 16 CPU geometry and regional travel rules. The shared 32 KiB binding limit remains.

Run node world/creator.test.mjs with control installed for the Studio workflow and node world/verify.mjs --control for the wider checks.

## Phase 18 · Obstruct a path Iva has walked

In Studio create a Harbour save. Under **Create & edit places** select Quay, then **New harbour**, **Create in library** and **Accept revision and return**. Learn signals from Ren, walk to Tower and walk back to Quay.

1. Open **Create & edit places**, select **Crate** and set X, Y and Z to 0. Save to the library. Only accepting the revision changes the resident world.
2. Accept and return. The direct Tower walk is disabled. Its marker shows first contact. The earlier crossing is still listed at turn 2. Sending the same action over MCP or the CLI also fails without spending a turn.
3. Take the east side of the pier. Move North, East, North, North, then walk to Tower. Or restore the crate to [−2.5, −2, 0] in the editor and accept again.
4. For an imported playable save whose sketch is absent, use **Copy saved recipe** and **Create in library** first. The saved placement and history remain until you accept a new revision.

The 3.3 world preview remains a free camera. Prime checks the accepted greybox geometry for a place, including rotated blocks, head clearance and gaps in level floor support. Local steps, region crossings and their receipts persist across native, browser and standalone saves. Unbound places and other render kinds retain their existing movement rules. See the [runtime guide](../packages/world-runtime/README.md) for gate overrides and limits.

Run node world/spatial.test.mjs for geometry and persistence checks. With control installed, node world/creator.test.mjs exercises the editor and verifies refusal through the Studio route.
