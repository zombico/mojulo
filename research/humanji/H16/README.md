# Humanji 16 · The exception

Open Humanji-16.html offline. Case 9 is the first amber ribbed case. Play the two approaches and compare when Iva commits to the full lift. Case 12 can be a lighter lookalike. Select 13 and toggle the misleading case. Only case 12 changes in the underlying sequence. Compare the next pull count and starting guess. Case 18 shows the effect of the fixed memory window. The case selector, totals and summaries show the recorded run, including later outcomes. The learner is evaluated online before each observation.

## Reuse

    import {empty,predict,learn,trial} from './practice.mjs'
    import work from './work.json' with {type:'json'}
    const memory = empty()
    const cue = {shell:'Ribbed',colour:'Blue'}
    const choice = predict(memory,cue)
    const result = trial(work,6,choice.prior)
    learn(memory,cue,result.estimate)

Keep memory as plain JSON between encounters. The environment passes mass to the physical plant. The predictor sees only a pair of supplied categories and past measurements. No pixels are classified. A case identifier, trial index and the sequence rule are never predictor inputs. Work and force parameters use fictional constraints. This implementation is designed for the included 2 and 6 kg cases. There is no general guarantee for unfamiliar masses.

## How decisions form

Three predictors average recent measured masses for the shell, the colour, or all cases. Each bucket keeps four successful measurements. Before updating a bucket the learner scores each predictor's mean from the preceding observations against the new mass. The score is mean absolute error over its last 12 predictions, starting from a 2 kg guess. Among predictors with at least two examples for this case, choose the lowest error. Ties favor all cases, then shell. The fallback uses all cases. The opening plan uses the selected mean minus 0.95 standard deviations, with a 0.8 kg reduction on a single example, clipped to 2–7 kg. This authored caution rule affects the opening pull. Learning changes the evidence it receives. The return to a confident guess after four matching cases follows from the four-item limit.

The effort planner, local capacity checks, rigid-handle physics and planted Groundfall stance descend from Humanji 11, 14 and 15. Each case starts with fresh reserves to isolate practice. The initial pull starts at 110% of planned weight. A stall raises a lower bound. The controller increases the next guess to 116% of that bound. A positive displacement ends testing and supplies the mass estimate via constant acceleration. Every case needs at least one confirmation. No actor in this comparison is allowed to skip sensing entirely.

To handle surprising light cases, this version ends a pull after 100 ms or the first 240 Hz observation at or above 2 mm. Continued rise under momentum counts toward test excursion. The 250 ms unloading period lets the case return to rest. A 5 mm threshold provides a common measure of excess motion, without any safety interpretation. The model has perfect knowledge of applied force and exact displacement. Simulated preparation time is the interval from reach onset to full lift, including any regrip. It is independent of viewer playback speed.

## Evidence and limitations

The default sequence has 18 objects. Ribbed shells carry 6 kg and smooth shells 2 kg except for case 12. In the colour variant amber usually means 6 kg. The mixed schedule deliberately breaks reliable associations. The controls use a constant 2 kg opening, a constant 6 kg opening, or the same caution rule on uncategorized measurements. All arms get feedback and can replan. These are designed sequences and deterministic results, not population estimates. A strong opening is faster in this small world and moves light objects farther. The practiced approach makes a different tradeoff.

The same first 11 histories and same case-12 prediction and first force were verified with and without the exception. On the default run the case-13 count goes from one to three because of the previous observation. Unreliable cues make the learned selector slightly worse than uncategorized memory on the mixed run. No claim is made that cues always help.

## Reproduce

    node bake.mjs
    node verify.mjs
    node build.mjs
    node preview.cjs

Node 22+ suffices for the first three commands. Optional preview uses @napi-rs/canvas with a stub DOM and outputs /tmp/h16.png. Browser layout is untested. The HTML needs no external packages. results.json contains 360 recorded trials across five schedules and four approaches, including forecasts and updates. Verification covers contact, bone lengths, return to the tray, estimated mass, completed lifts and the paired exception test. The original Mojulo modules retain their license. See Mojulo-Fiction.md.
