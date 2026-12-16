---
{ "id": "deliver", "name": "Hand in items at a destination", "summary": "Enter holding all requested items to hand them over. By default this wins the level. Use open for a one-time stop or repeat for a reusable stop without ending play.", "when": "deliver the package, bring it back to the giver, hand in the quest items, return the eggs, complete the delivery, the fetch quest's hand-in, bring me five pelts, turn in the errand, courier route, multiple delivery stops" }
---

## Role

Requires a bag. By default, a successful visit wins the level. If anything is missing, a toast explains what to bring and nothing changes hands.

- `open: true` pays once per stop and leaves the level running. Use distinct IDs for distinct stops.
- `repeat: true` permits another hand-in on a later entry with the goods. It takes precedence over `open`.
- With either option, supply a separate way to win. These are level mechanic fields. A gameworld errand generates its own legs.

## Params

```json
{ "kind": "deliver", "id": "eggs-run", "at": [3, 4, 0], "wants": [{ "item": "eggs", "min": 6 }], "reward": [{ "item": "coin", "n": 5 }] }
```

- `id` — the errand's name (`errand`).
- `at`, `radius` (2) | `half`, `planar` — the giver's place.
- `wants` — `[{ item, min? }]`: what is asked, and how much of it must have survived.
- `reward` — `[{ item, n? }]`: what the giver pays into the bag (every errand pays: coin for the next leg's trade). A
  bounty board is a giver that wants proofs (`bounty`).

## Two stops in either order

Start with an empty inventory named `bag`. The office gives two parcels. Each address issues one receipt, even if the player returns with another parcel. The second receipt wins. Reserve the receipt item for this route and keep both stops reachable. A `win-when` condition needs separate completion evidence for automatic promotion.

```json
[
  { "kind": "trade", "item": "parcel", "count": 2, "at": [0, 0, 0] },
  { "kind": "deliver", "id": "inn", "at": [10, 0, 0], "open": true, "wants": [{"item":"parcel"}], "reward": [{"item":"receipt"}] },
  { "kind": "deliver", "id": "pier", "at": [20, 0, 0], "open": true, "wants": [{"item":"parcel"}], "reward": [{"item":"receipt"}] },
  { "kind": "win-when", "when": { "var": "held:bag:receipt", "gte": 2 } }
]
```

## Lowers to

- world: zone `deliver-<id>`; on entering, a chain of guards (each item held at least `min`), then each `min` moved
  bag → nowhere, the reward nowhere → bag, and `errand:done:<id>`; short, `errand:short:<id>` and a toast.
- default contract: `on: { "errand:done:<id>": { end: "success" } }`; `produces` consume.
- audit: `{ kind: "walkto", target: at }` — the walk to the giver; what it must carry first is the errand's order
  (gameworld's `errands`), so a level whose bag starts empty is proved only with the errand's legs before it.
