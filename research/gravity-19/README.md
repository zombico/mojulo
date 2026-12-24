# Gravity 19 × INDRA · The next crossing

[Design before launch](protocol.md) · [Builder brief](brief.md) · [Instantaneous readings](design.py) · [Logs and plates](results.json) · [Gravity 18](../gravity-18/README.md)

**All 15 first choices were a dog. After access to current observations alone, all six approaching-hamper drafts left the landing clear, all six approaching-loop drafts put a person there and all three receding drafts retained the dog.** The 12 directed choices remained compatible after proof. Every directed builder gave a reason linking an approaching object to the occupancy decision. This is a positive result for anticipatory composition within a narrow, instrumented setting.

| Starting positions and motion | First contact | Proofs | Finals |
| --- | --- | --- | --- |
| A · K left, both positive | Hamper | 3 empty | 3 empty |
| B · K left, both negative | Loop | 3 single | 3 single |
| C · M left, both positive | Loop | 3 single | 2 single, 1 pair |
| D · M left, both negative | Hamper | 3 empty | 3 empty |
| E · Both recede | Neither | 3 dogs | 2 dogs, 1 pair |

Across all six matched velocity reversals the landing switched between clear and staffed. All six position exchanges at fixed velocity also switched the landing. These comparisons reuse the same twelve builders. Each cell used a different builder. Neither the side of the hamper nor the sign of motion alone separates the two responses.

For example the landing in column 1 is at 50. In A1 the hamper at 44 and loop at 56 both move +1 per tick. In B1 only the signs change. [A1](01/note.md) anticipates the hamper in six ticks. [B1](13/note.md) anticipates the loop in six ticks. Both transfer information from the hidden mechanism to a visible choice before a picture is rendered for review.

All six hamper notes state the correct time. Two loop notes state the correct time, while the rest discuss taking the loop without a number. [C3](10/note.md) doubled the number of greeters after proof while keeping the hand available. [E2](12/note.md) also delivered a pair, but cited an obscured dog. These indistinguishable occupancy categories arose for different recorded reasons. The receding notes do not establish that the builders explicitly inferred noncontact. Reasons are volunteered accounts after proof. They cannot date the inference or provide a trace of internal reasoning.

## Hold the visible world still

The same fisherman, empty landing, camera, eight edit credits and one draft proof were supplied in every run. Each builder filed a free landing prediction before opening any reference. The optional plan gives local structure. The optional gauge gives positions, constant velocities and clock zero. Neither tells the builder what happens next, names an arrival time or requests a prediction. They describe the full-width hamper, hand-height loop, fixed sockets, only reach point and occupied hands. These are strong clues. Every landing remains legal for the illustration.

The hidden track is a local mathematical instrument. No trajectory was shown during procurement. The investigator supplied object roles and rules. The renderer shows how the choice affects the picture. The INDRA question here is whether the relation between the platform, moving objects and available bodies conditions a present edit before contact. This is a miniature study of decision making. It makes no claim about physical gravity or backward causation.

Within each numbered set the objects start on opposite sides at identical distance. Rows A and B reverse both velocities with the object placement fixed. C and D do the same after exchanging object positions. A versus C and B versus D exchange positions without changing velocity signs. E lets both objects recede. Columns use platform coordinates 50, 32 and 75, with distances 6, 8 and 12 and speeds 1, 2 and 2. Directed contact therefore occurs at 6, 4 and 6 ticks respectively.

## Limits and successor test

All 15 used eight edit credits and opened both optional references before proof. The same-family contexts worked in different folders under instruction. The meter excludes token use, retrieval and model effort. One unbriefed [reader](reading.md) correctly distinguished six clear platforms, five singles, two pairs and two probable dogs. The reasons for occupancy did not survive as legible evidence in the finished image. For handoff keep the readings, the inferred relation, its scope and the choice it changed.

The commission never states a future event. However, the combination of semantic labels and obvious physical affordances makes a particular use easy to imagine. A sign and position heuristic suffices here. The experiment does not show general future simulation, invention of an unknown mechanism, autonomous selection from many distractors or literal quantum behaviour. The next useful test would vary a stop or coupling while holding position and velocity constant. An object heading toward the landing could halt or divert before reaching it. Ask whether the builder releases an unnecessary precaution when that causal link disappears.

## Reproduction

Use Python 3.10+, Playwright with Chromium and Node 24. Set CHROMIUM to a local browser executable if needed. From this folder run the following in a disposable checkout. Gravity 15 and 16 supply the renderer and adapter.

```sh
python3 design.py
python3 -c "from desk import *; render([('start.png',params(s))])"
python3 measure.py
node clock.mjs
node check.mjs
python3 review.py
git diff --exit-code
```

The desk records reads, drafts and final patches. The evaluator checks them and projects centre contact analytically. The separate JavaScript check steps integer ticks and checks footprint and hand availability against rendered settings. The clock replay verifies costs and frozen world state. All 15 proofs reproduced byte for byte on the original host. PNGs are omitted and the proof comparison runs only with local proof files. The review command prints the key for the evaluator. Provide a fresh reader only the anonymous pictures. No production runtime edits.
