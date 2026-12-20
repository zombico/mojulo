# Alpha 4D · Lanterns

Can a fresh director decide how to spend its own render allowance?

We held the Bellwater brief, observations, cameras, renderer, surface vocabulary and expression cap of eight units fixed. The director received the [desk instructions](desk.txt) and three files from [4B](../world-alpha4b), brief.txt, observations.json and interface.txt. Its assigned inputs contained no previous treatments. One fresh session authored plans and called the desk directly. The host supplied the tools and ceiling, with no intermediate creative intervention.

## Actual schedule

| Request | Experiment | New frames | Remaining |
|---|---|---:|---:|
| A | Amber opening, tower call, pale green water | 9 | 63 |
| B and C | Compare two routes for the light | 18 | 45 |
| D and E | Contrast a pale and a dark bridge, try cloth grain | 18 | 27 |
| F and G | Reduce the cloth texture and vary water reflections | 18 | 9 |
| H from F | Hold the opening, change the approach and answer | 6 | 3 |
| J from H | Lower the distant glint, brighten the landing | 3 | 0 |

The director requested full sheets throughout. It spent 63 of 72 frames on seven independently specified plans. F and G each locked the belfry at the signal. H inherited F's opening and belfry. J inherited both of H's first two moments. The last two batches reused nine frames in total. Across nine panels per plan the director obtained nine complete treatments for the cost of eight. It did not ask for individual camera probes, reopen a lock or stop with unused funds.

The [session](session.json) includes accepted requests, frame digests, processes overlapping in time as a boolean per batch, controls, costs and the final decision. It records available renders, not eye tracking or time spent thinking. The allowance measures unique rendered frames only. It excludes model inference, review and subsequent verification. Rejected requests do not enter the ledger. The cap on expression is checked independently for every plan.

## Verification and replay

Follow [4B](../world-alpha4b/README.md) through texture.mjs in an empty output directory. Set docs to the absolute path to the checkout's docs folder. Generate the 4C comparison frames first. The script uses Python on Unix with NumPy, SciPy and Pillow with WebP support.

```sh
set -e
docs=/absolute/path/to/mojulo/docs
python "$docs/world-alpha4c/study.py" 2
study="$docs/world-alpha4d"
python "$study/test_desk.py"
python "$study/replay.py"
python "$study/compare.py"
python "$study/viewer.py"
```

Replay runs one worker, validates the stored accounting and checks all pixel digests. It reproduces the decisions already made. A new director may choose another path. The viewer shuffles the 4C selection, 4D opening draft and 4D selection, with optional access to the other treatments and the schedule.

For a new session, use a new proof directory and invoke `python "$study/desk.py" /absolute/path/to/proofs /absolute/path/to/request.json` from the render directory for each batch. Keep inputs unchanged while using that directory. Each key hashes the camera, moment and full control matrix for that moment, including off-camera surfaces. This conservative key can charge for an edit that makes no visible difference. A lock is inherited by descendants. Independent roots can start over. Stop requires a complete cached plan. The system cannot force attention to each frame.

## Reading the result

The director [chose J](final.md) at 7.9925 units. A single far awning catches the final light. The water is almost invisible from the market, so this echo carries the answer into that view. In the span the water stair serves a similar role.

The director independently spotted the straight edge near the distant river and spent the last three frames on a correction. The 4C diagnostic measures mean absolute luma change above the 22 topmost river pixels in Cut. The opening draft scored 53.26, H 30.79 and J 23.44. The 4C selection measured 7.04. J improved the local discontinuity from its starting point but left more of it than 4C. No values were provided to the director.

The study demonstrates self-scheduled exploration and late selective revision. It leaves open whether the director can stop before exhausting a generous allowance, and whether narrower inspections earlier would help. A single fresh author per study and different amounts of model reasoning prevent attributing aesthetic differences to scheduling alone.
