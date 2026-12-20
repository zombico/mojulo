# Alpha 3C · Session memory across fresh processes

Alpha 3B decides when a question needs a review. This optional layer lets a new
process inherit a bounded view of prior decisions. It never publishes to Prime.

## Replay from the repository root

Use Node 24 with built-in SQLite. No Python or network is needed for these runs.

```sh
node docs/world-alpha3c/replay.mjs
node docs/world-alpha3c/transfer.mjs
node docs/world-alpha3b/bellwater.mjs --history
```

In an installed control checkout use
`npx vitest run lib/world/session-memory.test.js`. Each replay uses a temporary
database and removes it on completion. An application can supply a durable
SQLite path with the same connection interface.

## What belongs in memory

[openSessionMemory](../../control/lib/world/session-memory.js) takes a dedicated
synchronous SQLite connection. The writable opener creates two versioned tables
in that database. The caller owns the connection and its lifetime. Use a
dedicated handle for each session. Avoid out-of-band writes on the same handle.
Open reader connections with SQLite read-only mode and pass readOnly to the
adapter too. The summary cache uses least-recently-used eviction and defaults
to 32 addresses. Another connection's commit invalidates cached summaries.

Every address has five explicit nonempty string fields.

| Field | Meaning |
|---|---|
| project | Boundary between unrelated experiments or projects |
| concept | The question being answered |
| scope | Domain and conditions under which the answer applies |
| revision | Version of the rule or objective being applied |
| code | Input signature for this question |

The revision refers to meaning. Prime publication sequence remains independent.
Reuse across domains requires a deliberately shared scope. Change the address
when the geometry, providers, units, candidate set, or semantics change.

```js
import {DatabaseSync} from 'node:sqlite'
import {openSessionMemory, memoryRule} from './control/lib/world/session-memory.js'

const db = new DatabaseSync(':memory:')
const memory = openSessionMemory(db, {capacity: 16})
const key = {project:'demo', concept:'priority', scope:'water', revision:'1', code:'P6'}
memory.record([{key, source:'run-9/branch-2', answer:1, kind:'match', detail:'trace-19'}])
console.log(memory.votes(key), memory.recall(key)) // unconfirmed
const local = memoryRule(memory, () => key)
console.log(local({})) // undefined requests review through the contact router
db.close()
```

- record writes the raw events and counts in one transaction. A source ID
  identifies one trial at an address. Identical retries are idempotent. Conflicting
  retries roll back the batch. Store a short provenance record or trace pointer
  in detail. Never use the same ID for independent trials.
- miss retains evidence without a vote. match contributes a numerical vote.
  verified counts as a match with an explicit provider attestation. The caller
  must establish the binding and result before claiming verification.
- recall releases an answer only if exactly one answer has verified support.
  Conflicting verified answers trigger abstention. A unique verified answer
  takes precedence over weaker numerical matches. evidence reads up to 64 recent
  trials, eight by default. Raw history lives in SQLite, outside the RAM cache.
- memoryRule maps contact inputs to keys. Its optional resolver receives a
  bounded evidence window for disputed or unconfirmed answers. Return undefined
  to ask for review. Never promote a vote by feeding its own prediction back.
  When memory changes during a session, disable the outer contact cache or
  include the memory generation in the contact dependencies.

## Study 52 routing comparison

The replay imports the original 12 registries and the follow-up 36 registries.
The child reader opens SQLite read-only. It receives only the database location
and public revision changes. The parent scores predictions separately. No test
answers enter the store. A fresh reader runs after each main experience round.
Both arms below use the same evidence. The replay checks route identities only.
It does not rerun the 64-step arithmetic, token accounting or PDF extraction.

| Final panel | Majority votes correct | Diagnostic fallback deferred | Wrong among remaining answers |
|---|---:|---:|---:|
| Main | 1,488 / 1,536 | 813 | 17 / 723 |
| Confirmation | 4,409 / 4,608 | 2,317 | 90 / 2,291 |

The vote baseline uses zero on ties and missing factors, as in Study 52.
The diagnostic uses unanimous available factor votes or a unique joint match
among the eight most recent records per factor. It still makes mistakes.
It is deliberately excluded from automatic recall. The replay counts deferrals
without assuming that an outside review would resolve them correctly.

The event files contain revision flags and ten-character records for domain,
two-digit calibration case, priority code, revision, limit, two branch IDs and
two trace-match flags. Answer files contain pre-change and post-change route
IDs for scoring. To regenerate, run extract.py by absolute path from an unpacked
Study-52.zip with Python and NumPy. This runs the study generator with the
confirmation settings and writes the four compact files beside extract.py.

## Live Bellwater handoff

The transfer script starts four separate Node processes. Each rebuilds the
Alpha 2 scene, begins from dry ground, and compares all 48 layouts and water
volumes with an every-tick reference. The first episode registers answers
only after all comparisons pass. Later processes have read-only memory.

| Episode | Persistent hits | New review moments | Publications |
|---|---:|---:|---:|
| Initial weather | 0 | 6 | 7 |
| Fresh process, same weather | 6 | 0 | 7 |
| Fresh process, rapid weather | 2 | 4 | 31 |
| Fresh process, reversed tie preference | 0 | 6 | 7 |

Hits count calls reaching persistent memory after the local rule and outer cache.
Publications still pass the world validator. The objective revision is supplied
explicitly. This is an episode restart, not a mid-storm simulation checkpoint.
The every-tick reference runs for verification and its work is excluded from
the review counts. Agreement checks scheduling against the same solver. They
do not independently verify its physics or establish LLM training gains.
