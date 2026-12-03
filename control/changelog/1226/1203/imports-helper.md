### Imports helper: models made elsewhere stand in a greybox

- A `greybox` level takes a `figures` map, so a model brought in from a file (`mint_solid({ kind: 'model' })`: a Poly
  Haven prop, a Khronos sample) stands in the blockout as scenery by `{ meshRef, transform: { pos, rotZ?, scale? } }`.
  It was refused before ("'figures' is not a setting of the greybox kind"), though the map is read where every world
  reads it. The blockout's own faces do not move; a greybox without the map renders as it did.
- An object imported with neither `units` nor `height` is held to a prop's size, its largest side between a hand's
  2 cm and a house's 20 m. Outside it, the import's `warnings` says so and names the units that bring it in (Khronos'
  Lantern, written 25.7 m tall, reads 0.26 m as cm). It advises and never rescales: a tower or a ring may be meant.
- `height` stands an imported object that tall (its file's numbers scaled to it, recorded as `sizedTo`). It was read
  for a character only, and an object given one kept its file's size without a word.
- A greybox can be piloted: `entities`, `camera` and `pilot` (the controllable world's words) put a hero in the
  blockout, an imported character among them (`figures: { hero: { modelRef } }`). Piloted, its blocks stand as box
  colliders the hero is stopped by and stands on (a turned block by its bounds), and they stay its blockout, never read
  as a shooter's cover. An unpiloted greybox renders as it did.
- A model placed by `meshRef` can be stood `solid: true`: one box collider, its placed bounds (turned and scaled), that a
  piloted hero is stopped by and stands on, in any world with a hero. Coarse on purpose (a table blocks whole). Without
  the word a placed model is scenery walked through, as before.
