# Humanji 09 · The weight of a gesture

Open Humanji-09.html offline. Select Hold and switch between Fixed radius and Conserve volume. Change the mass at the same pose. Drag from Lift to Lower. Compare the same phase at half and double speed.

## Rebuild

Run from this directory using Node 20 or later. No packages or network needed.

    node bake.js
    node hand.cjs
    node test.cjs
    node build.mjs
    node ui-test.cjs

The original Mojulo modules are in vendor under their upstream Apache 2.0 license. Retrieved from https://github.com/zombico/mojulo/tree/main/control/lib with graph/polygonizer and util paths retained. h8.js is the local Humanji 08 prototype. The UI check supplies stand-ins for DOM and drawing calls. Browser performance and accessibility have not been benchmarked.

## What is inherited

bake.js calls figure-vajra.articulate with a 1.65 m reference frame, 361 samples, small backward spine bend, shoulder girdle rotation, right shoulder pitch and elbow flexion. It reads the upper arm ratio from figure-musculature and calls vajra-body.yyStrands for both arm segments. The coloured strands represent the paired geometric paths. The body-specific X is drawn between the shoulder, navel and opposite hip. The pose cache includes the 3D joint positions. hand.cjs extracts right-hand bone samples from the Humanji 08 rest geometry and expresses them in the local wrist frame. The hand moves rigidly. No finger articulation or vessel clearance result carries over.

## Proposed extension to Flow

1. Give each material parcel a persistent ID, stock in kg, rest volume in m³ and density law. Declare whether it is closed, exchanges stock with neighbours, or exchanges with the exterior. In the test the nine parcel IDs are profile indices. No exchange occurs. The ratio of current to original volume also gives the mass ratio under the chosen constant-density assumption.
2. Give each attachment a moving frame from Vajra. At a shared contact the forces acting on the two bodies have opposite signs. Carry a force and moment pair to a parent point by adding the offset cross force. Do not debit force from a material stock. The amber readings are one payload reaction seen from multiple points.
3. For the point mass use work and change in mechanical energy as a separate check. During the support handoff its position is fixed. At the top of the lift the arm can bear a load without doing further mechanical work on that mass.
4. For future fluid transfer, commit equal debits and credits in the same revision. At each closed node set next mass to old mass plus incoming mass minus outgoing mass. Compute volume from mass and the local density law. Test the total for the entire boundary. This last step is a design proposal only.

The analytic spindle is a new simplified component. Its straight span joins a moving shoulder-side anchor to a forearm-side anchor. The nine circular frusta share a profile. Current length is distributed in the same fractions as rest. Their individual volumes are preserved by the square-root radius rule. No assertion is made about enclosed volume of the original double helix, union of overlapping rendered primitives or the whole body.

## Checks and limitations

test.cjs uses 0, 1, 2 and 5 kg at 0.5×, 1× and 2× speed. results.json records maxima in metres, newtons, newton-metres, dimensionless relative volume error and joules. Sample columns are frame, force magnitude, elbow and shoulder moment magnitudes, energy change, spindle length, corrected peak radius and uncorrected fractional drift. Momentum change uses a central-difference acceleration. Work sums mean endpoint forces dotted with displacement. These are consistency checks on an idealized model. They cannot validate biomechanics.

The prescribed movement has no feedback from the load. Joint readings omit limb inertia, limb weight and other contacts. The pelvis is a reporting origin. It does not solve stance. No muscle activation, metabolic, pressure or tissue mechanics model is present. The animation is a projected schematic.

Reference for static moment and force balance: https://openstax.org/books/college-physics-2e/pages/9-section-summary
