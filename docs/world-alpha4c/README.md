# Alpha 4C · Afterlight

Can a fresh director inspect its own work, find a specific problem and change only what needs attention?

The director selected **draft → B → D**. It noticed light bleeding into a hard band in the distant mist, which it had missed when working from averages. In the final round it kept two entire moments and narrowed the last one to four surfaces. The selected result still has a faint edge and the answer is hard to read from the market.

## How the study ran

One fresh session received the Alpha 4B [brief](../world-alpha4b/brief.txt), [observations](../world-alpha4b/observations.json) and [control vocabulary](../world-alpha4b/interface.txt). We asked for JSON plans instead of code. It had no previous solution or images in its assigned inputs. It wrote [the first draft](draft.json) and [a speculative revision](blind.json) before viewing anything. Both were frozen and only the draft was shown to the director. [Opening intent](intent.md).

We set two review rounds with three sibling alternatives apiece. At each pause the same director inspected actual rendered contact sheets, chose what to keep, set a surface mask and authored the changes. CPU processes rendered whole alternative plans concurrently. Each process used the same cameras, inputs, swatches and light model from 4B. A single control row covers the corresponding surface in all three views. No candidate was ranked by a machine score.

1. [First inspection](review1.md) led to [A, B and C](round1.json). Fifteen moment/surface pairs were open out of 51 editable pairs. The director kept the belfry and the dark crossing at the signal. In B the cloth rather than the posts carries the market light. All three awnings darken when the bell sounds.
2. [Second inspection](review2.md) led to [D, E and F](round2.json). The director chose B and reopened only the last river, bridge, undercroft and water stair. Every other surface and moment inherited B. The renderer rejects masks that widen a previous lock.
3. [Final inspection](final.md) selected [D](choice.json) for its subdued bridge and warm stair. D changed 220,532 of B's 4,665,600 pixels across nine frames, or 4.73%. The opening and signal stayed byte-identical in decoded RGB.

## One visual diagnosis we could check

After selection, we measured the mean absolute luma difference between the topmost river pixels in the final Cut view and their immediate neighbors above. This small sample covers 22 columns at row 209. The director never saw these numbers.

| Plan | Cost of 8 | Edge difference, 0–255 |
|---|---:|---:|
| First draft | 7.99 | 30.51 |
| Unseen revision | 7.99 | 33.80 |
| A | 7.98 | 23.84 |
| B | 7.97 | 14.69 |
| C | 7.95 | 7.76 |
| D | 7.98 | 7.04 |
| E | 7.98 | 3.94 |
| F | 7.98 | 11.84 |

E suppressed the edge most. The director rejected it because the cyan competed with the shore. Reducing the line and choosing a composition were distinct judgments.

This is one commission, one director and unequal search effort. The unseen revision had just one try. The comparison cannot isolate the effect of vision from the extra proposals or establish an aesthetic preference. The study provides evidence of selective revision within fixed controls. It does not test autonomous scheduling, moving cameras, geometry changes, lower budgets or a learned denoiser. The director used no grain edits. Every alternative was fully rendered, so the masks establish preservation without claiming a rendering speedup.

## Replay

Start with the [4B instructions](../world-alpha4b/README.md) through texture.mjs in a fresh output directory. Set the path below to the absolute checkout location. The viewer is an offline file. The script replays saved creative decisions and does not invoke an agent.

```sh
set -e
study=/absolute/path/to/mojulo/docs/world-alpha4c
python "$study/study.py" 2
python "$study/study.py" 2 --serial
python "$study/test_study.py"
python "$study/measure.py"
python "$study/viewer.py"
```

The parallel run writes process IDs, timings, counts and RGB digests in review4c/batch*.json. Our run observed overlapping processes in both three-way rounds. Serial replay verified all eight plan digests covering 72 frames. The tests compare every decoded frame with its parent and the base scene.

Open Bellwater-Afterlight.html. The first three treatments are shuffled on load. Pick a single frame and use the arrow keys to compare it across treatments. Reveal the process to inspect every sibling and the director's selection.
