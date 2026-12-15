# Anime neck study

Install the control dependencies. From the repository root run

    node --import ./docs/studies/anime-neck/setup.mjs docs/studies/anime-neck/neck-build.mjs

Open Neck.html. The clay view hides garments on the dressed mesh. The study modifies the expanded casual tee recipe only. Its station assumptions are specific to the two adult modern anime builds. The audit prints an empty list for passing meshes. The viewer embeds a cropped section of the figure.

## Continuous surface comparison

    node --import ./docs/studies/anime-neck/setup.mjs docs/studies/anime-neck/continuous.mjs

Open Joined-Neck.html and drag either panel to orbit. Both sides start with the same fitted recipe. On the right, the study replaces overlapping caps and the lowest neck band with a strip between existing torso and neck rings after posing. The two rings share shading across the seam. The narrow transition leaves room for the existing tee rib.

The build audits the source meshes and checks the local join for finite normals and paired, oppositely directed edges at rest, with the chin lifted and with a head turn and shoulder tilt. Check collar clearance visually. This is a draw mesh experiment for these poses only. It does not modify the production rig, skinning or export mesh.
