### The land is cover: rounds, shots and sight stop at the ground, in every world

- The ground stops what is fired (`worlds/controllable/core.js` `landT`, `combat-ranged.js`): a round meets the world's
  own ground (its terrain, its heightfield or its decks, the step's ground hook) where its travel goes under it, found
  along the travel every couple of metres and closed on, and bursts there; a rise between a gun and its mark is cover.
  Before, a round met the ground only on the flat plane z = 0, and a round that opts out of that plane (`noGround`: every
  frame's, the frame field's foes', a missile's, a buster's) flew through every hill. `noGround` now means the plane
  alone. The same cut stops an instant shot's line, a tracer, the crosshair's point and a lobbed round's shown path.
- The ground cuts sight (`core.js` `sightBlocked`, read by every mind): a rise between a mind and its mark hides the mark,
  so a foe behind a hill neither sees nor fires on the pilot; the last few metres at each end are let be, so the ground at
  a body's own feet on a slope never hides it.
- Every game on the engine, not a game's own rule: the frame fields, the flown levels' ground stages, the shooters, the
  side maps. A world with no ground hook is as it was.
- A storey is not land: a surface over the line counts as land only where nothing stands under the line at its own
  height (a heightfield, the inside of a hill on one layer). A line under a deck, an upper floor, a bridge or a lintel,
  with a floor beneath it, is in air, and the colliders keep that cover as they did; a mission's gunner on a map or in a
  building fires up its stairs and across its storeys again.
