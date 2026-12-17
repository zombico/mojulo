# White cotton study

From control with dependencies installed, run `node scripts/figure-cotton/study.mjs Cotton-Study.html`. Use a fresh output path. Open the resulting offline page in a browser with WebGL 2 and gzip DecompressionStream support.

The standard realistic female and male builds wear the same sleeveless casual outfit. Both views share a camera, lights and skin. Fit + finish compares the stock colour-only top to a reprojected garment with the export's material maps. Finish only uses identical fitted vertices and cut on both sides. The displayed tank grade comes from the rest mesh in bust, waist and hip order. It is a measurement reference. The fit uses the individual body surface.

The shoulder and trunk projection runs once during generation. The neckline, armholes and hem use the same fragment cut in the colour and depth passes. This is a rest-pose study. It leaves the production garment, rig, skin charts and exports unchanged. The original UVs and tangents are reused after fitting, so check stretch and lighting before adopting this cut. Exposed areas previously under the top may have only the palette tint. Check arm elevation, waist contact and the shoulder edge with animated figures before promoting this to the outfit compiler.

## Compiled scoop tank

For a realistic figure with physique laws 91 or later, use a casual outfit with
`language.top = { neckline: 'scoop', fit: 'fitted', sleeve: 'none', cloth: 'cotton' }`.
Keep the hip hem and omit collars, dresses and outer layers. The compiler cuts
the mesh and binds the fabric to the torso. This path is independent of the
rest study above. From control, check both standard builds with

```sh
for cast in female male; do
  node --import ./scripts/figure-cotton/register.mjs scripts/figure-cotton/build.mjs "$cast" --scoop || exit 1
done
```

## Compact patterned wardrobe

From control, choose a new filename and run

```sh
node --import ./scripts/figure-cotton/register.mjs scripts/figure-cotton/wardrobe.mjs Cotton-Wardrobe.html
```

The offline WebGL 2 viewer stores a body and a separate tank per fit. The
six repeats are shared by both figures. The compiler samples the existing
cloth patterns into small masks. The viewer tints each mask and builds mipmaps
for distant views. The print coordinates are measured on the fitted rest
surface. Mirrored side and shoulder seams can compress checks on sharp bends.

Each layer has indexed rest geometry, four weights per vertex and sparse
corrective offsets. The two layers share the figure's bone transforms for
four discrete poses. The compact format uses 16-bit indices and positions in
0.1 mm steps. The build checks decoded corners against the compiler within
0.25 mm in each pose. It prints the HTML size and the serialized size of
each tank plus all six finishes, excluding body, pose transforms and viewer.
This study does not change GLB export or the standard game renderer.
