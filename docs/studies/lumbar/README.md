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

## Motion regression

Use a separate cache with about 700 MB free. From the repository root run

```sh
cache=$(mktemp -d)
d=docs/studies/lumbar
for build in Anime Saikyo Realistic; do
  node --max-old-space-size=850 --import ./docs/studies/anime-neck/setup.mjs "$d/capture.mjs" "$cache" "$build" --clothes --motion-cache || exit 1
  node --max-old-space-size=850 --import ./docs/studies/anime-neck/setup.mjs "$d/motion.mjs" "$cache" "$build" || exit 1
done
node "$d/check-motion.mjs" "$cache"
```

The 301 samples cover ten seconds at 30 Hz including both endpoints.
The study phase-matches walk and sprint, blends to standing, then drives
a crouch, recovery and alternating twist with lateral flexion. These blends
belong to the study. The test compares identical joint positions and checks
the displacement introduced by the lumbar option. Each JSON row records
the maximum offset, its first and second frame differences in millimetres
and the vertex with the largest second difference. Bounds in check-motion
guard against regressions in this sequence. They cannot establish collision
clearance, foot planting or runtime frame rates.

Each optional rendering stream (.bin) starts with three uint32 counts for
vertices, triangles and samples, followed by uint32 triangle indices and
four bytes per face (palette, body, waist, belt). Each frame stores the
pelvis and navel positions followed by two vertex arrays in the same order,
standard then lumbar. All coordinates are native float32 XYZ in metres.

### Waist coverage

Run `node "$d/coverage.mjs" "$cache"` after the motion capture, then
`node "$d/check-motion.mjs" "$cache" --coverage`. To probe a single build,
append its name to the coverage command. The probe uses fixed orthographic
front and rear views of the isolated waist. It counts the nearest triangle
per pixel in the central 229 rows of a 432 by 356 image. A painted body
triangle visible through a garment still counts as exposed. Arms and legs
are excluded. The thresholds are specific to this framing and these outfits.

The skirt's two walls now follow the pelvis through the seat, easing back
to the existing thigh weights over three rings. A sprint with the earlier
weights exposed 4.73% of the rear crop's occupied pixels at frame 85.
The new weights eliminated that exposure in this sequence. Saikyo still
shows up to 0.22% painted body coverage from the front. The realistic
figure showed none from either probe direction. These are sampled views,
not a volumetric collision test. Both modes use the same fitted rest outfit.
