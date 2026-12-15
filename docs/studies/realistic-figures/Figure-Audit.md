# Realistic figure geometry audit

15 December 2026 · Law 90 · figures branch, hip support pass following 50c5492d

The hip dip predates the latest anime merge. Matched pelvis and thigh meshes had the same positions and connectivity across that merge. The archived viewer applied a second contour pass after loading its sample geometry. The generator already shared the hip boundary but had skipped that contour pass.

## What reaches a generated figure

The entry point is realisticRecipe in control/lib/mcp/tools/layered.js. Follow the selected physique version through compileLayered and bindLayered, then check the actual posing or export path. A passing test of a standalone deformation only verifies that function. The archive at 264f912f preserves examples. Its viewer scripts run outside the character generator.

| Study or feature | Status on the realistic path | Evidence and remaining difference |
|---|---|---|
| Pelvis, seat and upper thigh | Shared surface active since 79, side contour added in this pass | hip-stitch.js and figure-continuity.js. The fit follows hip and knee height and the local outer widths. It preserves seat depth and the medial leg. The viewer's full posterior sculpt remains a comparison target. |
| Deep hip flexion and pelvis rotation | Partial | hip-support.js uses the rotor profile for the existing fold bones and bakes the remaining contact into two optional corrective shapes. Absolute pelvic pitch and rib flexion remain separate studies. |
| Lumbar bend and lower abdomen | Optional | body-lumbar.js runs with poseLayered and lumbar enabled. Check tucked layers separately. Packed clips still use skeletal skinning. |
| Knee, calf and shin | Active from 80 | Lower-leg contour and knee motion are available. Compare kneecap volume and the back of the knee at deep flexion before declaring visual parity. |
| Heel, sole, arch, toes and ankle | Active in 81–84 | Foot contour, overlap correction and ankle stitching are integrated. Use foot-contact.mjs for ground contact. Inspect the lifted heel and toe pivot under motion. |
| Neck, head and nape | Active in 85–86 and 90 | neck-stitch.js and the segmented neck rig provide lower and upper joins, head lift and independent jaw movement. Check collars under extension. |
| Girdle, scapula, traps and arm socket | Partial | upper-body.js and the blade rig carry contour and movement. The deltoid and torso still use separate surfaces with blended shading. Check extreme reach. |
| Chest, breast shape, waist and weight | Active in 87–89 | shapeChest, carryWeight and fitWaist cover the chest, mass distribution and shared torso boundary. Compare fullness, spacing and descent on multiple physiques. |
| Elbow and forearm contact | Law 90 | Shared ring and bend-driven muscle and contact targets. See the curl checks below. |
| Wrist | Added in this pass | The distal forearm tapers to the hand root. A strip replaces the two facing caps. Finger anchors and rig addresses stay fixed. |
| Hand, thumb base and grips | Partial | hero-digits.js, hero-grip.js and station-loft-rig.js provide digits and grip controls. Hand-Grips.html and Thumb-Base.html include palm, knuckle, thumb-pad and contact refinements that still need comparison in pinch, fist and cylinder poses. |
| Skin across joins | Added in this pass | dermal-body.js extends a matching texture edge across mixed skin triangles. This avoids the white fallback on mapped joins. Check stretched detail under close lighting. |
| Relaxed review stance and training kit | Viewer only | Keep the neutral bind pose. The comparison uses a review palette on generated surfaces. It does not test garment fit. |

## Verification and next decisions

All four archived HTML studies passed the archive checksum check. The new front and oblique comparisons use fresh Law 90 meshes for Mei and Jonah. The earlier review used a viewer UV workaround. Compare silhouettes and joins here, not pixel differences in skin lighting.

For each horizontal slice at 1 mm intervals, take the outermost positive X intersection with pelvis and thigh triangles. Measure the largest dip below the smaller of the two surrounding maximum widths. The windows are specific to these two standing examples.

| Figure | Height window | Previous dip | Revised dip |
|---|---|---:|---:|
| Mei | 650–910 mm | 11.6 mm | 4.9 mm |
| Jonah | 730–980 mm | 19.0 mm | 3.0 mm |

Two fresh recipes and three rebuilt body fixtures passed checks for opposite edge directions on the wrist strips, normalized four-slot weights and nonzero triangle area at the hips and wrists in eight poses per build. The poses included rest, three wrist bends, twist with deviation, and bilateral leg bends at 45°, 90° and 110°. These checks cannot detect every self-intersection or prove volume preservation.

1. Check collisions, waistband clearance and pelvic tilt in motion. The initial eight-pose checks above used planted feet, so the requested knee and hip angles did not guarantee those angles at the joint. See the controlled comparison below.
2. Check shoulder elevation with the elbow bent, including a fixed hand target and a sleeve.
3. Reconcile the thumb pad and palm silhouette with the three grip references. Retest prop contact and sleeves.


## Hip support validation

The isolated comparisons use free legs with hip pitch up to 50° and the remainder on the seat channel. The planted comparison uses crouch and hinge pairs (0.32, 14°), (0.72, 32°) and (1, 45°), with an additional 65 mm sink on the last pose. The measured angle between the thigh and downward trunk axis was approximately 42°, 76° and 102° on Mei and Jonah. Both planted solves reported successful reach.

The rotor profile changes the distribution of pelvic, half-angle and femur weights. Two additional rest-space corrections per figure use the existing thigh-to-trunk angle driver, easing from 35° to 105°. The shared hip strip inherits the offsets in subdivision order. The driver uses angle magnitude, so extreme lateral and backward leg motion still needs review. This is a deformation approximation, with no collision solver.

The ordinary World pack receives the skeletal change. The extra contact shapes apply in poseLayered and in packs that request correctives. A four-key pack checked neutral, partial, deep and unilateral activation. Rendered comparisons use the CPU skin, with and without corrections. End-to-end exported playback and garment clipping still need visual verification.

## Planted squat follow-up

The two-foot solve now turns the pelvis around its lateral axis after leg placement and before the hip folds. The lesser forward flexion of the two solved legs drives up to 31° of roll. Single-support and free-leg poses skip this rotation. This adds no bones. The waist and medial thigh weights are shared across poses.

Compared with 0bee6184, at the 102° planted pose the 95th percentile stretch ratio of bridge edges fell from 2.72 to 1.53 on Mei and from 5.07 to 2.08 on Jonah. The measurement divides posed length by bind length for unique edges touching a pelvis/bridge vertex with bind length over 2 mm. The rear waist takes more of the bend. Check transitions into single support and garment fit before promotion.

## Socket pivot and glute follow-through

The next pass moves the pelvic skin pivot to the midpoint of the solved socket line while retaining the bind origin. The two-foot bend now uses up to 37° of counter-rotation relative to the torso hinge, superseding the earlier 31° tuning. This approximates the orientation of the underside of the pelvic girdle. It does not simulate pelvic floor tissue.

The upper seat stays tied to the waist, while a rear and lateral weight field gives the central seat a share of the existing half-angle fold. On the same 76° to 102° planted test the peak vertices moved 21.8 mm on Mei and 24.9 mm on Jonah relative to the lumbar hub. The bridge edge stretch at the 95th percentile was 1.45 and 1.94 at 102°. Rear waist stretch at that percentile increased from 1.38 to 1.45 and 1.42 to 1.48. These are comparison measurements on the two review builds.

## Elbow flexion

Mei and Jonah were compared at curl settings of 0°, 45°, 90°, 120° and 145°. The lateral carrying angle gives about 7° between the bone directions at rest and 144.4° at the deepest setting. The arm lofts now share one ring without internal caps. The skin atlas keeps an address for each side. Bone-only playback gets the shared surface and the smaller elbow fold.

With correctives enabled, the biceps rounds through mid-flexion. The second target compresses the opposing surfaces as they approach. At 120° and 145° the sampled front vertices between 6% and 64% of upper-arm length from the pivot stayed on their respective sides of the bend bisector in both profiles. This checks local clearance only. It does not rule out triangle intersections or cover every build and shoulder rotation.

## Shoulder elevation

A lateral raise exposed two overlapping closed surfaces at the shoulder. Law 90 now removes the inner arm cap and matching torso patch, bridges their oriented boundaries and blends the two neighboring rows. The original clavicle, scapula and wrist motion remains in place. The blend runs during compilation and binding, without a per-frame solver.

The front and rear studies of Mei and Jonah cover 0° to 180° in 5° steps. The regression test checks that every seam edge is paired with opposite winding, that both arms reach the five reference elevations and that no seam edge exceeds 28% of upper-arm length in the athletic female fixture. Short edges can still elongate at full elevation. Check reaching across the chest, a planted hand and sleeve clearance separately.

## Reaching and bracing

The forward reach, crossed arms, hands behind the head and two-handed wall push use the existing shoulder, arm and hand bones. The rear armpit now shares some arm rotation with the shoulder fold. A crease remains under strong adduction. The behind-head pose uses a small forward neck bend fitted per figure. It is a pose study without a general skull or finger collision solve.

For a flat wall, call `palmBraceFrame(mesh,skin,R,side,{at,approach,face})` from `palm-brace.js` once per hand and wall orientation. The approach points into the wall and face points along the fingers. Supply that frame as the `lock` option to `reachTarget`, reusing the previous solution's x as the seed through the push. The default palmHeel feature remains available for unconstrained reaches. This helper requires the complete rigged hand and its visible digits.

In five two-handed samples from 0° through 12° of trunk hinge, the nearest vertex of each digit and palm was within 0.5 mm of the wall on Mei and Jonah. The 17-sample right-hand profile showed peak penetration below 0.3 mm on both figures. The reference open hand reached 24.6 mm and 35.8 mm through the plane respectively. These are sampled mesh measurements before clip interpolation.

## Knee flexion and squat

The knee and elbow use the same ring weld and skin projection. Each knee adds a row above and below its shared rim and removes both internal caps. Bone-only playback gets the revised fold and continuous surface. Corrective playback adds three sparse shapes per knee, driven by the measured hip–knee–ankle angle. The final shape handles the last few degrees of a fully folded leg.

The free-leg sweep used 31 dial samples from 0° to 150°. Mei measured 12° to 160° and Jonah measured 11° to 161°. At roughly 121° the front rim marker was 69 mm from Mei's knee pivot and 77 mm from Jonah's, down from 81 and 94 mm. The clearance test covers posterior samples between 7% and 70% of thigh length from the knee. It checks the sides of the bend bisector and cannot exclude every surface intersection.

The separate planted test used a full crouch with a 45° hinge and 65 mm sink. Mei reached 125° and Jonah 124° with stationary toe targets. The heels lifted at depth. Check ankle range and heel contact before tuning the squat further.
