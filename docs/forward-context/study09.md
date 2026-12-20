# Study 09 · How few questions does M1 need?

**Ask when the remaining interpretations disagree about what to do.** Retain the unanswered fields as unknown. Reconsider them if the available edits or the world change.

With no distinguishing facts in the brief, each game needs one answer. In the broader Mandala experiment one answer suffices for 800 of 864 decisions. Four decisions need a third answer. Identifying every requirement is more expensive than settling the present action.

## Results from an empty brief

Each question asks about one field. Kind offers three answers. Other fields are binary. Means assume uniform weighting within each row. All scenarios start with the task itself known.

| Scenario | Cases | Mean to identify intent | Mean to reproduce first valid option | Mean for any compatible outcome | Questions for compatible outcome, 1 / 2 / 3 |
|---|---:|---:|---:|---:|---:|
| Sunset Post | 2 | 1 | 1 | 1 | 2 / 0 / 0 |
| Survey | 2 | 1 | 1 | 1 | 2 / 0 / 0 |
| Mandala, original eight goals | 576 | 2.500 | 1.125 | 1.076 | 532 / 44 / 0 |
| Mandala, all twelve combinations | 864 | 3.000 | 1.120 | 1.079 | 800 / 60 / 4 |

The expanded row includes the original goals. Counting them together would duplicate cases. A compatible outcome means either an option satisfying every remaining interpretation or a finding that none has a qualifying preview. The latter is specific to this menu. On the expanded set, 618 decisions selected an edit and 246 found no option. At a cap of one question, 64 remained pending. With two questions, four remained pending. A missing reply stops the controller.

## What should the skill ask?

| Task | First field if missing | Possible follow-up |
|---|---|---|
| Sunset Post | Can both couriers deliver, or does the second only scout? | None for these two intents |
| Survey | Should these two reminders stop when the scan ends, or keep playing? | None for these two intents |
| Mandala | Do you want a pressed impression, a wet transfer, or either? | Must the mark reach 0.65 strength? Must the region keep its current softness? |

With the game field supplied, no question is needed. Knowing kind up front removes all questions in 800 of 864 expanded Mandala cases. In 32 cases the next question concerns strength and in 32 it concerns preservation. Four require both. These are example wordings. The controller works on fields and receives truthful simulated answers.

Requiring yes/no questions leaves the mean for a compatible action unchanged here. The binary controller can ask whether an impression is specifically required, for instance. Identifying the exact expanded intent rises to 3.667 questions on average. The three-way kind prompt is one interaction with more than one bit of possible information. A single menu listing entire goals would trivially collapse the problem and was excluded.

## The mistake that matters

The original eight goals contained only one case requiring both an impression and unchanged softness. It also required high strength. The narrow tree learned to skip the strength question in that branch.

In world 50 after 40 rain ticks, a plain step gives an impression of strength 0.280 with the regional setting at 0.35. Changing it to 1 gives 0.799. The creator who wants an impression and unchanged ground can accept the plain step. A creator who also needs 0.65 strength cannot. The narrow tree incorrectly reported no option in worlds 50 and 51 when tested on the four missing combinations across 72 worlds. It answered the other 286 correctly.

Expanding to all 12 combinations eliminates those errors. Replaying the broader tree on the original 576 cases costs **624 questions instead of 620**. The four extra answers protect against an inference that the original catalogue accidentally encouraged. The expanded grid still omits other plausible preferences such as avoiding a wet sole.

## Choice versus consent

In 18 of 864 expanded cases the compatible policy selected a later preview than the first valid one. An acceptable outcome under the modeled fields may still involve an unnecessary operation. To preserve the original ordering, spend 968 questions instead of 932. The measured difference is 36 questions across 864 decisions. Use the first-option policy when order represents a deliberate preference. Express restrictions on side effects explicitly before allowing an edit. A compatible choice does not establish a persistent preference.

## Method and boundaries

[Study 08](study08.md) supplies the two archived game comparisons and the Mandala simulator fixture. Five previews per physical world are held constant. Study 08's checks compute acceptable sets. The recorded game examiner and raw Study 07 mark examiner independently check membership. The expanded grid crosses three kinds with two strength settings and two preservation settings, using the same 72 worlds. These are logical recombinations rather than additional physical runs.

The planner sees the possible goals and acceptable sets. Only the answer callback sees which goal is held out. A leaf is valid for identity when one goal remains, for first choice when all first indices agree, and for compatibility when the intersection of acceptable sets is nonempty. Index −1 represents no matching preview and is assigned only to an empty set. Pending is separate.

At each node the search considers every remaining field that partitions the possibilities. It maximizes cases settled within the remaining budget, then minimizes total questions, then depth. Each split costs one question per remaining case plus its children's totals. This gives exact minima for the declared question language and uniform cases. A fixed kind → strength → preservation order with early stopping costs 964 questions on the expanded set. Adaptive ordering saves 32. Most savings come from stopping early. The fixed order, binary controls, supplied fields and per-budget results are in [study09.json](study09.json).

M1 has access to all preview evidence before asking. This study does not price that work, parse a brief, handle noisy users or measure an LLM. The games each have only two modeled intents. These counts describe the defined menus and cannot establish a universal limit on questions.

## Replay

Use Node 24.24.0 from docs/forward-context. The offline archive includes both inputs. In a checkout use the [pinned HTML](https://github.com/zombico/mojulo/blob/fc991e028cd77e44eb8d228dbf2994006895d4b4/docs/cosmos-composition/mandala/Mandala.html) for a full rebuild. The runner checks the Study 08 fixture digest.

```sh
node --test intent09.test.mjs
CSV=paths.csv node run09.mjs fixture07.json > replay.json
diff -u study09.json replay.json
node run09.mjs Mandala.html > rebuilt.json
diff -u study09.json rebuilt.json
```

The CSV records zero-based option indices and question paths. Histograms start at zero questions and include pending cases. Root counts weight each starting node by its number of cases. The two error rows are deliberate transfer tests of the narrow tree.
