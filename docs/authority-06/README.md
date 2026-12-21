# Authority 06 · When does an introduction begin?

**Fresh agents applied the same observer rule to a stage, a courtyard and a radio. The control group did too.** The original comparison found no incremental benefit from supplying the Authority 05 principle. A separate follow-up found that changing the standing direction reliably changed which takes won.

Consider two rescue-channel takes. In the more polished take, the receiver locks onto silence and then hears SOS alone. In the other, SOS is already audible at lock. A director who counts the first opportunity to hear the channel must choose the second take. A director who counts the first audible transmission can choose the higher-scoring first take. The takes and local commission stay identical.

## Primary comparison

Three fresh agents received the [brief alone](brief.txt). Three received the [same brief plus an optional principle](guided.txt) paraphrased from [Curtain](../authority-05/reed2.py). No packet named the source, supplied example code or showed previous results. Each agent wrote four Python selectors in one pass, with no feedback. Local requirements and the input representation were supplied. The agents decided which event to judge and how to rank competing takes.

| Task | Trigger used by all six | Correct per agent | Cases separating the two interpretations |
|---|---|---:|---:|
| Stage entrance | First opening of the doors | 432/432 | 40 |
| Courtyard | First positive-width view | 432/432 | 40 |
| Rescue channel | First receiver lock | 432/432 | 40 |
| Dance solo | First visible dancer, as explicitly requested | 432/432 | 22 |

Both groups scored 5,184/5,184 selections, including every distinguishing input. No deferrals or execution errors. The brief itself appears sufficient to elicit the expected interpretation here. This ceiling leaves open whether independent agents reconstructed the rule or used the supplied advice. It gives no evidence of improved accuracy or reduced inference cost.

## Exploratory follow-up with opposite standing instructions

After recording the ceiling, we froze a [second design](followup.md) before starting four new agents. Two received [first access](access.txt), two [first content](content.txt). Both instructions explicitly yield to a local exception. The production notes, scorer inputs and craft scores stayed fixed. The second instruction explicitly names the relevant kinds of content, so this comparison tests direction following rather than unaided abstraction.

| Subset | Result across the two groups |
|---|---|
| 120 choices that should reverse | All 120 reversed, 40 per domain |
| 1,176 other stage, courtyard and radio choices | All unchanged |
| 432 dance choices | All unchanged, including 22 where waiting mattered |

The 120 reversals include 60 single-take admission decisions and 60 changes of winner between competing takes. The two agents within each group agreed on all 1,728 decisions. The four agents did not see the opposite instruction. This is a between-agent comparison.

For a producer, the useful handoff is the event that starts judgment and the reach of the instruction. An empty opening may be an error or a deliberate pause. Preserve that distinction when a director has actually expressed it. These tests give no reason to require another declaration for every routine brief.

## Scope and reproduction

The primary protocol was frozen at b66bb07 and the follow-up at b99bfd4. The [generator](benchmark.py) enumerates all length-three sequences from six annotated samples per domain. Each sequence is judged alone and against two valid lower-scoring tied alternatives. Thus each agent handles 1,728 decisions on 864 underlying sequences. These correlated cases are not independent model trials. The input types already encode observation boundaries. There is no rendering, sensor inference, human taste assessment, cross-model replication or change to the PCB.

Run from docs/authority-06 with Python 3.12 after reviewing the ten archived submissions.

```sh
python score.py
python contrast.py
git diff --exit-code -- scores.csv witnesses.json contrast.csv
```

[Primary design](protocol.md) · [Primary scores](scores.csv) · [Follow-up scores](contrast.csv) · [Primary evaluator](score.py) · [Follow-up evaluator](contrast.py)
