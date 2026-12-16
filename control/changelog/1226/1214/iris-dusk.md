### Character fill and the Dusk study

Set `toon.light.bounce` between 0 and 1 on a layered character. The fill is baked into corner colours in character space. It grades skin, hair and cloth inside the existing cel tones and leaves unlit marks, emissive groups and painted tints alone. Zero or omission preserves the earlier light. This is an art direction control independent of scene lighting.

With positive `bounce` and `soft`, a sculpted anime face with `softContour` also uses the painted face's key-dependent nose, cheek, jaw and fringe boundaries. Those boundaries can introduce extra cel cuts.

From control, run `node ../docs/examples/iris-vesper/dress.mjs /tmp/iris Dusk`. Compare with `Evening` using the same gesture and outfit. The generated `Iris-Dusk.json` puts `toon` alongside the hero options on the character tool. On a layered manifest, keep `toon` alongside `hero`.
