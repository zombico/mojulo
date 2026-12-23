# Humanji 10 · Within reach

Open Humanji-10.html in a browser offline. Compare 3 kg with 4 kg, then play 10 kg. Lock the feet at 12 kg and inspect the remaining plans. At 13 kg change the fictional effort limits and repeat.

## Rebuild and check

Run with Node 20+ in this directory. No dependencies or network are needed.

    node bake.js
    node verify.cjs
    node build.js
    node interface.cjs

bake.js uses the original Mojulo modules under vendor from https://github.com/zombico/mojulo/tree/main/control/lib and their Apache 2.0 license. It records three articulated torso settings in rig.json at a 1.65 m reference scale with the frame lowered by 40 mm. The reach solver uses resulting rest segment lengths. Arm and leg inverse kinematics, the case, support, effort bounds and scoring are local to this study. The animation is a schematic projection of 3D points. The paired grip mirrors the active right arm. An idle arm stays at its rest pose.

verify.cjs builds stats.json from 601 samples including endpoints, then writes audit.json with the selected plan and counts under 1,044 input combinations. Its rows use m in kg, travel in metres, and plan encoded as hand count / stance index / lean index / tray shift in cm / duration in s. A null plan ID means no feasible candidate. In that case peak and limit refer to the least overloaded option. Floating infinity for a geometry rejection serializes as null in stats.json. ui.js restores it. interface.cjs uses a stub DOM and canvas to compare every result with the browser code, then exercises playback.

## Mechanical boundaries

Case motion is vertical. Before animation, the adjustable carriage can place its grip line 0, 6, 12 or 18 cm closer to the torso. The case travels from 1.04 to 1.36 m according to h = 10t³ − 15t⁴ + 6t⁵ for normalized time t. Acceleration uses the analytic second derivative divided by duration squared. The weight has no rotation or internal inertia. It is represented as a point at the grip line. Assume full contact at the start and stationary hold at the end. Preparation, load pickup transients and tray friction are outside the model.

The inverse solver intersects two reach spheres using a chosen bend direction. The moment load is the magnitude of the cross product from pivot to wrist with that hand's vertical force. Handles are centred for one hand or ±138 mm for two. Feasibility includes reach, folded elbow bound, a simplified torso distance and front/back balance. Feet are evaluated as a single effective interval formed by averaging the two foot positions and extending from −78 to +125 mm. A nominal body counterweight has a forward offset of 16 mm per lean step. This ignores asymmetric support, friction, lateral balance, limb loads and detailed contacts. Constraints and effort costs are authored and can be changed in solve.js. They are not population data, medical guidance or predictions about real lifting.

Volume preservation applies only to the nine analytic frusta of the right-arm proxy. Torso, limbs and case are not a contact simulation. A selected solution demonstrates a feasible member of the stated family under the sampled tests. Search failure is not proof of physical impossibility.
