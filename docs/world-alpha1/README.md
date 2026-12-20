# World contracts · Alpha 1

One synchronous owner publishes revisions of one world. An agent can preserve a
working placement, combine shapes and finishes from other proposals, then ask
the owner to check the complete result. The owner decides which constraints
matter. The library supplies no score or preference for any particular design.

## Try Bellwater

From the repository root with Node 22 or 24, run `node docs/world-alpha1/replay.mjs`.
The replay needs only the checked-in files. For the contract tests, run
`npx vitest run lib/world/contracts.test.js` inside an installed control checkout.

```js
import {market, alternatives, solve} from './docs/world-alpha1/market.mjs'

const goals = [1.8, 3.6, 3.0]
const owner = market(goals, 'review-1')
const {first} = solve(goals)
if (first) {
  const {placement, shape, rust} = alternatives(owner, first)
  const row = owner.compose([{view:placement}, {view:shape}, {view:rust}])
  const receipt = owner.publish(row)
  console.log(receipt.ok, receipt.nextRevision, receipt.evidence)
}
```

## Contract

- `createWorld({world, epoch, resources, validate})` takes a stable world name,
  a caller-issued unique lifetime name, and a map from resource IDs to named
  properties. Each property holds plain JSON. Use `surfaceAddress({physicalRevision,
  stateKey})` for snapshot-local physical surfaces. A persistent design ID and
  a physical address have different lifetimes. Remap explicitly after a rebuild.
- `snapshot()` returns a frozen Prime state. The initial revision is zero.
  Simulation ticks, when needed, belong in a provider property. Revision records
  publication order independently of time.
- `fork(edits, base)` overlays existing properties with sparse
  `{resource, field, value}` writes. Pass the snapshot stamp as base when
  returning delayed work. Omitting base starts a fresh proposal against current
  Prime. Preserve that stamp with worker requests. Only the owner creates handles.
- `read(view, resource, fields)` returns a frozen observation at one revision.
  Unknown fields fail the whole read. `matches(otherView, observation)` checks
  the exact observed properties, including nested values. Recheck every input to
  a derived result, including external assumptions. No cache reuse across commits.
- `compose([{view, pick: [[resource, field]]}])` selects original writes.
  Omit pick for all writes. Equal writes retain the first source ID. Conflicting
  values require an explicit choice. No averaging, majority vote or hidden winner.
- `publish(view)` materializes touched resources and runs the synchronous,
  side-effect-free validator over the entire candidate. Return a JSON record
  with boolean ok and evidence. A false verdict returns a rejected receipt.
  Invalid requests and validator errors throw. Neither path changes Prime.
  An accepted nonempty transaction advances exactly once, even for equal values.
  Older proposals become stale. Unchanged resources stay shared.
- Receipts include the base stamp, next revision, source IDs, previous and proposed
  values, and evidence. Replay against an identical starting state in a fresh owner
  by submitting changes as a new fork and checking the resulting evidence and state.
  Source numbers are local to one owner. A receipt alone cannot authenticate a base.

This implements a subset of the revision and observation semantics of the
[research ISA](../forward-context/isa/Mojulo-ISA.md). It does not register an ISA
endpoint or replace the existing runtime. Forks represent alternative states in
one process. Worker scheduling, persistent history, live solver integration and
resource creation or removal are outside this contract.

## Regression data

Study 46 used the [Sky S19 market](../cosmos-composition/sky/s19/Sky-S19.md).
The compact fixture stores three sets of 162 shape measurements, the shared
shelter cap in square metres and the 60 new ordered requests with expected
footprint and shape counts. Each measurement contains additional sheltered area,
sampled clearance and three nine-bit obstruction masks. Catalogue order follows
reach, width, slope and trim. Rust and ochre share geometry. Counts exclude hue.

The JS search reads targets and measurements only. It enumerates locally valid
shapes, combines obstruction masks across all three stalls and checks total
shelter and hem spread. Only the replay reads the reference counts. It checks
the first passing shape per feasible brief, rejects a mixed palette and replays
the accepted design under a new epoch. Infeasibility applies to this finite
catalogue. The probes come from the same research geometry, so matching results
do not independently validate visibility, physics or artistic quality.

To regenerate the fixture, run `python3 /path/to/docs/world-alpha1/extract.py`
from an unpacked Study-46.zip with NumPy and pandas. Compare stdout with
`market.json`. The original archive is only needed for regeneration.
