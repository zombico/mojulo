# Alpha 3E · Sharing work across candidate worlds

One live Bellwater commission produces 8,085 lanes. Two lanes can have
different geometry but the same blocked rays, or different slopes but the
same rain footprint. A calculation can be shared wherever its inputs agree.

## Replay

From the repository root on Node 24 run

```sh
node docs/world-alpha3e/bellwater.mjs --time
node docs/world-alpha3d/bellwater.mjs
```

Omit the timing flag to skip the optional benchmark. In an installed control
checkout run `npx vitest run lib/world`.

## Contract

[Dispatch](../../control/lib/world/workgroups.js) creates fresh
[partitions](../../control/lib/world/partitions.js) for a kernel with stages.
Existing kernels keep their original interface and receipt. Each stage declares
a name, ordered scalar fields and a synchronous pure computation. For example,

```js
const stages = [{
  name:'error', fields:['area','goal'],
  compute:({area,goal}) => (area-goal)**2
}]
// Inside prepare(params, resources, read), a lane can request
// read('error', {area:shape.area, goal:params.goals[i]})
```

- Supply budget.entriesPerStage. Zero runs the same dependency projections
  with reuse disabled. Positive limits evict least recently used entries.
  The limit counts entries per stage, independent of lane and finalist limits.
  Bound result sizes separately when designing kernels.
- Keys are typed tuples of nulls, strings, booleans and finite numbers
  excluding negative zero. Missing fields fail. Results are immutable JSON.
  Only declared inputs reach compute. A trusted provider must keep captured
  tables constant and include every varying dependency. A changed light,
  camera or adjacent shape must enter the key if it changes the answer.
- Tables span workgroups in one dispatch. They never automatically carry
  across commands, publications or physical revisions. Keep read local to
  prepare and its callbacks. Receipt counters describe completed stage calls.
  Every candidate still has its own view, rank and verification obligations.
- The [Bellwater kernel](bellwater.mjs) compares every score or rejection
  against the Alpha 3D traversal. This differential test protects against
  an omitted input for the cases exercised. It cannot prove arbitrary
  future kernels safe.

## Measured reuse

At widths 64 and 127 with 1,024 entries per stage, no evictions occurred.
The comparison with zero entries used width 64.

| Calculation | Calls | Computed with sharing | Dependencies |
|---|---:|---:|---|
| Catalogue lookup | 24,255 | 75 | Bay and four geometry parameters |
| Area limit | 8,085 | 180 | Three sheltered areas |
| Hem spread | 8,085 | 122 | Lowest and highest hem |
| Sightline test | 20,853 | 8 | Combined blocked-ray mask |
| Squared error | 19,953 | 17 | Area and target |
| Total | 81,231 | 402 | |

All runs agreed on 6,651 feasible lanes and winner 4,200. Each ran a full
weather check of the winner. All masks matched the incremental projection.
One publication confirmed 8,781 sheltered cells and 42.3612 litres retained.

**The direct evaluator was faster.** Median serial dispatch in one Node 24
session was 94.7 ms direct, 223.4 ms staged without reuse and 137.9 ms staged
with sharing. Six measured runs per mode followed one warm-up each, with
rotating order. Timing includes view creation and ranking. It excludes scene
setup, reference assertions, full weather verification and publication.
The direct path uses the Alpha 3D scoring logic. Key construction and cache
management cost more than the small arithmetic they replace here. These
counts exclude the already shared Earth and Sky measurements. Keep cheap
operations direct and measure expensive candidates for reuse individually.

## Consideration and expression

The [detail exercise](detail.mjs) uses the published awning widths to lay
out possible marks. A probe examines one local option. Each plan receives
18 probes, a ceiling of six edge accents and six texture accents across all
three bays. A separate search combines the local options. Its cost varies
with the product of the probe counts. The authored target is scored by
squared error in counts. No visual preference is inferred.

- Equal targets of two accents per channel per bay survive both 6/6/6 and
  9/4/5 probe allocations.
- For a quiet south bay and stronger middle and north, 1/8/9 reaches the
  requested 0+0, 4+2 and 2+4 accents. Reversing to 9/8/1 misses that target
  with the same 18 probes and 72 combinations. The option order is fixed.
- A separate restrained target uses 9/4/5 probes. The most investigated
  bay stays blank. The other two use four edge and four texture accents
  between them, leaving two unused in each channel.

These are planning fixtures on fixed geometry. They do not draw the marks,
measure attention or test artistic flow. Keep camera-dependent perception,
authored judgment and visible rendering as separate follow-up work.
