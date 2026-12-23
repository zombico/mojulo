# Humanji 13 · Between breaths

Open Humanji-13.html offline. Play at half speed. Pause at release and advance 200 ms. Reveal the two rhythms, then compare posture only, tension only, neither and reversed tension. The release slider changes the event independently of the breath clock. Its preview lands 200 ms later. Reset restores the 6 kg, two-second test. A/B order is randomized.

## Reusable operation

    import {actHold,states} from './breath.mjs'
    const take = actHold({seconds:5},states.Relaxed,{phase:Math.PI,at:2,mass:6,amplitude:1,gain:.75})
    const state = take.sample(2.2)
    const frame = take.clip(2.2/5)

phase is radians at scene start. The internal oscillator has angle phase + πt/2. Its sine gives expansion and cosine gives normalized flow. A half-cycle difference makes the postures coincide at 2 s while velocities differ. The oscillator keeps running after release. No breath animation keys or recovery poses are stored. The cycle is a prescribed input. Load does not alter breathing.

amplitude scales a trunk pitch of −0.032 rad times expansion around the pelvis. The drawing also expands the shirt outline. Planar two-link inverse kinematics solves the reference angles that preserve the original wrist contact for each moving shoulder. The arm model integrates deviations from those reference angles, assuming ideal tracking of the moving reference and ideal cancellation of arm gravity. The omitted accelerating-frame terms, forces on the torso and case collisions limit this to a performance model. The wrist paths are coupled rotary dynamics around that moving equilibrium. The grip is massless after separation. The falling case leaves the frame without an impact model.

gain controls a multiplier 1 + gain × flow on the active part of both joint stiffness and damping. The default .75 is deliberately visible. It is an authored rule, without physiological calibration. Set gain to zero to remove it. Set amplitude to zero to remove visible breathing and moving-shoulder effects. Neither returns the previous constant-resistance experiment. The release flag can keep the case attached. Use the viewer's tested mass range 4–8 kg, gain −.75 to .75, amplitude 0–1.

The inherited actor adapter reserves arms, spine and pelvis. Other numeric channels pass through separately. The viewer draws the solved torso and arms. The actor clip is a normalized one-shot function with 30 Hz key count, sampled at display rate. Groundfall keeps the same two planted feet throughout. The simulated contact test does not solve dynamic balance. No repo or live service was modified.

## Reproduce

    node build.mjs
    node verify.mjs
    node preview.cjs

Node 22+ for build and verification. The optional preview uses @napi-rs/canvas and a stub DOM to exercise the bundled JavaScript, verify equal default release images and differing images 200 ms later, and render /tmp/h13.png. It does not test browser layout.

results.json covers 180 takes over three masses, five event times, six modes and two phases. inPhasePeak uses phase π, oppositePeak uses zero, both in mm. These correspond to inhalation and exhalation respectively at 2 s. Geometry checks sample at 120 Hz. Integration is 960 Hz, with every two-second release checked against 1920 Hz. The maximum vertical disagreement was 0.523 mm. baseline compares the entire uncoupled height trace to the original tension.mjs.

The original Humanji 11 module is vajra.mjs. Humanji 12's tension.mjs is the baseline. legacy.mjs extracts trackAt, smooth, FPS and actClip with a replacement poseAt adapter from https://github.com/zombico/mojulo/tree/main/control/lib/graph/actor. Original tracks.js blob d7a2328cd380c9d428129ee10be2656a27e911f1 and body.js blob 7aac20ade63ba491f1f0a107f7367fe9974d7791. See LICENSE and Mojulo-Fiction.md.
