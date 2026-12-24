# Picking up Game Payload

Start at [the 4.0 baseline](../../docs/4.0/MOJULO-4.md). The base world owns time, contact and history. The GPU can depict an opening or a collapse from that state. Changing the camera can change the player's information and stick interpretation. Repainting a frame must never advance the fight.

**First open question** — can the shared method preserve what makes a mech feel like a mech? The guard experiment matched four bodies including Vigilante Justice. The movement comparison replaced Vigilante with Mech Battle Kai. A generic guard search failed to find the paired result on the mech. Its card lists charge jump, boost, shooting and switching. The 90-degree test took 27 ticks to face and 48 to redirect travel. That gives us a useful reason to separate aim, chassis and momentum.

## Operator runbook for 26 · proposed, unrun

1. Run the short baseline in [README](README.md). Read the mech card and the actual loadout implementation in [kernel.js](../../control/lib/graph/gameworld/feel/kernel.js). Trace how the native game maps camera, firing and reserve before assuming that a lab field survives export.
2. Run `node launch.mjs mech-battle-kai`. Give a designer only the generated directory and a stated budget. Preserve their prediction and first attempt before feedback. If the encounter reveals another decision, evaluate it separately. Keep the comparison scene below out of the open commission.
3. Independently build a small comparison scene. Cross a firing lane, intercept a moving target, land exposed. Hold approach and input fixed, vary initial reserve and target bearing separately. Record aim direction, chassis yaw, velocity, muzzle clearance, expenditure, actual hit or miss, landing lag and first legal response. Identify invented rules explicitly. If a native capability is absent, retain that as a result.
4. Save a snapshot immediately before a commitment. Replay identical inputs twice. From that snapshot change one input, such as releasing boost early. Check whether the alternative changes the predicted outcome. Then move the threat and try again. Keep the failed trace and the first tick of divergence. The player chooses how to recover.
5. Repeat in a real room with the native controller, moving camera and exported build. Compare world events and the visible cue against the last useful press. Record manual observations separately. Update [COVERAGE](COVERAGE.md) with source revision, run command, checks, counterexample and remaining uncertainty. Advance only the rail actually tested.

## Five questions to carry forward

| Faculty | Practical check |
|---|---|
| Inhabitation | Can I turn into the doorway before my momentum carries me into the jamb? Measure facing and travel independently. |
| Interaction | Does my shot clear the corner when the camera can see past it? Test the muzzle and sightline separately. |
| Consequence | What did I spend by boosting now? Replay the landing with the same threat and a different reserve. |
| Cultivation | After learning to release early, can I coast to safety when the floor marker moves? Change the room while keeping the body fixed. |
| Inheritance | Can the next author predict what happens if I take a different step at the same place? Save the state that makes the step matter. |

Use the smallest relevant subset. A single encounter needs a world state and a clock. Reach for the World Tree when an earlier action, a changed place or a predecessor's practice must survive into another situation. Keep the designer brief separate from the evaluator and the held-out action.

## Why the fork matters

In 25, eight submissions from the same model produced 40,853 terminal paths. Place alone and unordered observations each yielded 0/2 positive reconstructions. Linked observations and explicit continuity each yielded 2/2. Four authors reproduced the recorded passage. At spot 5 with three folds, only beech among those four could step to spot 6 with four folds and continue. See [the operational test](study25/plan.md) and [fork](study25/fork.mjs). This extra comparison was exploratory. Matching one more move still leaves other branches unknown. The count of paths measures enumeration, not independent designers or human play.

## Queue after the mech

- Close the movement gap for Vigilante Justice. Give Fallen Angel, Fable of Artesia and Ebon Spirits one native encounter each using the ledger.
- Pair Galaxy Boy and Jumping Giuseppe for side-view travel. Keep Galaxy Boy's dash carry, early release and directional fire independent of a free right-stick camera.
- Test Cogs of Combat, Conscription and Infinity Crisis for shoulder, first-person and airborne aim respectively. Then Steel Serpents for stealth. Grande Trash Panda is an additional application outside the 14.
- Give Mojulo Fighter, Isekai Party and Commuter Rail Runner separate facing, party-selection and lane-change tests. Reuse input recording and state forks. Let the game's decisions determine the controls.
