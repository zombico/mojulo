### The realistic face's forehead, brow and ears by word

- `face.forehead` (−1 … 1) brings the realistic face's forehead forward over the brow (+) or slopes it back (−),
  up to ~9 mm over the rolled face, so it lines up with the brow in three-quarter view.
- `face.brow` (−1 … 1) softens and flattens the brow ridge (−) or strengthens it (+): its peak's projection (~1.4 mm
  at the ends) and its radius.
- `face.ears` (−1 … 1) scales the ear about its own middle (× 0.7 … 1.3), its width with its height; the hair's line
  over the ear and an earring follow it.
- All three are applied before the face's fit is read, so a face given any is fitted for the shape it wears. Absent, a
  face builds as it did: the head's `earSize` is opt-in and not among the default relations.
