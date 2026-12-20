# Alpha 3F · Concurrent investigations

The creator's review of 3E.2 accepted a range of selectable interpretations.
No treatment was designated as a universal winner. Keep project choices
separate from reusable observations about how a change affects the work.

Study 58 on Sunset Post motivates a second distinction. Guidance validated
against the current release improved opening hits from 43/72 to 67/72.
Eleven of the twelve failures in that condition still had an unchecked
partner. Those results concern a synthetic task with deliberately strong
links. This implementation exposes outstanding links without forcing an
agent to pursue them. It does not estimate the value of a hint.

## API

[Investigate](../../control/lib/world/concurrent.js) is an optional Node
worker-thread adapter. Pass a world owner, a JSON request, a trusted local
module URL and execution limits. The [example provider](provider.mjs) runs
the Alpha 3D dispatcher inside independent speculative worlds. The CPU unit
of concurrency is a whole investigation. The lanes within one search still
run serially. A pure provider may reuse fixed input data within a worker.

```js
const {world,epoch,revision} = owner.snapshot()
const result = await investigate(owner,{
  base:{world,epoch,revision},
  jobs:[
    {id:'first',links:['second'],policy:'sky',goals:[1.2,1.8,2.4]},
    {id:'second',policy:'rain',goals:[1.2,1.8,2.4]}
  ],
  priority:['first'],budget:1
},provider,{workers:2,timeoutMs:60000})
```

- The caller supplies a file URL outside the request. It must export
  prepare(snapshot) returning an inspect(job) function. Both may be async.
  Snapshots, jobs and outputs are immutable JSON. A provider must be trusted,
  deterministic and independent of execution order. Workers are not a sandbox.
- Each job returns {follow,evidence}. A true follow flags declared links
  whose targets have yet to report. The caller supplies current links and
  validates any historical cue before adding it to priority. No cached
  belief, style score or previous target is carried over automatically.
- A budget counts jobs. Inner probes and lane budgets are provider-specific.
  Priority is a list of IDs. Remaining slots fill in declaration order.
  Admission freezes before launch. Results return in declaration order,
  independent of completion time. There is no cross-job winner.
- pending lists every unexamined ID. open lists unresolved links from
  checked leads. complete means all scheduled questions in the request
  were examined. Read the evidence to determine whether constraints passed.
  A checked partner may reject the proposal. No automatic publication occurs.
- A timeout, worker failure, malformed answer or changed owner revision
  rejects the batch. The pool is terminated even on failure. To revisit
  deferred work, construct a fresh request against the current revision.
  Repeating a request reruns its admitted jobs. There is no resume cache.

## Reproduce from the repository root

Use Node 24. The timing option rotates execution order for three rounds.
Without it, the replay runs one comparison per configuration.

```sh
node docs/world-alpha3f/bellwater.mjs --time
cd control
npx vitest run lib/world
```

The [Bellwater replay](bellwater.mjs) rebuilds S19 and measures Earth and
Sky once. Each timed pass evaluates 225,047 candidate lanes in 60 requests.
The serial control uses the same provider in process. Time includes worker
startup, snapshot copying, scheduling, search, result transfer and shutdown.
Scene construction, the reference enumeration, artistic checks and final
raster are outside the timing interval.

| Execution | Three runs in ms | Median ms |
|---|---|---:|
| Serial | 2841, 3037, 2836 | 2841 |
| One worker | 2884, 2932, 3274 | 2932 |
| Two workers | 1862, 1997, 1580 | 1862 |
| Four workers | 1218, 916, 1135 | 1135 |

Four workers delivered 2.50× serial throughput in this local sample.
Each configuration matched serial proposals, counts, winner IDs and
verification attempts. The original solver agreed on feasibility counts
and 51 requests had solutions. No single-request latency gain is implied.

The separate expression check carries all five recorded 3E.2 plans unchanged
through the same physical brief. It does not rerender them or evaluate taste.
Five links point to one outstanding rain check. With that check included,
all five proposals agree on geometry. Only the shared physical design is
published to a separate validation owner. Full weather confirms 8,781 newly
sheltered cells and 42.3612 litres retained. The Alpha 2 boundary fixture
also checks a negative case where walking clearance policy passes and
direct rain fails even though every investigation finished.
