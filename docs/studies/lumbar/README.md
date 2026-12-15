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

This is a post-skinning experiment. The skeleton, topology, production recipes
and exports are unchanged. The two surfaces still overlap and the normal search
runs offline. Before runtime use, cache local neighborhoods, check waist clearance
under clothing and validate intermediate poses and additional proportions.

The study and the optional `poseLayered(mesh, recipe, pose, { lumbar: true })`
path now share the same vertex correction. Leave the option off when capturing
the baseline for this comparison. The normal pass remains offline.
