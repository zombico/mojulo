# Mojulo realistic body integration

[Branch snapshot 3d0d448](https://github.com/zombico/mojulo/tree/3d0d448756168979c582d4a702bf71ff21a5f56b) · 1212-astra-recos-figures · 14 December 2026

## Decision

Keep the existing character calls. Port the study into the versioned realistic body generator, with an opt-in preview before changing the default for newly minted realistic heroes. Saved characters keep their recorded geometry version. Keep the relaxed stance separate from the bind pose.

The browser study is a visual reference. It deforms four example meshes, uses local vertex indices, and assembles some surfaces after rig generation. It has no production weight, motion, garment or export guarantee. Do not embed the viewer, its sample meshes or its absolute indices in the compiler.

## Ankle preview and contact check

Set physique.laws to 81 for the ankle preview. This adds ankle and Achilles relief to version 80 using one displacement on the overlapping foot and shank after binding. The original tread height and toe geometry stay fixed. Use 80 to isolate the ankle change or 79 to compare both lower-leg passes.

Set physique.laws to 82 for a rounded heel pad, lifted medial arch and toe overlap correction. The heel and ball retain contact in the standing pose. Both ends of the overlap follow the bone on their own side of the toe pivot once they clear the blend band. Inspect the underside on heel lift, especially the rear of the toe shell.

Set physique.laws to 83 to taper the outer ball, round the heel, raise the instep and roll up the toe tips. It uses the version 82 skeleton, weights and vertex count.

Set physique.laws to 84 to join the shin and foot at compile time. The shared ankle strip replaces their overlapping ends. The station tables, point IDs and weights stay intact for binding and attachments. A standalone foot retains its original cap when the shin is absent.

Set physique.laws to 85 for the fitted realistic head. The neck tapers from a torso ring into the existing jaw attachment. The compiler removes the overlapping caps and bridges the two rings. Lower neck weights follow the shoulder surface and blend into the original upper neck weights.

Set physique.laws to 86 to continue the paired muscle contours up the column. The upper strip reuses the fitted head boundary, including the points between neck slots. This removes the hidden neck cap. Existing vertex addresses and bone weights are retained. A neck compiled without its head keeps the cap.

Set physique.laws to 87 to reshape the clavicles and pectorals relative to shoulder span. Version 88 also carries positive physique weight through the lower face, throat and chest. The same displacement acts on the neck and head boundary. Breast fullness and descent follow the existing weight dial. The head scale and skeleton stay fixed.

Set physique.laws to 89 to include the lower abdomen and flanks for positive physique weight. The torso begins on a pelvic ring, with both surfaces using the same indices after compilation. The change keeps the existing rig, vertex addresses and hip attachment. Zero and negative weight retain version 88 geometry.

From control/ run `node ../docs/studies/realistic-figures/foot-contact.mjs 81 82 83 84`. The study uses the same default gait plan for both athletic casts, sampling 240 phases per cycle and 121 samples for each braking lead. It checks both toe bases and tracks the minimum height of the skinned right foot and toes relative to their own rest surface. It reports penetration separately from joint checks. The baseline already dips about 6 mm at the forefoot while the toe base stays planted. This is a bind and foot roll issue to review with motion.

## Read-only measurements for motion

Import `measureAnatomy` from `control/lib/graph/polygonizer/hero-anatomy.js` and call it once per expanded figure with `measureAnatomy(recipe, { female: hero.cast === 'female', rig: validateRig(recipe.rig) })`. Omit rig to validate internally. Use the bare body for skin clearance. A dressed foot measures the shoe.

The frozen R and L records expose shoulder, hand and leg. Coordinates are rest-space metres with +Y forward and +Z up. The hand gives palm and thumb contact positions and normals from the grip solver. The leg gives hip, knee, ankle, thighLength, shankLength and radii sampled along the thigh and shank. Each radius pair records the fraction along the bone and mean ring radius. The foot gives ankle-relative toeBase, toeTip, rearmost heel sample and soleZ. Use soleZ for the lowest surface. Missing measurements can be null. This snapshot stays outside the serialized rig and pose solver.

## Where to make the change

Paths below are relative to control/. These are findings from source inspection.

| Stage | Existing code | Implementation consequence |
|---|---|---|
| Tool dispatch | scripts/mcp-stdio.mjs and scripts/mcp-cli.mjs, especially the tools/call dispatch | CLI and MCP share the registry. Test the same request over both. |
| Character creation | lib/mcp/tools/create-character.js, CHARACTER_DOORS.hero | create_character with as = hero delegates to mint_solid with kind = layered and via = hero. Keep both entry points. |
| Validation and version | lib/mcp/tools/layered.js, validateHeroSpec, heroRecord, realisticBuild, realisticLawsOf | Current default is 77. Version 89 is the current opt-in maximum. Version 78 enables hip continuity. Version 79 also requests shared hips. Head version validation is separate. |
| Regeneration | layered.js, expandLayeredManifest, expandAware, realisticExpand, realisticRecipe | The bare body is sliced before dressing and the relational head is attached after slice retrieval. Preserve that ordering and the face seed. |
| Geometry | lib/graph/polygonizer/body-relational.js, formSlice | Drive shapes from joints, station coordinates, cast and continuous physique dials. Preserve old code paths for old versions. |
| Mesh and binding | station-loft.js, hip-stitch.js, station-loft-rig.js, station-loft-shade.js in the same directory | Preserve point IDs, origin metadata, face groups, normals, blend weights and derived point dependencies. |
| Animation | hero-digits.js, body-relational-folds.js and body-relational-correctives.js | Keep existing hand shapes, grip solver, crease and fold helpers. Refit geometry and corrective fields to them. |
| Revision | lib/mcp/tools/create-character.js, characterPatch and mergeOps, and lib/mcp/tools/hero-mint.js, heroRemakeOps | A physique word or an object containing from can replace a whole stored value. Test version retention after these edits and whole-hero remakes. |

## First production change

1. Capture separate fixtures for 77, 78 and 79 using fixed face seeds, identical attire, both casts and all four physique presets. Compare the generated mesh, production normals and actual exported GLB. The study knee seam came from separate vertex identities. Production already matches hinge positions and welds shading under earlier laws. Reproduce any remaining defect in the real renderer before changing topology.
2. **80** inherits the shared hip and adds the kneeCalf build flag to distinguish its slice from 79. The first pass changes the kneecap, back of the joint and calf contours in shin coordinates before mirroring. Keep REALISTIC_LAWS_VERSION at 77. Test warm and cold caches. Audit any cache keyed only by the default version.
3. Port the knee and calf contours first. Work in the local thigh and shank frame, with relief scaled to the rig and smoothed across the existing common ring. Keep the hinge and its skinning helpers. If separate indices cause actual cracks, bridge at compilation using explicit part and station IDs. Preserve the existing cap policy for closed print surfaces.
4. Compare 79 with the trial at rest and in motion. Require identical head geometry, pose controls, foot planting and clothing fit except where explicitly targeted. Check the shared hip implementation on actual characters as well as the synthetic tube tests. Hold the default while the remaining ports are developed.

### Example request for the future opt-in trial

These create_character arguments select the version 80 leg preview. For a baseline today use 77 or omit laws. Use 79 to isolate the existing shared-hip experiment.

```json
{
  "as": "hero",
  "spec": {
    "cast": "female",
    "form": "realistic",
    "physique": { "from": "athletic", "laws": 80 }
  }
}
```

## Remaining ports in dependency order

| Work | Preserve | Acceptance check |
|---|---|---|
| Pelvis, torso, neck, chest and shoulders | Existing head placement and chest controls, shoulder fold, scapular bones, garment envelope and corrective fields. Use body-relational-contours.js and the field and resample modules. | Front, 35°, side and rear, arm raise and deep squat. Check underarm clearance and neckline against both the face and clothing. |
| Ankle, heel, calf and foot | Use feetFrame and footPart in body-relational-feet.js. Keep the authored floor, toe hinge, separate foot and toe identities, shoe groups and footwear adapters. | Barefoot, shoes, raised heel, planted walk and toe-off. The review model uses a continuous forefoot surface with shallow grooves. It does not demonstrate articulated toes. |
| Elbow, forearm and wrist | Reproduce the rotor and muscle response with rig weights and pose correctives. Reconcile wrist and palm slot counts at the join. | Check 0°, 45°, 90° and 120° bends combined with wrist flexion. Measure local edge stretch and biceps profile. Include forearm twist. |
| Hand and thumb | Keep the named hand and digit parts in SLICE_READS. Retain joint names and per-digit controls. Refit thumb reach, thenar volume, webbing and fingertip radii to hero-digits.js. | Pinch, fist, cylinder grip, open hand, gloves and held props on both sides. Check pad clearance, thumb trajectory and finger collisions. |
| Relaxed stance | Recreate as a stand or idle using existing rig controls. Leave rest transforms and gait planning intact. | Check planted feet, hand-to-thigh clearance, transitions into locomotion and footwear. |

Apply deterministic math and existing rounding conventions. Generate the new geometry inside the recipe pipeline. If new part keys or top-level recipe data are needed, extend both the cache read filter and the cached payload in realisticRecipe. Otherwise a cold and a warm reconstruction can diverge. Keep part maps and clothing envelopes aligned with the same surfaces.

## Verification and release

- Start with hero-realistic.test.js, body-relational-stitch.test.js, hip-stitch.test.js, body-relational-folds.test.js and body-relational-contours.test.js. Add tests for matched normals, positive-area triangles, non-adjacent intersections, winding, pose stretch and skin weights summing to one with at most four influences.
- Exercise create-character.test.js, create-character.pack.test.js, update-sketch.layered-revisions.test.js and export-model.realistic.test.js. Compare reconstructed recipes from CLI, MCP, direct layered mint, edits and reloads. Confirm no silent version change after a wardrobe, face or physique edit. Verify legacy output on the reference Node runtime, and keep anime and other forms unchanged.
- Compare athletic, skinny, heavyset and jacked presets, plus single-dial extremes and blended builds. Include different face seeds and all supported detail levels. Check body maps, fitted outfits, gloves, footwear and animation in the rendered export.
- Record cold generation time, warm replay time, vertices, triangles, draw calls, maximum bone influences, compressed GLB size and frame time against 77 and 79 on the same hardware. No runtime performance conclusion follows from the viewer.
- After review, change only the realistic body mint default. The current default constant also participates in relational head selection. Split the body default if required to prevent a head-only change. Preserve explicit pins and old fallback behavior. Migrate saved heroes by explicit revision only. A rollback should restore the old mint default while retaining the reader for already stamped trial records.

## What was verified in this study

The static viewer combines the preceding figure and hand studies. For both athletic and fuller examples of each cast, neutral and relaxed, the lower-leg check found no open or inconsistently oriented internal edges, zero-area triangles or non-adjacent triangle crossings below the knee region. The original lowest sole height was preserved per figure. The test uses a normalized cutoff at 0.62 for triangle intersections and 0.64 for edge checks. It excludes the rest of the body and does not validate animated poses. The repository review was read-only. No production tests or live MCP calls were run.
