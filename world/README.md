# Prime World runtime · Phase 02

From the repository root with Node 24 and Python 3.12 (python3 or PYTHON), run

    node world/cli.mjs /tmp/first-world init
    node world/cli.mjs /tmp/first-world play
    node world/cli.mjs /tmp/first-world look
    node world/test.mjs

In play enter review, walk V, then pilot six times. Use help for syntax and quit to leave. On a different save, try walk V, walk R, offer W, accept W, turn W. Shell actions print JSON and exit nonzero on error. Use a fresh directory per world outside the checkout.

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
