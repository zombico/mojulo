# Lumbar and abdominal bending study

Run from the repository root with control dependencies installed.

```sh
cache=$(mktemp -d)
for build in Anime Saikyo Realistic; do
  node --import ./docs/studies/anime-neck/setup.mjs docs/studies/lumbar/capture.mjs "$cache" "$build" || exit 1
done
node docs/studies/lumbar/build.mjs "$cache"
```

Open Lumbar.html in a WebGL2 browser. Drag to orbit all three figures together.
The waist view isolates the two lofts. Use the trunk and full views for context.
All three figures use the male cast. The six poses use the existing gesture solver.
The generated viewer stores static samples at 0.1 mm precision.

The study transports rest sections along a cubic between pelvic and thoracic frames.
The inner curve gets a small compression allowance. The outer curve retains a
gentler convexity. A shallow inset at the lower torso and a blend of outward
surface normals across both lofts soften the overlap. These corrections ramp
in with relative bend. Rest and pure hip hinge must have zero displacement.

## Clothing comparison

Append `--clothes` to both Node commands to produce Lumbar-Fit.html.
This uses a modern anime female in a fitted dress, Saikyo in a woven shirt and
trousers and a realistic male using Law 90 in the same trouser outfit.
The two views share the same fitted rest garments. Highlight underlying body
shows the painted coverage behind the fabric in peach. The waist crop hides
limbs and leaves edges open. Inspect the full figure for context.

## Integration

Use `poseLayered(mesh, recipe, pose, { R, skin, lumbar: true })` to enable
the shared field after skinning. The optional `mesh.lumbarNormals` map is
consumed by layeredShadingNormals. Neighborhoods are cached per immutable
rest vertex array. The skeleton, bindings and clip exporter are unchanged.
This CPU posing option does not bake itself into skeletal animation exports.

For a tucked outfit call `fitLumbarLayers(recipe.parts)` once on a fresh
expanded recipe before compilation. It grades the shirt to the belt edge,
rebuilds resampled buckle blocks and insets the skirt lining near the seat.
The construction pass may change accessory topology. Recompile and bind
after that pass. Keep untucked garments on their own fit.

The Law 90 crew collar has 32 degenerate triangles before posing. The
capture reports this specific known failure and rejects other audit errors.
This comparison checks static poses, not continuous cloth collision.
