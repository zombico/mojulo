### Imports helper: models made elsewhere stand in a greybox

- A `greybox` level takes a `figures` map, so a model brought in from a file (`mint_solid({ kind: 'model' })`: a Poly
  Haven prop, a Khronos sample) stands in the blockout as scenery by `{ meshRef, transform: { pos, rotZ?, scale? } }`.
  It was refused before ("'figures' is not a setting of the greybox kind"), though the map is read where every world
  reads it. The blockout's own faces do not move; a greybox without the map renders as it did.
