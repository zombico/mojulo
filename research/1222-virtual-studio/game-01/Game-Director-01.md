# Game Director 01 · Four rails, one world

**The Game Director owns the decision the player gets to make and how long they have to revise it.** The practice room gives a successor a way to check whether that decision still exists.

## Office and succession

The Producer translates a commission into questions and reports the consequences of each alternative back to the patron. The Game Director decides which player choices and costs must survive. The Art Director decides how to make the opportunity and its consequences perceptible. Level design places instances of the choice. The practice room runs the same inputs when the card, world or occupant of an office changes.

Give a successor a principle, the conditions under which it applies, a positive trial, a failure case and the authority to change the implementation. Store every input with its resulting trajectory and the version of the world. Keep three records separate.

- The kernel can execute a move.
- The game grants access to the move.
- The player can use it to accomplish something in the current room.

Steel Serpents illustrates why. Its card produced a 40 cm hop. Its demo controls omit jump. A level designer treating the hop as mandatory would need to verify the actual binding first.

## A practice room on the existing rails

The current Mojulo repository’s Action Lab kernel and feel cards run at 60 Hz. This is a study of the shared architecture Franz identified in 3.3. The snapshot comes from the default branch, without verification against a historical 3.3 tag. The new 18 m square court supplies the same synthetic body, stationary training target, approach lanes and blocks for all five profiles. The display is a schematic. No native game levels, rigs, patrols, cameras or player studies are included.

Three independent director assignments received the same anonymous tunings and observations. One interpreted the four profiles, one designed replacements after removing dodge, and one invented a profile without a genre brief. These are separate tasks with one author each. The interpretations describe hypotheses about play. They were informed by card fields as well as outcomes.

| Profile | Run in 1 s | Reverse latency | Single / retry peak | First hit | Inferred priority |
|---|---:|---:|---:|---:|---|
| W · Steel Serpents | 3.132 m | 20 f | .40 / .40 m | 11 f | Plan the approach early |
| X · Fable of Artesia | 5.042 m | 8 f | 1.20 / 1.133 m | 8 f | Give room to recover |
| Y · Ebon Spirits | 3.255 m | 19 f | 0 / 0 m | 18 f | Commit to grounded timing |
| Z · Fallen Angel | 6.020 m | 4 f | 1.50 / 2.732 m | 6 f | Revise in flight |
| V · Pole Vault | 4.941 m | 3 f | 2.20 / 1.856 m | 8 f | Correct early, commit at takeoff |

The reader recovered a sense of weight for W. Nothing in that inference established stealth. Y’s stamina constraint was visible in the fields. Actual pressure on the resource was outside the trial.

## What changes a decision?

For each lane, run forward from y = −6 m. Hold jump beginning at frames 23, 29, …, 89. Planting requires grounded contact on the block. Passing requires reaching y ≥ 1.85 m. A run can achieve either, both or neither. Fallen Angel planted on the low step twice and passed it 12 times. It planted on the high balcony 12 times. The low object could make an excellent hurdle and a poor mandatory switch under the very same input.

Across four cards, two lanes, 12 timings and two perturbations per field, changing run speed by ±20% flipped 39 of 192 paired planting outcomes. Height flipped 35. On Artesia alone the order reversed, 15 against 21. These counts cover repeated deterministic comparisons with the original, without independent sampling or a universal importance ranking. Integer parameters use nearest-frame rounding. Disabled jump stays disabled.

Varying air control produced zero flips on these straight approaches. Reverse the stick immediately after takeoff and Artesia’s forward velocity at the apex ranges from −2.433 to −5.500 m/s across the same perturbations. A practice room can hide a consequential parameter by never asking the player to use it.

## Removing dodge

We compared the original forward dodge followed by neutral with a 60-frame script using no dodge input. The original replacement proposals are frozen. A timing search moved one segment boundary by up to 12 frames. A separate analog search kept all the proposed timings and tested integer strengths from 26 through 127. The viewer uses the latter, minimizing absolute error on the measured distance. This is calibration on the same example.

| Rail | Original m | Proposed m | Analog m | Dodge protection before → after |
|---|---:|---:|---:|---:|
| W | 1.297 | 1.252 | 1.252 | 0 → 0 f |
| X | 2.397 | 4.731 | 2.378 | 20 → 0 f |
| Y | 2.185 | 2.219 | 2.188 | 24 → 0 f |
| Z | 2.286 | 2.271 | 2.271 | 13 → 0 f |

Protection counts frames flagged invulnerable by the kernel pose. Guarding, passing over an attack or escaping its reach could still work. No incoming attack tested those possibilities. Matching distance alone fails to certify any substitute. Even W’s new step lacks the original forced commitment.

## Fifth principle

The inventor started from X and predicted a ground reversal within six frames, a single peak above 1.9 m and positive forward speed at the apex despite a reversal after takeoff. V achieved three frames, 2.20 m and +3.506 m/s. None of the inherited four met the first two together. The patch changes several fields together. The result establishes the specified combination, leaving perceived originality and enjoyment open.

A successor can build a fork where the destination becomes visible before launch. Then delay the reveal until after launch. Ask whether the same player can still reach the new destination. The first room should reward quick correction and the second should expose the cost of committing. The Art Director owns the visibility of the cue. The Game Director owns whether the cue arrives while a meaningful choice remains.

## Reproduction

The archive includes the original cards.js and kernel.js from control/lib/graph/gameworld/feel in [Mojulo](https://github.com/zombico/mojulo), LICENSE and NOTICE, and SHA-256 checksums. The HTML wraps the modules locally for offline use. Node 24 and Python 3 suffice. Run these in the extracted directory.

```sh
node init.mjs
node experiment.mjs
node refine.mjs
python3 build.py
node smoke.cjs
```

The three director responses are fixed inputs under interpret, restore and invent. The commands regenerate the measurements, analog search, standalone viewer and smoke test. In data.json the lane bits encode planting as 1 and passing as 2. The repair field contains the timing search. analog.json contains the displayed adjustments. The smoke test runs the inline script in Node with a simulated DOM and compares all 120 approaches with the saved trial results. Browser input and rendering still need a human playtest.
