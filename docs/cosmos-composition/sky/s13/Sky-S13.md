# Sky S13 · One crate, two histories

Open Sky-S13.html in a WebGL2 browser. Start on Removed and select Moved and Replaced in turn. The two floor cases have identical corner positions and different object keys. The active sample appears as a yellow point. Inspect crate brings the camera closer. Walk inside faces the warehouse from the quay. Hold W to cross. Click the small floor plan to try a new placement and Reset landing to recover the exact Earth fixture.

## What the marker proves

The original crate has a test value A17 at UV (0.55, 0.37) on its top face. The viewer indexes that sample by stateKey in the intact model. It looks up each face in the selected revision and reconstructs the marker in world coordinates. The replacement has no entry. The test suite corrupts the original top key deliberately and checks that the point disappears. This demonstrates address continuity for one test value. Earth owns wetting and drying.

Each choice is an independent snapshot. The two floor cases and roof restoration branch from the Removed checkpoint. Restoration reuses the baseline roof keys. The history in Trace is a log of selections and destinations, not elapsed simulation time. Inspection cameras and area colours do not mutate the active physical model.

## Surface allocation

The crate envelope occupies 0.70 × 0.70 m. On transfer to the floor it frees 0.49 m² of rack and consumes 0.49 m² of floor. The 12 m² route stays reserved. Capacity is reported separately for each surface. A free shelf area cannot serve as walking space. The 0.30 m radius walker collides with a floor crate. Transfer is instantaneous. The placement check covers the ground footprint, wall limits, fixture reservations, the central passage and the current walker. It does not solve lifting, stability or path planning.

The physical export is scoped to the east packing house and its two exterior control strips. The harbour remains walkable context. Sky-S13-Audit.json contains the comparison against Intact, tracked sample coordinates and the 10 cm placement sweep. It distinguishes dormant roof surfaces from retired crate faces. The comparison assumes the rigid translations and unchanged shape of this experiment. For a general editor, handle rotation, resize and topological changes explicitly.

## Replay and handoff

Run node verify.mjs under Node 24 to check all five active JSON strings against the archived S12 fixtures, exercise sample transfer and test the placement grid. Run python compile.py to rebuild physical.mjs and Sky-S13.html after changes. The browser test uses Python Playwright and CHROMIUM_PATH, defaulting to /tmp/chromium. Run python check.py. The bundled Three.js modules have local imports and an MIT license.

Use scenario('Moved', [111.2, 3.412, 79.5]) from physical.mjs. The model property is the sky.physical/1 snapshot. The trace property holds the comparison to Intact. Coordinates are in Sky metres, Y up. The standard landing is the original S12 destination. Custom landings are independent variants. The physical JSON button exports the active geometry. Trace exports the selection and sample diagnostics.
