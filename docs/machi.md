# The machi: towns from Asian principles

The geotown lays a North American neighbourhood: its blocks are two rows of plots back to back, each plot a front yard,
a house, side yards and a back yard, its streets kerbed with verges and walks. Tuning its patterns cannot leave that
paradigm (a Japanese tuning of `tropical` still reads Mediterranean: tile hips over lawns and pools). The machi is a
second plan for the same geocube show, laid from the principles East and South-East Asian towns share. A geotown spec
that names `plan: 'machi'` is laid by [geotown/machi/](../control/lib/graph/geotown/machi/); without the key the geotown
is untouched.

```json
{ "kind": "geocube", "cube": "valley-morning", "show": "geotown", "geotown": { "plan": "machi", "length": 160 } }
```

## Principles

Each is a layer of the design or a law (`machi/laws.js`, advice that never refuses).

1. **The building holds its lot.** Open ground lies inside it (a pocket court, a garden behind the back wing) or to its
   sun, never as a yard between the house and the lane, never a lawn behind it. Law `open-within`.
2. **Frontage is dear, depth cheap.** A townhouse's lot on the trading street is 4.5 to 7.5 m wide and 20 m and more
   deep. Law `frontage`.
3. **The lane is shared.** No kerb and no walk: a stone gutter at each edge, the houses built to it. Law `lane-shared`.
4. **The edge is a wall.** The building's own face to the lane; an earthen wall or a bamboo fence at its back; a block
   wall round a free-standing house. Law `built-up` (the townhouses hold the frontage between the ends' houses).
5. **The sun orients a free-standing house.** Its garden lies to its south, whichever side of the lane it stands: the
   north row's house stands at its lot's back, the south row's at its front. Law `sun-side`.
6. **The sacred is woven in.** A shrine closes the street: its torii, its flagged approach, its stone lanterns, its hall
   and its grove. Law `sacred-in-reach`.
7. **The town meets its fields abruptly.** Paddies, each level within its bunds and terraced on the land, from the last
   lot's back wall; a bamboo grove at the fields' far corners. Law `field-edge`.
8. **The roofscape is the identity.** Grey tile, a pent roof (hisashi) between the storeys run on from house to house.
9. **No lawn anywhere.** The soft ground is courts, gardens, a precinct, paddies, bunds and groves. Law `no-lawn`.

## Vocabulary (rows, not code)

- `machi/plan.js` holds the rows:
  - **Blocks** (`BLOCKS`): how lots and lanes are laid. Today only `shukuba` (a post town strung along one road).
  - **Lots** (`LOTS`): what a lot holds and its rails. Today `machiya` (townhouse) and `ie` (free-standing house).
  - **Surfaces** (`SURFACES`): every square metre of the ledger is one of these.
  - **Regions** (`REGIONS`): each region's section, rails, paints, trees and fleet. Today `japan`.
- `machi/design.js` lays the map:
  - the street, then the lots and roji;
  - each lot's own plan in its frame;
  - the paddies and the land's levels (`geotownLand`, shared with the geotown);
  - the ledger.
- `machi/build.js` builds each building in its lot's frame as faces:
  - roofs: `gableRoof` (kirizuma), `irimoyaRoof` (hip-and-gable), `pentRoof` (hisashi);
  - fronts: `lattice` (koshi), `inuyarai`, `mushiko`, `noren`, `lantern`;
  - buildings: the townhouse, the storehouse, the free-standing house and the shrine's hall;
  - placed in the world: the torii, the stone lantern and the concrete utility pole.
- `machi/scene.js` stands the map on the cube's land and returns the geotown's payload. Its answer's `geotown` carries
  `plan: 'machi'`, the lots, the counts, the ledger and the laws.

## What is next

- Blocks:
  - a residential `machi` superblock: free-standing houses and small apartments on a bent web of roji, block walls,
    curve mirrors, a vending machine, a corner konbini;
  - the post-town street as the spine of such blocks, with a covered shotengai.
- Lot types from other regions, as rows:
  - the Nanyang shophouse with its five-foot way;
  - courtyard lots (siheyuan, hanok), with curved eaves lifted from the landmark builders;
  - the Hội An tube house and the canal town.
- Geocity: a machi as a metro's outskirts.

The board of references each was read from is the branch's plan.
