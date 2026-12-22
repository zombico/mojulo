# Humanji 18 · The offering

Open Humanji-18.html in a WebGL 2 browser with local JavaScript and blob modules enabled. The viewer is offline. Drag to orbit, zoom with the wheel, scrub or play the four-second offer. Try episodes 09, 13 and 18 at full reach. Use Rig to see the skeleton. One clay is a display override. The exported GLB retains its fired-clay palette. Iva-18.png is a Blender render of Iva-18.glb on a studio plinth. Neither the plinth nor the lights are part of the actor mesh.

## Realistic body source

The polygonizer sources under control/lib come from zombico/mojulo. Run node sample.mjs to resample the Shalla body and limb fields into profiles.json. Run node head.mjs to mesh the relational head from iva.json into head.json. Both caches ship with the viewer source. Run node build.mjs after changing the caches. Face shape is baked at this stage. To change it, edit iva.json before rebuilding the head. Temple streaks and hands are interpreted at rig build time.

The adapter measures 7,648 radial crossings per physique across the torso and four limb regions. It resizes the profiles to the fitted rest frame and uses them to construct a dressed figure. Sleeves, boots, hair, vessel and tailoring are authored geometry. The field is sampled in the rest pose. Moving joints use skinning. Body fullness alone does not imply a change in strength or bone length. The pelvis and shoulders sit 33 mm higher than in the earlier fitting.

## Reusable execution

    import {createExecutor} from './executor.js'
    import card from './iva.json' with {type:'json'}
    const job = createExecutor()
    job.compile(card, 9)
    console.log(job.sample(.5, .66))
    console.log(job.compile(card, 13).receipt)
    const glb = job.exportGLB(.66)

Each job owns one current actor. Body, identity, rest and resolved finish changes rebuild geometry. Experience and motion edits update its record in place. Sample takes normalized phase and target depth in metres. Export bakes the four-second loop. Dispose the old Three.js resources when replacing an actor in a live scene. The viewer handles disposal automatically. A separate job is required to keep a second independent actor live.

reuse.json records the four comparisons of updating episode 09 to 13 against a new build of 13. executor-test.mjs asserts byte equality of the animated exports and checks direct zero overrides. checks.json covers the athletic profile across arm length and breadth changes.

## Pass a trait card

    node compile.mjs iva.json Full.glb heavyset

Optional physique keys are skinny, athletic (default), heavyset and jacked. Humanji 17 cards also work.



    node compile.mjs iva.json New-Iva.glb

This accepts the bare trait card or the viewer's Trait JSON envelope. The latter preserves the selected episode and target distance. It recompiles traits rather than trusting the derived channels. Modify body.armScale (0.85–1.15), body.breadth (0.88–1.14), identity.hand.palmWidth and finger reach values in mm, or supply motion.tuck, motion.reserve, motion.shieldLead and materials.gripPolish or materials.hemFade in [0,1]. The tested envelope uses height 1.65 and the supplied hand. Arbitrary body plans are outside the study. The viewer only exposes the most useful controls. Selecting a history clears direct motion overrides.

## Inheritance

- The bundled iva.json is sufficient to build the character. inherit.mjs documents extraction from sibling Humanji study folders in the original workspace. It is only for re-extracting that source data.
- Humanji 07 contributes the face description, 82 mm palm width and five digit lengths. The right hand record is mirrored on the left. The broad-face and white-streak fields have geometric interpretations. The remaining expression and hand-trace prose is carried as metadata.
- Humanji 08 contributes the procedural-fiction rule. This is an outer sculpt, not a visualization of the entire internal body sheet.
- Humanji 11 contributes the rest coordinates from Mojulo Vajra. Shoulder spacing is scaled by 0.81 and hip spacing by 0.61, then by the breadth trait. Arm lengths come from the original segment distances. The original Groundfall solver supplies a stationary lower body with both feet planted. Its millimetres and Z-up axes are converted to metres and Y-up for the clay rig.
- Humanji 16 contributes actual recent mass histories. The vessel is a new performance. Applying the old shell history to the vessel is an authored association. Caution equals the stored standard deviation divided by 2 kg, clamped to [0,1]. Tuck is 0.27 + 0.60 times caution. Reserve is 0.16 + 0.72 times caution. The original Ensoul compiler resolves direct channels before guidance and defaults, including explicit zero. It records provenance. No history changes the rest shape.
- The new clay adapter uses elbow outward factor 0.75 − 0.58 × tuck, left elbow bias 0.14 × shieldLead and usable reach equal to upper arm plus forearm minus 10 mm and 48 mm × reserve. Reserve also changes the approach timing. Both wrists constrain a common vessel target. The scar and shield rehearsal remains specific to Firebird and is not used. Grip polish brightens the vessel beads and mantle fade lightens the tunic trim. These finish settings are authored, not evidence of actual wear.

## What the GLB contains

One indexed skinned mesh, 37 named bones including the root, prop and 20 digit bones, normalized weights, inverse bind matrices, vertex colours and an Offer animation with 121 samples at 30 Hz. The root mesh node carries an extras record with identity, dimensions, the chosen history and resolved Ensoul values. The separate JSON carries all episodes. The vessel is a rigid region of the mesh bound to its own bone. Hands follow wrist anchors and the fingers have a posed curl. Individual finger contacts, cloth collisions, dynamic balance and force limits are not solved. The legs are rigged but stationary. This is a layered stylized sculpture composed of overlapping surfaces. Extreme edits can produce intersections. It is not a watertight print or a production retopology.

## Verification and provenance

    node build.mjs
    node --test ensoul.test.mjs
    node executor-test.mjs
    node verify.mjs
    node viewer-test.mjs
    blender -b -P studio.py

Node 22+ is sufficient for the first five commands. studio.py uses Blender 4.3 for an independent GLB import, armature and action check, and a rendered still. The original Ensoul tests run against the supplied Firebird modules with adjusted import paths. The 9,801 sampled checks cover three widths, three lengths, three histories, three target depths and 121 phases. checks.json reports world-space errors in metres before glTF float quantization. viewer-test.mjs exercises the bundled controller with substitute DOM and renderer. Live browser rendering was not verified in this workspace. preview.py is an optional browser check requiring Playwright and an installed Chromium.

Original Ensoul-kit Firebird sources in lib, Groundfall from Groundfall-kit, and Mojulo license included. Three.js r184 carries its own MIT license in lib/LICENSE. The study is standalone. No repository, MCP server or upstream asset was modified.
