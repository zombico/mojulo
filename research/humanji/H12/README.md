# Humanji 12 · After the weight

Open Humanji-12.html offline. Play all four together. Enter guesses, then reveal. Shuffle for a new order. No readings leave the page. The controls let you remove the event or remove all differences in tension. Press Play after changing the controls.

## What survives from the Mojulo actor

I examined the current main-branch implementation of the earlier actor design at https://github.com/zombico/mojulo/tree/main/control/lib/graph/actor. I did not establish an exact historical 3.3 tag.

| Existing responsibility | Treatment in this study |
| --- | --- |
| scene.js and role.js hold timing, marks and role | The scene controls release time. Role labels never enter the physical solver. |
| style.js sets gesture scale, anticipation, hold and follow-through | Leave those available to intentional performance. The experiment conditions shoulder and elbow directly. No style-to-tension lookup. |
| body.js actBody prepares gesture strokes on a clock and resolves competing uses of the arms | Reserve both arms during the hold. Report competing arm channels as suppressed. A release event supplies the external change. |
| body.js poseAt and tracks.js sample paths, idle and walking | Preserve numeric tracks and idle on independent channels. Return solved world joints separately. The viewer holds head and torso fixed. |
| body.js actClip wraps a take as a normalized one-shot function | Retain the wrapper and 30 Hz key count. Sample continuous time from integrated angles. |
| readings.js and actor dailies separate readings from human judgment | Measure height, timing and settling. Let a viewer decide what the motion means. |

legacy.mjs includes original trackAt, smooth, FPS and actClip with a replacement poseAt adapter. Source blob IDs are d7a2328cd380c9d428129ee10be2656a27e911f1 (tracks.js) and 7aac20ade63ba491f1f0a107f7367fe9974d7791 (body.js). The attached license covers the original Mojulo sources. vajra.mjs is the standalone Humanji 11 decision module.

This replaces keyed arm recovery for one task. It does not replace dialogue, facial action, intentional gestures, blocking or walking. No live repository or MCP was modified. The bridge produces world joints and independent numeric channels. A hero rig expecting local pose words still needs retargeting. Do not apply a second root translation or superimpose a moving spine without solving the shoulders again.

## Reuse

    import {actHold} from './tension.mjs'
    const scene = {seconds:3.2,tracks:{'head.pitch':[{t:0,v:0},{t:1,v:8}]}}
    const take = actHold(scene,[.94,.035],{mass:6,at:.6})
    const frame = take.sample(.8)
    const same = take.clip(.8 / take.seconds)

The two continuous inputs set effective joint resistance from 0 to 1. The four names in states supply authored examples. Runtime output is independent of the labels. The clip is baked from the event schedule. Changing an event requires a fresh solve. World joints use mm, +Y forward and Z up. Groundfall contacts are inherited from a stationary two-foot hold. Translation and landing events stay zero. The case falls away from a massless rigid handle. The scene stops before any impact is modeled.

## Dynamics and limits

Humanji 11 supplies the common final pose for the 6 kg fixed-feet, locked-tray lift. The 4 and 8 kg tests keep this same geometry. Each mirrored arm has two uniform links and a point hand. Lateral offsets stay fixed. Upper arm, forearm and hand mass proxies are 1.68, 0.96 and 0.36 kg. Arm gravity is ideally compensated. Before release, the lifting force and case load cancel. Thereafter the old upward effort persists for 85 ms and decays with a 55 ms time constant shared by every take. These are invented settings.

The equations use coupled planar inertia, velocity terms, the transpose of the wrist Jacobian applied to vertical effort, and spring and damping torques around the shared hold. Shoulder stiffness is 12 + 106s and elbow stiffness is 4 + 58e in N m/rad. Damping is 1.22 + 9s and 0.23 + 2.6e in N m s/rad. The tension proxy combines stiffness and damping. No individual muscle recruitment, actual fatigue, reflex physiology, balance response or emotion is inferred. The 960 Hz semi-implicit integrator interpolates angles for display.

## Rebuild and checks

    node build.mjs
    node verify.mjs
    node preview.cjs

Node 22+ is sufficient for the first two. The last command uses @napi-rs/canvas and a stub DOM to exercise the bundled script, compare initial and control images, and save two local previews under /tmp. It does not test browser layout. results.json includes 12 runs. Doubling integration frequency changed sampled vertical wrist positions by at most 0.56 mm. The recorded settled time is the first point after the last excursion beyond ±5 mm within the clip. A shifted-event check repeats the default relaxed take with release delayed by half a second.

The unanswered experimental question is whether independent viewers consistently recognize the intended dispositions. The four choices are interpretations of the settings. A larger blind study should randomize labels and take order, include an uncertain option and report confusions on held-out masses.
