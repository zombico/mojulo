# Prime World runtime · Phase 01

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

The host adapts the RECONSTITUTION 15 Delta experiment. It uses the repository's Bellwater runtime and Stand, CASCADE rules, PCB evaluator and RIVER directly. It targets this fixed world. It does not register arbitrary regions or run background simulation.

## Storage boundary

Use trusted local saves and serialized access. Keep the entire directory private, including hidden .delta-* folders and host files. The outer delta.sqlite transaction publishes the resident, path and relative regional pointers together. Regional writes run on staged copies. An interrupted process can leave unreferenced folders. Back up the whole directory while idle. New saves use user_version 1 and the prior Delta CLI schema (version 0) remains readable and writable. No migration of other experimental hosts is provided.

The focused test starts separate processes for a complete journey and exercises two saves in one process. The consolidated checker also invokes it. The published control package is unchanged.
