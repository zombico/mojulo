# Pixel to Play 04D × The Drape

A shared scarf study for the two 04C inhabitants. This is one deliberate adaptation of earlier garment work. Both receive the same algorithm with different fit and pigment. The uploaded viewer matched the original 04C build byte for byte.

Open the standalone viewer, select Scarf and Split, drag the divider and change Wetness. Press B for the whole character before and after. Use Portrait to watch the loose ends. The comparison keeps the same camera, world and time. The ImageGen reference remains a separate overlay.

## What transferred

- From control/lib/graph/polygonizer/body-relational-drape.js, carry the support width down into the fall of the fabric. The neck and shoulder clearances are authored in the spine frame. Reed loses a redundant inner collar and gets a recessed lapel. Flint gets a narrower upper robe under the scarf.
- From polygonizer/cloth-flow.js, release motion progressively from the attachment point. Two free ends take a traveling wave, with less excursion and greater sag when wet. The collar follows the spine. The vertex shader is deterministic in time and pose.
- From epidermis/cloth-relief.js, give the material coordinates along and across the cloth. Use the same fold phase to shape a curved surface and darken its valleys. Filter threads and edge stitches in the shader. Continuous normals come from the surface derivatives. Each model uses one scarf draw including the tails.

These are approximations. No runtime capsule collision, self-contact, link solver, or physical water uptake. Folds are still regular. Wetness and pose are inputs to the motion. The neck fit can clip in unusual poses. No hardware frame rate claim.

## Evidence

| Character | 04C → 04D triangles | Character draws | Articulated joints |
|---|---:|---:|---:|
| Reed | 64,982 → 64,758 | 18 → 18 | 14 |
| Flint | 63,682 → 63,946 | 17 → 17 | 13 |

audit.json lists Reed D, Flint D, Reed C, Flint C. All meshes had finite attributes and the named transforms returned to neutral after stance. The shared scarf uses 3,984 triangles. Matched eye, scarf and angled views were checked in Chromium with software WebGL, with retries after browser closures. Counts exclude the world.

Run python build.py from this directory on 1228-consolidation. The previous 04C models are imported from the adjacent study. The optional concept.png is embedded in the downloadable HTML. With Python Playwright, CHROMIUM set to your browser path and FFmpeg installed, run python validate.py then bash plate.sh in a fresh copy. The capture script resumes existing stills.
