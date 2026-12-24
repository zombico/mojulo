# Game Payload 01 • Keep the opening

An original controller exercise for Mojulo. A hook is coming. Can I change position and still answer it? The player can solve the problem through target lock or manual orientation. A parry leaves the attacker staggered. A clean miss avoids contact but earns no parry stagger. This distinction could support a room where the player needs time to operate a winch. The winch is a design proposal.

## What to give the model

> Invent a situation in which moving to safety and keeping an opportunity compete. Name what the player knows before committing. Give two physically distinct ways to keep the opportunity. Predict one change that removes it and one that should preserve it. Leave distances and timings for the world to measure. Return an input policy, a world consequence, and the smallest replay that could prove you wrong.

Keep this brief separate from the worked solution for a fresh trial. The model owns the fiction, reason to act, meaningful alternatives and proposed causal explanation. The launcher should query available actions, body limits, threats and sensory evidence, run paired inputs, and return the first divergence. Keep the model out of the frame loop. Store a successful design as its intent, operating conditions, executable witnesses and counterexample. A creator decides whether the outcome is desirable. No scalar success score establishes that.

## Controller contract

Treat left-stick motion as relative to the camera. The right stick rotates the view. Body facing, camera orientation and bearing to the target are independent. Lock can turn the body toward the target. Guard tests the frontal half-space at contact. The headless world can evaluate this without pixels. A later camera pass must still verify that the cue and threat are visible early enough to act. Export timestamped poses, threat arc, cue, input, impact and recovery from one world clock. A depiction that hides the cue changes play.

The source audit covered all 14 pole definitions. Galaxy Boy and Jumping Giuseppe constrain horizontal position to a lane. Mojulo Fighter adds automatic facing on its lane. Keep those in separate studies. First-person, overhead, runner and isometric controls also deserve their own tests. A camera label alone cannot establish a common action vocabulary.

## A playable decision in the action lab

At 60 Hz, a stationary sparring partner 1.2 m ahead starts a sweeping hook at frame 0. Optionally toggle lock on frame 1. Rotate the view for 18 frames, then pulse the left stick right from frame 18. Hold guard from frame 38. Search even pulse lengths 2 through 16 in increasing order with zero camera turn. Retain the first pair where free movement takes a hit and locked movement parries. The search varies a probe input, leaving the rail intact.

| Rail | First sampled pulse | Unlocked with −22.5° view turn | Unlocked with +90° | Rotated checks |
| --- | ---: | --- | --- | ---: |
| Ebon Spirits | 8 frames | parry | hit | 8/8 |
| Fable of Artesia | 6 | parry | whiff | 8/8 |
| Fallen Angel | 4 | parry | whiff | 8/8 |
| Vigilante Justice | 6 | parry | whiff | 8/8 |
| Mech Battle Kai | none | untested | untested | — |

In Fallen Angel the hero is 0.233 m to the side in both runs at frame 40. Unlocked facing is +90°, target bearing −11°. Lock turns the body to −11°. In all four matches removing the movement pulse made both branches parry. Rotating the entire setup by 0.73 and 2.1 radians and guarding on frame 36 or 38 preserved the paired results in both lock states. These are deterministic regression checks. The camera sweep changes the world direction of the same stick command, so it need not preserve position.

The first hypothesis failed. Retreating after a +90° turn never produced a free whiff paired with a locked parry in this search. A hook out of range cannot be parried just by turning around. The revised target was a hit versus a parry. Preserve that failed search. The mech also resisted the revised target. Its next commission should probe boost reserve versus intercept bearing using its own threats. The lab's generic guard may be absent from an actual mech game.

## Reproduction and limits

Run with Node 24 in the unpacked directory against a local checkout of zombico/mojulo at 1223-consolidated. The scripts use only the two checked files below. They can also run beside those files. No rendering or third-party package is required.

```sh
repo=/path/to/mojulo
for f in cards.js kernel.js; do
  git -C "$repo" show "1223-consolidated:control/lib/graph/gameworld/feel/$f" > "$f"
done
sha256sum -c hashes.txt
node escape.mjs
node payload.mjs
```

plays.json contains the 180 fixed probes (five cards, three view turns, two lock states, six guard times). designs.json records the unsuccessful search. facing.json contains successful pairs, controls and rotated checks. angles.json contains nine camera turns per matched card. For the fixed probes a guard on frame 50 is effectively no response. Positions are in metres and angles in radians.

Source landmarks in control/lib/graph include gameworld/feel/cards.js poleCard and POLES, gameworld/feel/kernel.js stickOf, sparThink, strike and the lock turn, worlds/controllable/rules-platform.js camera-relative motion, and gameworld/feel/lower.js for what survives export. The lab accepts one movement vector plus buttons. The experiment supplies a synthetic yaw adapter with a maximum of 5 degrees per frame and no pitch, auto-recentering or camera collision. Body stride and strike velocity are fixtures. All trials use the action lab, without the shipping controller, live GPU, actual game rooms, human playtesting or independent model sessions. The experiment establishes a replayable mechanism. It does not establish human difficulty, game quality or model creativity gains.

## Next test

Freeze the short commission above and hide the solution. Compare a model with a list of moves against one receiving only observable consequences and a replay budget. On a withheld body, ask each for two distinguishable viable responses and a failure case. Check whether the player can identify the cue, whether both solutions work across small changes, and whether the designer invented a new reason to choose between them. Track simulator calls separately from creative judgment.
