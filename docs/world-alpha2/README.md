# Alpha 2 · Bellwater from live geometry

Can the joint design checks reproduce Study 46 when the scene supplies its own
measurements? **Yes for all 60 requests under the original walking-ceiling
definition.** Direct vertical rain changes the size of the solution set for 28
requests. All 51 selected designs still pass. The other nine requests remain
infeasible within this catalogue.

## Run from the repository root

Use Node 24. The headless path requires no installation, network, separate kit,
saved scene, reference measurements or GPU.

```sh
node docs/world-alpha2/run.mjs
node docs/world-alpha2/run.mjs --receipts > /tmp/bellwater-trials.json
node docs/world-alpha2/verify.mjs
node docs/world-alpha2/verify.mjs --full
node docs/world-alpha1/replay.mjs
```

The first two commands compute results. Only verification and the historical
Alpha 1 replay load the reference JSON. The short verification rebuilds two
complete edited scenes. The full check rebuilds all 51 selected rain designs
and can take several minutes. The Rupa unit tests run with the repository's
Vitest runner in an installed control checkout.

## What changed

1. [Sky](sky.mjs) assembles the original S19 authored fragments with the
   repository's Three.js core. It regenerates 165,784 patches and traverses
   both routes in both directions at 3.5 cm spacing along the 3D paths.
   The 5,826 samples follow Study 46. S19's own planar spacing is unchanged.
2. [Earth](../../control/lib/graph/rupa/surface-retention.js) adapts the
   D09 vertical sampler to the checked-in Rupa retention implementation.
   Conservative bounds from S19 discard faces that cannot shadow a receiver.
   Each exposed square metre receives one litre in the
   one-millimetre pulse. Each independent trial begins dry. The sandstone
   store uses a 3 mm capacity and a 20 second step. Areas come from the patches.
3. [Market measurements](live.mjs) derive 486 geometry records from both
   exposure policies, five walking offsets and nine sampled sightlines per
   stall. The original design frame, dimensions, visibility tolerances and
   catalogue rules are fixed inputs. The [shared search](../world-alpha1/design.mjs)
   receives observations without knowing how they were computed.
4. A proposal selects placement, shape and finish from separate Alpha 1 forks.
   A mixed palette must fail before an ochre row can publish. Each candidate
   generates six cloth patches. The incremental check projects these against
   exposed market cells, computes a new water store and checks the area against
   the design calculation. It never reads moisture left by another proposal.
5. [Verification](verify.mjs) compares individual measurements and all 60
   count pairs against the reference after the live run. It also replays
   accepted edits on fresh owners and checks that every selected Sky design
   passes direct rain. Full scene checks compare every market cell, retained
   volume and the change in total scene exposure.

## Two meanings of open

| Quantity | Sky walking ceiling | Earth direct rain |
|---|---:|---:|
| Open market cells | 76,702 | 76,664 |
| Allowed additional shelter in m² | 7.179681 | 7.176124 |
| Briefs with a passing design | 51 | 51 |
| Footprints summed over requests | 2,971 | 2,933 |
| Shapes summed over requests | 90,863 | 89,955 |

Counts across requests can include the same design more than once. The
unmodified scene exposes 452,046 of 1,023,615 samples on 117 receivers.
Sky's ceiling query skips the first 0.215 m above the floor. Earth counts
low apron geometry as a rain obstruction. The 38 differing cells lie outside
the stall footprints. Every local area, clearance and obstruction mask therefore
agrees, while the market-wide 15% allowance changes by about 0.00356 m².

For a request of 1.2, 1.8 and 3.0 m², covers measuring 1.75 × 2.3,
1.75 × 2.3 and 2.05 × 2.7 metres at slope 0.21 and trim 0.13 m shelter
7.178246 m². This passes the ceiling allowance and fails the rain allowance.
The boundary test then publishes a smaller design on both owners. Use direct
rain for water decisions and the ceiling query for walking clearance.

## Scope

This is a deterministic opt-in integration for the S19 market. The incremental
projection assumes new opaque cloth above a horizontal deck and vertical rain.
A replacement is recomputed against the bare scene. Rebuild the owner and
observations if the base geometry changes. Receipts refer to that base surface,
with the candidate described by the edits. The tests exercise independent
alternatives in one process. They do not establish parallel speedup, persistent
weather history, runoff, wind, visual fidelity or general scene support.
