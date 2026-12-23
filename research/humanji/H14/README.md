# Humanji 14 · One more case

Open Humanji-14.html offline. The three presets select the first case after a break. Press Play case to animate it, or Play run for the full sequence. Select any column in either timeline to compare the same offer. No depletion removes expenditure throughout both runs.

## Operation

    import {run,choose,fresh,rest,motion} from './effort.mjs'
    import work from './work.json' with {type:'json'}
    const rows = run(work,{mass:3,travel:.18,after:3,pause:45})
    const fourth = rows[3]
    const alternative = choose(work,rest(fourth.v,20),{mass:3,travel:.18})
    if (alternative.winner) console.log(motion(alternative.winner,1).j)

v holds available fractions for right grip, elbow, shoulder then left grip, elbow, shoulder. choose receives no repetition number or future schedule. The run function owns time, passes current capacity, commits expenditure only for an accepted pickup and returns a record per offer. The viewer can compare the steady run against a single hypothetical choice with right and left reserves exchanged, holding the right preference fixed. This counterfactual is displayed when the hand selection changes. It does not alter the main timelines.

motion takes a normalized approach from −1 to 0, then a normalized lift from 0 to 1. j contains joints in world metres, +Y forward and Z up. gf is the underlying Groundfall rehearsal in mm, already translated. Use j for the final arm pose. Each take starts in its own stagger. No inter-take walking, return or lowering is solved. A receiver takes the case at the top. The held image at the end is a review frame. Actors have four seconds between pickups and any additional pause. No viewer time is spent waiting through the added break.

## Conditioning

Humanji 11 supplied Vajra, the Groundfall stance checks, segment weights, effort scoring and reach limits. vajra.mjs expands its exports. Left solo is a sagittal mirror of the original right solo arm on the same symmetric torso. Both grips share equally. Left solo costs an extra .038. Paired grips use the higher of the two local demand ratios in each category. Humanji 13’s breathing response is switched off for this comparison.

For each active part, the loss is its rate times the integral of squared demand relative to fresh capacity. Rates are .21, .28, .18 per second for grip, elbow and shoulder. work.json stores the unit-mass integrals including rates. They scale with mass squared. We compare peak demand with projected end capacity before the pickup, conservatively assuming that capacity throughout. The least-cost passing plan wins. A failed pickup spends nothing. Idle capacity returns toward 1 exponentially with time constants 22, 38 and 48 seconds. The idle arm recovers during a solo lift. All parts recover during the remaining interval. Ground balance is evaluated separately. No extra fatigue cost is assigned to the legs, tray or case handoff.

The coefficients are deliberately illustrative, with no physiological calibration. Availability is a fictional capacity score. Neither energy conservation nor human lifting safety is inferred. The conclusions concern one deterministic controller. All characters are fictional.

## Reproduce

    node bake.mjs
    node verify.mjs
    node build.mjs
    node preview.cjs

Node 22+ for the first three commands. Optional preview uses @napi-rs/canvas and a stub DOM for preset checks, animation and snapshots under /tmp. No browser layout test. Standalone HTML needs no dependencies.

The sweep compares 90 pairs of 14-offer runs. Mass varies from 2 to 9 kg by .5, with two tray settings and three hand permissions. The sweep places a 45 s break after offer three. Two illustrative presets place it later. results.json stores sweep totals and the six preset histories. The finer run doubles the expenditure integration intervals from 600 to 1200 while retaining the same 601-point peak checks. The no-depletion control checks against Humanji 11. Geometry tests cover selected motions at 30 Hz. The swapped-reserve sweep counts changed hand choices in the steady histories.

Original sources from Mojulo under the included license. No repository changes.
