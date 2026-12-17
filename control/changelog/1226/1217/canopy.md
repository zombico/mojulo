### Persistent foliage study

From control run `node scripts/field-observatory/canopy/bake.mjs Oak-Scale.html` and open offline. Append `?gl=1` for WebGL 2. Test with `node --test scripts/field-observatory/canopy/*.test.mjs`.

The opt-in foliageState module owns damage by tree key, stable attachment key and leaf slot (up to 16 per attachment). Version the tree key whenever generator identity or slot ordering changes. Rebuild masks from a snapshot in any site order. The example uses node IDs plus spray ordinals, and maintains settled debris separately. Saves serialize previous damage and debris plus the active event and clock for deterministic replay. Browser storage can be unavailable on file URLs.

Seed 41 has 10,962 sprays with 14 leaves each. A Vayo envelope supplies exposure, gravity and wind. A traveling gust or powerWake branch displacement drives spray angles and a seeded weakest-remaining-attachment threshold. Airborne leaves share precomputed trajectories with drag and a flat floor. Fixed wood, one release per spray per event, no branch collisions. Starting the next trial settles existing releases. Scrubbing only affects the active trial.

The individual, SVG and field views share one instance buffer. The adaptive view partitions the same records by camera depth and zoom. One RGBA8 texture encodes overlapping SVG coverage and veins as bit sets. Each draw filters by missing slots. The audit compares missing IDs in submitted instance data against free leaf IDs. This does not measure pixel visibility or GPU timing. No production defaults changed.

## Oak Hollow

Build the standalone forest from control with `node scripts/field-observatory/canopy/forest-bake.mjs Trail-Scale.html`. Use WASD or arrows, Shift and pointer drag. Keys 1, 2 and 3 cast a gust, alternating vortex and burst. Save after the eight-second event settles. Restore uses local browser storage when available. Trailhead resets the camera only.

48 scaled and rotated instances of one oak share mesh buffers. Each uses 3,654 sprays with 14 logical leaves each. The adaptive mode promotes sprays individually by camera distance. It submits one wood mesh and batches the meadow, individual leaves, SVG sprays and fallen foliage separately. The triangle display counts submitted primitives, including cutouts and masked leaves. CPU time covers the frame callback through draw submission, excluding event setup. FPS measures browser animation callbacks.

Software-rendered browser tests verify behavior only. Profile target devices before choosing defaults. Air response assumes a flat ground plane. The prototype has trunk collision, fixed branches and discrete distance switches. This study does not change production GeoCube or Ikebana.

## Proportion pass

White oak blade length reference [Natural Resources Canada](https://tidcf.nrcan.gc.ca/en/trees/factsheet/63). The model uses 10.48–19.14 cm blades and a switchable 1.75 m reference figure. Tree height and branch positions keep the earlier compact art direction. Each old spray anchor carries nine smaller sprays. Spread and count have changed, so event thresholds were retuned and v2 uses separate save keys. Version 1 data is left untouched.

## Approach pass

The 3 by 3 repeated texture and whole-tree distance swaps have been removed. In Adaptive mode each spray keeps its own orientation and damage. Individual leaves flatten onto their SVG positions over two metres beyond the selected radius. Cutout sampling and the central stem may still vary slightly. The slider defaults to 9 m and covers 4–16 m. The far haze thins visible sprays between 34 and 46 m. Stationary views reuse instance data. No save schema change.

The intact trailhead at 1152 × 768 including the guide submits 603,692 triangles with 283,676 in foliage at 9 m. The earlier tiled version used 348,330 total. Compare on hardware before adopting production defaults.

## Height pass

Build the shared comparison with `node scripts/field-observatory/canopy/heights-bake.mjs Oak-Heights.html` and the revised forest with `node scripts/field-observatory/canopy/forest-bake.mjs Tall-Trail.html`. The earlier Oak Hollow and Approach measurements above describe prior builds.

Four seed-41 growth runs use different iteration counts, radial spread, branch taper and foliage density. The highest resting leaf midrib tips are fitted to 2, 7, 20 and 28 metres. These are art-directed profiles. Basal diameters are design inputs. The grove mixes 12 saplings, 18 young, 14 mature and 4 ancient trees. Collision, culling and look-up pitch account for larger trees. Leaves keep their species-scale dimensions. The air envelope retains a local reach. Save keys advance to v3 to avoid attaching old damage to new branches. Older saves remain untouched.

At 1152 by 768 the initial 9 m adaptive view with the guide submitted 645,119 triangles in eight draws on the software WebGPU test path. No target hardware performance claim.

## First-fork clearance

Build with the same height and forest scripts, using Oak-Clearance.html and High-Trail.html as output names. Raise the first visible lateral attachment to 0.45, 2.50, 4.50 and 6.00 m. Fit the crown above each fork while retaining the previous height targets, leaf scale, attachment keys and basal diameters. Measure minimum lateral wood elevation from mesh vertices. These are artistic settings for this study.
