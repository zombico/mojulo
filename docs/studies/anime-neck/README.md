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
