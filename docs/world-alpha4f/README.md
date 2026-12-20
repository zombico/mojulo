# Alpha 4F · When to wake

Bellwater goes through 32 cumulative edits. Can a machine defer creative review without carrying the wrong decision forward? On this sequence the best conservative rule was to inspect changed render inputs **or** a changed brief. Cue tracking offered greater savings at a cost to accuracy.

## What the experiment measures

[Protocol](protocol.md) · [Timeline](timeline.json) · [Visual assessment](review.md) · [Recorded results](results.json)

The scene and render jobs are real. Wakes are simulated. I reviewed 21 distinct rendered triptychs, including enlarged crops, before running the schedule comparison. I knew the design and the changes. This is one author's judgment, with no independent blind panel. The reference lists the set of concerns requiring attention for each step, including changes in intent and recoveries. A review supplies that verdict at the current step. Otherwise the previous verdict persists. Holding 4D's J fixed gives each policy identical evidence and isolates when to ask. No policy performs its own creative repair. This cannot measure final artistic quality after revisions, LLM accuracy or token savings.

A transition is any change of reference concerns. There were 19 transitions. A missed onset is a transition with no review that tick. A stale tick is a mismatch after a policy acts. A missed transition back to a previously held verdict can therefore end a stale interval. An extra call finds the carried verdict already correct. A useful late recovery changes it even when the reference itself stayed the same that tick.

| Policy | Wakes | Extra calls | Missed onsets | Stale ticks | Correct ticks |
|---|---:|---:|---:|---:|---:|
| Every update | 32 | 13 | 0 | 0 | 32 |
| Every fourth | 8 | 3 | 13 | 18 | 14 |
| Render inputs | 27 | 10 | 2 | 3 | 29 |
| Creative cues | 17 | 0 | 4 | 5 | 27 |
| Random, mean across 1,000 schedules | 17 | 5.22 | 8.94 | 10.26 | 21.74 |
| Inputs plus brief, exploratory | 29 | 10 | 0 | 0 | 32 |

The random comparator draws 17 distinct ticks uniformly using seeds 0–999. Across four phase offsets the periodic arm had 15–20 stale ticks. The last row was added after the original comparison, so its perfect result needs replication. All calls have equal cost in this model.

## Failures worth inspecting

- Updates 5 and 22. The river and stair crossed my visual tolerance one step before the cue margins fired. At 6 and 23 the scheduler recovered.
- Updates 11–14. The weave changed broad bands. The local high frequency measure rose only from about 2.56 to 2.85 against a threshold of 1.5 times baseline. Another cue triggered review at 12, exposing the weave problem. Its removal at 13 went unnoticed until the brief changed at 15. Zero extra calls can coexist with a bad detector.
- Updates 15 and 19. The commission changed with the exact same pixels. The render-only policy carried obsolete judgments at 15, 16 and 19.
- Updates 17 and 30. Two simulated edits overtook the staged snapshot. Comparing current render keys and intent before publication prompted a retry both times. Without this check, the input policy had five stale ticks instead of three and the cue policy had seven instead of five. These are injected stale reads using recorded states. A second conflict returns an open snapshot in the unit test. This does not establish atomicity under live concurrent editing.

## Cost and scope

All schedules share the same renderer. The first nine frames warm the cache. The next 288 frame instances cost 115 new renders, with 173 hits across both unchanged and returning inputs. The full verification independently reran all 297 frame instances without reuse and checked every decoded RGB digest. Counts exclude verification, geometry preparation, hashing, measurement, and the time to review. The cue policy reads rendered evidence each tick. It is a filter for a director's attention and may cost more machine work than a simple version check.

The [watch rules](policy.py) compare current material color, texture, brightness, visibility and brief against a fixed initial reference. They are authored for this scene. They cannot discover a new visual concept. Every change of category can wake the director, including a return to normal. The schedule code never reads the review judgments. The diagnostic random schedules use the observed cue call count retrospectively.

## Reproduction

In a fresh output folder follow the [4E setup](../world-alpha4e/README.md) through worlds.py. Run with compatible NumPy, SciPy, Pillow with WebP, Node and Python versions. Use one writer at a time because render and verification share a staging folder.

```sh
set -e
study=/absolute/path/to/mojulo/docs/world-alpha4f
python "$study/render.py"
python "$study/verify.py"
python "$study/score.py"
python "$study/test_wake.py"
python "$study/viewer.py"
```

Open Bellwater-Wake.html. Select any of the 32 columns, then enlarge a view and step between updates. The preview uses compressed images. The digest audit uses lossless data. The checked-in results record the original run. Replayed output is under wake/results.json in the output folder.
