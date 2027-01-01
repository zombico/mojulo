# 0101 × 03 · The World Before Form

[Plan](../../../docs/4.0/0101.md) · [How to use it](../../../docs/4.0/CONCEPT-WORLDS.md#hand-on-one-question) · [Input](watch.json) · [Resident comparison](results.json) · [CLI and MCP](transport.json)

**Question.** Ren is on watch at the Quay. If someone else resumes the model, when will Bea take over? The name on duty is insufficient. At ticks 1 and 3 the same person holds the watch, yet the next waiting turn has different consequences.

**Outcome with graphics disabled.** The [concept interpreter](../../../control/lib/world/concept.js) retained the person on duty, elapsed shift time and length of a Sun phase. It dropped the gas counter and two kiln variables for this question. Ask about gas too and it keeps four variables. These choices came from the declared rules. Neither the interpreter nor the handoff tool contains a special case for the settlement.

## What the machine discovered

While compiling the model, Mojulo records the variables each update reads. It follows those links from the requested observations until the set stops growing. It keeps both sides of conditional rules, including a side that never ran. It validates the entire original trajectory before extracting the state at the requested step. A bad update outside the selected slice still fails that check.

| What travels | How it was determined |
| --- | --- |
| Ren or Bea, shift age, phase length and two updates | Found by following the recorded reads from `ren`. Each retained field had at least one perturbation that changed an answer in the tested horizon. |
| Original step, remaining transitions and observation cadence | Captured by the interpreter. An off-grid cut adds a handoff row and keeps the original sampling grid. |
| Simultaneous reads from the prior state | Defined by the versioned interpreter. The receiver must implement that version. |
| Meaning of a turn, units, interpretation of the flag and fixed scheduling assumptions | Supplied by the author. The code checks labels and carries them. It cannot deduce the meaning of an arbitrary number. |
| Full history, residents, permissions, knowledge and unrelated work | Remain in the real world checkpoint. The concept continuation only answers the declared question. |

The selection is conservative. A dependency such as x minus x may cancel. A value may also be recoverable from the absolute tick under a specific rule. The procedure finds a sufficient set for the given expressions. It does not prove global minimality. The sender pays for a full model run. Six variables becoming three measures retained state, without implying a speed or byte saving.

## Independent comparison

The [test](check.mjs) uses the native [living settlement](../../../world/settlement.json), omitting the unused river service and its link and entry law. Iva waits at the Quay. The kiln stays off. Ren covers Dawn and Day, Bea covers Dusk and Night. The hand-authored numerical model represents the same watch as a shift counter. The two implementations share no watch calculation. The interpreter did not translate the resident constitution automatically.

| Condition | First Bea | First Ren return | Pure handoffs checked | Resident restore |
| --- | ---: | ---: | ---: | --- |
| Two turns per phase | 4 | 8 | 13 of 13 | Tick 3 through 12 matched |
| Three turns per phase | 6 | 12 | 13 of 13 | Tick 3 through 12 matched |

For both runs, the entire predicted duty sequence and remaining gas agreed with resident observations. The resident's travel check independently confirmed Market entry was permitted exactly during Ren's watch. The first test mistakenly checked whether the link existed. The link is always there. The actual access check is `travelBlock`.

We serialized and resumed the selected concept at every tick from 0 to 12 and checked every subsequent observation. We also imported two native checkpoints at tick 3, continued in separate directories and reopened them. Perturbing gas and the disconnected kiln inputs left the watch continuation unchanged. A single perturbation can mislead. Increasing shift age from 3 to 4 still triggered relief on the next turn. Decreasing it to 2 exposed the dependency. The age of 4 was a diagnostic input outside the ordinary four-turn shift.

## The failure that matters

When a phase grows from two turns to three, does the change apply to the current shift, or does it recalculate the roster from dawn? We tried both readings at every possible handoff. They gave different future sequences at 9 of the 13 cuts. The program selected the first immediate and the first delayed disagreement for real resident edits.

| Edit at tick 6 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Change the length on the current shift | Bea | Bea | Bea | Bea | Ren | Ren | Ren |
| Recalculate from dawn | Bea | Bea | Bea | Bea | Bea | Bea | Ren |
| Native resident after author edit | Bea | Bea | Bea | Bea | Bea | Bea | Ren |

At tick 4 the two readings disagreed immediately. At tick 6 they agreed until tick 10. Replaying from the original state under the revised length matched both native edits. The local continuation keeps the old shift age if a caller changes only the length. Retain the source for changes with retrospective effect. The caller must decide the intended effective time. A future live link would need to record that decision and its source revision.

Sampling is a separate risk. Observing the original model only at ticks 0 and 8 finds Ren on duty twice and misses Bea's entire shift.

## Cost and verification

Each uninterrupted resident run spends 12 of 24 gas. Each restored copy starts with 21 and finishes with 12. The two edits each increment author revision once and consume no turn. Continuing those two extra copies spends 8 and 6 gas respectively. The pure simulation spends no resident gas. No AI calls or graphics generation participate in discovery or replay. The agent wrote the model and test. The runtime used local code. No claim about GPU speed or human approval follows.

The [scripted transport check](compare.py) used six calls per transport after orientation. For each phase length both callers ran the source, generated a handoff and resumed the other transport's JSON. All traces matched. The adapter emitted no image or HTML. Four focused Vitest files passed 108 tests. Resident time and the phase 02 guidance checks passed separately.

## Reproduce

Run Node 24 from the repository root. The resident check uses temporary SQLite directories, refuses the render entry point, and requires no display, subprocess or remote service. The installed CLI and MCP check runs separately.

```sh
env -u DISPLAY -u WAYLAND_DISPLAY -u NODE_COMPILE_CACHE MOJULO_CHROMIUM=/disabled \
  node --permission --allow-fs-read='*' --allow-fs-write=/tmp research/0101/03/check.mjs
node world/time.test.mjs
```

For the transport check use the [01A installation](../register/stage.py). From the repository root set `study="$PWD/research/0101/03"`, run `python "$study/stage.py" OLD NEW` on the same filesystem and change directory to NEW. Run `python "$study/compare.py"` once. Use `--replay` only with both completed logs. The test uses the linked 4.0.0-rc.4.1231.9 installation with phase 02 and 03 control sources overlaid. No release was published.
