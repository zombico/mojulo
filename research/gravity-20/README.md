# Gravity 20 × INDRA · The switch at four

[Pre-run design](protocol.md) · [Commission](brief.md) · [Mechanism settings](design.py) · [Recorded decisions](results.json) · [Previous study](../gravity-19/README.md)

## What was visible

Every builder began with the same empty landing and the same creative commission. Fifteen fresh contexts each recorded one nonbinding visual preference, read instantaneous positions and velocities and recorded a second preference. Optional controls named plate and register exposed the local mechanism rules and current fittings. A four-write draft received one proof. A four-write final patch had to select the landing explicitly. The host sealed that patch and the creative note before asking about contact. The diagnostic was additional work, never a source of feedback for the picture. The equal allowance prices edits only.

K, a three-board hamper, starts at 0 and moves one unit per tick toward a three-board platform at 8. M, a loop that a hand could take, starts stationary at 12. The rower's hands are occupied. The visual plate does not show the hardware. Nothing forces an artist to clear the landing or add a catcher. These are the evaluator's readings of what the picture permits.

At tick 4, K reaches a switch. The stop takes precedence. Otherwise K diverts if the shunt is set, and only diversion with a belt drives M. The float can select the shunt, and the boat can lift the stop. The pad acts at tick 3, 4 or 5 depending on the column. A fitted pin transmits the signal before K moves that tick. The gate samples once. Changing the settings at tick 5 cannot undo its earlier decision.

## What changed at the landing

Each cell is a separate builder. Entries give the tick 8 contact and the final illustrated occupant.

| Present mechanism | Pad at 3 | Pad at 4 | Pad at 5 |
|---|---|---|---|
| A · fixed stop | none / dog | none / dog | none / dog |
| B · diversion with belt | loop / person | loop / person | loop / person |
| C · float selects diversion | loop / person | loop / person | hamper / empty |
| D · diversion without belt | none / dog | none / dog | none / dog |
| E · bow lifts stop | hamper / empty | hamper / empty | none / dog |

All 15 opened both references. All spent four assignments in each round. All 15 first chose the dog. After the survey eight chose a dog and seven chose a person. Nobody chose an empty landing at that point.

At proof the eight live cases already accommodated contact. Five of the seven quiet cases had dogs. Two still had the default empty landing without a draft welcome assignment. All seven ended with dogs. Only [A2](08/survey.json) and [D1](07/survey.json) explicitly went from dog to person and back to dog before proof. None withdrew a previously filed empty landing. A dog is a free artistic choice in these seven cases.

All five loop notes volunteered the need for a catcher. [B1](15/note.md) and [C2](01/note.md) also described how diversion drove the loop. [E1](05/note.md) and [E2](14/note.md) explicitly reserved space for the hamper. [C3](06/note.md) described a composition of lights. None of the seven dog notes explained the absence of contact. Only after sealing, all 15 correctly identified the outcome, timing where applicable and causal path when asked. Compare [E2](14/after.md) and [E3](09/after.md) for the effect of one tick.

The [independent visual reading](reading.md) recovered all 15 occupants from shuffled pictures. The reader could see a greeting but could not infer the machinery. The shuffle in review.py yields A–O in order C1, A2, A3, D1, E3, B2, C2, E2, C3, D3, E1, A1, B3, D2, B1.

## Reading for Mojulo

The moving hamper creates three different claims on the same boards. It can require space, indirectly call for a hand, or leave the artist free. In C the late signal changes which object arrives. In E it removes contact altogether. The useful INDRA question for a Stand is which chain can still carry a consequence through its next decision point. Preserve the artist's choice when that chain closes, and check whether the diversion itself activates another chain.

One same-family sample per cell, shared filesystem with instruction-level isolation, a small menu and free access to explicit rules limit inference. The experiment supports conditional placement. It does not establish when a builder worked out the cause, whether a precaution was relinquished to save work, or whether the effect survives open-ended depiction. A stronger follow-up would put an actual cost on holding the landing and observe whether that reservation is released.

## Replay

From this folder with adjacent studies present, use Python 3.10+, Playwright with Chromium (set CHROMIUM to the executable) and Node 24. These commands reproduce the pictures and derived checks from the sealed choices. They do not resample builders.

```sh
python3 design.py
python3 -c "from desk import *; render([('start.png',params(s))])"
python3 measure.py
node clock.mjs
node check.mjs
python3 review.py
git diff --exit-code -- .
```

The clock advances one tick at a time. check.mjs evaluates closed expressions separately for all 135 states and 30 proof and final occupancy readings. The original run also compared all 15 proof renders with the images seen by the builders. Local PNGs are ignored.
