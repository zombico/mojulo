# Reviewing the field studies

From `control` with development dependencies installed, build into a temporary directory. Each output is a standalone HTML file.

```sh
out=$(mktemp -d)
cd scripts/field-observatory
for entry in presets oak canopy bark-study grass-study sun-study; do
  node "$entry/bake.mjs" "$out/$entry.html"
done
node meadow/bake.mjs "$out/meadow.html" "$out/leaves.html" "$out/wood.html"
node canopy/forest-bake.mjs "$out/forest.html"
node canopy/heights-bake.mjs "$out/heights.html"
echo "$out"
```

Start with **sun-study.html**. Pause the walker and move the sun. Toggle tree shadows and watch the walker and grass in B–D. Toggle the walker shadow in D. Open with `?still` for the same pose on reload and `?still&gl=1` to check WebGL 2.

| Output | What to inspect |
| --- | --- |
| presets | Motion and appearance of local Taiji fields |
| oak, heights | Crown, fork height and branch clearance |
| canopy, forest | Leaf attachment, distance changes, wind and damage |
| meadow, leaves, wood | Grouping, species silhouettes and trunk treatment |
| bark-study | Four material recipes and their generation cost |
| grass-study | Geometry and three card layouts with matched placement |
| sun-study | Single grass cards and a compact oak canopy under moving sunlight |

The vegetation scenes are experiments. The grass wake is approximate, the shadow window is finite, and the triangle figures for grass exclude depth passes. Use the benchmark on target devices before selecting defaults. The Taiji export path is separate and activates through `taijiFields`.

Run the standalone tests from this directory with Node.

```sh
node --test --test-concurrency=2 bark-study/*.test.mjs canopy/*.test.mjs grass-study/*.test.mjs sun-study/*.test.mjs
```
