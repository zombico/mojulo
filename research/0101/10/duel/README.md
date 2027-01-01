# The Anatomy of Play · Kurotani, one exchange

[Plan](../../../../docs/4.0/0101.md) · [Measured results](results.json) · [Six requests](requests.txt)

**Stop here for this question.** A player with a consistent response delay can read attacks at different speeds, parry and land a counter before the opening closes. They can also do so on the next swing after blocking early or taking one hit. The existing combat controller, two settings and a warning derived from the swing suffice for this scripted exercise. The evidence does not establish human playability or general game generation.

## One moment in the duel

At a swing duration of 0.8 seconds the player misses the first attack. Their health falls from 20 to 10 at frame 26. The next swing starts at frame 50 and the signal arrives at 60. With the chosen settings the stagger ends at 68. Guard goes up at 73. The player parries at 75 and lands the counter at 90. The opponent has 18 health left. The training exchange ends there.

With the original knockdown the same inputs arrive while the player is still down. At 75 the second blow defeats them. The player can have enough health to survive a mistake and still have no opportunity to make another decision.

## What we tested

This is an authored Kurotani training brief. Two boxes start 1.4 m apart. There is no imported level, character artwork or rendered cue. The [adapter](duel.mjs) uses the checkout's live combat controller, starter sword and Fable of Artesia guard from the existing library. The opponent uses its deterministic melee rule. One decision holds for six 60 Hz updates. A run has at most 24 decisions, or 2.4 seconds. The guard lasts for as long as the player holds it, with a 0.1333 s parry window and a 0.6667 s opening after parrying.

The [4.0 concept interpreter](../../../../control/lib/world/concept.js) judges whether a sword hit followed a parry while its opening remained active. The first landed player hit, player knockout or time limit ends the exercise. A normal hit does damage but fails the training objective. The author supplied that definition, the cast, timing model, permitted control inputs and candidate settings. The search selects the warning threshold and recovery settings. No automated inference of the brief is claimed.

| Call | Question | Result |
| --- | --- | --- |
| 1 | Would landing any hit test this skill? | Attacking immediately struck on frame 12 before all three enemy attacks. Idle lost and holding guard timed out. |
| 2 | Can the player wait the same time after first noticing a swing? | The 0.7, 0.9 and 1.1 s swings required different delays of two, three and four decisions. Tested one guard press held for up to two decisions. |
| 3 | Can one warning serve all three? | Search thresholds of 1 through 36 frames of estimated time to contact. The shared band was 16 through 21. Its lower midpoint was 18 frames. |
| 4 | Can a player recover? | Reading the first swing and blocking early both worked. Missing it left the player unable to parry the next blow at all three speeds. |
| 5 | Which available settings suffice? | Of 52 pairs, 14 passed all nine cases. Neither change alone passed. Disable knockdown on this cut and choose the longest successful stagger, 0.70 seconds. |
| 6 | Freeze that choice and change the speed | All nine cases passed at 0.8, 1.0 and 1.2 seconds. These speeds were excluded from selection but explored in development. |

The [search](study.mjs) tests knockdown on and off, with stagger from 0.05 to 1.30 s in 0.05 s increments. Damage, health, reach, response delay and the parry window stay fixed. A successful clean response must finish on the first swing. A recovery must take exactly one initial block or injury and finish on the second swing.

## What the player knows

The warning producer reads current swing phase, duration and the start of the active interval. Once per swing it signals at the first decision boundary within the threshold. This gives **up to** 300 ms of estimated warning. It predicts the start of the attack's active interval. Whether the attack actually connects is decided by the controller. The player receives a pulse and feedback on blocks, injury and parries. The scripted responder waits two decisions after the pulse and guards. It attacks at the next decision following a parry.

Across all 128 predetermined guard or wait patterns through the latest first contact, the best covered four of the six speeds. Those players could still react to a confirmed parry. This tests first-swing counters with a restricted input vocabulary. Other strategies could win a different objective.

| Wait after signal | First swing | After early block | After taking a hit |
| --- | ---: | ---: | ---: |
| 100 ms | 9/31 | 9/31 | 13/31 |
| 200 ms | 31/31 | 31/31 | 31/31 |
| 300 ms | 2/31 | 4/31 | 4/31 |

The extra audit swept nominal swing durations of 42 through 72 frames. These are deterministic cases, not estimates of human success. The decision interval itself is 100 ms. Timing tolerance and the perceptibility of a real warning remain open.

The [audit](check.mjs) compares 684 scripted trials and 279 additional timing cases against the archived 3.3 controller and checks the outcome against observed events. The two runs share the adapter and policies. At the three transfer speeds the parry event also drove the existing VFX bus. Off, sparks and ice emitted different instructions with identical combat traces. This optional feedback occurs after the decision. Removing the advance signal defeats the example responder.

Six local CLI requests cover the measured visit. The simulation budget is per attempt. Search work, development probes and verification are separate. No model inference in play, GPU, game export or resident turns. No global defaults changed.

## Reproduce

From the checkout root with Node 24 and the release Git object available, use a new temporary folder.

```sh
set -eu
d=research/0101/10/duel
work=$(mktemp -d)
git archive 33bfcca60649096c29784ab57d3e294a92470556 control/lib control/package.json | tar xf - -C "$work"
node "$d/visit.mjs" control "$work/visit" < "$d/requests.txt"
node "$d/check.mjs" "$work/control" "$work/visit" > "$work/results.json"
cmp "$d/results.json" "$work/results.json"
```
