# Alpha 3A · Three clocks and spaced decisions

A host can keep simulating a world during long intervals without a review.
When a review opens, it can spend work and explore alternative futures without
advancing Prime. Only accepted properties reach the current world. A forecast
never moves the world into its simulated future.

## Clock contract

[createClocks](../../control/lib/world/clocks.js) wraps an Alpha 1 owner and a
synchronous simulation function. This is an opt-in headless coordinator.
The existing 60 Hz participant clock and editor keep their current behaviour.

| Clock | Unit | How to advance |
|---|---|---|
| World | One provider step | Call `advance(pulses)`. It returns the number of steps executed. |
| Cognitive | One logical review unit | Opening costs one. Charge extra work explicitly with `think(n)`. |
| Branch | One provider step on an isolated timeline | Create a handle with `branch(view)`. Call `forecast(handle,n)` to advance just this branch. |

The branch cursor starts at the opening world tick. The speculative counter sums
all branch steps. It measures work across timelines, never elapsed world time.
Units are integers. No rate is assumed between simulation time, deliberation
work and elapsed wall time.

```js
import {createWorld} from './control/lib/world/contracts.js'
import {createClocks} from './control/lib/world/clocks.js'

const owner = createWorld({
  world:'canal', epoch:'trial', resources:{gate:{flow:1}},
  validate:r => ({ok:r.gate.flow >= 0})
})
const clock = createClocks({
  owner, spacing:4, maxPause:2, initial:{volume:0},
  step:(s,t,r) => ({volume:s.volume + r.gate.flow})
})
clock.advance(10)
clock.open({pause:1})
const view = owner.fork([{resource:'gate',field:'flow',value:2}])
const future = clock.branch(view)
clock.advance(1) // host pulse consumed by the pause
clock.think(2)
clock.forecast(future,5) // tick 15, volume 20
clock.commit(future) // tick 10, volume 10, revision 1
clock.advance(4) // tick 14, volume 18, eligible for another review
```

- `status()` reads counters without copying simulation state. `read()` includes
  a detached state. Supply a structured-cloneable initial state and a pure
  synchronous step receiving the current state, zero-based tick and immutable
  resources. A failed batch advances no cursor. The host owns the only writer.
  Do not mutate the owner or external systems from inside a step.
- `spacing` is the minimum number of world ticks from closing one moment to
  opening another. The first is immediately eligible. Zero permits back-to-back
  reviews. Eligibility never wakes a model. The host decides when to open.
- `close()` ends a moment without publication. A successful `commit(handle)`
  validates through the owner and closes the moment. A rejected proposal leaves
  other alternatives available. `owner.preview(view)` supplies speculative
  resources only. Previewing a proposal confers no approval.
- During a review Prime can keep advancing. Once the opening tick or owner
  revision changes, new branches and publication fail with STALE_MOMENT.
  Existing forecasts may finish against their original inputs. Close the old
  moment and reassess from current state. Closing releases all live branch
  handles. Retain any useful evidence separately.
- For a bounded pause (Za Warudo), configure `maxPause` and request at most
  that many host pulses on open. The default is zero. Prime resumes on the
  next pulse after exhaustion or earlier on close. Skipped pulses are counted
  and never replayed. The host must keep delivering pulses. This is a logical
  budget, with no wall-clock watchdog or automatic interruption policy.

## Bellwater check

Run from the repository root on Node 24. No separate study archive is needed.

```sh
node docs/world-alpha3a/bellwater.mjs
node docs/world-alpha3a/bellwater.mjs --history
```

In an installed control checkout, run
`npx vitest run lib/world/clocks.test.js lib/world/contracts.test.js`.

[The replay](bellwater.mjs) rebuilds Sky S19 and derives two cover layouts
through Alpha 2. Both pass the same 1.2, 1.8 and 2.4 m² commission. A tick
represents 20 simulated seconds. The same three scripted rain intervals drive
all runs. Every review forecasts both layouts up to two ticks ahead with known
weather and prefers less retained water, favouring the more open layout on ties.
Each run carries wetness forward through the Rupa retention solver. On every
tick the script verifies the entire moisture array against a separate sequential
execution with that run's chosen actions. This checks clock isolation, while
the effect of choosing different actions is measured separately.

| Review spacing | Reviews | Logical work | Branch steps | Publications | Open-layout ticks | Mean retained litres | Layout differences vs every tick |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 48 | 144 | 190 | 7 | 22 | 69.178 | 0 |
| 4 | 12 | 36 | 48 | 6 | 16 | 69.149 | 10 |
| 12 | 4 | 12 | 16 | 2 | 12 | 69.673 | 26 |

Every run completed 48 Prime ticks without a pause. The first publication
installs the starting design. The largest absolute deviations in retained
water from the every-tick trace were 1.258 L and 3.774 L for the two spaced
runs. The final forecast is clipped to the remaining horizon.

This is one deterministic comparison with perfect short-range weather information.
Its work units count a review plus one per candidate. It establishes neither
inference savings nor optimal spacing. There are no live agent calls, concurrent
workers, quality-based vetoes or automatic contact detection in this stage.
