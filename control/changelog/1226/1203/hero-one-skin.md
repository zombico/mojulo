### A hero drawn as one skin, its ink with it

- **The hero laws 24 draw a hero on the World page as one skin** (`polygonizer/hero-form.js`, read in
  `worlds/world-scene.js` as `skinParts`; the realistic form has had it since its physique laws 17). Until now a
  layered hero was drawn as rigid parts, one bone a part. Where a corner is weighed across two bones, the parts stepped
  past each other at the joint:
  - a cape opened into a sawtooth at the shoulders whenever the arms left the run (an attack, the idle);
  - the panel over the seat broke open at the hip, and the legs showed through it.
  - Each part is now a skinned mesh on the one skeleton, every corner carried by the bones it is weighed to.
  - A hero stamped before laws 24 is drawn as it was. No record, plan or recipe moves but the stamp.
- **The toon ink rides the one skin** (`__inkRigPart`, `scene/channels/controllable/index.js`). One skin was kept off
  wherever the page inked its figures, since the ink's inverted hull was built rigid on each part.
  - Each skinned part's hull is now a skinned mesh too: every corner of the shell takes its source corner's bones and
    weights, the hull is bound to the same skeleton, and a degenerate shell triangle is collapsed.
  - The held blade's split shell is skinned the same way.
  - A rigid figure is inked as it was.
- **A corner's four skin weights are bytes that sum to 255** (`weights255`, in `pagePart` and `pageFullPart`). Rounded
  one by one, a corner's weights could sum a few short. Short weights drew it toward the skeleton's origin, up to about
  5 mm, which let a lining fleck through the cloth over it. The rounding's remainder now goes to the largest weight.
- **The practice room is inked as the game's levels are** (`practiceRoomHtml`, `levelInked` from the gameworld's
  `characters.direction.outline`): the hero is practised as she is played.
