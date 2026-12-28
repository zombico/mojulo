# What can the player learn in time?

**1228a authoring study · 28 December 2026**
Start with the change a player should be able to bring about. Compare two nearby actions in a playable world. Keep the reason the difference matters. Leave room for a better choice than the two you tried.

This is a candidate addition to [the existing keeper study](../README.md). It uses the real 1228a patrol, the native [Tandem world](../../../world/tandem.md) and, optionally, the separate Infinite Gauntlet 01 submissions. It adds no service, model call, package dependency, mandatory Visit field or new runtime format.

## A new commission

> I want to read the keeper’s movements and choose when to cross in darkness.

**For the next creator.** Keep the creator’s original words (SK1). Write down one reason that doing something differently could change the outcome. Identify what must stay fixed. Try both actions under the same conditions, then vary a condition likely to make the choice disappear. Look for an unanticipated alternative before you narrow the design. A complete history of the development session is unnecessary.

### What to keep where

| Place | Responsibility in this study |
|---|---|
| World Seed | The chosen relationship and starting conditions. A cord extinguishes the lamp. The courier must physically complete a clear crossing while the lamp remains dark. The keeper keeps an inspection already begun. |
| Optional Catapult | One question that directs a successor’s attention. Can a newcomer tell when the keeper has finished checking the wick? The game loads without this text. |
| Independent checks | Compare nearby departures, edits, blocked routes and resumed play. Retain observations outside the seed. The public author view shows the two worked examples. The wider sweep stays outside the page. |
| Visit or native checkpoint | Continue an actual moment, including a half-finished crossing and the current inspection. A seed alone cannot recover this moment. |

The intervention in [Ω 10](../OMEGA-10.md) gives a reason to re-evaluate examples after a revision. An old expected tick can reject an authorized change. A test of one lamp can miss a problem with another.

### What the Cube changes

The six facets are questions about the same proposal. Reality asks what the street actually shows. Space asks if this body can clear the lane. Power asks what pulling the cord does and costs. Soul asks whose duty persists and whose trust matters. Mind asks what the keeper can observe and has committed to. Time asks when the player can still use an observation. Use a question only where it could change a decision.

In the conceptual register, **Chibaku Tensei** gathers the relevant constraints around the request. **Manufactured Ignorance** preserves useful unresolved choices. Here the candidate bodies and the timing question are enough to launch a comparison. The courier’s employer can remain open. The **Catapult** gives the successor a starting question when useful. **Resonance** is a prediction about what several relationships will permit together. The World Seed fixes the few choices needed to generate that possibility. The World Tree and Benevolent Shrine describe the intended progression from those choices to the inhabited, visible scene. The actual execution here uses the existing village, patrol, projection and native world modules. We did not run an autonomous natural-language planner or all of those conceptual operations as separate programs.

Three claims require different evidence.

1. **Anticipated.** The creator proposes a distinction worth making. For this run, a quick departure should expose the walker while waiting for the keeper's turn should work.
2. **Manifested.** The running world permits both interventions, calculated outcomes differ as intended, and the protected conditions survive. Test reachability separately from the reaction.
3. **Experienced.** A new player recognizes the cue and uses it in time. Automated controls and a visible turn leave that claim open.

## Run from the repository root

Use Node 24. The local gate runs the existing keeper checks and the new authoring checks. The same pair runs in the broader 4.0 replay.

```sh
node docs/4.0/check.mjs --gauntlet
node research/1228a/gauntlet/verify.mjs measurements.json
python3 -B research/1228a/gauntlet/build.py out Slate
python3 -B research/1228a/gauntlet/build.py cedar Cedar
```

Open the HTML in a modern browser. Start the watch, let the keeper light the inn, and choose when to pull. Press Space or use the gold button. Pulling spends the cord and starts one continuous crossing. Try changing the inspection in the lower panel before the flame catches, then after. **Save visit** downloads an offline continuation. Reopen it and resume. Ink view draws the same state on a lighter canvas. A slower device may take longer than the nominal simulation time.

To create only the decisions and a native world, run the first command in a fresh directory. The game build above also emits those files. Run the following from the repository root.

```sh
node research/1228a/gauntlet/author.mjs work Slate
node world/cli.mjs work/save create work/tandem.json
for n in 1 2 3 4 5 6 7; do node world/cli.mjs work/save wait; done
node world/cli.mjs work/save inspect
```

At turn 7 the history should include a joint installation by Ren and Iva. The output includes a native definition in tandem.json, a compact crossing seed in seed.json, an optional catapult.txt, and observations in decisions.json. The crossing seed is specific to this exercise. Only tandem.json is a native world definition.

### Which inputs matter?

The author supplies both interpretations and the candidate changes. [compose](resonance.mjs) compares observed pairs within a proposal count. A missing comparison is unavailable. A different observed pair contradicts the prediction. A matching pair still has to pass its separate invariant. The chooser returns a seed only when exactly one proposal works in a fully examined list. A tie, insufficient allowance or no viable proposal leaves the decision open. This allowance counts proposals, independent of runtime gas and model tokens.

[The author](author.mjs) measures each body once per inspection length and reuses those observations for a change of intention alone. Lengthening inspections triggers fresh measurements. There is no cross-project cache. A creator who revises geometry, behavior or the probe itself should rebuild. An edited Visit keeps the keeper’s current commitment.

| Body over 3 m | Pull 0.3 s after ignition | Pull 0.3 s after a 30° turn |
|---|---|---|
| Runner · 40 ticks | Safe | Safe |
| Walker · 180 ticks | Exposed | Safe |
| Laden · 360 ticks | Exposed | Exposed |

The same comparisons in Slate and Cedar select the walker. Change only the intention to permit both departures and the same evidence selects the runner. The two villages share the patrol. They provide two environments for this controller.

The turn is measured from body orientation relative to ignition. Thirty degrees and 18 ticks of reaction time are design probes. No human response time was measured. The live [crossing](crossing.mjs) uses a clear segment, distance from the keeper (0.36 m threshold), and the inn lamp at each tick. A relight on the final tick counts as exposure. It never reads a hidden mode, winning tick, or result table. Other light sources, free movement, player visibility to the keeper and general detection physics are outside this commission.

The wider sweep tries 379 departures from tick 222 through 600, at two inspection lengths in each village. It finds **two** safe spans within this range.

| Inspection at ignition | 30° cue | First safe departure range | Later safe range |
|---|---:|---:|---:|
| 0.6 s | 266 | 258–382 | 532–561 |
| 1.2 s | 302 | 294–418 | 568–597 |

The first opportunity lasts another 116 ticks after the chosen cue. Doubling the delay at 221 shifts the first opportunity by 36 ticks. Doing so at 222 preserves the inspection in progress. A missing cord and an obstructed route are separate controls. The late opportunity survived because the play code evaluates the crossing itself.

In [Tandem](tandem.mjs), initial trust is the paired intervention and total freight is the choice of seed. At 30 kg the job finishes solo in both runs. At 101 kg both are unfinished by turn 10. At 80 kg the change from −1 to 0 enables a joint installation. Putting Ren on watch closes it. The study imports a checkpoint at turn 6 and compares it with uninterrupted execution through turn 10. These results depend on the template's existing abilities, costs and duty rules.

## Transfer to Before Nightfall

With the Infinite Gauntlet 01 evidence archive unpacked in a trusted directory named night, or the supplied subset of those originals, run the following.

```sh
node research/1228a/gauntlet/procession.mjs night procession.json
python3 -B research/1228a/gauntlet/footstep.py night lab
```

[The comparison](procession.mjs) verifies the original Alder, Iris and Lily module digests. It tries the original starting tile and every adjacent one reachable by a move, at time zero. For Iris it also tries the earlier investigator's landing rule, in memory. It determines which pairs are reachable using movement and matching location, stand, previous choice and offering state, independently of the father's decision. It separately checks each reachable listening transition against actual displacement. It uses the submitted state keys and tests for both winning destinations and a loss. Counts describe enumerated transitions, independent of player frequency.

| Iris variant | First listening beat, comparable sides | False signals / listening transitions |
|---|---:|---:|
| Original | 0 of 2 | 144 / 2,010 |
| Require landing only | 0 of 2 | 0 / 2,010 |
| Start at (6, 4) instead of (6, 5) | 2 of 2 | 156 / 2,142 |
| Both | 2 of 2 | 0 / 2,142 |

The start edit changes the reachable states, hence the different denominators. All four preserve a loss and a win at each destination. Exactly one of ten Iris proposals passes all the stated checks. For Lily two starts qualify. For Alder all five qualify, including the original. Retain artistic discretion where the evidence leaves a tie.

Open The-Disputed-Footstep.html. Choose **Go to the cliff**, press Up, undo, then wait. Neither input moves the body. **Fix footfalls** removes the false signal. **Move start** makes the first-beat controls usable. **Both changes** does both. At the nearer start, waiting, moving left and moving up ends on the same tile and beat as moving left, moving up and waiting. Only the first path should turn the father.

### How late can a first-time player act?

Infinite Gauntlet 02 used nine more implementations of the same procession seed. Its 18 first-walk, side-specific comparisons dropped from 15 available to nine after one opening wait. All nine games rejected blocked signals. Eight disagreed with none of the author's road checks. In the ninth, a real landing on an unmarked square counted. Verify the destination as well as the movement. The observer question missed the study's criterion for adoption. The optional question remains useful where the intended experience depends on hesitation.

[The first-visit test](first-visit.mjs) holds the corrected Iris game fixed and moves only its starting position. It asks separately which roads allow learning by comparing a landing with a wait, and how long a player who stands still through the drop can hesitate before attempting a rescue.

| Start | Testable roads from the outset | After waiting one turn first | Extra waits after the stand drops, preserving either rescue |
|---|---:|---:|---:|
| Original (6, 5) | 0 of 2 | 0 of 2 | 2 |
| One tile nearer (6, 4) | 2 of 2 | 0 of 2 | 1 |
| At the fork (6, 3) | 2 of 2 | 2 of 2 | 0 |

These columns describe separate histories starting in the same world. A comparison needs two replays. Starting near the fork places the player farther from the hut. From each start, we searched all continuations from the last successful wait and from one wait later, comparing full serialized states. Both destinations remain attainable at the last chance. Neither can be reached one turn later. Zero means the player can leave immediately after the drop and still save either ending.

Give the authoring tool two conditions and the recommendation changes. Protect the immediate first comparison and one extra wait after the drop, and it selects (6, 4). Protect a first comparison after one opening wait and an immediate rescue, and it selects (6, 3). Protect an extra wait at both moments and it reports the brief unmet among these three starts. Reconsider a constraint or propose another world before building. Keep the artist's choice about which discovery to protect.

Try **How long can I watch and still act?** in The-Disputed-Footstep.html. Use **Last chance**, **One turn later** and **See a rescue**. Undo steps back through the actual rescue. All three starts use the same completed-landing rule, road map, listening beats, drop on turn six and ending on turn twenty.

### Optional browser checks

Use Python Playwright with Chromium, setting CHROMIUM if needed. CHECK_WEBGL adds actual WebGL view switching. The tests drive the controls and reopen two generations of saved crossings in fresh browser processes.

```sh
CHECK_WEBGL=1 python3 -B research/1228a/gauntlet/browser.py out/Kurotani-Crossing-Slate.html cedar/Kurotani-Crossing-Cedar.html
python3 -B research/1228a/gauntlet/check_footstep.py lab/The-Disputed-Footstep.html
```

The prior Infinite Gauntlet 01 report found 9/9 vs 8/9 vs 8/9 demonstrated predictions under its original scoring. The matched launch beat both alternatives in only one of three worlds. Our replay tests world changes. It supplies no new builders or evidence that one launch method is generally better. Keep guidance optional. Test unaided recognition and transfer to a relief keeper separately.
