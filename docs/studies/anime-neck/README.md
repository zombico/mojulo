# Anime neck study

Install the control dependencies. From the repository root run

    node --import ./docs/studies/anime-neck/setup.mjs docs/studies/anime-neck/neck-build.mjs

Open Neck.html. The clay view hides garments on the dressed mesh. The study modifies the expanded casual tee recipe only. Its station assumptions are specific to the two adult modern anime builds. The audit prints an empty list for passing meshes. The viewer embeds a cropped section of the figure.

## Continuous surface comparison

    node --import ./docs/studies/anime-neck/setup.mjs docs/studies/anime-neck/continuous.mjs

Open Joined-Neck.html and drag either panel to orbit. Both sides start with the same fitted recipe. On the right, the study replaces overlapping caps and the lowest neck band with a strip between existing torso and neck rings after posing. The two rings share shading across the seam. The narrow transition leaves room for the existing tee rib.

The build audits the source meshes and checks the local join for finite normals and paired, oppositely directed edges at rest, with the chin lifted and with a head turn and shoulder tilt. Check collar clearance visually. This is a draw mesh experiment for these poses only. It does not modify the production rig, skinning or export mesh.

## Jaw and nape motion study

    node --import ./docs/studies/anime-neck/setup.mjs docs/studies/anime-neck/motion.mjs

Open Neck-Motion.html. Choose a pose and drag to inspect the rear silhouette. Both panels use the same cervical rig and the joined lower seam. The right panel holds the collar at its neutral position, compensates for part of the skull translation and eases the upper neck around the nape. This preserves the skull orientation. The jaw still overlaps the neck and has no new shared topology.

The study covers rest, up, down, axial turns in both directions, backward extension, a combined turn and lift, and lateral bend. The study explicitly calls the rig’s cervicalSplit helper for head pitch and lateral yaw across the cervical chain. The separate turn channels rotate around that chain. Printed distances measure four neck root landmarks relative to rest. The anchored values are zero by construction. The builder also checks the source mesh, seam edges and finite local normals.

These are sampled clay poses with a stationary torso. A moving torso would need anchors expressed in the torso frame, and a complete hero would need the same skull translation on hair and facial attachments. This study does not test collisions or export a new rig.

## Continuous head and shoulder study

Run both commands from the repository root with the same Node version. The first writes temporary V8 caches. The second builds a self-contained WebGL2 viewer.

    node --import ./docs/studies/anime-neck/setup.mjs docs/studies/anime-neck/capture.mjs /tmp/mojulo-arc
    node docs/studies/anime-neck/arc.mjs /tmp/mojulo-arc

Open Cervical-Arc.html and scrub the lift, nod and opposing shoulder turns. Both panels share the same head orientation, hair, clothing, and torso reference. The study pairs each head pose with a neutral head at the same shoulder angle. It uses that second pose for the neck root and tee, and carries the hair and eye parts with the skull translation. The right panel rounds the underside of the skull, adjusts the throat under the jaw and reduces nape fullness as the head tips back. The rear taper borrows the principle of the realistic law 90 study without changing the anime skeleton.

The viewer interpolates 24 rig samples per figure. It recomputes smooth normals and uses simplified lighting. It shows short hair and one crew neckline. This only tests a stationary trunk with shoulder rotation. The sample builder checks the lower join and verifies that the new contour leaves the root, tee and hair unchanged from the left panel. It does not detect all intersections or test independent jaw animation. The second pose and packed vertex playback are for inspection only.

## Shared spine comparison

From the repository root, run each build in a fresh process to release its mesh before starting the next one.

```sh
for build in Anime Saikyo Realistic viewer; do
  node --import ./docs/studies/anime-neck/setup.mjs docs/studies/anime-neck/spine.mjs /tmp/shared-spine "$build" || exit 1
done
```

Open Shared-Spine.html. Switch spans, pose and crop, then drag any panel to orbit. Each pair keeps the same mesh, removing the two additional joints and their helper axes for the single-span reference. In particular, the realistic reference keeps the law 90 surface. It is not a comparison to law 77. The clay viewer leaves out hair and eye details to show the silhouette. It uses male figures and samples two sprint phases.

The builder checks mesh audits, cervical bone length, head orientation, and the positions of the pelvis, navel, neck root, shoulders, hips and ankles between rigs. Displacement is the distance between the two skull base positions at the same pose. The viewer is an inspection tool. It does not measure collisions or certify clothing clearance.

Use `animeNeck: 'segmented'` to select this chain on structured adult anime figures. The same fields for pitch, lateral bend and axial turn apply. Explicit angles still address the named joint, so a raw head-only nod is independent. The study calls cervicalSplit for the combined aim. The exported skeleton adds neckMiddle and neckUpper after the existing bones and shortens neck to the first span. Consumers using fixed bone counts or the old neck endpoint should retain `animeNeck: true` until they support the extended rig.
