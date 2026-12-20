# Alpha 3B · When does a change need another review?

A contact is a current observation routed to a specific question. For example,
Bellwater asks which approved canopy layout will leave less water in the deck.
A change to the camera has no bearing on this question. A change to rainfall
can matter even before the first drop reaches the market.

## Replay

Run these commands from the repository root using Node 24.

```sh
node docs/world-alpha3b/bellwater.mjs
node docs/world-alpha3b/bellwater.mjs --history > /tmp/bellwater-contact.json
node docs/world-alpha3a/bellwater.mjs
```

In an installed control checkout, run
`npx vitest run lib/world/contact.test.js lib/world/clocks.test.js lib/world/contracts.test.js`.

## Results

Each run covers 48 ticks of 20 seconds each. The reference reviews both choices
every tick. All policies use the same live geometry, prevalidated designs and
two-tick weather horizon from [Alpha 3A](../world-alpha3a/README.md).
The rapid pattern repeats every nine ticks. The irregular pattern uses seed
503. The router starts with empty evidence on each run.

| Weather | Every tick | Fixed interval | Local rule only | Adaptive | Fixed layout mismatches | Adaptive mismatches |
|---|---:|---:|---:|---:|---:|---:|
| Original | 48 | 12 | 29 | 6 | 10 | 0 |
| Rapid | 48 | 12 | 38 | 6 | 25 | 0 |
| Irregular | 48 | 12 | 29 | 9 | 15 | 0 |

The four policy columns count review moments. Each review costs one opening
and two forecasts. The adaptive run used 21 moments and 82 speculative ticks
against 144 moments and 570 speculative ticks for the reference. The script
checks the selected layout and total retained litres after every tick.
Of 57 adaptive publications including initial installations, 45 used cached
answers. All publications still passed through the Alpha 1 owner and live
Alpha 2 validator. No pause was requested.

This comparison measures logical work. It excludes the cost of projecting
observations, polling, cache management, geometry generation and validation.
There is no model inference, external agent, measured speedup or claim about
optimal spacing. The controller has perfect short-range weather information.

## How selective reuse works

1. Generate both rain masks and identify the 2,912 cells whose exposure differs.
   Water in the other cells contributes equally to both choices.
2. Group the affected cells by exposure pair and exact current held depth.
   Include the upcoming wet/dry sequence and its actual length in the key.
   Uniform sandstone and independent cells make position irrelevant within a
   group. Do not use this reduction for lateral flow or mixed materials.
3. Reuse a matching prior choice. Otherwise, a completely dry horizon gives
   equal future water under both layouts, so the more open layout wins locally.
4. For an unresolved question, open one moment and forecast both alternatives
   on separate clocks. Retain the answer after checking tick and revision.
   Submit any changed layout through the owner, then advance the world.

The cache stores the preferred layout, never an absolute water volume. The
volume can change even when the relative ordering stays the same. The result
depends on the fixed objective, alternatives, geometry, weather model and
physics. Rebuild the router when these assumptions change.

## Host contract

[createContactRouter](../../control/lib/world/contact.js) takes an Alpha 3A
clock, named routes and an optional per-route entry capacity (default 16).
Provide a complete current observation to `poll(facts, review)` each tick.
Every route declares the fields it reads. Scalar keys distinguish strings,
numbers, booleans and null. Missing fields fail before a review opens.

```js
const router = createContactRouter({
  clock,
  routes: [{name:'gate', fields:['rain','level'],
    local:({rain,level}) => !rain && level === 0 ? 'hold' : undefined}]
})
const result = router.poll({rain,level}, requests => requests.map(consult))
```

- A local rule returns a scalar answer or undefined to request review. Supply
  pure rules and synchronous reviewers. All outstanding questions share one
  moment. Return one scalar per request in order. A failed batch installs
  no new answers. The clock records work spent on failed reviews.
- When spacing blocks review, the router returns deferred and the first
  pending tick. The host keeps executing its standing policy. The next poll
  reassesses today's inputs. A transient event can disappear before eligibility.
- A ready answer carries world tick, owner revision and sources. Apply it
  synchronously against that base. Recheck both stamps if delivery is delayed.
  The host owns publication. A reviewer must never publish or advance Prime.
- By default, any new revision changes the cache key. Opt into
  `revisionIndependent` only when the declared inputs completely describe
  the comparison across edits. World time, if relevant, must be supplied as
  a field. Use one router per owner lifetime. Capacity zero disables caching.
  Eviction is least recently used per route. The cache is process-local.

The decision to wake is separate from permission to edit. Descriptors of
attention carry no automatic veto. No mechanism here estimates internal model
states or directs creative conditioning.
