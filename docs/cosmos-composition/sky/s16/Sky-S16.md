# Sky S16 · What turns with the crate?

Open Sky-S16.html offline. Select In-place turn and follow the black mark. A17 and its opposite trade positions even though the square silhouette looks identical. Select Fresh copy to see the same geometry with new material keys. Click inside either diagram to change the local probe.

## Handoff to Earth

Use Sky-S16.zip. The priority is west → turn, a stationary crate on the existing S15 customs shelf. Only the six A17 faces rotate. Use west → fresh as the matching dry control. Start a new history for every branch. The second experiment west → east changes the whole hall. Contact and rain access must be recomputed against the complete target. A gallery cut is a view operation and sends no physical edit.

The physical folder contains complete sky.physical/1 records for the scenes and two small priming fixtures. Load seed, advance three 20 s ticks, then apply west without advancing. The temporary mask and isolated crate are intentional test geometry. The original address is ochre/04/rack/tier-3/crate-1/top@cargo-4. Probe A is UV (0.55, 0.37) and B is (0.45, 0.63). Compare all 784 cells at tick 3. The 154 wet cells each hold 3 mm. B and every other dry cell hold zero. The wet region has a notch so a flipped axis is easier to diagnose.

| Branch | Expected immediate A / B | Evidence |
|---|---|---|
| seed14 → down → up | 3 / 0 mm | D09 measured, translation |
| seed → west → fresh | 0 / 0 mm | D09 measured, six replacement keys |
| seed → west → turn | 3 / 0 mm | Sky prediction, D09 refused the turn |
| seed → west → east | 3 / 0 mm | Sky prediction, D09 refused the move |
| seed → west → copy | 0 / 0 mm | Proposed replacement amid the full room change |

The two rejected edits kept the source grid, revision and sampled tick intact. The old provider must continue to reject unsupported moves. The new capability should be opt-in. Please return before and after grids, two world coordinates, matched grain views, first contact and exposure after the edit, and one subsequent tick. Repeat with reversed patch order. For east → west, account for retired architecture keys before attempting a round trip. The reverse descriptor is a geometric check only.

## Proposed edit contract

The file edits.json is a sidecar. Nothing in it silently extends D09 APPLY. Each entry names exact source and target revisions, group identity, old and new face keys, supports, bottom-centre anchors in metres, a relative XYZW quaternion, and a history policy. Use these anchors for this edit. The assignments in the original S14 and S15 snapshots refer back to S12.

For preserved groups, transform points by target anchor + R(point − source anchor). Rotate vectors by R alone. Keep each stateKey, substrate, material, role and ordered face basis in local space. A half-turn uses [0,1,0,0] about world Y. Local UV is unchanged. For in-place A17, the world point moves from (109.985, 4.140, 79.091) to (109.915, 4.140, 78.909) m. Reading the previous world coordinate would return B. A reset group has disjoint new keys and no retained history even if it reuses a visual design.

The verifier covers these cargo families, identity and 180° yaw only. It checks 1,488 preserved faces per all-original edit or 1,482 preserved and six fresh on replacement. It checks unchanged shared faces outside the declared groups and leaves architectural creation and retirement to Earth. It verifies the transformed corners, basis and normal against the snapshots, and rejects eleven deliberately corrupted proposals or snapshots. It does not validate general meshes, tilted receivers, resizing, swept collisions, or arbitrary scene edits.

## Reproduce

Use Node 24 and run `node run.mjs` from the unpacked directory. No package installation is needed. The script rebuilds the physical records, edits, audit and viewer from the bundled S14 and S15 modules and the unchanged D09 headless world. For the optional browser check, use Python Playwright and set CHROMIUM_PATH to a Chromium executable before running `python3 browser.py`.

The viewer uses world-oriented lid diagrams with the measured D09 grid. It projects that grid through Sky's proposed poses for the two refused cases. The diagram lines are orientation cues. Earth owns the shader, approval of the proposed capability and the actual rotated history. This run did not modify Earth or invoke its WebGPU renderer.
