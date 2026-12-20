# Alpha 4G · The director’s watch

A fresh director authored [its own monitor](watch.py) from the approved Bellwater artwork. It asked for 13 reviews across 32 publications. It often recognized trouble, then quietly retired its warning while the downstream review still carried the old concern.

## Separation of duties

The director received the [interface](interface.md), 4B brief, tags and original 4D J artwork including RGB and ownership arrays. I asked it to verify multiword surface names against the original before freezing. It corrected the water stair lookup. I supplied no visual thresholds, prior review labels, timeline, earlier wake rules or wake quota. The [director's reading](direction.md) and monitor were frozen before replay. The digest in frozen.txt detects later edits to the submitted monitor.

[Protocol](protocol.md) · [Raw alerts](trial.json) · [Original reference](../world-alpha4f/review.md) · [Director's observations](observations.md)

The replay passes one verified publication at a time. The monitor compares light, warmth, visibility and visual competition with the approved state, samples every third pixel in both axes for most measurements, and checks selected protected surfaces across the triptych at full resolution. It remembers reported concerns and can ask again if a problem worsens. The baseline images and the ending intent have separate roles. A change of intent triggers a review even if no pixels move.

## When to ask

For comparability with 4F, first assume every wake returns the exact 4F reference judgment. A silent tick holds the preceding review. The reference is one earlier author's visual assessment. A discrepancy can reflect taste. All schedules use the same sequence and fixed art direction.

| Schedule | Wakes | Extra calls | Missed transitions | Current verdicts / 32 |
|---|---:|---:|---:|---:|
| Every update | 32 | 13 | 0 | 32 |
| Inputs plus brief | 29 | 10 | 0 | 32 |
| Original 4F cues | 17 | 0 | 4 | 27 |
| Fresh director | 13 | 2 | 9 | 20 |
| Random at 13 calls, mean of 1,000 seeds | 13 | 3.59 | 11.29 | 18.47 |
| Either cue set | 19 | 2 | 3 | 28 |

The authored policy only modestly exceeded equal-count random scheduling on this metric. Its incorrect ticks were 5, 10–14, 20–21, 24–26 and 28. Replay in reverse from the approved baseline yielded 10 calls and 15 current verdicts. This sensitivity check recycles the same states. It does not establish transfer. Combining the two cue sets uses extra information. Their union also happened to match the schedule obtained by waking on loss of a tracked concern in this run.

## What the author actually saw

After the freeze the same director received only its 13 requested sheets at 1086 × 615 and the corresponding ending intent. One batched review used a common issue vocabulary for comparison. The director did not see the other sheets or reference verdicts. This is not a benchmark of 13 separate model invocations. The sequence did not change after the review.

[Answers](answers.json) use the ordinal within the batch. At publication 19, the sixth sheet, the director identified the stair instead of the obstructed tower and bright water. The tower was still blocked. The monitor had already flagged the obstruction. We retained the disagreement without correcting the author. The other 12 reviews matched exactly. Carrying the actual verdicts forward produced 19/32 matches. See [the comparison](assessment.json).

## Exploratory recovery test

At 10 the river returned to normal while the blue awning remained. The monitor knew the river alert had disappeared. The carried verdict still listed both. I tested an adapter that removes only previously reported categories whose last corresponding warning has cleared, without calling the director. It never grants a new aesthetic approval. It cannot discover an unmonitored problem. Its mapping from alert text was written after seeing the failure. It is a diagnostic, not a production contract.

| Same 13 reviews | Hold unchanged | Retire resolved warnings |
|---|---:|---:|
| Reference supplied at each call | 20/32 | 29/32 |
| Actual director responses | 19/32 | 26/32 |

With the actual responses the adapter retired water at 10, cloth at 12, stair at 24 and bridge at 28. It could not fix the incorrect reading at 19. That stair concern lacked matching evidence and persisted until 22. See [recovery details](recovery.json). The illustrative tower recovery works under the reference handoff only.

The next test should give each concern a stable identity, supporting evidence and an explicit release condition. Ask the director to authorize automatic retirement in advance. A vanished observation may mean a lost sensor or an occluded subject. It is unsafe to treat every disappearance as resolution. Retest on unseen changes and count erroneous withdrawals separately.

## Reproduction

Follow 4F through render.py in a fresh output directory. Use the same environment and set the path to this folder. The following commands replay frozen logic and archived responses. No model credentials are needed.

```sh
set -e
study=/absolute/path/to/mojulo/docs/world-alpha4g
python "$study/trial.py"
python "$study/handoff.py" requested
python "$study/handoff.py"
python "$study/recovery.py"
python "$study/test_trial.py"
python "$study/viewer.py"
```

Open Bellwater-Watch.html. It starts at update 10. The grid isolates scheduling. The text below compares the batched assessment and experimental retirement rule. The monitor processes decoded full-resolution frames, while the viewer uses compressed previews.
