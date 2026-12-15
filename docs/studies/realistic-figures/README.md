# Realistic figure checkpoint

See the [production geometry audit](Figure-Audit.md) for the current port status.

These are the pre-merge visual references for [the body integration map](Realistic-Body-Integration.md). The studies use fixed sample meshes and browser-side geometry experiments. They are outside the shipped package and do not change the production character generator.

From the repository root, run `node docs/studies/realistic-figures/build.mjs /tmp/figure-review` and open the generated HTML files locally in a WebGL-capable browser. Omit the destination to verify the archive without writing files.

| Viewer | What to compare |
|---|---|
| Figure-Review.html | Athletic and fuller builds, previous and revised geometry, relaxed and neutral stances |
| Forearm-Contact.html | Elbow flexion and forearm clearance |
| Hand-Grips.html | Original curl, pinch, fist and cylinder grip |
| Thumb-Base.html | Thumb length and thenar contour with the same grip settings |

The templates retain each experiment's original code. Shared compressed mesh data and the common Three.js bundle prefix are stored once. The renderer's MIT notice is included in each template. SHA-256 checks verify the restored viewers byte for byte. Treat these as references for the production port. Keep per-figure vertex indices out of the rig and do not bake the review stance into the rest mesh.
