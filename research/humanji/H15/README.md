# Humanji 15 · Heavier than it looks

Open Humanji-15.html offline. The default case weighs 6 kg and the shared prior is 2 kg. Play at half speed and inspect each pull. Replay with learned weight resets physical reserves and uses the measured mass for both controllers. Try the right-hand constraint, 9 kg and 12 kg. The experiment covers equal or heavier loads. It does not implement an overestimate response.

## Operation

    import {plant,rehearse,observe,articulateCase} from './sense.mjs'
    import work from './work.json' with {type:'json'}
    const take = rehearse(work,plant(6),{prior:2,feedback:true})
    const frame = observe(take,2)
    const {j,gf} = articulateCase(frame)

The physical plant alone gets the hidden kg value. Its closure accepts total upward force in newtons and returns height above the tray in metres after a 1/240 second interval. Its exact constant-acceleration step clamps negative height and downward velocity at contact. Each recorded frame holds the pre-step position and commanded force. The viewer knows the scenario and summarizes the full run. The controller only uses the displacement during a test and its own force. Use a new plant per take.

Each 100 ms pull requests 110% of the current working guess times gravity. A stationary case implies m ≥ F/g under this model. The next trial guess is 1.16 times that lower bound. If necessary the controller searches downward for the highest planned load still passing the Humanji 14 test. The controller can stop at its limit without knowing the mass. A positive displacement d from rest gives m = F / (g + 2d / t²). The pull is released for 150 ms to let the case settle. No adhesion, friction, sensor noise, lag in commanded force or handle flex is modeled. This is an ideal active sensing experiment, not calibrated human proprioception.

The no-feedback control makes the same first pull, ignores the displacement and executes its original force program. The adaptive take runs the same planner with its new estimate. The lift uses mean acceleration over each interval of a smooth 320 mm trajectory. Actual movement always comes from the plant. Hold is a command, so use final height to classify success. Tests are discrete and the case is supported during a change of grip. This does not simulate a midair transfer.

The controller restricts Humanji 14 to the same upright, planted, fixed-tray situation in both takes. It uses the ordered grip, elbow and shoulder capacities per arm. Pulls are charged using initial geometry and applied force. Only the 150 ms unload and inactive hand during a pull are credited with recovery between tests. No recovery bonus is added for reconsideration or grip change. A full lift is charged at planned effort even if the original plan stalls. The moving elbow swivel is a visual response to effort. It does not feed back into the cost calculation. Torso breath and dynamic balance are out of scope.

j gives solved world joints in metres with Z up, +Y forward. gf carries the unmodified stationary Groundfall contact record. No additional root travel is required. Reconstructed arm angles are driven by measured height, grip and effort. The animation uses scripted reaching and regripping transitions. Decisions about whether and when to switch come from the capacity planner.

## Rebuild

    node bake.mjs
    node verify.mjs
    node build.mjs
    node preview.cjs

The first three use Node 22+ only. Optional preview uses @napi-rs/canvas and a stub DOM for the bundled interface and a local snapshot under /tmp. Browser layout was not tested. The standalone viewer has no external dependencies.

results.json contains 42 scenarios, 2 through 12 kg in half-kilogram steps under two hand permissions. Every successful adaptive case is repeated from its measured estimate. Tests check common starting evidence, equal 2 kg trajectories, indistinguishable 10 and 12 kg histories, supported mass bounds, estimation error, target height, loaded grip contacts, bone lengths and stationary feet. The 77,540 sampled frames include the controls and successful replays.

Based on the earlier Humanji modules with original Mojulo sources under the included LICENSE. All characters and effort settings are fictional. No live repository edits.
