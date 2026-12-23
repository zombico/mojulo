# Humanji 11 · Where the weight falls

Open Humanji-11.html offline. Try the four presets in order. Each compares the old decision with the revised decision under identical conditions. The old motion is a counterfactual even when it crosses the support edge.

## Reuse

    import {decide} from './vajra.mjs'
    const take = decide(12,{room:1,travel:0,both:true,scale:1})

Kilograms from 1 to 15. Room index 0/1/2 caps advance at 0/52/104 mm. Travel is the permitted tray adjustment in metres (0 or .18). Scale is the fictional arm budget multiplier (.75, 1, 1.25). Previous, selected and closest records provide the plan ID, hand count / stance / lean / tray cm / duration seconds, minimum signed margin in mm, time in seconds from lift onset and violated limits. No selection yields an empty frame list. Reconsideration is deterministic ranking over 216 candidates.

Frames are at 30 Hz, indices 45 through lift completion, inclusive. Read target and caseMM as world positions in mm (+Y forward, Z up). Apply gameplay.delta in metres once only if driving an actor, subtract gameplay.forward * 1000 from target Y when attaching locally. Landed is an array of side events. Stop on the final hold. Never loop a loaded take into the unloaded return.

## Groundfall scope

The original Groundfall-kit solver in vendor/graph/versus receives a 240-frame local rest rehearsal per stance and lean. Resolve available distance once before planting. Reject a shortened approach and rerank. Each candidate starts with its own prearranged stagger. Groundfall moves the feet equally and fits the legs. Frames 75–90 add the reach, then both toes stay planted while the arms take the case. The renderer and exported function share perform(). The full 240-frame route is a separate unloaded contact rehearsal. Mild slopes are checked for footwork only. Flat ground is assumed for all loaded choices. No mid-stride replanning, moving ground, dynamic gait balance or common starting stance.

The original versus-balance centreOfMass and SEGMENT_MASS read sagittal landmarks. The idle arm remains at rest. The hand and fist coincide with the wrist. The projected support proxy retains Humanji 10's 125 mm toe extension and 78 mm rear extension about the mean ankle. Actual rendered toe anchors use Groundfall's 135 mm ankle-to-toe length at 45 mm rise. Only segment weight distribution changes the lift test. The model ignores lateral tipping, friction, arm inertia, grasp transients and collisions. Invented creative constraints cannot establish safe lifting limits.

## Reproduce with Node 22+ from this directory

    node bake.js
    node check.js
    node verify.js
    node build.js
    node integration.mjs
    node interface.cjs

The original Mojulo articulation sources under vendor/graph/polygonizer come from https://github.com/zombico/mojulo/tree/main/control/lib with the included license. Groundfall and versus sources came from Groundfall-kit.zip. kernel.js bundles the original functions for offline use. old.json and baseline.json are frozen Humanji 10 measurements. Verify checks the old counts and IDs before comparing 601 samples against 61. The three different selections are recorded in aggregate in audit.json. checks.json tracks 108 contact loops across nine configurations, four caps and three slopes. interface.cjs runs the bundled script against a stub DOM. Optional preview.cjs needs @napi-rs/canvas and produces /tmp/h11.png. The fictional-world rule applies throughout.
