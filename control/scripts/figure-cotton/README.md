## Realistic hero creation

Set the outfit on a realistic hero through the usual CLI or MCP hero input.

```json
{
  "cast": "female",
  "form": "realistic",
  "physique": "athletic",
  "outfit": { "type": "outfit", "style": "studio", "tailoring": "regular" }
}
```

Choose `slim`, `regular` or `relaxed`. Regular keeps the designer's ease and
enables fitting. Omit `tailoring` to keep the original compiler path.
Save the original outfit and size together. The hero plan derives the fit
once per build. Fixed skin layers such as yoga can have identical cuts at
all three sizes. The compiled mesh records `garmentFit.applied` and
`garmentFit.review` for inspection. Review the six poses with the rack audit
below. The compact viewer and its print effects remain separate exports.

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

For the four-outfit fitting room, use the rack mode. Select an outfit,
select a garment and then choose its finish. Each outfit remembers its
choices while the page is open. Drag to turn both views together.

```sh
node --import ./scripts/figure-cotton/register.mjs scripts/figure-cotton/wardrobe.mjs Tailored-Wardrobe.html --rack
node --test scripts/figure-cotton/wardrobe-layers.test.mjs
```

The offline WebGL 2 viewer shares six repeat masks and a solid navy option.
It derives print coordinates from the fitted rest mesh and builds mipmaps
for distant views. Side seams can compress checks on sharp bends.

The exporter groups garment triangles by visible fabric. A painted shirt
opening follows the shirt, and a dress uses one finish from shoulder to hem.
The base holds the body, footwear, hardware and fixed trim. Each fixture has
its own fitted mesh and rig. Changing the print preserves the cut and pose.
Swapping cuts across bodies would require fitting again.

Each layer has indexed rest geometry, four weights per vertex and sparse
corrective offsets. All layers in the outfit share bone transforms for four
discrete poses. The compact format uses 16-bit indices and positions in
0.1 mm steps. First differences and gzip compress each layer independently.
The build checks decoded corners against the compiler within 0.25 mm per pose.
It reports HTML bytes and the encoded bytes per layer. The layer sizes exclude
shared swatches, anchors, bone transforms and viewer code. This study leaves
GLB export and the standard game renderer unchanged.

## Shoulder comparison

```sh
node --import ./scripts/figure-cotton/register.mjs scripts/figure-cotton/wardrobe.mjs Shoulder-Fit.html --compare
```

The left half shows the source lofts. The right half shows the same outfit
with joined sleeves. Both views use identical print coordinates, camera and
poses. The comparison embeds both meshes. Use the rack command above to export
only the joined versions.

The join uses the realistic torso's shoulder sockets and the matching sleeve
grid. A cap sleeve may have fewer rows, so it receives a separately triangulated
bridge. The check verifies two incident faces with opposite winding for every
edge of the bridge before discarding fully covered faces. The visible shell
assumes a fixed outfit. Keep the full mesh for future garment changes.

## Neckline comparison

```sh
node --import ./scripts/figure-cotton/register.mjs scripts/figure-cotton/wardrobe.mjs Collar-Fit.html --collars
```

Both figures use joined shoulders. The right figure has a cut neckline, a
turned edge and only the studs supported by the remaining cloth. The suit
opens over the inner shirt and adds folded lapels and collar points driven
by the jacket front. Panel code 3 carries the lapel's lighter finish and
uses the same print coordinates as the jacket front.

The four rack fixtures define the supported cuts. This pass runs in the
wardrobe exporter with `--rack` or `--collars`. The default figure compiler
and the standalone shoulder comparison keep their original necklines.

The collar pass aligns upper garment rows to torso rows from the neck down,
even with additional hem rows. The skin contact fades towards the placket
and sleeve seam. The shortest cap uses its final ring as an open hem beyond
the shoulder socket. Skin rows skipped by the coarser sleeve grid stay hidden
inside that cap. These fixed outfits assume the cloth remains equipped.

## Fabric tension

```sh
node --import ./scripts/figure-cotton/register.mjs scripts/figure-cotton/wardrobe.mjs Fabric-Tension.html --tension
```

The comparison shares a single packed figure between the two views and
enables relief on the right. The rack export enables relief directly. Each
outfit stores shoulder span, waist height, torso length, cut, target layer
and pose drivers. On pose selection, the viewer uses the rest coordinates
to displace the torso cloth before skinning. Local differences in relief
shade the recesses. Panel 4 pins the edges shared with sleeves and trim.
Print changes preserve the cut's stiffness. The waist twist is coupled to
forward bend in the four review poses. This is procedural shaping without
cloth dynamics or collision response. Skirts and trousers are unchanged.

## Crew tee finishing

```sh
node --import ./scripts/figure-cotton/register.mjs scripts/figure-cotton/wardrobe.mjs Tee-Details.html --trim
```

The two views share tension, pose and fabric. Only the right side adds the
16 mm ribbed binding and twin stitch rows 3.8 mm apart on each sleeve.
The casual tee in the rack receives the same finish. The exporter records
indices along the cut neck and the last outward-facing sleeve ring. The
viewer derives yarn direction and neck distance from the rest surface,
refits sleeve distances to the hem on pose changes,
then filters the procedural material at the current pixel scale. The neck
uses the dark yarn from the selected swatch. This is surface detail, so the
underlying silhouette and triangle count stay fixed.

## Shoulder, hem and trouser seams

```sh
node --import ./scripts/figure-cotton/register.mjs scripts/figure-cotton/wardrobe.mjs Garment-Seams.html --seams
```

Both views share the previous ribbed neck and sleeve finish. The right
view adds shoulder and armhole stitching, an 18 mm twin-needle tee hem,
trouser seams and a 31 mm cuff finish. The tee hem uses the shirt fabric
in both views. Select a view to frame the relevant area and choose the
corresponding fabric controls. The shirt uses a curved guide relative to
the shoulder joint. Each trouser leg uses a sampled height and depth profile
from its own side column into the pelvis. The rack also applies trouser
seams to the suit. All detail is material shading on the existing mesh.

## Trouser details

```sh
node --import ./scripts/figure-cotton/register.mjs scripts/figure-cotton/wardrobe.mjs Trouser-Details.html --trousers
```

Both views use a tucked tee so the existing belt is visible. The right
view draws seven fabric loops pinned to the belt (140 triangles total).
The waistband, slant pockets, rear welts, buttons and fly use procedural
shading in rest coordinates relative to the belt. Pocket openings are
visual details only. The regular rack keeps the original shirt lengths
and applies the trouser finish to casual and suit trousers.

## Continuous trouser seat

```sh
node --import ./scripts/figure-cotton/register.mjs scripts/figure-cotton/wardrobe.mjs Trouser-Seat.html --seat
```

Compare the previous tucked outfit with the joined seat at rest, with
45° and 80° right hip flexion, and with a torso bend and twist. The
casual and suit looks in `--rack` also use the join. The exporter replaces
the overlapping caps with the body's hip connectivity, checks both sides
of each new edge, and blends the garment back into its own rig weights.
It omits covered skin triangles from the fixed long-trouser export.
Rebuild from the source figure for a change of outfit.

## Trouser fits and activewear

```sh
node --import ./scripts/figure-cotton/register.mjs scripts/figure-cotton/wardrobe.mjs Trouser-Fits.html --legs
node --import ./scripts/figure-cotton/register.mjs scripts/figure-cotton/wardrobe.mjs Activewear.html --activewear
```

The left view holds the joined base fit. The right view varies radial
ease and the amount of cloth gathered behind the knee and above the
shoe. Choose tapered, straight or relaxed trousers on the male fixture.
The female fixture uses a knit bottom with a broad waistband and side
panels. Its cuts are leggings, training pants and cuffed joggers.
Both sides share the packed mesh. The knee and ankle views track the
raised leg during the two hip lifts.

The viewer relaxes the fixed knee corrugations once, then applies the
fit in rest coordinates before bone blending. The selected pose supplies
the knee angle. The packed position check covers the underlying rig
before this procedural fit. These are wardrobe previews with no cloth
simulation or collision solver. Covered boot and skin faces are omitted
only in these fixed, fully dressed meshes.

## Activewear waist and yoke

```sh
node --import ./scripts/figure-cotton/register.mjs scripts/figure-cotton/wardrobe.mjs Activewear-Yoke.html --yoke
```

Both sides follow the selected cut. The right side adds the contoured
waist, smoothed hips and rear yoke. Band and seam distances are computed
from unposed garment coordinates in millimetres, so changing pose does
not move the stitch guides across the material. A small region of the
centre seam is relaxed after skinning. The regular activewear view also
includes these adjustments on the right.

## Matching athletic tops

```sh
node --import ./scripts/figure-cotton/register.mjs scripts/figure-cotton/wardrobe.mjs Athletic-Tops.html --tops
```

The sports bra and fitted tank use the scoop loft. The crop tee uses the
stitched sleeves and ribbed collar. Two shorter hems share the triangle
clipping code and interpolate the garment pins on the new edges. Bound
edges, piping and band shading use rest-space measurements. Identical
packed layers are stored once across the three outfits. Choose Top or
Leggings to change each fabric separately, then inspect front and back
at rest, with arms raised or in a bend and twist.

## Batch fitting and inspection

Run from control with a new output directory for each mesh audit.

```sh
node --import ./scripts/figure-cotton/register.mjs scripts/figure-cotton/audit-plans.mjs Wardrobe-Plans.json
node --import ./scripts/figure-cotton/register.mjs scripts/figure-cotton/audit-rack.mjs review
node --import ./scripts/figure-cotton/register.mjs scripts/figure-cotton/audit-rack.mjs sample female-athletic-yoga male-heavyset-casual-relaxed
```

The first pass compares the generated pieces for all hero cards on two
body plans and all wardrobe book entries at three fits. Responsive means
at least one measured parameter changed. It says nothing about coverage.

The second pass compiles six cases by default. Use `--all` for all hero
cards on four adult physiques per sex at their original fit. This is a
long run. Each case writes a six-view strip including a deep squat and updates progress.json.
Errors appear in the report and set a nonzero exit status after the batch.
Review flags are heuristics. Open edges include intentional hems. The CPU
depth pass uses the posed geometry and palette before browser materials,
so cloth highlights, viewer-only folds and dynamic trims are absent.

`fitOutfit(build,fit)` returns a new outfit build and its layer metadata.
Slim and relaxed shift the authored fit by −0.2 and +0.2 within [0,1].
Always derive each variant from the original card. No changes are made
to saved heroes. The wardrobe rack and mesh audit use fitGarments on
compiled realistic figures. Check the applied list for actual operations.
Only compatible constructions receive the sleeve and seat joins. The
wardrobe exporter still owns the special athletic trims and yoke.

### Hip ease by fabric

The realistic rack fits joined long trousers once at generation. It uses
the preset's bottom family, jersey designation, cut, fit and resolved fit
dial to estimate a target difference in centimetres between two taut wraps
at the same hip height. These are artistic defaults for the worn surface.
A sewing pattern for unstretched cloth would require separate measurements.

The fitter takes in excess at the sides and fades the change toward the
waist and thigh. It samples the original body before hidden faces are
removed. A 3 mm allowance limits inward movement against the sampled hull
at rest. Check poses separately for contact. The target is advisory and
the report shows the achieved measurement. If the garment already has less
ease, this pass leaves it alone. Wide cuts, breeches, cargo pockets, skirts,
shorts, tucked boot legs and unjoined seats retain the existing construction.

### Chest, waist and sleeve ease

The Hero Pack plan audit classifies each top from its outfit language.
Candidate means a single-layer knit or woven top with ordinary sleeves.
The mesh pass also requires two matching shoulder joins and measurable
upper-arm rings. Outer layers, special cuts, tanks and dresses retain
their own construction. The plan classification alone cannot verify fit.

The rack measures the intact body with heroTape and the shirt with a
horizontal convex wrap at the corresponding chest and waist levels.
Cropped tops omit the waist if no panel crosses it. Sleeve ease compares
ring lengths on the upper arm and garment, using the last full row before
the turned hem on short sleeves. The fitter preserves the seam, placket
area on woven tops, and space over an untucked belt. The report flags
negative ease and deviations above 3 cm. Fit targets are visual defaults
for posed meshes and do not describe unstretched sewing patterns.

### Layered outfits

Run the fixed-outfit audit on one representative body per outerwear preset
with a fresh output directory.

    node --import ./scripts/figure-cotton/register.mjs scripts/figure-cotton/audit-rack.mjs /tmp/coat-audit --layered

The fitter samples horizontal rays against shirt triangles, then the fitted
waistcoat where present. It lifts close panels by at most 12 mm and fades
near openings and shoulder joins. The target is a visual allowance in mm.
Paired linings move with their shell. The existing zipped tracksuit keeps
its dedicated waistband fit. Fixed exports omit concealed armhole patches
and covered base-layer faces. Keep the original mesh for wardrobe changes.

Before and after counts cover only sampled rest vertices with an underlying
hit, excluding protected seams, openings and trim. They measure radial
overlap after coverage selection. They cannot certify animated clearance.
Review the six posed views for exposed lining and localized stretch.

### Motion of layered tops

After fitting, main shirt, vest and jacket panels sample the same nearby
torso vertices. A coarse spatial grid limits the influence of densely
subdivided rows. Smooth radial weights blend into the existing binding
near the waist and neck. The dedicated tracksuit fit stays separate.
Packing bakes the result into the existing bone weights and corrective
streams. No runtime neighbour search or new vertex format is required.

Upper stretch counts inspected edges with a main upper panel or sleeve
endpoint, longer than 5 mm at rest and over 1.5 times that length in pose.
It is a subset of the whole garment count. The threshold is a diagnostic,
not a material limit. Inspect exposed layers separately in the renders.

### Armhole clearance

The fixed-outfit fitter attaches lined long coats by descending station
name and preserves shirt faces inside the open front. Sleeveless shells
use separate reach correctives per shoulder after cloth pins. A short
mantle follows the torso at the clasp and the arms at its outer edges.
These offsets are baked with the pose corrections during packing.

Inner top includes any visible Top material within 5 mm in front of
Outer, including shirt colours painted on the jacket itself. Base panel
counts only the subset on distinct top or skinTop geometry. Both counts
depend on the camera. Neither detects every collision or distinguishes
all intended garment boundaries. Check raised arms and hems visually.

### Seat tension during flexion

Call fitSeatTension after the last garment pin or rest-geometry change.
It caches the binding for the joined trouser seat and proximal leg
triangles. Rebuild the cache if the rig or pins change. The correction
runs during correctiveRest. Packed poses use the existing sparse offsets
and need no additional solver in the browser.

In each pose, edges can extend 22% before they pull on neighbouring
vertices. The correction fades into the waistband and stops before the
knee. Travel is capped at 6.4% of the vertical hip-to-knee span in pose.
These are visual tuning values. This pass does not simulate collisions
or material failure. The audit flags edges longer than 5 mm at rest
that extend by more than 50%. Seat stretch covers only edges touching
the added seat strip, so compare whole-garment counts as well.

### Knee and calf during flexion

Pass the outfit's bottom descriptor as the third argument to fitSeatTension.
For joined long trousers, a second band extends from the lower fifth of
the thigh to the upper third of the calf. It redistributes extension
along each panel using the rest lengths of three consecutive row edges.
It leaves the seat and cuff fixed relative to their existing deformation.
Panel rigidity and material take priority over cloth and family defaults.
The extension allowance ranges from 26% to 5% as stiffness increases.
These are artistic controls, not measured textile properties.

Fixed trouser exports omit covered skin faces down to mid-calf. The body
vertices remain available for rigging. Use a separate body mesh for
removable garments. This avoids visible breakthrough in the covered
region without enforcing physical clearance.

The kneeStretch audit uses the same 5 mm and 50% thresholds as the seat.
It includes trouser leg edges whose rest midpoint is within 14 cm of
knee height. Inspect the fabric view too, especially the inside fold
in a deep squat. The count measures extension only.

### Fabric folds at the knee

For joined long trousers, set language.bottom.cloth to denim, wool or
jersey before fitting. A panel's material overrides this choice. An
unspecified woven fabric keeps the tension correction alone. Compare
materials on one fixed cut with the same palette before changing ease.

The fitter caches offsets around complete leg rings. Each knee's change
in bend from the neutral rig drives its own relief. Denim gets staggered
creases, wool gathers more broadly over the calf and jersey stays close.
The tension pass runs after the folds. This is posed geometry with no
new triangles or texture maps. It models neither contact nor inertia.

### Ankle stacking and trouser breaks

The same explicit denim, wool and jersey choices also shape joined long
trousers above the shoe. The lowest complete ring marks the hem. The
fitter expects rows ordered from hip to hem, then the inner return.
It keeps the hem and return fixed, scales fold spacing with shin length
and skips tucked legs and cuffs farther than one fifth of a shin from
the ankle. The fitted mesh includes the resting break. Each foot's
angle relative to its shin changes front and rear relief during posing.
The height of the actual shoe collar is not sampled. Check exposed
ankle and shoe contact separately when changing footwear.

### Single monk dress shoes

The realistic wardrobe and rack audit call fitDressShoes on the expanded
recipe before compilation. It recognises the paired stock shoes with a
single buckle. The original recipe remains available for comparison.
Sneakers, boots and the standalone footwear catalogue retain their
existing construction.

The last scales from the upper's length, breadth and height above the
outsole. A common forefoot weight curve carries the upper, sole, welt,
strap and cap across the toe joint. The rolled collar inherits the
ankle weights from the original shoe. The stance dial includes the
new parts. Rebuild the mesh and bindings after changing the recipe.
The cuff and the shoe remain independent.
