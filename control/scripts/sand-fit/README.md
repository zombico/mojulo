# Six faces, one performance

Research harness on 5d6dd51. Start in control/scripts/sand-fit after installing the control dependencies. Node 24 was used. The study uses the existing offline player as a shader and geometry template. It does not add the six names to export_model.

    node build.mjs /absolute/path/Casting.png live.html

Open live.html locally in a hardware accelerated WebGL 2 browser. Source image registration is specific to the supplied 1536 by 1024 contact sheet. The reference coordinates in build.mjs are measured by hand. The application to each target is procedural. Edit the cast rows to try different adult seeds. No mesh from the three earlier subjects is used for the face proper. The fitted cartilage uses their existing ear islands. The short neck and sweater are display stands.

The head fields come from composeFace and relationalHead. The radial surface is an outer approximation. Socket, nose, chin, mouth and tragion coordinates come from the target field. The shader mixes projected pigment into a skin tone at the sides. Hair is procedural. The baseline has a uniform tone with simple brow and mouth shading. Both panels have the same eyes, lip split, hair, 3D surface, camera, key light, and 321-frame track from the persona read. The right panel adds the projected reference, surface grains and skin details. This is a material ablation, not a comparison with the normal GLB export.

To wrap the live page in the still gallery, pass a folder containing fit0.jpg through fit5.jpg.

    node gallery.mjs live.html /absolute/path/frames Six-Faces.html

## Body material

Use bodyDermis(mesh, recipe, { sex, sand: true }) in the body renderer. The default stays off. An object instead of true can tune navel and chest positions as fractions along the trunk, offset as a fraction around it and radius in millimetres. These are approximate chart positions, not detected anchors. Hair follows the existing dermal tract. Swatches compare bodyFinish enabled on both sides with only sand changing. The two hair examples use explicit densities. The chest sample is a pigment and shading study. There is no anatomical mesh edit.

    mkdir -p /tmp/skin
    node patches.mjs /tmp/skin
    cd ../..
    node_modules/.bin/vitest run lib/graph/epidermis/sand-body.test.js --maxWorkers=1

The board script uses sharp and the study's temporary output paths. The six supplied stills were rendered with Mesa EGL using the player buffers, uniforms, shaders and draw calls. Check against a physical GPU before drawing performance conclusions. Profile texture, lid contact, temple blending, moving body placement and hair density remain evaluation areas.

## Profile pass

Run from this folder after building live.html, or extract the module from the supplied Six-Faces.html using the instructions in the profile kit.

    node orbit-player.mjs live.html profile.html

This is an opt-in A/B shader pass. It leaves the underlying head recipe and the hero renderer unchanged. The baseline uses the same Sand material and grains. The right view changes front-to-back depth of the cheek and the adjoining lower lid, with a normal correction. The slider scales a per-head estimate in portrait millimetres. The estimate compares peak depth in two bands centred laterally beneath the eyes. The extra four millimetres and twelve millimetre cap are artistic choices. A deep-set eye can develop a pronounced trough at full adjustment. This pass is for the six fitted heads and has not been calibrated for other portrait scales.

## Lower lid study

    node orbit-player.mjs live.html lid.html --lid
    node orbit-gallery.mjs lid.html /path/to/lid-frames Sand-Lid.html --lid

Both views apply the previous per-head cheek setback. The right side eases the upper part of that displacement and blends the moving lid toward sampled skin depth 13 mm below the eye. The control also blends shading. The remaining dark inner fold is most visible in oblique light. Check the blink at 0.65 seconds and open eyes at 1.033 seconds.

For an opt-in rest mesh, use fitHead(spec,{orbitalSupport:true}). This applies only the skin displacement to sampled geometry before normals and attachments. The landmarks remain rig references. This option does not rebuild the animated eyelid or change the underlying field. The comparison player takes unadjusted heads to avoid double fitting.

## Lower cheek and temple

    node orbit-player.mjs live.html cheek.html --cheek
    node orbit-gallery.mjs cheek.html /path/to/cheek-frames Sand-Cheek.html --cheek

Both views use the full prior lid fit. The right view adds a depth offset beside the mouth up to 4.5 mm and feathers the upper lateral portrait pigment toward the actor's skin tone. This reduces hair contamination and some local skin variation. Use the independent checkbox and slider in live mode to isolate them. Set both off to match the left side. The adjustment runs in the study shader only. There is no change to the underlying jaw, acting curves, or the shared head default.

## Rounded chin

    node orbit-player.mjs live.html chin.html --chin
    node orbit-gallery.mjs chin.html /path/to/chin-frames Sand-Chin.html --chin

Both views keep the full cheek setback, temple cleanup and lower lid fit.
The slider blends a rounded pad into the lower face before the jaw displacement
is displayed. Its radii are tuned for the 218 mm portrait frame. The shader
uses the actor's menton height to locate the pad and retains the existing
speech motion. It also lifts dark source pigment at the bottom corners of
the portrait projection where the neck shadow crosses the jaw. Clay mode
isolates the geometry and normals. The pigment lift can attenuate dark stubble.
The shared head and other study modes keep their previous defaults.

## Dynamic mouth wrap

    node orbit-player.mjs live.html mouth.html --mouth
    node orbit-gallery.mjs mouth.html /path/to/mouth-frames Sand-Mouth.html --mouth

The prior chin fit remains on both sides. In the right view the existing split seam and cavity ribbon follow the same cheek displacement. The new curve uses stomion depth, corner span and sampled face depth, with roll and taper driven by the acting channels. Tooth spacing scales with face width. Teeth and oral depth remain shader approximations. Profile angles can expose a sharp tooth edge. The skin change is confined to this study.

The four seek buttons use frame indices from the supplied lights performance at 60 fps. The mouth warp itself uses continuous controls. At zero blend the two sides coincide.

## Portrait to neck

After generating mouth.html as above, run these commands from this directory.

    node dermis-player.mjs mouth.html skin.html recipes.json
    node orbit-gallery.mjs skin.html /path/to/skin-frames Sand-Skin.html --skin
    node --test skin-recipe.test.mjs orbit.test.mjs

The input is the live mouth player before the gallery wrapper. Both sides
retain the fitted mouth. Skin transfer blends from the prior portrait material
to extrapolation based on two cheek windows. The median RGB and local colour
and luminance residuals are in normalized image units. Fine and broad are
median absolute differences at 1 and 6 source pixels, flush measures red-green
variation. They are appearance cues, not measurements of anatomy. The shader
resamples the source windows for detail in rest coordinates. The numbers
alone cannot reproduce the texture. The neck points are generated separately
with a stable seed. The head grains retain their original indices.
The ear mesh and cylindrical neck stand remain separate. The shading includes
an approximate neck darkening. There is no full-body transfer in this player.

## Sand Tattoo

    node tattoo-player.mjs skin.html tattoo.html
    node --test tattoo.test.mjs

Build skin.html with the updated dermis-player first. The live skin generator now eases skin transfer to zero around both sockets and matches lid-edge shading to the adjacent face. The tattoo viewer compares the old join on the left with the repair on the right. Both use the same baked map.

Bake once per approved rest mesh and seed, before the lip split. The R8 map stores subtle brightness variation on cylindrical head and neck charts and two ear islands. Grain placement is resampled deterministically. This is an approximation of point rendering and preserves neither view-dependent coverage nor grain depth. The original portrait, acting, lighting and hair are still live. Changing a face recipe requires a rebake. The baked player skips the point buffers and their draws but includes the compressed maps in its download.

## Hair masses

    node hair-player.mjs tattoo.html comparison.html
    node hair-player.mjs tattoo.html player.html --single

The portrait and hairline views display the groom. The comparison caches both
variants. The single player allocates only the new groom and a smaller scratch
buffer. The checkbox hides the ribbon layer, including fine roots, while keeping
the scalp shell and side curtains. It changes drawing only. Counts are generated
ribbons and submitted triangles, not physical hairs or timing measurements.

The seeded boundary in hair-mass.mjs drives the scalp pigment, shell and strand
placement. Optional spec.hairPeak controls centre dip in portrait mm and
spec.hairRecession controls temple height (0 to 1). The age-based default is an
artistic heuristic. Long locks are static and can intersect shoulders. These
study changes do not alter shared hero defaults.

### Strand tattoo and tips

    node ends-player.mjs Sand-Hair.html Sand-Ends.html
    node ends-player.mjs Sand-Hair.html Ends-Player.html --single

Use the dual Hair build as input. Both sides use shaped masses. The right
shares a seeded 512 × 256 RG8 tile across all six heads. Red shades fibres
along the scalp and locks. Green cuts an uneven hem on the hanging masses.
Curly styles retain procedural breakup and extra silhouette geometry.
Each groom adds 64 temple wisps. Parted styles also fan out four tapered
ribbons per end bundle. The Ends view frames the lower locks on Nora and
Leela. Compare at identical acting times with Masses only on right off.
The tile repeats and the hair remains rigid relative to the head.

### First light rehearsal

From control with dependencies installed and Node 24, run

    node scripts/sand-fit/rehearse.mjs Lin-Rehearsal.html
    node scripts/sand-fit/verify-rehearsal.mjs Lin-Rehearsal.html

Open the result in WebGL 2. Select Full body to watch the feet throughout
the cross or Portrait to check the face. The tracking view pushes in while
Lin turns toward the lens. The light and orbit sliders are for review.

The Film Studio order yields a screenplay. The actor scene places the door,
window and lens and computes the root track. The lightweight lofted hero body samples the same read
and walks as the Sand take, with captions derived from the read's lines.
The browser interpolates sampled bone matrices at 24 Hz and skins the garment
and body vertices with up to four weights. The portrait sits on the head base.
The original display shirt and short neck are hidden. This is a silent study
with an illustrative background, no audio, no cloth dynamics and no runtime
corrective shapes. It does not change the export_model roster.

### Lin standing comparison

Run these commands in control with Node 24. The first command expands the
standard realistic female body, then compiles and binds the clothed mesh in
a separate process. The second command can reuse the saved mesh for pose edits.

    node --max-old-space-size=1480 scripts/sand-fit/prepare-stance.mjs lin-body.json
    node scripts/sand-fit/rehearse.mjs Lin-Stance.html lin-body.json
    node scripts/sand-fit/verify-rehearsal.mjs Lin-Stance.html

Use Full body and pause at 6.9 seconds. Switch between Original and Listening.
Both options use the same realistic mesh, screenplay, root motion and Sand
portrait. Listening places both feet with the rig's ground solver, introduces
a small weight shift and changes the arms after the actor's clearance pass.
Only this rehearsal opts in. A build without a body file keeps the lightweight
body and its existing gesture. The mesh cache contains shape and skin weights.
It does not include corrective shapes or simulated cloth.

New rehearsals apply withFigureDefaults before recording the hero, matching
the realistic body version used by create_hero. Check the physique printed by
prepare-stance and rehearse. Rebuild older caches to pick up changes to body
geometry. When both feet are planted after the crossing, the Listening take
adds a slow weight transfer, a small breathing motion through the spine and
neck, and graduated curl on relaxed hands. Explicit finger gestures take
precedence. The compiler checks reach on every settled sample.
